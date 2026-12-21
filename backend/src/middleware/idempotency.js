const { query } = require('../config/database');
const { AppError, ErrorCodes } = require('../utils/errors');

/**
 * Idempotency middleware for write endpoints that involve money.
 * Clients send an Idempotency-Key header. If the same key is seen
 * within the expiry window, the cached response is returned.
 */
async function idempotencyMiddleware(req, res, next) {
  const key = req.headers['idempotency-key'];

  if (!key) {
    // Only required for money-related endpoints; skip if not present
    return next();
  }

  if (typeof key !== 'string' || key.length < 8 || key.length > 255) {
    return next(new AppError(
      'Invalid Idempotency-Key header',
      ErrorCodes.INVALID_IDEMPOTENCY_KEY,
      400
    ));
  }

  try {
    // Check if we've seen this key before
    const { rows } = await query(
      'SELECT * FROM idempotency_keys WHERE key = $1',
      [key]
    );

    if (rows.length > 0) {
      // Return cached response
      return res.status(rows[0].status_code).json(rows[0].response);
    }

    // Store the key and capture the response
    const originalJson = res.json.bind(res);
    res.json = function (body) {
      // Cache the response asynchronously
      query(
        `INSERT INTO idempotency_keys (key, response, status_code)
         VALUES ($1, $2::jsonb, $3)
         ON CONFLICT (key) DO NOTHING`,
        [key, JSON.stringify(body), res.statusCode]
      ).catch(err => console.error('Idempotency cache error:', err));

      return originalJson(body);
    };

    next();
  } catch (err) {
    next(err);
  }
}

module.exports = { idempotencyMiddleware };