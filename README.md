# Brand Bidding & Visibility Platform (India)

A public website where Indian brands and small businesses buy visibility in industry categories through weekly sealed-bid auctions.

## Architecture

```
star/
├── backend/                 # Node.js/Express API
│   ├── src/
│   │   ├── config/         # Config, database connection
│   │   ├── middleware/     # Auth, idempotency, error handling
│   │   ├── routes/         # API routes
│   │   ├── services/       # Business logic (bidding, payments, etc.)
│   │   ├── jobs/           # Cron jobs (auction settlement, etc.)
│   │   └── utils/          # Time, audit, errors
│   ├── migrations/         # SQL migrations
│   ├── tests/              # Jest tests
│   ├── package.json
│   └── jest.config.js
├── frontend/               # Next.js app (to be scaffolded)
├── docker-compose.yml      # PostgreSQL + Redis + API
├── Dockerfile
├── .env.example
├── .gitignore
└── README.md
```

## Tech Stack

- **Backend**: Node.js, Express, PostgreSQL, Redis
- **Payments**: Razorpay (test mode until PAYMENTS_LIVE=true)
- **Scheduling**: node-cron
- **Testing**: Jest
- **Frontend**: Next.js (SSR for SEO)
- **Container**: Docker / Docker Compose

## Key Design Decisions

| Concern | Decision |
|---------|----------|
| Money | Stored as BIGINT paise, never floats |
| Timezones | All business rules in Asia/Kolkata (IST), stored as UTC |
| IDs | UUIDv7/ULID |
| Auctions | Sealed weekly bids, no live bidding |
| Pricing | Second-price default (winner pays 2nd bid + ₹1) |
| ATH | Based on clearing price, permanent until beaten |
| Payments | Behind PAYMENTS_LIVE feature flag (default off) |
| Audit | Immutable audit_events table for all state changes |
| Idempotency | Idempotency-Key header on money write endpoints |
| Labelling | "Sponsored" badge on all paid placements |

## Getting Started

### 1. Clone and install

```bash
cd c:\Users\shreeram\OneDrive\Desktop\star
```

### 2. Copy environment variables

```bash
cp backend/.env.example backend/.env
# Edit backend/.env with your settings
```

### 3. Start with Docker

```bash
docker-compose up -d
```

### 4. Run migrations

```bash
cd backend
npm install
npm run migrate:up
npm run seed
```

### 5. Start the API

```bash
npm run dev
# Server starts on http://localhost:4000
```

## API Endpoints

### Public
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/public/categories` | List all categories |
| GET | `/api/public/brands` | List brands |
| GET | `/api/public/brands/:slug` | Brand profile |
| GET | `/api/public/ath` | Current ATH holder |
| GET | `/api/public/search?q=` | Search brands |
| GET | `/api/public/leaderboard/weekly/:weekStart` | Weekly winners archive |

### Auctions & Bidding
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/bids/auctions/:id` | Auction status (public) |
| POST | `/api/bids/place` | Place/revise bid (auth + KYC + idempotency) |

### Advertiser (Auth required)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/advertiser/profile` | Profile |
| PUT | `/api/advertiser/profile` | Update profile |
| GET | `/api/advertiser/bids` | Bid history |
| GET | `/api/advertiser/payments` | Payment history |
| GET | `/api/advertiser/placements` | Placements |
| GET | `/api/advertiser/analytics` | Analytics |
| POST | `/api/advertiser/kyc` | Submit KYC |

### Campaigns (Auth required)
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/campaigns` | Create campaign |
| GET | `/api/campaigns` | List campaigns |
| GET | `/api/campaigns/:id` | Campaign detail |
| PUT | `/api/campaigns/:id` | Update campaign |
| DELETE | `/api/campaigns/:id` | Delete campaign |

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register |
| POST | `/api/auth/login` | Login |

### Webhooks
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/webhooks/payment` | Payment gateway webhook |

### Admin
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/admin/stats` | Dashboard stats |
| GET | `/api/admin/auctions` | All auctions |
| POST | `/api/admin/auctions/:id/void` | Void auction |
| GET | `/api/admin/advertisers` | All advertisers |
| POST | `/api/admin/advertisers/:id/kyc` | Review KYC |

## Business Rules

### Auction Timing (IST)
- Placement week: Monday 00:00 to Sunday 23:59 IST
- Bidding window: Opens Monday 00:00 IST (W-1), closes Sunday 20:00 IST (W-1)
- Placement goes live: Monday 00:00 IST of placement week

### Bid Validation
- Minimum bid: ₹99 (9900 paise, configurable)
- Maximum bid: ₹5,00,000 (configurable)
- Must be whole rupees (multiple of 100 paise)
- Bid increment: at least ₹1 when revising upward
- One active bid per advertiser per auction

### Pricing Rules
- SECOND_PRICE (default): Winner pays second-highest bid + ₹1, capped at winner's bid
- FIRST_PRICE: Winner pays their own bid

### Payments
- Payment due within 24 hours of winning
- Non-payment: placement cancelled, offered to second bidder once
- GST invoices generated per payment
- Behind PAYMENTS_LIVE feature flag (default off)

## Testing

```bash
cd backend
npm test
```

Test coverage includes:
- Two bids at same amount: earliest wins
- Bid at exactly closes_at: consistently rejected
- Concurrent revisions: only one active bid remains
- Close job idempotency: no double settlement
- Non-payment fallback: second bidder offered once
- IST/UTC week boundaries
- Bid validation (minimum, whole rupees, KYC)

## Feature Flags

| Flag | Default | Description |
|------|---------|-------------|
| PAYMENTS_LIVE | false | Enable real payments (off = test mode) |
| BIDDING_PILOT_MODE | false | Restrict bidding to pilot advertisers |

## License

Proprietary - Brand Bidding Platform