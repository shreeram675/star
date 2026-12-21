const express = require('express');
const router = express.Router();
const campaignService = require('../services/campaignService');
const { requireAuth } = require('../middleware/auth');

// All routes require auth
router.use(requireAuth);

// POST /api/campaigns
router.post('/', async (req, res, next) => {
  try {
    const campaign = await campaignService.create({
      advertiserId: req.user.id,
      ...req.body,
    });
    res.status(201).json({ data: campaign });
  } catch (err) {
    next(err);
  }
});

// GET /api/campaigns
router.get('/', async (req, res, next) => {
  try {
    const campaigns = await campaignService.list(req.user.id);
    res.json({ data: campaigns });
  } catch (err) {
    next(err);
  }
});

// GET /api/campaigns/:id
router.get('/:id', async (req, res, next) => {
  try {
    const campaign = await campaignService.get(req.params.id, req.user.id);
    if (!campaign) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Campaign not found' } });
    res.json({ data: campaign });
  } catch (err) {
    next(err);
  }
});

// PUT /api/campaigns/:id
router.put('/:id', async (req, res, next) => {
  try {
    const campaign = await campaignService.update(req.params.id, req.user.id, req.body);
    if (!campaign) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Campaign not found' } });
    res.json({ data: campaign });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/campaigns/:id
router.delete('/:id', async (req, res, next) => {
  try {
    const deleted = await campaignService.delete(req.params.id, req.user.id);
    if (!deleted) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Campaign not found' } });
    res.json({ data: deleted });
  } catch (err) {
    next(err);
  }
});

module.exports = router;