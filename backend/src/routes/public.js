const express = require('express');
const router = express.Router();
const { query } = require('../config/database');
const { getCurrentATH, getATHHistory } = require('../services/bidding/athService');

// GET /api/public/categories
router.get('/categories', async (req, res, next) => {
  try {
    const { rows } = await query(
      'SELECT id, name, slug, sort_order FROM categories WHERE is_active = true ORDER BY sort_order'
    );
    res.json({ data: rows });
  } catch (err) {
    next(err);
  }
});

// GET /api/public/brands - List brands with optional category filter
router.get('/brands', async (req, res, next) => {
  try {
    const { category, search, page = 1, limit = 20 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);
    let sql = `
      SELECT id, brand_name, brand_slug, logo_url, short_description,
             location_city, location_state, is_verified, primary_category_id
      FROM advertisers WHERE brand_name IS NOT NULL AND is_active = true
    `;
    const params = [];

    if (category) {
      params.push(category);
      sql += ` AND primary_category_id = (SELECT id FROM categories WHERE slug = $${params.length})`;
    }
    if (search) {
      params.push(`%${search}%`);
      sql += ` AND (brand_name ILIKE $${params.length} OR short_description ILIKE $${params.length})`;
    }

    sql += ` ORDER BY is_verified DESC, brand_name ASC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(parseInt(limit), offset);

    const { rows } = await query(sql, params);
    res.json({ data: rows });
  } catch (err) {
    next(err);
  }
});

// GET /api/public/brands/:slug
router.get('/brands/:slug', async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT id, brand_name, brand_slug, logo_url, short_description, long_description,
              website_url, social_links, location_city, location_state, is_verified, is_claimed,
              primary_category_id,
              (SELECT name FROM categories WHERE id = advertisers.primary_category_id) as category_name
       FROM advertisers WHERE brand_slug = $1 AND is_active = true`,
      [req.params.slug]
    );
    if (rows.length === 0) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Brand not found' } });
    res.json({ data: rows[0] });
  } catch (err) {
    next(err);
  }
});

// GET /api/public/ath - Current ATH
router.get('/ath', async (req, res, next) => {
  try {
    const current = await getCurrentATH();
    const history = await getATHHistory();
    res.json({ data: { current, history } });
  } catch (err) {
    next(err);
  }
});

// GET /api/public/search
router.get('/search', async (req, res, next) => {
  try {
    const { q, page = 1, limit = 20 } = req.query;
    if (!q) return res.json({ data: { results: [], sponsored: null } });

    const offset = (parseInt(page) - 1) * parseInt(limit);
    const { rows } = await query(
      `SELECT id, brand_name, brand_slug, logo_url, short_description,
              location_city, location_state, is_verified
       FROM advertisers
       WHERE is_active = true AND brand_name IS NOT NULL
         AND (to_tsvector('simple', COALESCE(brand_name, '')) @@ plainto_tsquery('simple', $1)
              OR brand_name ILIKE $2)
       ORDER BY is_verified DESC, brand_name ASC
       LIMIT $3 OFFSET $4`,
      [q, `%${q}%`, parseInt(limit), offset]
    );

    // Check for sponsored match (active placements matching search)
    const sponsored = await query(
      `SELECT a.brand_name, a.brand_slug, a.logo_url, p.creative_headline, p.destination_url
       FROM placements p
       JOIN advertisers a ON p.advertiser_id = a.id
       WHERE p.status = 'ACTIVE' AND p.type = 'WEEKLY'
         AND (a.brand_name ILIKE $1 OR a.short_description ILIKE $1)
       LIMIT 1`,
      [`%${q}%`]
    );

    res.json({
      data: {
        results: rows,
        sponsored: sponsored.rows[0] || null,
      }
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/public/leaderboard/weekly/:weekStart
router.get('/leaderboard/weekly/:weekStart', async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT a.placement_week_start, a.clearing_price_paise, a.status,
              adv.brand_name, adv.brand_slug, adv.logo_url
       FROM auctions a
       JOIN bids b ON a.winning_bid_id = b.id
       JOIN advertisers adv ON b.advertiser_id = adv.id
       WHERE a.placement_week_start = $1 AND a.status = 'SETTLED'`,
      [req.params.weekStart]
    );
    res.json({ data: rows });
  } catch (err) {
    next(err);
  }
});

module.exports = router;