import { createClient } from "@supabase/supabase-js";
import {
    mapLiveSignalToStock,
    type LiveReceiptRow,
    type LiveSignalRow,
    type LiveTickerRow,
} from "@/src/lib/mapLiveSignals";
import type { Stock } from "@/src/types/stock";

function createServerAnonClient() {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !key) return null;
    return createClient(url, key, {
        auth: { persistSession: false, autoRefreshToken: false },
    });
}

function supabaseErrorMessage(err: unknown, fallback: string): string {
    if (err && typeof err === "object" && "message" in err) {
        const message = (err as { message?: unknown }).message;
        if (typeof message === "string" && message.trim()) return message;
    }
    if (err instanceof Error && err.message.trim()) return err.message;
    return fallback;
}

function normalizeSparkline(signal: LiveSignalRow): LiveSignalRow {
    if (typeof signal.sparkline_data !== "string") return signal;
    try {
        return {
            ...signal,
            sparkline_data: JSON.parse(signal.sparkline_data) as LiveSignalRow["sparkline_data"],
        };
    } catch {
        return { ...signal, sparkline_data: null };
    }
}

/**
 * Load the newest live daily_signals + receipts row for one ticker.
 * Schema-safe: uses select('*') and reads optional price/social fields from sparkline_data.
 */
export async function fetchLiveTickerStock(ticker: string): Promise<Stock | null> {
    const upper = ticker.trim().toUpperCase();
    if (!upper) return null;

    const client = createServerAnonClient();
    if (!client) {
        console.error("fetchLiveTickerStock: Supabase env vars missing");
        return null;
    }

    const signalResult = await client
        .from("daily_signals")
        .select("*")
        .eq("ticker", upper)
        .order("signal_date", { ascending: false })
        .limit(1)
        .maybeSingle();

    if (signalResult.error) {
        console.error(
            "fetchLiveTickerStock daily_signals error",
            upper,
            supabaseErrorMessage(signalResult.error, "daily_signals query failed"),
            signalResult.error,
        );
        return null;
    }

    if (!signalResult.data) return null;

    let signal = normalizeSparkline(signalResult.data as unknown as LiveSignalRow);

    const tickerResult = await client.from("tickers").select("*").eq("ticker", upper).maybeSingle();
    if (tickerResult.error) {
        console.error(
            "fetchLiveTickerStock tickers error",
            upper,
            supabaseErrorMessage(tickerResult.error, "tickers query failed"),
            tickerResult.error,
        );
    }
    if (tickerResult.data) {
        signal = { ...signal, tickers: tickerResult.data as LiveTickerRow };
    } else if (!signal.tickers) {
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

    // Prefer exact signal_date match; if empty (race / wipe), fall back to newest ticker receipts.
    let receiptsResult = await client
        .from("receipts")
        .select("*")
        .eq("ticker", upper)
        .eq("signal_date", signal.signal_date)
        .order("id", { ascending: false })
        .limit(50);

    if (receiptsResult.error) {
        console.error(
            "fetchLiveTickerStock receipts error",
            upper,
            supabaseErrorMessage(receiptsResult.error, "receipts query failed"),
            receiptsResult.error,
        );
    }

    let receipts = (receiptsResult.data ?? []) as LiveReceiptRow[];
    if (receipts.length === 0) {
        const fallback = await client
            .from("receipts")
            .select("*")
            .eq("ticker", upper)
            .order("signal_date", { ascending: false })
            .limit(50);
        if (fallback.error) {
            console.error(
                "fetchLiveTickerStock receipts fallback error",
                upper,
                supabaseErrorMessage(fallback.error, "receipts fallback failed"),
                fallback.error,
            );
        } else {
            receipts = (fallback.data ?? []) as LiveReceiptRow[];
        }
    }

    return mapLiveSignalToStock(signal, receipts);
}
