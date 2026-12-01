-- Finance-subreddit crowding score (0–100) used by pricedInPct / parity.
ALTER TABLE daily_signals
    ADD COLUMN IF NOT EXISTS investor_chatter_score numeric;
