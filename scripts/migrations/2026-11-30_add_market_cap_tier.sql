-- Company-size tier for discovery filters.
-- Prefer scripts/migrations/2026-11-30_market_cap_and_domain.sql going forward.
ALTER TABLE tickers
    ADD COLUMN IF NOT EXISTS market_cap_tier text DEFAULT 'Mid-Cap';

COMMENT ON COLUMN tickers.market_cap_tier IS
    'Penny / Micro-Cap | Small-Cap | Mid-Cap | Large-Cap';
