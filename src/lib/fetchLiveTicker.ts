import { createClient } from "@supabase/supabase-js";
import { mapLiveSignalToStock, type LiveReceiptRow, type LiveSignalRow } from "@/src/lib/mapLiveSignals";
import type { Stock } from "@/src/types/stock";

const SIGNAL_SELECT_ATTEMPTS = [
    `current_price, investor_chatter_score, social_sources, signal_date, ticker, price_change_30d, social_velocity, demand_conviction, breadth, volume_surge, parity_score, alpha_gap_score, has_insider_buy, insider_summary, dark_pool_summary, options_summary, sparkline_data, tickers ( ticker, company, category, materiality_score, market_cap_tier, domain, keywords, subreddits, materiality )`,
    `current_price, investor_chatter_score, signal_date, ticker, price_change_30d, social_velocity, demand_conviction, breadth, volume_surge, parity_score, alpha_gap_score, has_insider_buy, insider_summary, dark_pool_summary, options_summary, sparkline_data, tickers ( ticker, company, category, materiality_score, market_cap_tier, domain, keywords, subreddits, materiality )`,
    `current_price, signal_date, ticker, price_change_30d, social_velocity, demand_conviction, breadth, volume_surge, parity_score, alpha_gap_score, has_insider_buy, insider_summary, dark_pool_summary, options_summary, sparkline_data, tickers ( ticker, company, category, materiality_score, keywords, subreddits, materiality )`,
    `signal_date, ticker, price_change_30d, social_velocity, demand_conviction, breadth, volume_surge, parity_score, alpha_gap_score, has_insider_buy, insider_summary, dark_pool_summary, options_summary, sparkline_data, tickers ( ticker, company, category, materiality_score, keywords, subreddits, materiality )`,
];

function createServerAnonClient() {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !key) return null;
    return createClient(url, key, {
        auth: { persistSession: false, autoRefreshToken: false },
    });
}

/**
 * Load the newest live daily_signals + receipts row for one ticker.
 * Used by /check/[ticker] so detail pages never fall back to mock profiles.
 */
export async function fetchLiveTickerStock(ticker: string): Promise<Stock | null> {
    const upper = ticker.trim().toUpperCase();
    if (!upper) return null;

    const client = createServerAnonClient();
    if (!client) return null;

    let signal: LiveSignalRow | null = null;
    let lastError: { message?: string } | null = null;

    for (const select of SIGNAL_SELECT_ATTEMPTS) {
        const result = await client
            .from("daily_signals")
            .select(select)
            .eq("ticker", upper)
            .order("signal_date", { ascending: false })
            .limit(1)
            .maybeSingle();

        if (!result.error) {
            signal = (result.data as unknown as LiveSignalRow | null) ?? null;
            break;
        }

        lastError = result.error;
        const message = result.error.message?.toLowerCase() ?? "";
        const missingOptional =
            message.includes("current_price") ||
            message.includes("investor_chatter_score") ||
            message.includes("social_sources") ||
            message.includes("market_cap_tier") ||
            message.includes("domain");
        if (!missingOptional) {
            console.error("fetchLiveTickerStock signal error", upper, result.error);
            return null;
        }
    }

    if (!signal) {
        if (lastError) console.error("fetchLiveTickerStock exhausted selects", upper, lastError);
        return null;
    }

    // Prefer joined tickers metadata; otherwise hydrate from tickers table.
    if (!signal.tickers) {
        const tickerResult = await client
            .from("tickers")
            .select("ticker, company, category, materiality_score, market_cap_tier, domain, keywords, subreddits, materiality")
            .eq("ticker", upper)
            .maybeSingle();
        if (tickerResult.data) {
            signal = { ...signal, tickers: tickerResult.data };
        } else {
            signal = {
                ...signal,
                tickers: {
                    ticker: upper,
                    company: upper,
                    category: "",
                    materiality_score: 50,
                },
            };
        }
    }

    const { data: receipts, error: receiptsError } = await client
        .from("receipts")
        .select("ticker, signal_date, signal_type, source, quote_text, url")
        .eq("ticker", upper)
        .eq("signal_date", signal.signal_date)
        .limit(50);

    if (receiptsError) {
        console.error("fetchLiveTickerStock receipts error", upper, receiptsError);
    }

    // Normalize sparkline_data if PostgREST returned a JSON string.
    if (typeof signal.sparkline_data === "string") {
        try {
            signal = {
                ...signal,
                sparkline_data: JSON.parse(signal.sparkline_data) as LiveSignalRow["sparkline_data"],
            };
        } catch {
            signal = { ...signal, sparkline_data: null };
        }
    }

    return mapLiveSignalToStock(signal, (receipts ?? []) as LiveReceiptRow[]);
}
