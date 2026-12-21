const { query } = require('../../config/database');

/**
 * Get auction status for public view (no auth required)
 */
async function getAuctionPublicStatus(auctionId) {
  const { rows } = await query(
    `SELECT a.id, a.status, a.closes_at, a.placement_week_start,
            (SELECT COUNT(*) FROM bids WHERE auction_id = a.id AND status = 'ACTIVE') as bidder_count,
            a.clearing_price_paise,
            w.brand_name as winner_name,
            w.brand_slug as winner_slug
     FROM auctions a
     LEFT JOIN bids b ON a.winning_bid_id = b.id
     LEFT JOIN advertisers w ON b.advertiser_id = w.id
     WHERE a.id = $1`,
    [auctionId]
  );

  if (rows.length === 0) return null;

  const auction = rows[0];
  return {
    id: auction.id,
    status: auction.status,
    closesAt: auction.closes_at,
    placementWeekStart: auction.placement_week_start,
    bidderCount: parseInt(auction.bidder_count, 10),
    winner: auction.status === 'SETTLED' ? {
      name: auction.winner_name,
      slug: auction.winner_slug,
      clearingPrice: auction.clearing_price_paise,
    } : null,
  };
}

/**
 * Get advertiser's bid history
 */
async function getAdvertiserBidHistory(advertiserId) {
  const { rows } = await query(
    `SELECT b.*, a.placement_week_start, a.status as auction_status, a.clearing_price_paise,
            c.name as category_name, c.slug as category_slug
     FROM bids b
     JOIN auctions a ON b.auction_id = a.id
     JOIN categories c ON a.category_id = c.id
     WHERE b.advertiser_id = $1
     ORDER BY b.created_at DESC`,
    [advertiserId]
  );
  return rows;
}

module.exports = { getAuctionPublicStatus, getAdvertiserBidHistory };