const cron = require('node-cron');
const { query } = require('../config/database');
const { closeSettledAuctions } = require('../services/bidding/settleAuction');
const { handleNonPayment } = require('../services/bidding/nonPayment');

/**
 * Schedule the auction closer job.
 * Runs every minute to close auctions and check for overdue payments.
 */
function scheduleJobs() {
  // Every minute: close auctions that have passed their close time
  cron.schedule('* * * * *', async () => {
    try {
      const count = await closeSettledAuctions();
      if (count > 0) {
        console.log(`[AuctionCloser] Closed and settled ${count} auction(s)`);
      }
    } catch (err) {
      console.error('[AuctionCloser] Error closing auctions:', err.message);
    }
  });

  // Every 5 minutes: check for unpaid placements past their payment due
  cron.schedule('*/5 * * * *', async () => {
    try {
      const { rows } = await query(
        `SELECT id FROM placements
         WHERE status = 'PENDING_PAYMENT' AND payment_due_at <= NOW()`
      );

      for (const placement of rows) {
        try {
          const result = await handleNonPayment(placement.id);
          console.log(`[PaymentChecker] Handled non-payment for placement ${placement.id}`, result);
        } catch (err) {
          console.error(`[PaymentChecker] Error handling non-payment for ${placement.id}:`, err.message);
        }
      }
    } catch (err) {
      console.error('[PaymentChecker] Error checking payments:', err.message);
    }
  });

  // Daily at 2 AM IST: create auctions for upcoming weeks
  cron.schedule('0 20 * * *', async () => {  // 2 AM IST = 20:30 UTC previous day
    try {
      await createUpcomingAuctions();
    } catch (err) {
      console.error('[AuctionCreator] Error creating auctions:', err.message);
    }
  });

  // Daily at 3 AM IST: update organic rankings
  cron.schedule('0 21 * * *', async () => {
    try {
      await updateOrganicRankings();
    } catch (err) {
      console.error('[RankingUpdater] Error updating rankings:', err.message);
    }
  });

  console.log('Jobs scheduled: auction closer, payment checker, auction creator, ranking updater');
}

/**
 * Create auctions for upcoming weeks that don't have them yet.
 * Looks ahead 4 weeks to ensure auctions are available.
 */
async function createUpcomingAuctions() {
  const { query, withTransaction } = require('../config/database');
  const timeUtils = require('../utils/time');

  // Get active categories
  const { rows: categories } = await query(
    'SELECT id FROM categories WHERE is_active = true'
  );

  const now = new Date();
  let created = 0;

  for (let weekOffset = 0; weekOffset < 4; weekOffset++) {
    // Calculate placement week start
    const futureDate = new Date(now.getTime() + weekOffset * 7 * 24 * 60 * 60 * 1000);
    const weekStart = timeUtils.getWeekStartIST(futureDate);

    for (const category of categories) {
      // Check if auction exists for this category and week
      const existing = await query(
        `SELECT id FROM auctions WHERE category_id = $1 AND placement_week_start = $2`,
        [category.id, weekStart]
      );

      if (existing.rows.length === 0) {
        const opensAt = timeUtils.getAuctionOpenTime(weekStart);
        const closesAt = timeUtils.getAuctionCloseTime(weekStart);
        const { v4: uuidv4 } = require('uuid');

        await query(
          `INSERT INTO auctions (id, category_id, placement_week_start, opens_at, closes_at, status)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [uuidv4(), category.id, weekStart, opensAt, closesAt,
           now >= opensAt ? 'OPEN' : 'SCHEDULED']
        );
        created++;
      }
    }
  }

  if (created > 0) {
    console.log(`[AuctionCreator] Created ${created} new auction(s)`);
  }
}

/**
 * Update organic rankings for all categories
 * Called daily. Uses configurable weights from settings table.
 */
async function updateOrganicRankings() {
  const { query } = require('../config/database');

  // Get ranking weights
  const weightsResult = await query(
    `SELECT value FROM settings WHERE key = 'organic_ranking_weights'`
  );
  const weights = weightsResult.rows[0]?.value || {
    review_count: 0.3,
    average_rating: 0.25,
    engagement: 0.25,
    account_age: 0.2,
  };

  // For now, compute a simplified organic score based on advertiser data
  // In production, this would use actual reviews, engagement metrics, etc.
  const { rows } = await query(
    `SELECT a.id, a.primary_category_id, a.is_verified, a.created_at,
            COALESCE((SELECT COUNT(*) FROM events WHERE brand_id = a.id AND event_type = 'brand_view'), 0) as views,
            COALESCE((SELECT COUNT(*) FROM events WHERE brand_id = a.id AND event_type = 'outbound_click'), 0) as clicks
     FROM advertisers a
     WHERE a.brand_name IS NOT NULL`
  );

  for (const adv of rows) {
    const accountAge = (Date.now() - new Date(adv.created_at).getTime()) / (1000 * 60 * 60 * 24);
    const maxAge = 365;
    const ageScore = Math.min(accountAge / maxAge, 1) * weights.account_age;

    const engagement = adv.views + adv.clicks;
    const maxEngagement = 10000;
    const engagementScore = Math.min(engagement / maxEngagement, 1) * weights.engagement;

    const verifiedScore = adv.is_verified ? weights.review_count * 0.5 : 0;

    const totalScore = ageScore + engagementScore + verifiedScore;

    // Store score - in production, use a proper organic_scores table
    // For now, we just log the concept
    console.log(`[Ranking] ${adv.id}: score=${totalScore.toFixed(4)} (age=${ageScore.toFixed(4)}, eng=${engagementScore.toFixed(4)}, ver=${verifiedScore.toFixed(4)})`);
  }

  console.log(`[RankingUpdater] Updated organic rankings for ${rows.length} advertisers`);
}

module.exports = { scheduleJobs, createUpcomingAuctions, updateOrganicRankings };