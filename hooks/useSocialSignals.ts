"use client";

import { useEffect, useMemo, useState } from "react";
import { stocksByTicker } from "@/src/data";
import { mapLiveSignalToStock, mergeLiveWithMock, type LiveReceiptRow, type LiveSignalRow } from "@/src/lib/mapLiveSignals";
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

async function fetchLatestSignalDate(client: NonNullable<ReturnType<typeof createBrowserSupabaseClient>>) {
    const { data, error } = await client
        .from("daily_signals")
        .select("signal_date")
        .order("signal_date", { ascending: false })
        .limit(1)
        .maybeSingle();

    if (error) throw error;
    return (data?.signal_date as string | undefined) ?? null;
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

async function fetchSignalsForDate(
    client: NonNullable<ReturnType<typeof createBrowserSupabaseClient>>,
    signalDate: string,
) {
    // Prefer optional columns when present; fall back if schema hasn't been upgraded yet.
    // investor_chatter_score + social_sources also live in sparkline_data as durable fallbacks.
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
        const result = await client.from("daily_signals").select(select).eq("signal_date", signalDate);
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

async function fetchReceiptsForDate(
    client: NonNullable<ReturnType<typeof createBrowserSupabaseClient>>,
    signalDate: string,
) {
    const { data, error } = await client
        .from("receipts")
        .select("ticker, signal_date, signal_type, source, quote_text, url")
        .eq("signal_date", signalDate);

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
                const latestDate = await fetchLatestSignalDate(client);
                if (!latestDate) {
                    if (!cancelled) {
                        setLiveStocks([]);
                        setSignalDate(null);
                    }
                    return;
                }

                const [signals, receipts] = await Promise.all([
                    fetchSignalsForDate(client, latestDate),
                    fetchReceiptsForDate(client, latestDate),
                ]);

                const receiptsByTicker = new Map<string, LiveReceiptRow[]>();
                for (const receipt of receipts) {
                    const list = receiptsByTicker.get(receipt.ticker) ?? [];
                    list.push(receipt);
                    receiptsByTicker.set(receipt.ticker, list);
                }

                const mapped = signals
                    .map((signal) => mapLiveSignalToStock(signal, receiptsByTicker.get(signal.ticker) ?? []))
                    .filter((stock): stock is Stock => stock !== null);

                if (!cancelled) {
                    setLiveStocks(mapped);
                    setSignalDate(latestDate);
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
