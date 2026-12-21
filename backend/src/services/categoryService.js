const { query } = require('../config/database');
const { AppError, ErrorCodes } = require('../utils/errors');
const { v4: uuidv4 } = require('uuid');

/**
 * Category Service - manages industry categories
 */
class CategoryService {
  async getAll() {
    const { rows } = await query(
      'SELECT id, name, slug, sort_order, is_active FROM categories ORDER BY sort_order ASC, name ASC'
    );
    return rows;
  }

  async getBySlug(slug) {
    const { rows } = await query(
      'SELECT * FROM categories WHERE slug = $1', [slug]
    );
    return rows[0] || null;
  }

  async create({ name, slug, sortOrder = 0, isActive = true }) {
    const id = uuidv4();
    const { rows } = await query(
      `INSERT INTO categories (id, name, slug, sort_order, is_active)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [id, name, slug, sortOrder, isActive]
    );
    return rows[0];
  }

  async update(id, updates) {
    const fields = [];
    const values = [];
    let paramIndex = 1;

    if (updates.name !== undefined) {
      fields.push(`name = $${paramIndex++}`);
      values.push(updates.name);
    }
    if (updates.slug !== undefined) {
      fields.push(`slug = $${paramIndex++}`);
      values.push(updates.slug);
    }
    if (updates.sortOrder !== undefined) {
      fields.push(`sort_order = $${paramIndex++}`);
      values.push(updates.sortOrder);
    }
    if (updates.isActive !== undefined) {
      fields.push(`is_active = $${paramIndex++}`);
      values.push(updates.isActive);
    }

    if (fields.length === 0) return null;

    values.push(id);
    const { rows } = await query(
      `UPDATE categories SET ${fields.join(', ')}, updated_at = NOW() WHERE id = $${paramIndex} RETURNING *`,
      values
    );
    return rows[0] || null;
  }

  async delete(id) {
    const { rows } = await query(
      'DELETE FROM categories WHERE id = $1 RETURNING *', [id]
    );
    return rows[0] || null;
  }
}

module.exports = new CategoryService();