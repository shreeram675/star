const express = require('express');
const router = express.Router();
const { requireAuth, requireKYC } = require('../middleware/auth');
const { query } = require('../config/database');
const { getAdvertiserBidHistory } = require('../services/bidding/auctionQuery');

// All routes require auth
router.use(requireAuth);

// GET /api/advertiser/profile
router.get('/profile', async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT id, email, mobile, brand_name, brand_slug, logo_url, short_description,
              long_description, website_url, social_links, location_city, location_state,
              legal_name, entity_type, pan_last_four, gstin_last_four, kyc_status,
              is_verified, is_claimed, primary_category_id,
              (SELECT name FROM categories WHERE id = advertisers.primary_category_id) as category_name
       FROM advertisers WHERE id = $1`,
      [req.user.id]
    );
    res.json({ data: rows[0] });
  } catch (err) {
    next(err);
  }
});

// PUT /api/advertiser/profile
router.put('/profile', async (req, res, next) => {
  try {
    const { brandName, shortDescription, longDescription, websiteUrl, socialLinks,
            locationCity, locationState, categorySlug } = req.body;

    let categoryId = null;
    if (categorySlug) {
      const cat = await query('SELECT id FROM categories WHERE slug = $1', [categorySlug]);
      categoryId = cat.rows[0]?.id || null;
    }

    const { rows } = await query(
      `UPDATE advertisers SET brand_name = COALESCE($1, brand_name),
        short_description = COALESCE($2, short_description),
        long_description = COALESCE($3, long_description),
        website_url = COALESCE($4, website_url),
        social_links = COALESCE($5, social_links),
        location_city = COALESCE($6, location_city),
        location_state = COALESCE($7, location_state),
        primary_category_id = COALESCE($8, primary_category_id)
       WHERE id = $9 RETURNING *`,
      [brandName, shortDescription, longDescription, websiteUrl,
       socialLinks ? JSON.stringify(socialLinks) : null,
       locationCity, locationState, categoryId, req.user.id]
    );
    res.json({ data: rows[0] });
  } catch (err) {
    next(err);
  }
});

// GET /api/advertiser/bids
router.get('/bids', async (req, res, next) => {
  try {
    const bids = await getAdvertiserBidHistory(req.user.id);
    res.json({ data: bids });
  } catch (err) {
    next(err);
  }
});

// GET /api/advertiser/payments
router.get('/payments', async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT pay.*, inv.invoice_number, inv.pdf_url, pl.type as placement_type,
              pl.starts_at, pl.ends_at, pl.status as placement_status
       FROM payments pay
       LEFT JOIN invoices inv ON pay.id = inv.payment_id
       LEFT JOIN placements pl ON pay.placement_id = pl.id
       WHERE pay.advertiser_id = $1
       ORDER BY pay.created_at DESC`,
      [req.user.id]
    );
    res.json({ data: rows });
  } catch (err) {
    next(err);
  }
});

// GET /api/advertiser/placements
router.get('/placements', async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT p.*, c.name as category_name, c.slug as category_slug
       FROM placements p
       LEFT JOIN categories c ON p.category_id = c.id
       WHERE p.advertiser_id = $1
       ORDER BY p.created_at DESC`,
      [req.user.id]
    );
    res.json({ data: rows });
  } catch (err) {
    next(err);
  }
});

// GET /api/advertiser/analytics
router.get('/analytics', async (req, res, next) => {
  try {
    const { placementId } = req.query;
    let sql = `
      SELECT pds.date, pds.impressions, pds.unique_visitors, pds.clicks, pds.ctr
      FROM placement_daily_stats pds
      JOIN placements p ON pds.placement_id = p.id
      WHERE p.advertiser_id = $1
    `;
    const params = [req.user.id];

    if (placementId) {
      params.push(placementId);
      sql += ` AND pds.placement_id = $2`;
    }

    sql += ` ORDER BY pds.date DESC LIMIT 90`;

    const { rows } = await query(sql, params);
    res.json({ data: rows });
  } catch (err) {
    next(err);
  }
});

// POST /api/advertiser/kyc - Submit KYC
router.post('/kyc', async (req, res, next) => {
  try {
    const { legalName, entityType, pan, gstin, registeredAddress, authorisedSignatory } = req.body;

    await query(
      `UPDATE advertisers SET legal_name = $1, entity_type = $2,
        pan_last_four = RIGHT($3, 4), gstin_last_four = RIGHT(COALESCE($4, ''), 4),
        registered_address = $5, authorised_signatory = $6,
        kyc_status = 'PENDING'
       WHERE id = $7`,
      [legalName, entityType, pan, gstin, registeredAddress, authorisedSignatory, req.user.id]
    );

    res.json({ data: { status: 'PENDING', message: 'KYC submitted for review' } });
  } catch (err) {
    next(err);
  }
});

module.exports = router;