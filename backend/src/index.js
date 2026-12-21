require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const compression = require('compression');
const morgan = require('morgan');
const config = require('./config');
const { errorHandler } = require('./utils/errors');
const { scheduleJobs } = require('./jobs/auctionCloser');

// Import routes
const authRoutes = require('./routes/auth');
const publicRoutes = require('./routes/public');
const bidRoutes = require('./routes/bids');
const advertiserRoutes = require('./routes/advertiser');
const webhookRoutes = require('./routes/webhook');
const campaignRoutes = require('./routes/campaigns');
const adminRoutes = require('./routes/admin');

const app = express();

// ============================================================
// Middleware
// ============================================================
app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({ origin: config.isDev ? '*' : config.siteUrl }));
app.use(compression());
app.use(morgan(config.isDev ? 'dev' : 'combined'));

// Parse JSON bodies (but not raw for webhooks - webhook uses raw body for signature verification)
app.use('/api/webhooks', express.raw({ type: 'application/json' }));
app.use('/api', express.json({ limit: '1mb' }));

// ============================================================
// Health Check
// ============================================================
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    environment: config.nodeEnv,
    paymentsLive: config.features.paymentsLive,
    pilotMode: config.features.biddingPilotMode,
  });
});

// ============================================================
// Routes
// ============================================================
app.use('/api/auth', authRoutes);
app.use('/api/public', publicRoutes);
app.use('/api/bids', bidRoutes);
app.use('/api/advertiser', advertiserRoutes);
app.use('/api/campaigns', campaignRoutes);
app.use('/api/webhooks', webhookRoutes);
app.use('/api/admin', adminRoutes);

// ============================================================
// 404 handler
// ============================================================
app.use((req, res) => {
  res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Route not found' } });
});

// ============================================================
// Error handler
// ============================================================
app.use(errorHandler);

// ============================================================
// Start server
// ============================================================
async function start() {
  // Schedule background jobs
  if (!config.isDev || process.env.SCHEDULE_JOBS === 'true') {
    scheduleJobs();
  }

  app.listen(config.port, () => {
    console.log(`
╔══════════════════════════════════════════════════════╗
║     Brand Bidding & Visibility Platform (India)     ║
╠══════════════════════════════════════════════════════╣
║  Environment: ${config.nodeEnv.padEnd(36)}║
║  Port:        ${String(config.port).padEnd(36)}║
║  Payments:    ${(config.features.paymentsLive ? 'LIVE' : 'TEST').padEnd(36)}║
║  Pricing:     ${config.business.weeklyPricingRule.padEnd(36)}║
║  Minimum Bid: ${config.business.minimumBidPaise.toString().padEnd(36)}║
╚══════════════════════════════════════════════════════╝
    `);
  });
}

start().catch(err => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

module.exports = app;