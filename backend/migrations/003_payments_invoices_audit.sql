-- ============================================================
-- PAYMENTS
-- ============================================================
CREATE TABLE payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    placement_id UUID NOT NULL REFERENCES placements(id),
    advertiser_id UUID NOT NULL REFERENCES advertisers(id),
    amount_paise BIGINT NOT NULL,
    status payment_status NOT NULL DEFAULT 'PENDING',
    gateway_order_id VARCHAR(255),
    gateway_payment_id VARCHAR(255),
    gateway_signature TEXT,
    gateway_event_id VARCHAR(255) UNIQUE,
    refund_id VARCHAR(255),
    refund_status VARCHAR(50),
    refund_reason TEXT,
    failure_reason TEXT,
    paid_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_payments_placement ON payments(placement_id);
CREATE INDEX idx_payments_advertiser ON payments(advertiser_id);
CREATE INDEX idx_payments_gateway_event ON payments(gateway_event_id);

-- ============================================================
-- INVOICES
-- ============================================================
CREATE TABLE invoices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    payment_id UUID NOT NULL REFERENCES payments(id),
    placement_id UUID NOT NULL REFERENCES placements(id),
    advertiser_id UUID NOT NULL REFERENCES advertisers(id),
    invoice_number VARCHAR(50) NOT NULL UNIQUE,
    financial_year VARCHAR(20) NOT NULL,
    sequence_number INT NOT NULL,
    taxable_amount_paise BIGINT NOT NULL,
    cgst_amount_paise BIGINT DEFAULT 0,
    sgst_amount_paise BIGINT DEFAULT 0,
    igst_amount_paise BIGINT DEFAULT 0,
    total_amount_paise BIGINT NOT NULL,
    gst_rate DECIMAL(5,2),
    sac_code VARCHAR(20),
    pdf_url TEXT,
    status VARCHAR(20) NOT NULL DEFAULT 'GENERATED',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(financial_year, sequence_number)
);

CREATE INDEX idx_invoices_advertiser ON invoices(advertiser_id);
CREATE INDEX idx_invoices_financial_year ON invoices(financial_year, sequence_number);

-- ============================================================
-- AUDIT EVENTS (immutable log)
-- ============================================================
CREATE TABLE audit_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_type VARCHAR(50) NOT NULL,
    entity_id UUID NOT NULL,
    action VARCHAR(50) NOT NULL,
    actor_id UUID,
    before_json JSONB,
    after_json JSONB,
    request_id VARCHAR(255),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_audit_entity ON audit_events(entity_type, entity_id);
CREATE INDEX idx_audit_created ON audit_events(created_at DESC);

-- ============================================================
-- SETTINGS (configurable business rules)
-- ============================================================
CREATE TABLE settings (
    key VARCHAR(100) PRIMARY KEY,
    value JSONB NOT NULL,
    description TEXT,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO settings (key, value, description) VALUES
    ('organic_ranking_weights', '{"review_count": 0.3, "average_rating": 0.25, "engagement": 0.25, "account_age": 0.2}', 'Weights for organic ranking calculation'),
    ('minimum_bid_paise', '9900', 'Minimum bid amount in paise (Rs.99)'),
    ('maximum_bid_paise', '50000000', 'Maximum bid amount in paise (Rs.5,00,000)'),
    ('weekly_pricing_rule', '"SECOND_PRICE"', 'Pricing rule: FIRST_PRICE or SECOND_PRICE'),
    ('auction_close_hour', '20', 'Auction close hour in IST (24h format)'),
    ('auction_close_minute', '0', 'Auction close minute'),
    ('payment_due_hours', '24', 'Hours before payment is due'),
    ('gst_rate', '18', 'GST rate percentage'),
    ('sac_code', '"998311"', 'SAC code for advertising services');

-- ============================================================
-- EVENTS / ANALYTICS
-- ============================================================
CREATE TABLE events (
    id BIGSERIAL,
    event_type VARCHAR(50) NOT NULL,
    placement_id UUID,
    brand_id UUID,
    visitor_id VARCHAR(255),
    page VARCHAR(255),
    referrer_type VARCHAR(50),
    device_type VARCHAR(20),
    location_state VARCHAR(100),
    location_city VARCHAR(100),
    query_text VARCHAR(255),
    result_count INT,
    destination_url TEXT,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (id, created_at)
) PARTITION BY RANGE (created_at);

CREATE TABLE events_2026_q1 PARTITION OF events
    FOR VALUES FROM ('2026-01-01') TO ('2026-04-01');
CREATE TABLE events_2026_q2 PARTITION OF events
    FOR VALUES FROM ('2026-04-01') TO ('2026-07-01');
CREATE TABLE events_2026_q3 PARTITION OF events
    FOR VALUES FROM ('2026-07-01') TO ('2026-10-01');
CREATE TABLE events_2026_q4 PARTITION OF events
    FOR VALUES FROM ('2026-10-01') TO ('2027-01-01');

CREATE INDEX idx_events_type ON events(event_type, created_at DESC);
CREATE INDEX idx_events_placement ON events(placement_id, created_at DESC);
CREATE INDEX idx_events_visitor ON events(visitor_id, created_at DESC);