const { query, withTransaction } = require('../config/database');
const { AppError, ErrorCodes } = require('../utils/errors');
const { writeAuditEvent } = require('../utils/audit');
const { v4: uuidv4 } = require('uuid');

/**
 * Campaign Service - manages advertiser campaigns and creatives
 */

class CampaignService {
  async create({ advertiserId, name, placementType, categoryId, targetWeekStart,
                creativeHeadline, creativeLogoUrl, destinationUrl }) {
    return withTransaction(async (client) => {
      const id = uuidv4();

      const { rows } = await client.query(
        `INSERT INTO campaigns (id, advertiser_id, name, placement_type, category_id,
         target_week_start, creative_headline, creative_logo_url, destination_url,
         moderation_status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'PENDING')
         RETURNING *`,
        [id, advertiserId, name, placementType, categoryId,
         targetWeekStart, creativeHeadline, creativeLogoUrl, destinationUrl]
      );

      await writeAuditEvent({
        entityType: 'campaign', entityId: id, action: 'created', actorId: advertiserId,
        afterJson: { name, placementType, categoryId, targetWeekStart },
        client,
      });

      return rows[0];
    });
  }

  async list(advertiserId) {
    const { rows } = await query(
      `SELECT c.*, cat.name as category_name, cat.slug as category_slug
       FROM campaigns c
       LEFT JOIN categories cat ON c.category_id = cat.id
       WHERE c.advertiser_id = $1
       ORDER BY c.created_at DESC`,
      [advertiserId]
    );
    return rows;
  }

  async get(id, advertiserId) {
    const { rows } = await query(
      `SELECT c.*, cat.name as category_name, cat.slug as category_slug
       FROM campaigns c
       LEFT JOIN categories cat ON c.category_id = cat.id
       WHERE c.id = $1 AND c.advertiser_id = $2`,
      [id, advertiserId]
    );
    return rows[0] || null;
  }

  async update(id, advertiserId, updates) {
    const { rows } = await query(
      `UPDATE campaigns SET
        name = COALESCE($1, name),
        placement_type = COALESCE($2, placement_type),
        category_id = COALESCE($3, category_id),
        target_week_start = COALESCE($4, target_week_start),
        creative_headline = COALESCE($5, creative_headline),
        creative_logo_url = COALESCE($6, creative_logo_url),
        destination_url = COALESCE($7, destination_url),
        updated_at = NOW()
       WHERE id = $8 AND advertiser_id = $9 RETURNING *`,
      [updates.name, updates.placementType, updates.categoryId,
       updates.targetWeekStart, updates.creativeHeadline,
       updates.creativeLogoUrl, updates.destinationUrl, id, advertiserId]
    );
    return rows[0] || null;
  }

  async delete(id, advertiserId) {
    const { rows } = await query(
      'DELETE FROM campaigns WHERE id = $1 AND advertiser_id = $2 RETURNING *',
      [id, advertiserId]
    );
    return rows[0] || null;
  }
}

module.exports = new CampaignService();