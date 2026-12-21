const { query, withTransaction } = require('../../config/database');
const { writeAuditEvent } = require('../../utils/audit');
const config = require('../../config');
const timeUtils = require('../../utils/time');
const { v4: uuidv4 } = require('uuid');

/**
 * Close and settle auctions that have passed their close time.
 * Runs every minute via cron job. Idempotent.
 */
async function closeSettledAuctions() {
  const now = new Date();
  const auctionsToClose = await query(
    `SELECT * FROM auctions WHERE status = 'OPEN' AND closes_at <= $1 FOR UPDATE SKIP LOCKED`,
    [now]
  );

  let settled = 0;
  for (const auction of auctionsToClose.rows) {
    await settleAuction(auction);
    settled++;
  }
  return settled;
}

/**
 * Settle a single auction. Idempotent - safe to run multiple times.
 */
async function settleAuction(auction) {
  return withTransaction(async (client) => {
    // Double-check status for idempotency
    const checkResult = await client.query(
      `SELECT * FROM auctions WHERE id = $1 FOR UPDATE`,
      [auction.id]
    );
    if (checkResult.rows[0].status !== 'OPEN') return;

    // Mark as CLOSED
    await client.query(`UPDATE auctions SET status = 'CLOSED' WHERE id = $1`, [auction.id]);

    // Get all ACTIVE bids ordered by amount DESC, placed_at ASC
    const bidsResult = await client.query(
      `SELECT * FROM bids WHERE auction_id = $1 AND status = 'ACTIVE'
       ORDER BY amount_paise DESC, placed_at ASC`,
      [auction.id]
    );
    const bids = bidsResult.rows;

    if (bids.length === 0) {
      // No bids - void the auction
      await client.query(
        `UPDATE auctions SET status = 'VOID', is_voided = true, void_reason = 'No bids received' WHERE id = $1`,
        [auction.id]
      );
      await writeAuditEvent({
        entityType: 'auction', entityId: auction.id,
        action: 'voided_no_bids', actorId: null,
        afterJson: { reason: 'No bids received' }, client,
      });
      return;
    }

    const winner = bids[0];
    const secondBid = bids.length > 1 ? bids[1] : null;

    // Determine clearing price
    let clearingPricePaise;
    const pricingRule = config.business.weeklyPricingRule;

    if (pricingRule === 'FIRST_PRICE') {
      clearingPricePaise = winner.amount_paise;
    } else {
      // SECOND_PRICE: second bid + ₹1, capped at winner's bid
      if (secondBid) {
        clearingPricePaise = Math.min(secondBid.amount_paise + 100, winner.amount_paise);
      } else {
        clearingPricePaise = config.business.minimumBidPaise;
      }
    }

    // Mark winning/losing bids
    await client.query(`UPDATE bids SET status = 'WON' WHERE id = $1`, [winner.id]);
    const lostBidIds = bids.slice(1).map(b => b.id);
    if (lostBidIds.length > 0) {
      await client.query(`UPDATE bids SET status = 'LOST' WHERE id = ANY($1::uuid[])`, [lostBidIds]);
    }

    // Create placement
    const placementId = uuidv4();
    const placementWeekStart = auction.placement_week_start;
    const startsAt = timeUtils.getPlacementStartTime(new Date(placementWeekStart));
    const endsAt = timeUtils.getPlacementEndTime(new Date(placementWeekStart));
    const paymentDueAt = new Date(Date.now() + config.business.paymentDueHours * 60 * 60 * 1000);

    await client.query(
      `INSERT INTO placements (id, type, category_id, auction_id, advertiser_id, starts_at, ends_at, status, payment_due_at)
       VALUES ($1, 'WEEKLY', $2, $3, $4, $5, $6, 'PENDING_PAYMENT', $7)`,
      [placementId, auction.category_id, auction.id, winner.advertiser_id, startsAt, endsAt, paymentDueAt]
    );

    // Update auction record
    await client.query(
      `UPDATE auctions SET status = 'SETTLED', winning_bid_id = $1, clearing_price_paise = $2,
       second_bid_id = $3, second_bid_amount_paise = $4 WHERE id = $5`,
      [winner.id, clearingPricePaise, secondBid ? secondBid.id : null, secondBid ? secondBid.amount_paise : null, auction.id]
    );

    // Audit trail
    await writeAuditEvent({
      entityType: 'auction', entityId: auction.id, action: 'settled', actorId: null,
      afterJson: { winnerId: winner.advertiser_id, clearingPricePaise, pricingRule, bidCount: bids.length }, client,
    });
    await writeAuditEvent({
      entityType: 'bid', entityId: winner.id, action: 'won', actorId: null,
      afterJson: { clearingPricePaise }, client,
    });

    return { auctionId: auction.id, winnerId: winner.advertiser_id, clearingPricePaise, placementId };
  });
}

module.exports = { closeSettledAuctions, settleAuction };