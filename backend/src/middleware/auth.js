const { AppError, ErrorCodes } = require('../utils/errors');
const authService = require('../services/authService');

/**
 * Require authenticated user
 */
async function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError('Authentication required', ErrorCodes.UNAUTHORIZED, 401);
    }

    const token = authHeader.split(' ')[1];
    req.user = await authService.verifyToken(token);
    next();
  } catch (err) {
    next(err);
  }
}

/**
 * Require KYC VERIFIED status
 */
function requireKYC(req, res, next) {
  if (req.user.kyc_status !== 'VERIFIED') {
    return next(new AppError(
      'KYC verification required',
      req.user.kyc_status === 'REJECTED' ? ErrorCodes.KYC_REJECTED : ErrorCodes.KYC_PENDING,
      403
    ));
  }
  next();
}

/**
 * Require OWNER role for team-member-sensitive operations
 * (In v1, the account owner is the primary user)
 */
function requireOwner(req, res, next) {
  // For now, the authenticated user is the owner since team member
  // functionality is a separate feature. Future: check team_members table.
  next();
}

/**
 * Optional auth - attaches user if token present, but doesn't fail if absent
 */
async function optionalAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      req.user = await authService.verifyToken(token);
    }
  } catch (e) {
    // Silently continue without user
  }
  next();
}

module.exports = { requireAuth, requireKYC, requireOwner, optionalAuth };