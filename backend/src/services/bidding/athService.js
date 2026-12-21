const { query, withTransaction } = require('../../config/database');
const { writeAuditEvent } = require('../../utils/audit');
const { v4: uuidv4 } = require('uuid');

/**
 * Update ATH (All-Time High) when a placement becomes active.
 * ATH is based on the clearing price (not the winning bid amount).
 */
async function updateATH(placementId) {
  const placementResult = await query(
    `SELECT p.*, a.clearing_price_paise,
            a.placement_week_start
     FROM placements p
     JOIN auctions a ON p.auction_id = a.id
     WHERE p.id = $1 AND p.status = 'ACTIVE'`,
    [placementId]
  );

  if (placementResult.rows.length === 0) return;

  const placement = placementResult.rows[0];
  const clearingPrice = placement.clearing_price_paise;

  // Get current ATH
  const currentAthResult = await query(
    `SELECT * FROM ath_records WHERE is_current = true ORDER BY amount_paise DESC LIMIT 1`
  );

  const shouldUpdate = currentAthResult.rows.length === 0 ||
    clearingPrice > currentAthResult.rows[0].amount_paise ||
    (clearingPrice === currentAthResult.rows[0].amount_paise &&
     new Date(placement.placement_week_start) <= new Date(currentAthResult.rows[0].placement_week_start));

  if (shouldUpdate) {
    return withTransaction(async (client) => {
      // Unset current ATH
      await client.query(`UPDATE ath_records SET is_current = false WHERE is_current = true`);

      // Insert new ATH record
      const athId = uuidv4();
      await client.query(
        `INSERT INTO ath_records (id, advertiser_id, placement_id, placement_week_start, amount_paise, is_current)
         VALUES ($1, $2, $3, $4, $5, true)`,
        [athId, placement.advertiser_id, placementId, placement.placement_week_start, clearingPrice]
      );

      await writeAuditEvent({
        entityType: 'ath_record', entityId: athId, action: 'ath_updated', actorId: null,
        afterJson: { advertiserId: placement.advertiser_id, amountPaise: clearingPrice, placementWeekStart: placement.placement_week_start },
        client,
      });

      return athId;
    });
  }
}

/**
 * Get current ATH record
 */
async function getCurrentATH() {
  const { rows } = await query(
    `SELECT ar.*, a.brand_name, a.brand_slug, a.logo_url
     FROM ath_records ar
     JOIN advertisers a ON ar.advertiser_id = a.id
     WHERE ar.is_current = true
     ORDER BY ar.amount_paise DESC
     LIMIT 1`
  );
  return rows[0] || null;
}

/**
 * Get ATH history
 */
async function getATHHistory() {
  const { rows } = await query(
    `SELECT ar.*, a.brand_name, a.brand_slug
     FROM ath_records ar
     JOIN advertisers a ON ar.advertiser_id = a.id
     ORDER BY ar.set_at DESC`
  );
  return rows;
}

module.exports = { updateATH, getCurrentATH, getATHHistory };