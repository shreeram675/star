const { query } = require('../config/database');
const { AppError, ErrorCodes } = require('../utils/errors');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const config = require('../config');
const { v4: uuidv4 } = require('uuid');

class AuthService {
  async register({ email, password, mobile, brandName, categorySlug }) {
    // Check existing
    const existing = await query('SELECT id FROM advertisers WHERE email = $1', [email]);
    if (existing.rows.length > 0) {
      throw new AppError('Email already registered', ErrorCodes.CONFLICT, 409);
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const id = uuidv4();
    const brandSlug = brandName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

    let categoryId = null;
    if (categorySlug) {
      const catResult = await query('SELECT id FROM categories WHERE slug = $1', [categorySlug]);
      categoryId = catResult.rows[0]?.id || null;
    }

    await query(
      `INSERT INTO advertisers (id, email, password_hash, mobile, brand_name, brand_slug, primary_category_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [id, email, passwordHash, mobile, brandName, brandSlug, categoryId]
    );

    return { id, email, brandName, brandSlug };
  }

  async login(email, password) {
    const { rows } = await query('SELECT * FROM advertisers WHERE email = $1', [email]);
    if (rows.length === 0) {
      throw new AppError('Invalid credentials', ErrorCodes.UNAUTHORIZED, 401);
    }

    const advertiser = rows[0];
    const valid = await bcrypt.compare(password, advertiser.password_hash);
    if (!valid) {
      throw new AppError('Invalid credentials', ErrorCodes.UNAUTHORIZED, 401);
    }

    const token = jwt.sign(
      { sub: advertiser.id, email: advertiser.email, role: 'OWNER' },
      config.jwt.secret,
      { expiresIn: config.jwt.expiry }
    );

    return {
      token,
      advertiser: {
        id: advertiser.id,
        email: advertiser.email,
        brandName: advertiser.brand_name,
        brandSlug: advertiser.brand_slug,
        kycStatus: advertiser.kyc_status,
      },
    };
  }

  async verifyToken(token) {
    try {
      const decoded = jwt.verify(token, config.jwt.secret);
      const { rows } = await query('SELECT * FROM advertisers WHERE id = $1', [decoded.sub]);
      if (rows.length === 0) throw new AppError('User not found', ErrorCodes.NOT_FOUND, 404);
      return rows[0];
    } catch (err) {
      if (err instanceof AppError) throw err;
      throw new AppError('Invalid or expired token', ErrorCodes.INVALID_TOKEN, 401);
    }
  }
}

module.exports = new AuthService();