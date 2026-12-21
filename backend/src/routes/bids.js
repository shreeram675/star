const express = require('express');
const router = express.Router();
const { placeBid } = require('../services/bidding/placeBid');
const { getAuctionPublicStatus } = require('../services/bidding/auctionQuery');
const { requireAuth, requireKYC, requireOwner } = require('../middleware/auth');
const { idempotencyMiddleware } = require('../middleware/idempotency');
const config = require('../config');

// GET /api/bids/auctions/:id - Public auction status
router.get('/auctions/:id', async (req, res, next) => {
  try {
    const status = await getAuctionPublicStatus(req.params.id);
    if (!status) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Auction not found' } });
    res.json({ data: status });
  } catch (err) {
    next(err);
  }
});

// POST /api/bids/place - Place or revise a bid
router.post('/place', requireAuth, requireKYC, requireOwner, idempotencyMiddleware, async (req, res, next) => {
  try {
    const { auctionId, campaignId, amountPaise } = req.body;
    const requestId = req.headers['idempotency-key'] || null;

    const bid = await placeBid({
      auctionId,
      advertiserId: req.user.id,
      campaignId,
      amountPaise,
      requestId,
    });

    res.status(201).json({ data: bid });
  } catch (err) {
    next(err);
  }
});

module.exports = router;