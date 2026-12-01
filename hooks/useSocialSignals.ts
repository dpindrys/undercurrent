"use client";

import { useEffect, useMemo, useState } from "react";
import { stocksByTicker } from "@/src/data";
import {
    mapLiveSignalToStock,
    mergeLiveWithMock,
    type LiveReceiptRow,
    type LiveSignalRow,
    type LiveTickerRow,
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

/** Postgrest errors are plain objects — surface `.message` explicitly. */
function supabaseErrorMessage(err: unknown, fallback = "Failed to load live signals"): string {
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

/** Keep the newest row per ticker (assumes rows are ordered signal_date DESC). */
function latestSignalPerTicker(rows: LiveSignalRow[]): LiveSignalRow[] {
    const latest = new Map<string, LiveSignalRow>();
    for (const row of rows) {
        const ticker = String(row.ticker || "").toUpperCase();
        if (!ticker || latest.has(ticker)) continue;
        latest.set(ticker, normalizeSparkline(row));
    }
    return Array.from(latest.values());
}

async function fetchSignalsSince(
    client: NonNullable<ReturnType<typeof createBrowserSupabaseClient>>,
    sinceDate: string,
): Promise<LiveSignalRow[]> {
    // Schema-safe: never list optional columns that may not exist yet.
    // Optional fields (current_price, social_sources, investor_chatter_score) live in sparkline_data.
    const { data, error } = await client
        .from("daily_signals")
        .select("*")
        .gte("signal_date", sinceDate)
        .order("signal_date", { ascending: false });

    if (error) {
        console.error("daily_signals select(*) failed", error);
        throw new Error(supabaseErrorMessage(error, "Failed to load daily_signals"));
    }

    return (data ?? []) as unknown as LiveSignalRow[];
}

async function fetchTickersBySymbol(
    client: NonNullable<ReturnType<typeof createBrowserSupabaseClient>>,
): Promise<Map<string, LiveTickerRow>> {
    const { data, error } = await client.from("tickers").select("*");
    if (error) {
        console.error("tickers select(*) failed", error);
        throw new Error(supabaseErrorMessage(error, "Failed to load tickers"));
    }

    const map = new Map<string, LiveTickerRow>();
    for (const row of data ?? []) {
        const ticker = String((row as LiveTickerRow).ticker || "").toUpperCase();
        if (!ticker) continue;
        map.set(ticker, row as LiveTickerRow);
    }
    return map;
}

async function fetchReceiptsForDates(
    client: NonNullable<ReturnType<typeof createBrowserSupabaseClient>>,
    signalDates: string[],
): Promise<LiveReceiptRow[]> {
    if (signalDates.length === 0) return [];
    // PostgREST defaults to max 1000 rows — page so every ticker keeps its receipts.
    const pageSize = 1000;
    const all: LiveReceiptRow[] = [];
    let from = 0;
    for (;;) {
        const { data, error } = await client
            .from("receipts")
            .select("*")
            .in("signal_date", signalDates)
            .order("signal_date", { ascending: false })
            .range(from, from + pageSize - 1);

        if (error) {
            console.error("receipts select(*) failed", error);
            throw new Error(supabaseErrorMessage(error, "Failed to load receipts"));
        }

        const rows = (data ?? []) as LiveReceiptRow[];
        all.push(...rows);
        if (rows.length < pageSize) break;
        from += pageSize;
        // Safety cap (~10k receipts) so a bad loop can't hang the homepage.
        if (from >= 10_000) break;
    }
    return all;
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
                    setError("Supabase is not configured (missing NEXT_PUBLIC_SUPABASE_URL / ANON_KEY)");
                    setIsLoading(false);
                }
                return;
            }

            try {
                const since = lookbackDateISO(SIGNAL_LOOKBACK_DAYS);
                const [recentSignals, tickersMap] = await Promise.all([
                    fetchSignalsSince(client, since),
                    fetchTickersBySymbol(client),
                ]);
                const signals = latestSignalPerTicker(recentSignals).map((signal) => {
                    const meta = tickersMap.get(String(signal.ticker || "").toUpperCase());
                    return meta ? { ...signal, tickers: meta } : signal;
                });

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
                const message = supabaseErrorMessage(err);
                console.error("useSocialSignals load failed", message, err);
                if (!cancelled) {
                    setError(message);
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
