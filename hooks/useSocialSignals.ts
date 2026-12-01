"use client";

import { useEffect, useMemo, useState } from "react";
import { stocksByTicker } from "@/src/data";
import {
    mapLiveSignalToStock,
    mergeLiveWithMock,
    type LiveReceiptRow,
    type LiveSignalRow,
} from "@/src/lib/mapLiveSignals";
import type { SectorFilterId } from "@/src/types/sector";
import type { Stock } from "@/src/types/stock";
import { createBrowserSupabaseClient } from "@/lib/supabase";

export interface UseSocialSignalsResult {
    stocks: Stock[];
    stocksByTicker: Record<string, Stock>;
    signalDate: string | null;
    /** Latest pipeline write timestamp (ISO), when available. */
    lastUpdatedAt: string | null;
    isLoading: boolean;
    isLive: boolean;
    error: string | null;
    liveTickerCount: number;
}

const MOCK_STOCKS = Object.values(stocksByTicker);
/** Pull recent signal rows so a partial --test refresh never drops older live tickers to mock. */
const SIGNAL_LOOKBACK_DAYS = 21;

function lookbackDateISO(days: number): string {
    const d = new Date();
    d.setUTCDate(d.getUTCDate() - days);
    return d.toISOString().slice(0, 10);
}

const SIGNAL_SELECT_BASE = `
            signal_date,
            ticker,
            price_change_30d,
            social_velocity,
            demand_conviction,
            breadth,
            volume_surge,
            parity_score,
            alpha_gap_score,
            has_insider_buy,
            insider_summary,
            dark_pool_summary,
            options_summary,
            sparkline_data,
            tickers (
              ticker,
              company,
              category,
              materiality_score,
              market_cap_tier,
              domain,
              keywords,
              subreddits,
              materiality
            )
          `;

const SIGNAL_SELECT_BASE_NO_TIER = `
            signal_date,
            ticker,
            price_change_30d,
            social_velocity,
            demand_conviction,
            breadth,
            volume_surge,
            parity_score,
            alpha_gap_score,
            has_insider_buy,
            insider_summary,
            dark_pool_summary,
            options_summary,
            sparkline_data,
            tickers (
              ticker,
              company,
              category,
              materiality_score,
              keywords,
              subreddits,
              materiality
            )
          `;

async function fetchSignalsSince(
    client: NonNullable<ReturnType<typeof createBrowserSupabaseClient>>,
    sinceDate: string,
) {
    // Prefer optional columns when present; fall back if schema hasn't been upgraded yet.
    const selectAttempts = [
        `current_price, investor_chatter_score, social_sources, ${SIGNAL_SELECT_BASE}`,
        `current_price, investor_chatter_score, ${SIGNAL_SELECT_BASE}`,
        `current_price, ${SIGNAL_SELECT_BASE}`,
        SIGNAL_SELECT_BASE,
        `current_price, investor_chatter_score, social_sources, ${SIGNAL_SELECT_BASE_NO_TIER}`,
        `current_price, ${SIGNAL_SELECT_BASE_NO_TIER}`,
        SIGNAL_SELECT_BASE_NO_TIER,
    ];

    let lastError: { message?: string } | null = null;
    for (const select of selectAttempts) {
        const result = await client
            .from("daily_signals")
            .select(select)
            .gte("signal_date", sinceDate)
            .order("signal_date", { ascending: false });
        if (!result.error) {
            return (result.data ?? []) as unknown as LiveSignalRow[];
        }
        lastError = result.error;
        const message = result.error.message?.toLowerCase() ?? "";
        const missingOptional =
            message.includes("current_price") ||
            message.includes("investor_chatter_score") ||
            message.includes("social_sources") ||
            message.includes("market_cap_tier") ||
            message.includes("domain");
        if (!missingOptional) throw result.error;
    }

    throw lastError ?? new Error("Failed to load daily_signals");
}

/** Keep the newest row per ticker (assumes rows are ordered signal_date DESC). */
function latestSignalPerTicker(rows: LiveSignalRow[]): LiveSignalRow[] {
    const latest = new Map<string, LiveSignalRow>();
    for (const row of rows) {
        const ticker = String(row.ticker || "").toUpperCase();
        if (!ticker || latest.has(ticker)) continue;
        latest.set(ticker, row);
    }
    return Array.from(latest.values());
}

async function fetchReceiptsForDates(
    client: NonNullable<ReturnType<typeof createBrowserSupabaseClient>>,
    signalDates: string[],
) {
    if (signalDates.length === 0) return [] as LiveReceiptRow[];
    const { data, error } = await client
        .from("receipts")
        .select("ticker, signal_date, signal_type, source, quote_text, url")
        .in("signal_date", signalDates);

    if (error) throw error;
    return (data ?? []) as LiveReceiptRow[];
}

export function useSocialSignals(sectorId: SectorFilterId = "all"): UseSocialSignalsResult {
    const [liveStocks, setLiveStocks] = useState<Stock[]>([]);
    const [signalDate, setSignalDate] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let cancelled = false;

        async function load() {
            setIsLoading(true);
            setError(null);

            const client = createBrowserSupabaseClient();
            if (!client) {
                if (!cancelled) {
                    setLiveStocks([]);
                    setSignalDate(null);
                    setIsLoading(false);
                }
                return;
            }

            try {
                const since = lookbackDateISO(SIGNAL_LOOKBACK_DAYS);
                const recentSignals = await fetchSignalsSince(client, since);
                const signals = latestSignalPerTicker(recentSignals);

                if (signals.length === 0) {
                    if (!cancelled) {
                        setLiveStocks([]);
                        setSignalDate(null);
                    }
                    return;
                }

                const dates = [...new Set(signals.map((s) => s.signal_date).filter(Boolean))];
                const receipts = await fetchReceiptsForDates(client, dates);

                const receiptsByTickerDate = new Map<string, LiveReceiptRow[]>();
                for (const receipt of receipts) {
                    const key = `${String(receipt.ticker).toUpperCase()}|${receipt.signal_date}`;
                    const list = receiptsByTickerDate.get(key) ?? [];
                    list.push(receipt);
                    receiptsByTickerDate.set(key, list);
                }

                const mapped = signals
                    .map((signal) => {
                        const key = `${String(signal.ticker).toUpperCase()}|${signal.signal_date}`;
                        return mapLiveSignalToStock(signal, receiptsByTickerDate.get(key) ?? []);
                    })
                    .filter((stock): stock is Stock => stock !== null);

                const newestDate = signals.reduce(
                    (max, row) => (row.signal_date > max ? row.signal_date : max),
                    signals[0]?.signal_date ?? "",
                );

                if (!cancelled) {
                    setLiveStocks(mapped);
                    setSignalDate(newestDate || null);
                }
            } catch (err) {
                if (!cancelled) {
                    setError(err instanceof Error ? err.message : "Failed to load live signals");
                    setLiveStocks([]);
                    setSignalDate(null);
                }
            } finally {
                if (!cancelled) setIsLoading(false);
            }
        }

        void load();
        return () => {
            cancelled = true;
        };
    }, []);

    const stocks = useMemo(() => {
        const merged = mergeLiveWithMock(liveStocks, MOCK_STOCKS);
        if (sectorId === "all") return merged;
        return merged.filter((stock) => stock.sectorId === sectorId);
    }, [liveStocks, sectorId]);

    const byTicker = useMemo(
        () => Object.fromEntries(stocks.map((stock) => [stock.ticker, stock])),
        [stocks],
    );

    const lastUpdatedAt = useMemo(() => {
        let latest: string | null = null;
        for (const stock of liveStocks) {
            const stamp = stock.updatedAt ?? stock.sparklineData?.updated_at;
            if (!stamp) continue;
            if (!latest || stamp > latest) latest = stamp;
        }
        return latest;
    }, [liveStocks]);

    return {
        stocks,
        stocksByTicker: byTicker,
        signalDate,
        lastUpdatedAt,
        isLoading,
        isLive: liveStocks.length > 0,
        error,
        liveTickerCount: liveStocks.length,
    };
}
