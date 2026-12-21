/**
 * Custom application error with structured error codes
 */
class AppError extends Error {
  constructor(message, code, statusCode = 400, details = null) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.statusCode = statusCode;
    this.details = details;
  }
}

/**
 * Error codes used throughout the application
 */
const ErrorCodes = {
  // Auth errors
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  KYC_PENDING: 'KYC_PENDING',
  KYC_REJECTED: 'KYC_REJECTED',
  KYC_NOT_VERIFIED: 'KYC_NOT_VERIFIED',
  INVALID_TOKEN: 'INVALID_TOKEN',
  TOKEN_EXPIRED: 'TOKEN_EXPIRED',

  // Bidding errors
  BID_BELOW_MINIMUM: 'BID_BELOW_MINIMUM',
  BID_ABOVE_MAXIMUM: 'BID_ABOVE_MAXIMUM',
  BID_INVALID_INCREMENT: 'BID_INVALID_INCREMENT',
  BID_NOT_WHOLE_RUPEE: 'BID_NOT_WHOLE_RUPEE',
  WEEK_CLOSED: 'WEEK_CLOSED',
  AUCTION_NOT_OPEN: 'AUCTION_NOT_OPEN',
  AUCTION_ALREADY_CLOSED: 'AUCTION_ALREADY_CLOSED',
  DUPLICATE_BID: 'DUPLICATE_BID',
  BID_NOT_FOUND: 'BID_NOT_FOUND',
  BID_CANNOT_WITHDRAW: 'BID_CANNOT_WITHDRAW',
  PENDING_PAYMENT_EXISTS: 'PENDING_PAYMENT_EXISTS',
  NOT_BID_OWNER: 'NOT_BID_OWNER',

  // Payment errors
  PAYMENT_FAILED: 'PAYMENT_FAILED',
  PAYMENT_ALREADY_CAPTURED: 'PAYMENT_ALREADY_CAPTURED',
  PLACEMENT_NOT_FOUND: 'PLACEMENT_NOT_FOUND',
  PLACEMENT_ALREADY_PAID: 'PLACEMENT_ALREADY_PAID',
  INVOICE_NOT_FOUND: 'INVOICE_NOT_FOUND',
  REFUND_FAILED: 'REFUND_FAILED',
  WEBHOOK_INVALID: 'WEBHOOK_INVALID',
  WEBHOOK_REPLAYED: 'WEBHOOK_REPLAYED',

  // Validation errors
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  INVALID_IDEMPOTENCY_KEY: 'INVALID_IDEMPOTENCY_KEY',
  MISSING_IDEMPOTENCY_KEY: 'MISSING_IDEMPOTENCY_KEY',
  NOT_FOUND: 'NOT_FOUND',
  CONFLICT: 'CONFLICT',

  // Campaign errors
  CAMPAIGN_NOT_FOUND: 'CAMPAIGN_NOT_FOUND',
  CAMPAIGN_NOT_OWNER: 'CAMPAIGN_NOT_OWNER',

  // Category errors
  CATEGORY_NOT_FOUND: 'CATEGORY_NOT_FOUND',

  // Feature flag errors
  PAYMENTS_NOT_LIVE: 'PAYMENTS_NOT_LIVE',
  PILOT_MODE_ONLY: 'PILOT_MODE_ONLY',
  NOT_IN_PILOT: 'NOT_IN_PILOT',
};

/**
 * Middleware to handle errors
 */
function errorHandler(err, req, res, _next) {
  console.error('Error:', err);

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: {
        code: err.code,
        message: err.message,
        details: err.details,
      },
    });
  }

  // Joi validation errors
  if (err.isJoi) {
    return res.status(400).json({
      error: {
        code: ErrorCodes.VALIDATION_ERROR,
        message: 'Validation failed',
        details: err.details.map((d) => ({
          field: d.path.join('.'),
          message: d.message,
        })),
      },
    });
  }

  // PostgreSQL unique violation
  if (err.code === '23505') {
    return res.status(409).json({
      error: {
        code: ErrorCodes.CONFLICT,
        message: 'Resource already exists',
      },
    });
  }

  // Default server error
  res.status(500).json({
    error: {
      code: 'INTERNAL_ERROR',
      message: 'An unexpected error occurred',
    },
  });
}

module.exports = {
  AppError,
  ErrorCodes,
  errorHandler,
};