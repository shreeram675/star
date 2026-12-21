const { query, withTransaction } = require('../config/database');
const { AppError, ErrorCodes } = require('../utils/errors');
const { writeAuditEvent } = require('../utils/audit');

/**
 * Payment Service - handles payment records and gateway webhook processing
 */
class PaymentService {
  async getById(id) {
    const { rows } = await query('SELECT * FROM payments WHERE id = $1', [id]);
    return rows[0] || null;
  }

  async getByOrderId(gatewayOrderId) {
    const { rows } = await query(
      'SELECT * FROM payments WHERE gateway_order_id = $1 ORDER BY created_at DESC',
      [gatewayOrderId]
    );
    return rows[0] || null;
  }

  async getByAdvertiserId(advertiserId) {
    const { rows } = await query(
      `SELECT p.*, pl.type AS placement_type, pl.starts_at, pl.ends_at
       FROM payments p
       JOIN placements pl ON pl.id = p.placement_id
       WHERE p.advertiser_id = $1
       ORDER BY p.created_at DESC`,
      [advertiserId]
    );
    return rows;
  }

  /**
   * Process a payment gateway webhook (e.g. Razorpay payment.captured).
   * Idempotent on the gateway event id - duplicate deliveries are acknowledged
   * without double-applying the effects.
   *
   * @param {string} eventId           - Unique gateway event id
   * @param {string} gatewayPaymentId  - Gateway payment reference
   * @param {string} gatewayOrderId    - Gateway order reference used to locate the payment
   * @param {string} gatewaySignature  - Verified webhook signature (stored for audit)
   * @param {number} amountPaise       - Captured amount in paise
   */
  async handlePaymentWebhook(eventId, gatewayPaymentId, gatewayOrderId, gatewaySignature, amountPaise) {
    return withTransaction(async (client) => {
      // Idempotency: reject duplicate event deliveries
      if (eventId) {
        const duplicate = await client.query(
          'SELECT id FROM payments WHERE gateway_event_id = $1',
          [eventId]
        );
        if (duplicate.rows.length > 0) {
          return { alreadyProcessed: true, paymentId: duplicate.rows[0].id };
        }
      }

      const paymentResult = await client.query(
        `SELECT * FROM payments
         WHERE gateway_order_id = $1
         ORDER BY created_at DESC
         LIMIT 1
         FOR UPDATE`,
        [gatewayOrderId]
      );

      if (paymentResult.rows.length === 0) {
        throw new AppError(
          `No payment record found for order ${gatewayOrderId}`,
          ErrorCodes.VALIDATION_ERROR,
          404
        );
      }

      const payment = paymentResult.rows[0];

      if (payment.status === 'CAPTURED') {
        return { alreadyProcessed: true, paymentId: payment.id };
      }

      if (amountPaise !== undefined && payment.amount_paise !== Number(amountPaise)) {
        throw new AppError(
          `Amount mismatch: expected ${payment.amount_paise}, received ${amountPaise}`,
          ErrorCodes.VALIDATION_ERROR,
          400
        );
      }

      const updated = await client.query(
        `UPDATE payments
         SET status = 'CAPTURED',
             gateway_payment_id = $1,
             gateway_signature = $2,
             gateway_event_id = $3,
             paid_at = NOW(),
             updated_at = NOW()
         WHERE id = $4
         RETURNING *`,
        [gatewayPaymentId, gatewaySignature, eventId, payment.id]
      );

      // Activate the placement once payment is captured
      await client.query(
        `UPDATE placements
         SET status = 'ACTIVE', updated_at = NOW()
         WHERE id = $1 AND status = 'PENDING_PAYMENT'`,
        [payment.placement_id]
      );

      await writeAuditEvent({
        entityType: 'payment',
        entityId: payment.id,
        action: 'payment_captured',
        actorId: null,
        beforeJson: { status: payment.status },
        afterJson: { status: 'CAPTURED', gatewayPaymentId, gatewayOrderId, amountPaise },
        requestId: eventId,
        client,
      });

      return { alreadyProcessed: false, paymentId: payment.id, payment: updated.rows[0] };
    });
  }

  /**
   * Create a PENDING payment record for a placement
   */
  async createPending({ placementId, advertiserId, amountPaise, gatewayOrderId }) {
    const { rows } = await query(
      `INSERT INTO payments (placement_id, advertiser_id, amount_paise, gateway_order_id, status)
       VALUES ($1, $2, $3, $4, 'PENDING')
       RETURNING *`,
      [placementId, advertiserId, amountPaise, gatewayOrderId]
    );
    return rows[0];
  }
}

module.exports = new PaymentService();