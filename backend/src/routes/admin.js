const express = require('express');
const router = express.Router();
const { query } = require('../config/database');

// Placeholder admin routes - would require admin auth middleware
// These are skeleton implementations for admin panel

// GET /api/admin/stats - Dashboard stats
router.get('/stats', async (req, res, next) => {
  try {
    const stats = {
      totalAdvertisers: 0,
      totalBrands: 0,
      activeAuctions: 0,
      totalRevenuePaise: 0,
    };

    const advResult = await query('SELECT COUNT(*) FROM advertisers');
    stats.totalAdvertisers = parseInt(advResult.rows[0].count, 10);

    const brandResult = await query("SELECT COUNT(*) FROM advertisers WHERE brand_name IS NOT NULL");
    stats.totalBrands = parseInt(brandResult.rows[0].count, 10);

    const auctionResult = await query("SELECT COUNT(*) FROM auctions WHERE status = 'OPEN'");
    stats.activeAuctions = parseInt(auctionResult.rows[0].count, 10);

    const revResult = await query("SELECT COALESCE(SUM(amount_paise), 0) FROM payments WHERE status = 'CAPTURED'");
    stats.totalRevenuePaise = parseInt(revResult.rows[0].sum, 10);

    res.json({ data: stats });
  } catch (err) {
    next(err);
  }
});

// GET /api/admin/auctions - List all auctions
router.get('/auctions', async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT a.*, c.name as category_name, c.slug as category_slug
       FROM auctions a
       JOIN categories c ON a.category_id = c.id
       ORDER BY a.created_at DESC`
    );
    res.json({ data: rows });
  } catch (err) {
    next(err);
  }
});

// POST /api/admin/auctions/:id/void - Void an auction
router.post('/auctions/:id/void', async (req, res, next) => {
  try {
    const { reason } = req.body;
    await query(
      'UPDATE auctions SET status = $1, is_voided = true, void_reason = $2 WHERE id = $3 RETURNING *',
      ['VOID', reason, req.params.id]
    );
    res.json({ data: { status: 'voided', reason } });
  } catch (err) {
    next(err);
  }
});

// GET /api/admin/advertisers - List advertisers with KYC status
router.get('/advertisers', async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT id, email, brand_name, brand_slug, legal_name, entity_type,
              pan_last_four, gstin_last_four, kyc_status, is_verified,
              created_at
       FROM advertisers ORDER BY created_at DESC`
    );
    res.json({ data: rows });
  } catch (err) {
    next(err);
  }
});

// POST /api/admin/advertisers/:id/kyc - Review KYC
router.post('/advertisers/:id/kyc', async (req, res, next) => {
  try {
    const { status, reason, reviewedBy } = req.body;
    await query(
      `UPDATE advertisers SET kyc_status = $1, kyc_rejected_reason = $2,
       kyc_reviewed_at = NOW(), kyc_reviewed_by = $3 WHERE id = $4 RETURNING *`,
      [status, reason || null, reviewedBy || null, req.params.id]
    );
    res.json({ data: { status, message: `KYC ${status.toLowerCase()}` } });
  } catch (err) {
    next(err);
  }
});

module.exports = router;