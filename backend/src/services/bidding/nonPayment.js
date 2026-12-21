const { query, withTransaction } = require('../../config/database');
const { AppError, ErrorCodes } = require('../../utils/errors');
const { writeAuditEvent } = require('../../utils/audit');
const config = require('../../config');
const timeUtils = require('../../utils/time');
const { v4: uuidv4 } = require('uuid');

/**
 * Handle non-payment: Cancel winner's placement and offer to second bidder.
 * Can be called at most once per placement (idempotent on placement status).
 */
async function handleNonPayment(placementId) {
  return withTransaction(async (client) => {
    const placementResult = await client.query(
      `SELECT p.*, a.second_bid_id, a.second_bid_amount_paise, a.category_id,
              a.placement_week_start
       FROM placements p
       JOIN auctions a ON p.auction_id = a.id
       WHERE p.id = $1 FOR UPDATE`,
      [placementId]
    );

    if (placementResult.rows.length === 0) {
      throw new AppError('Placement not found', ErrorCodes.PLACEMENT_NOT_FOUND, 404);
    }

    const placement = placementResult.rows[0];
    if (placement.status !== 'PENDING_PAYMENT') {
      return { alreadyHandled: true, status: placement.status };
    }

    // Cancel current placement
    await client.query(`UPDATE placements SET status = 'CANCELLED' WHERE id = $1`, [placementId]);

    // Void current winner's bid
    const auctionResult = await client.query(
      `SELECT winning_bid_id FROM auctions WHERE id = $1`, [placement.auction_id]
    );
    const winningBidId = auctionResult.rows[0]?.winning_bid_id;
    if (winningBidId) {
      await client.query(`UPDATE bids SET status = 'VOID' WHERE id = $1`, [winningBidId]);
    }

    // Offer to second bidder
    if (placement.second_bid_id) {
      const secondBidResult = await client.query(
        `SELECT advertiser_id FROM bids WHERE id = $1`, [placement.second_bid_id]
      );

      if (secondBidResult.rows.length > 0) {
        const secondBidderId = secondBidResult.rows[0].advertiser_id;
        const secondBidderPlacementId = uuidv4();
        const startsAt = timeUtils.getPlacementStartTime(new Date(placement.placement_week_start));
        const endsAt = timeUtils.getPlacementEndTime(new Date(placement.placement_week_start));
        const paymentDueAt = new Date(Date.now() + config.business.paymentDueHours * 60 * 60 * 1000);

        await client.query(
          `INSERT INTO placements (id, type, category_id, auction_id, advertiser_id,
           starts_at, ends_at, status, payment_due_at)
           VALUES ($1, 'WEEKLY', $2, $3, $4, $5, $6, 'PENDING_PAYMENT', $7)`,
          [secondBidderPlacementId, placement.category_id, placement.auction_id,
           secondBidderId, startsAt, endsAt, paymentDueAt]
        );

        await writeAuditEvent({
          entityType: 'placement', entityId: secondBidderPlacementId,
          action: 'offered_to_second_bidder', actorId: null,
          afterJson: { originalPlacementId: placementId }, client,
        });

        return {
          secondBidderPlacementId,
          secondBidderId,
          amountPaise: placement.second_bid_amount_paise,
        };
      }
    }

    // No second bidder - void the auction
    await client.query(
      `UPDATE auctions SET status = 'VOID', is_voided = true,
       void_reason = 'Winner did not pay, no second bidder' WHERE id = $1`,
      [placement.auction_id]
    );

    await writeAuditEvent({
      entityType: 'auction', entityId: placement.auction_id,
      action: 'voided_non_payment', actorId: null, client,
    });

    return { voided: true };
  });
}

module.exports = { handleNonPayment };