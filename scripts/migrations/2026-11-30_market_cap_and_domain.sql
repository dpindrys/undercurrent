-- Granular market-cap tiers + brand domain for logos.
ALTER TABLE tickers
    ADD COLUMN IF NOT EXISTS market_cap_tier text DEFAULT 'Mid-Cap';

ALTER TABLE tickers
    ADD COLUMN IF NOT EXISTS domain text;

COMMENT ON COLUMN tickers.market_cap_tier IS
    'Penny / Micro-Cap | Small-Cap | Mid-Cap | Large-Cap';

COMMENT ON COLUMN tickers.domain IS
    'Brand website domain used for logo lookups (e.g. hoka.com).';
