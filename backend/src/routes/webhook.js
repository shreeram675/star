const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const config = require('../config');
const paymentService = require('../services/paymentService');

/**
 * POST /api/webhooks/payment - Razorpay/Cashfree payment webhook
 * This endpoint is called by the payment gateway.
 * Signature verification is critical for security.
 */
router.post('/payment', async (req, res, next) => {
  try {
    // Verify webhook signature
    const signature = req.headers['x-razorpay-signature'] || req.headers['x-webhook-signature'];
    const body = JSON.stringify(req.body);

    // For Razorpay
    if (req.headers['x-razorpay-signature']) {
      const expectedSignature = crypto
        .createHmac('sha256', config.razorpay.webhookSecret)
        .update(body)
        .digest('hex');

      if (signature !== expectedSignature) {
        return res.status(401).json({ error: { code: 'WEBHOOK_INVALID', message: 'Invalid signature' } });
      }
    }

    const event = req.body;
    const eventId = event.id || event.event_id;

    // Handle payment.captured event
    if (event.event === 'payment.captured' || event.payload?.payment?.entity) {
      const payment = event.payload.payment.entity;
      await paymentService.handlePaymentWebhook(
        eventId,
        payment.id,
        payment.order_id,
        signature,
        payment.amount
      );
    }

    // Always return 200 to acknowledge receipt
    res.json({ status: 'received' });
  } catch (err) {
    // Log but don't retry on validation failures
    console.error('Webhook error:', err.message);
    res.status(200).json({ status: 'received', warning: err.message });
  }
});

module.exports = router;