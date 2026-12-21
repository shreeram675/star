const { pool } = require('../config/database');
const bcrypt = require('bcrypt');
const { v4: uuidv4 } = require('uuid');

async function seed() {
  const client = await pool.connect();
  try {
    console.log('Seeding database...\n');

    // 1. Seed categories
    console.log('Seeding categories...');
    const categories = [
      { name: 'AI', slug: 'ai', sort_order: 1 },
      { name: 'Fashion', slug: 'fashion', sort_order: 2 },
      { name: 'Food', slug: 'food', sort_order: 3 },
      { name: 'Entertainment', slug: 'entertainment', sort_order: 4 },
      { name: 'Automobiles', slug: 'automobiles', sort_order: 5 },
    ];

    const categoryIds = {};
    for (const cat of categories) {
      const { rows } = await client.query(
        `INSERT INTO categories (name, slug, sort_order) VALUES ($1, $2, $3)
         ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name
         RETURNING id`,
        [cat.name, cat.slug, cat.sort_order]
      );
      categoryIds[cat.slug] = rows[0].id;
    }
    console.log(`  ✓ ${categories.length} categories seeded`);

    // 2. Seed mock advertisers (for test/pilot mode)
    console.log('Seeding mock advertisers...');
    const passwordHash = await bcrypt.hash('password123', 10);
    const mockAdvertisers = [
      {
        email: 'brand1@example.com',
        brand_name: 'TechVeda AI',
        brand_slug: 'techveda-ai',
        category: 'ai',
        legal_name: 'TechVeda Solutions Pvt Ltd',
        entity_type: 'Private Limited',
        pan_last_four: '1234',
        gstin_last_four: '5678',
        short_description: 'India\'s leading AI solutions provider',
        long_description: 'TechVeda AI delivers cutting-edge artificial intelligence solutions for enterprises across India.',
        website_url: 'https://techveda.example.com',
        location_city: 'Bangalore',
        location_state: 'Karnataka',
        kyc_status: 'VERIFIED',
        is_verified: true,
        is_claimed: true,
        is_pilot: true,
      },
      {
        email: 'brand2@example.com',
        brand_name: 'Vastra by Design',
        brand_slug: 'vastra-by-design',
        category: 'fashion',
        legal_name: 'Vastra Designs LLP',
        entity_type: 'LLP',
        pan_last_four: '5678',
        gstin_last_four: '9012',
        short_description: 'Sustainable fashion for modern India',
        long_description: 'Vastra by Design creates eco-friendly, sustainable fashion that celebrates Indian craftsmanship.',
        website_url: 'https://vastra.example.com',
        location_city: 'Mumbai',
        location_state: 'Maharashtra',
        kyc_status: 'VERIFIED',
        is_verified: true,
        is_claimed: true,
        is_pilot: true,
      },
      {
        email: 'brand3@example.com',
        brand_name: 'SpiceRoute Foods',
        brand_slug: 'spiceroute-foods',
        category: 'food',
        legal_name: 'SpiceRoute Hospitality Pvt Ltd',
        entity_type: 'Private Limited',
        pan_last_four: '9012',
        gstin_last_four: '3456',
        short_description: 'Authentic Indian flavours delivered',
        long_description: 'SpiceRoute Foods brings authentic regional Indian cuisines to your doorstep.',
        website_url: 'https://spiceroute.example.com',
        location_city: 'Delhi',
        location_state: 'Delhi',
        kyc_status: 'VERIFIED',
        is_verified: true,
        is_claimed: true,
        is_pilot: true,
      },
      {
        email: 'brand4@example.com',
        brand_name: 'ReelMagic Studios',
        brand_slug: 'reelmagic-studios',
        category: 'entertainment',
        legal_name: 'ReelMagic Entertainment Pvt Ltd',
        pan_last_four: '3456',
        short_description: 'Entertainment that captivates India',
        location_city: 'Hyderabad',
        location_state: 'Telangana',
        kyc_status: 'VERIFIED',
        is_verified: true,
        is_claimed: true,
        is_pilot: true,
      },
      {
        email: 'brand5@example.com',
        brand_name: 'DriveNow Automotives',
        brand_slug: 'drivenow-automotives',
        category: 'automobiles',
        legal_name: 'DriveNow Auto Dealers',
        entity_type: 'Proprietorship',
        pan_last_four: '7890',
        short_description: 'Your trusted car dealership',
        location_city: 'Pune',
        location_state: 'Maharashtra',
        kyc_status: 'PENDING',
        is_claimed: true,
        is_pilot: false,
      },
    ];

    const advertiserIds = {};
    for (const adv of mockAdvertisers) {
      const { rows } = await client.query(
        `INSERT INTO advertisers (
          email, password_hash, brand_name, brand_slug, legal_name, entity_type,
          pan_last_four, gstin_last_four, short_description, long_description,
          website_url, location_city, location_state, primary_category_id,
          kyc_status, is_verified, is_claimed, is_pilot
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13,
          (SELECT id FROM categories WHERE slug = $14), $15, $16, $17, $18)
        ON CONFLICT (email) DO UPDATE SET brand_name = EXCLUDED.brand_name
        RETURNING id`,
        [
          adv.email, passwordHash, adv.brand_name, adv.brand_slug,
          adv.legal_name || null, adv.entity_type || null,
          adv.pan_last_four || null, adv.gstin_last_four || null,
          adv.short_description || null, adv.long_description || null,
          adv.website_url || null, adv.location_city || null,
          adv.location_state || null, adv.category,
          adv.kyc_status, adv.is_verified, adv.is_claimed, adv.is_pilot,
        ]
      );
      advertiserIds[adv.brand_slug] = rows[0].id;
      console.log(`  ✓ ${adv.brand_name}`);
    }

    console.log('\nSeed complete!');
    console.log('Mock login passwords: password123');

  } catch (error) {
    console.error('Seed error:', error);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

seed();