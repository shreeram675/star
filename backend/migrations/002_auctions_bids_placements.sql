-- ============================================================
-- AUCTIONS
-- ============================================================
CREATE TABLE auctions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    category_id UUID NOT NULL REFERENCES categories(id),
    placement_week_start DATE NOT NULL,
    opens_at TIMESTAMPTZ NOT NULL,
    closes_at TIMESTAMPTZ NOT NULL,
    status auction_status NOT NULL DEFAULT 'SCHEDULED',
    winning_bid_id UUID,
    clearing_price_paise BIGINT,
    second_bid_id UUID,
    second_bid_amount_paise BIGINT,
    is_voided BOOLEAN NOT NULL DEFAULT false,
    void_reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(category_id, placement_week_start)
);

CREATE INDEX idx_auctions_status ON auctions(status);
CREATE INDEX idx_auctions_closes_at ON auctions(closes_at) WHERE status = 'OPEN';

-- ============================================================
-- BIDS
-- ============================================================
CREATE TABLE bids (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    auction_id UUID NOT NULL REFERENCES auctions(id),
    campaign_id UUID,
    advertiser_id UUID NOT NULL REFERENCES advertisers(id),
    amount_paise BIGINT NOT NULL,
    status bid_status NOT NULL DEFAULT 'ACTIVE',
    placed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT unique_active_bid UNIQUE (auction_id, advertiser_id)
);

CREATE INDEX idx_bids_auction ON bids(auction_id, amount_paise DESC, placed_at ASC);
CREATE INDEX idx_bids_advertiser ON bids(advertiser_id);
CREATE INDEX idx_bids_status ON bids(status);
CREATE UNIQUE INDEX idx_bids_active_unique ON bids(auction_id, advertiser_id) WHERE status = 'ACTIVE';

-- ============================================================
-- PLACEMENTS
-- ============================================================
CREATE TABLE placements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    type placement_type NOT NULL,
    category_id UUID REFERENCES categories(id),
    auction_id UUID REFERENCES auctions(id),
    advertiser_id UUID NOT NULL REFERENCES advertisers(id),
    starts_at TIMESTAMPTZ NOT NULL,
    ends_at TIMESTAMPTZ NOT NULL,
    status placement_status NOT NULL DEFAULT 'PENDING_PAYMENT',
    payment_due_at TIMESTAMPTZ,
    creative_headline VARCHAR(60),
    creative_logo_url TEXT,
    destination_url TEXT,
    impressions BIGINT NOT NULL DEFAULT 0,
    clicks BIGINT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_placements_advertiser ON placements(advertiser_id);
CREATE INDEX idx_placements_status ON placements(status);
CREATE INDEX idx_placements_type_category ON placements(type, category_id) WHERE status = 'ACTIVE';

-- ============================================================
-- ATH RECORDS (All-Time High)
-- ============================================================
CREATE TABLE ath_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    advertiser_id UUID NOT NULL REFERENCES advertisers(id),
    placement_id UUID REFERENCES placements(id),
    placement_week_start DATE NOT NULL,
    amount_paise BIGINT NOT NULL,
    set_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    is_current BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_ath_current ON ath_records(is_current) WHERE is_current = true;