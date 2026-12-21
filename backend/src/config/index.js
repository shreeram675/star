require('dotenv').config();
const path = require('path');

const config = {
  port: parseInt(process.env.PORT, 10) || 4000,
  nodeEnv: process.env.NODE_ENV || 'development',
  isDev: (process.env.NODE_ENV || 'development') === 'development',
  isProd: process.env.NODE_ENV === 'production',

  // Database
  database: {
    url: process.env.DATABASE_URL || `postgresql://${process.env.DB_USER || 'postgres'}:${process.env.DB_PASSWORD || 'postgres'}@${process.env.DB_HOST || 'localhost'}:${process.env.DB_PORT || 5432}/${process.env.DB_NAME || 'brand_bidding'}`,
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT, 10) || 5432,
    name: process.env.DB_NAME || 'brand_bidding',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'postgres',
  },

  // Redis
  redis: {
    url: process.env.REDIS_URL || 'redis://localhost:6379',
  },

  // Auth
  jwt: {
    secret: process.env.JWT_SECRET || 'dev-secret-change-in-production',
    expiry: process.env.JWT_EXPIRY || '24h',
  },

  // Feature flags
  features: {
    paymentsLive: process.env.PAYMENTS_LIVE === 'true',
    biddingPilotMode: process.env.BIDDING_PILOT_MODE === 'true',
    pilotAdvertiserIds: (process.env.PILOT_ADVERTISER_IDS || '').split(',').filter(Boolean),
  },

  // Business rules
  business: {
    minimumBidPaise: parseInt(process.env.MINIMUM_BID_PAISE, 10) || 9900, // ₹99
    maximumBidPaise: parseInt(process.env.MAXIMUM_BID_PAISE, 10) || 50000000, // ₹5,00,000
    weeklyPricingRule: process.env.WEEKLY_PRICING_RULE || 'SECOND_PRICE',
    auctionCloseHour: parseInt(process.env.AUCTION_CLOSE_HOUR, 10) || 20, // 8 PM IST
    auctionCloseMinute: parseInt(process.env.AUCTION_CLOSE_MINUTE, 10) || 0,
    paymentDueHours: parseInt(process.env.PAYMENT_DUE_HOURS, 10) || 24,
  },

  // IST offset in minutes
  istOffsetMinutes: parseInt(process.env.IST_OFFSET, 10) || 330,

  // Payment gateway
  razorpay: {
    keyId: process.env.RAZORPAY_KEY_ID || 'rzp_test_xxxx',
    keySecret: process.env.RAZORPAY_KEY_SECRET || '',
    webhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET || '',
  },

  // Email
  smtp: {
    host: process.env.SMTP_HOST || 'smtp.mailtrap.io',
    port: parseInt(process.env.SMTP_PORT, 10) || 587,
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.EMAIL_FROM || 'noreply@brandbidding.in',
  },

  // Encryption
  encryption: {
    key: process.env.ENCRYPTION_KEY || '0123456789abcdef0123456789abcdef',
    iv: process.env.ENCRYPTION_IV || '0123456789abcdef',
  },

  // URLs
  siteUrl: process.env.SITE_URL || 'http://localhost:3000',

  // Storage
  invoiceStoragePath: process.env.INVOICE_STORAGE_PATH || path.join(__dirname, '../../storage/invoices'),
};

module.exports = config;