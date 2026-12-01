-- Social v2: separate investor crowding from consumer buying buzz,
-- and persist multi-platform discovery counts.
-- Safe to re-run. pipeline.py also mirrors these into sparkline_data JSONB
-- so writes succeed even before this migration is applied.

ALTER TABLE daily_signals
    ADD COLUMN IF NOT EXISTS investor_chatter_score int DEFAULT 0;

ALTER TABLE daily_signals
    ADD COLUMN IF NOT EXISTS social_sources jsonb DEFAULT '{}'::jsonb;

COMMENT ON COLUMN daily_signals.investor_chatter_score IS
    '0–100 finance-subreddit crowding (WSB / r/stocks / ValueInvesting / investing); feeds pricedInPct.';

COMMENT ON COLUMN daily_signals.social_sources IS
    'Platform hit counts: { reddit, tiktok, instagram, facebook, investor_subs }.';
