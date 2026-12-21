const { query } = require('../config/database');
const timeUtils = require('../utils/time');

/**
 * Organic Ranking Service
 * Computes per-category organic rankings based on verified reviews, engagement, recency, account age.
 * Paid status has NO effect on organic score.
 * Paid and organic scores are stored separately so they can be explained publicly.
 */

class OrganicRankingService {
  /**
   * Get organic rankings for a category
   */
  async getRankings(categorySlug) {
    // Get category
    const catResult = await query(
      'SELECT id, name, slug FROM categories WHERE slug = $1 AND is_active = true',
      [categorySlug]
    );
    if (catResult.rows.length === 0) {
      return { category: null, rankings: [] };
    }

    const category = catResult.rows[0];

    // Get all brands in this category with their organic scores
    // The score computation logic is stored as SQL for transparency
    const { rows } = await query(
      `WITH brand_metrics AS (
        SELECT
          a.id,
          a.brand_name,
          a.brand_slug,
          a.logo_url,
          a.short_description,
          a.location_city,
          a.location_state,
          a.is_verified,
          a.created_at,
          COALESCE(rv.review_count, 0) as review_count,
          COALESCE(rv.avg_rating, 0) as avg_rating,
          COALESCE(en.views, 0) as views,
          COALESCE(en.clicks, 0) as clicks,
          -- Organic score computation (transparent per India ranking-disclosure rules)
          (
            COALESCE(rv.review_count, 0) * 0.3 +
            COALESCE(rv.avg_rating, 0) * 0.25 +
            LEAST(COALESCE(en.views + en.clicks, 0)::float / 10000, 1) * 0.25 +
            LEAST(EXTRACT(EPOCH FROM (NOW() - a.created_at)) / 86400 / 365, 1) * 0.2
          ) as organic_score,
          -- Factor breakdown for public disclosure
          jsonb_build_object(
            'review_count', COALESCE(rv.review_count, 0),
            'average_rating', COALESCE(rv.avg_rating, 0),
            'engagement_views', COALESCE(en.views, 0),
            'engagement_clicks', COALESCE(en.clicks, 0),
            'account_age_days', EXTRACT(EPOCH FROM (NOW() - a.created_at)) / 86400,
            'review_count_weight', 0.3,
            'average_rating_weight', 0.25,
            'engagement_weight', 0.25,
            'account_age_weight', 0.2
          ) as score_breakdown
        FROM advertisers a
        LEFT JOIN (
          SELECT brand_id, COUNT(*) as review_count, AVG(rating)::numeric(3,2) as avg_rating
          FROM reviews
          WHERE status = 'APPROVED'
          GROUP BY brand_id
        ) rv ON rv.brand_id = a.id
        LEFT JOIN (
          SELECT brand_id, COUNT(*) as views FROM events
          WHERE event_type = 'brand_view' AND created_at > NOW() - INTERVAL '30 days'
          GROUP BY brand_id
        ) en ON en.brand_id = a.id AND en.event_type = 'brand_view'
        LEFT JOIN (
          SELECT brand_id, COUNT(*) as clicks FROM events
          WHERE event_type = 'outbound_click' AND created_at > NOW() - INTERVAL '30 days'
          GROUP BY brand_id
        ) cl ON cl.brand_id = a.id
        WHERE a.primary_category_id = $1
          AND a.brand_name IS NOT NULL
          AND a.is_active = true
      )
      SELECT * FROM brand_metrics
      ORDER BY organic_score DESC, review_count DESC
      LIMIT 50`,
      [category.id]
    );

    return {
      category,
      rankings: rows.map((row, index) => ({
        ...row,
        rank: index + 1,
        isPaid: false, // Organic rankings never include paid status
        scoreBreakdown: row.score_breakdown,
      })),
    };
  }
}

module.exports = new OrganicRankingService();