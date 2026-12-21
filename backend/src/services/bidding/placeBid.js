const { withTransaction } = require('../../config/database');
const { AppError, ErrorCodes } = require('../../utils/errors');
const { writeAuditEvent } = require('../../utils/audit');
const config = require('../../config');
const timeUtils = require('../../utils/time');
const { v4: uuidv4 } = require('uuid');

/**
 * Place or revise a bid in an auction
 * This is the most safety-critical code path.
 */
async function placeBid({ auctionId, advertiserId, campaignId, amountPaise, requestId }) {
  return withTransaction(async (client) => {
    // 1. Lock the auction row
    const auctionResult = await client.query(
      `SELECT * FROM auctions WHERE id = $1 FOR UPDATE`,
      [auctionId]
    );
    if (auctionResult.rows.length === 0) {
      throw new AppError('Auction not found', ErrorCodes.NOT_FOUND, 404);
    }
    const auction = auctionResult.rows[0];

    // 2. Validate auction is OPEN
    if (auction.status !== 'OPEN') {
      throw new AppError(
        'Auction is not open for bidding',
        auction.status === 'CLOSED' ? ErrorCodes.WEEK_CLOSED : ErrorCodes.AUCTION_NOT_OPEN
      );
    }
    const now = new Date();
    if (now >= auction.closes_at) {
      throw new AppError('Bidding window has closed', ErrorCodes.WEEK_CLOSED);
    }

    // 3. Validate advertiser KYC is VERIFIED
    const advResult = await client.query(
      `SELECT kyc_status, is_pilot FROM advertisers WHERE id = $1`,
      [advertiserId]
    );
    if (advResult.rows.length === 0) {
      throw new AppError('Advertiser not found', ErrorCodes.NOT_FOUND, 404);
    }
    const advertiser = advResult.rows[0];
    if (advertiser.kyc_status !== 'VERIFIED') {
      throw new AppError('KYC verification required to bid', ErrorCodes.KYC_NOT_VERIFIED);
    }

    // 4. Check pilot mode
    if (config.features.biddingPilotMode && !advertiser.is_pilot) {
      throw new AppError('Not authorized for pilot bidding', ErrorCodes.NOT_IN_PILOT);
    }

    // 5. Validate bid amount rules
    if (amountPaise < config.business.minimumBidPaise) {
      throw new AppError(
        `Minimum bid is ${timeUtils.formatINR(config.business.minimumBidPaise)}`,
        ErrorCodes.BID_BELOW_MINIMUM
      );
    }
    if (amountPaise > config.business.maximumBidPaise) {
      throw new AppError(
        `Maximum bid is ${timeUtils.formatINR(config.business.maximumBidPaise)}`,
        ErrorCodes.BID_ABOVE_MAXIMUM
      );
    }
    if (!timeUtils.isValidBidAmount(amountPaise)) {
      throw new AppError('Bid must be in whole rupees only', ErrorCodes.BID_NOT_WHOLE_RUPEE);
    }

    // 6. Handle existing active bid (revision)
    const existingBidResult = await client.query(
      `SELECT * FROM bids WHERE auction_id = $1 AND advertiser_id = $2 AND status = 'ACTIVE' FOR UPDATE`,
      [auctionId, advertiserId]
    );
    const existingBid = existingBidResult.rows[0];

    if (existingBid) {
      if (amountPaise < existingBid.amount_paise) {
        // Reducing bid - allow it
        await client.query(`UPDATE bids SET status = 'SUPERSEDED' WHERE id = $1`, [existingBid.id]);
      } else if (amountPaise > existingBid.amount_paise) {
        if (amountPaise - existingBid.amount_paise < 100) {
          throw new AppError('Bid increment must be at least ₹1', ErrorCodes.BID_INVALID_INCREMENT);
        }
        await client.query(`UPDATE bids SET status = 'SUPERSEDED' WHERE id = $1`, [existingBid.id]);
      } else {
        throw new AppError('Bid amount is the same as your current bid', ErrorCodes.DUPLICATE_BID);
      }

      await writeAuditEvent({
        entityType: 'bid', entityId: existingBid.id, action: 'superseded',
        actorId: advertiserId, beforeJson: existingBid,
        afterJson: { status: 'SUPERSEDED' }, requestId, client,
      });
    }

    // 7. Check no pending unpaid previous win in same category
    const pendingResult = await client.query(
      `SELECT p.id FROM placements p
       JOIN auctions a ON p.auction_id = a.id
       WHERE p.advertiser_id = $1 AND a.category_id = (SELECT category_id FROM auctions WHERE id = $2)
       AND p.status = 'PENDING_PAYMENT' AND p.payment_due_at > NOW()`,
      [advertiserId, auctionId]
    );
    if (pendingResult.rows.length > 0) {
      throw new AppError(
        'You have a pending payment on a previous win in this category',
        ErrorCodes.PENDING_PAYMENT_EXISTS
      );
    }

    // 8. Create the bid
    const bidId = uuidv4();
    await client.query(
      `INSERT INTO bids (id, auction_id, campaign_id, advertiser_id, amount_paise, status, placed_at)
       VALUES ($1, $2, $3, $4, $5, 'ACTIVE', NOW())`,
      [bidId, auctionId, campaignId, advertiserId, amountPaise]
    );

    await writeAuditEvent({
      entityType: 'bid', entityId: bidId,
      action: existingBid ? 'revised' : 'placed',
      actorId: advertiserId,
      afterJson: { auctionId, amountPaise, campaignId },
      requestId, client,
    });

    const { rows } = await client.query(`SELECT * FROM bids WHERE id = $1`, [bidId]);
    return rows[0];
  });
}

module.exports = { placeBid };