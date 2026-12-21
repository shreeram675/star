-- Brand Bidding & Visibility Platform - Initial Schema
-- All monetary values stored as BIGINT paise
-- All timestamps stored as TIMESTAMPTZ (UTC)

-- ============================================================
-- Extension: pgcrypto for gen_random_uuid()
-- ============================================================
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ============================================================
-- ENUMS
-- ============================================================
CREATE TYPE kyc_status AS ENUM ('PENDING', 'VERIFIED', 'REJECTED');
CREATE TYPE team_role AS ENUM ('OWNER', 'EDITOR', 'VIEWER');
CREATE TYPE auction_status AS ENUM ('SCHEDULED', 'OPEN', 'CLOSED', 'SETTLED', 'VOID');
CREATE TYPE bid_status AS ENUM ('ACTIVE', 'SUPERSEDED', 'WON', 'LOST', 'WITHDRAWN_BY_SYSTEM', 'VOID');
CREATE TYPE placement_type AS ENUM ('ATH', 'WEEKLY');
CREATE TYPE placement_status AS ENUM ('PENDING_PAYMENT', 'ACTIVE', 'ENDED', 'CANCELLED');
CREATE TYPE payment_status AS ENUM ('PENDING', 'CAPTURED', 'FAILED', 'REFUNDED', 'PARTIALLY_REFUNDED');
CREATE TYPE package_code AS ENUM ('FEATURED_PROFILE', 'PREMIUM_PLACEMENT', 'ANALYTICS_PLUS', 'CAMPAIGN_BUNDLE', 'VERIFIED_BADGE');

-- ============================================================
-- CATEGORIES
-- ============================================================
CREATE TABLE categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    slug VARCHAR(120) NOT NULL UNIQUE,
    sort_order INT NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- ADVERTISERS (Brands / Businesses)
-- ============================================================
CREATE TABLE advertisers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    -- Auth
    email VARCHAR(255) NOT NULL UNIQUE,
    email_verified_at TIMESTAMPTZ,
    mobile VARCHAR(20),
    mobile_verified_at TIMESTAMPTZ,
    password_hash VARCHAR(255) NOT NULL,
    
    -- Business details (encrypted at rest)
    legal_name VARCHAR(255),
    entity_type VARCHAR(50),
    pan_encrypted TEXT,
    pan_last_four VARCHAR(4),
    gstin_encrypted TEXT,
    gstin_last_four VARCHAR(4),
    registered_address TEXT,
    authorised_signatory VARCHAR(255),
    
    -- KYC
    kyc_status kyc_status NOT NULL DEFAULT 'PENDING',
    kyc_rejected_reason TEXT,
    kyc_reviewed_at TIMESTAMPTZ,
    kyc_reviewed_by UUID,
    
    -- Brand profile
    brand_name VARCHAR(255),
    brand_slug VARCHAR(280) UNIQUE,
    logo_url TEXT,
    short_description VARCHAR(160),
    long_description TEXT,
    website_url TEXT,
    social_links JSONB DEFAULT '{}'::jsonb,
    primary_category_id UUID REFERENCES categories(id),
    tags TEXT[] DEFAULT '{}',
    location_city VARCHAR(100),
    location_state VARCHAR(100),
    is_verified BOOLEAN NOT NULL DEFAULT false,
    is_claimed BOOLEAN NOT NULL DEFAULT false,
    
    -- Settings
    is_active BOOLEAN NOT NULL DEFAULT true,
    is_pilot BOOLEAN NOT NULL DEFAULT false,
    
    -- Timestamps
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_advertisers_email ON advertisers(email);
CREATE INDEX idx_advertisers_brand_slug ON advertisers(brand_slug);
CREATE INDEX idx_advertisers_kyc_status ON advertisers(kyc_status);
CREATE INDEX idx_advertisers_category ON advertisers(primary_category_id);
CREATE INDEX idx_advertisers_pilot ON advertisers(is_pilot) WHERE is_pilot = true;

-- ============================================================
-- TEAM MEMBERS
-- ============================================================
CREATE TABLE team_members (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    advertiser_id UUID NOT NULL REFERENCES advertisers(id) ON DELETE CASCADE,
    user_email VARCHAR(255) NOT NULL,
    role team_role NOT NULL DEFAULT 'VIEWER',
    invited_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    accepted_at TIMESTAMPTZ,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(advertiser_id, user_email)
);