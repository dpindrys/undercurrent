-- Optional schema upgrade for live share price on daily_signals.
ALTER TABLE daily_signals ADD COLUMN IF NOT EXISTS current_price numeric;
