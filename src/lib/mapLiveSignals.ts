import { DEMAND_SIGNAL_CATALOG } from "@/src/data/demand-signals";
import { getProfileForTicker } from "@/src/data/profiles";
import type { ConsumerSectorId, SocialReceipt, Stock } from "@/src/types/stock";

export interface LiveTickerRow {
    ticker: string;
    company: string;
    category: string;
    materiality_score: number;
    keywords?: string[] | null;
    subreddits?: string[] | null;
    materiality?: string | null;
}

export interface LiveSignalRow {
    signal_date: string;
    ticker: string;
    price_change_30d: number;
    current_price?: number | null;
    social_velocity: number;
    demand_conviction: number;
    breadth: number;
    volume_surge: number;
    parity_score: number;
    alpha_gap_score: number;
    has_insider_buy: boolean | null;
    insider_summary: string | null;
    dark_pool_summary?: string | null;
    options_summary?: string | null;
    sparkline_data?: { price?: number[]; social_velocity?: number[]; current_price?: number } | null;
    tickers?: LiveTickerRow | LiveTickerRow[] | null;
}

function resolveCurrentPrice(signal: LiveSignalRow): number | undefined {
    const fromColumn = Number(signal.current_price);
    if (Number.isFinite(fromColumn) && fromColumn > 0) return fromColumn;
    const fromSpark = Number(signal.sparkline_data?.current_price);
    if (Number.isFinite(fromSpark) && fromSpark > 0) return fromSpark;
    return undefined;
}

function sanitizeInsiderSummary(summary: string | null): string | null {
    if (!summary) return null;
    if (/MASSIVE_API_KEY not set/i.test(summary) || /Insider data unavailable/i.test(summary)) {
        return "SEC Form 4 insider feed pending";
    }
    return summary;
}

export interface LiveReceiptRow {
    ticker: string;
    signal_date: string;
    signal_type: string;
    source: string;
    quote_text: string;
    url: string | null;
}

const CATEGORY_TO_SECTOR: Record<string, ConsumerSectorId> = {
    "Beauty & Skincare": "beauty-skincare",
    "Apparel & Footwear": "apparel-footwear",
    "Restaurants & Beverage": "restaurants-beverage",
    "Gaming & Media": "gaming-media",
    "Consumer Tech": "consumer-tech",
    "Home & Retail": "home-retail",
    Space: "consumer-tech",
    AI: "consumer-tech",
};

function clampScore(value: number): number {
    return Math.round(Math.min(100, Math.max(0, value)));
}

/** Map signed 30d return into 0–100 price-run-up (0 flat, 100 fully surged). */
export function priceChangeToRunUp(priceChange30d: number): number {
    return clampScore(Math.abs(priceChange30d) * 200);
}

function resolveTicker(signal: LiveSignalRow): LiveTickerRow | null {
    const raw = signal.tickers;
    if (!raw) return null;
    return Array.isArray(raw) ? raw[0] ?? null : raw;
}

export function mapLiveSignalToStock(signal: LiveSignalRow, receipts: LiveReceiptRow[]): Stock | null {
    const tickerMeta = resolveTicker(signal);
    if (!tickerMeta?.ticker) return null;

    const mock = getProfileForTicker(tickerMeta.ticker);
    const sectorId =
        CATEGORY_TO_SECTOR[tickerMeta.category] ?? mock?.sectorId ?? ("consumer-tech" as ConsumerSectorId);
    const priceRunUp = priceChangeToRunUp(Number(signal.price_change_30d) || 0);
    const socialVelocity = clampScore(Number(signal.social_velocity) || 0);
    const demandConviction = clampScore(Number(signal.demand_conviction) || 0);
    const breadth = clampScore(Number(signal.breadth) || 0);
    const volumeSurge = clampScore(Number(signal.volume_surge) || 0);
    const parityScore = clampScore(Number(signal.parity_score) || 0);
    const alphaGapScore = clampScore(Number(signal.alpha_gap_score) || 0);
    const materiality = clampScore(Number(tickerMeta.materiality_score) || mock?.parityScore || 50);
    const hasInsiderBuy = Boolean(signal.has_insider_buy);

    const socialReceipts: SocialReceipt[] = receipts.map((receipt) => ({
        signal: receipt.signal_type || "Social Signal",
        source: receipt.source || "Reddit",
        quote: receipt.quote_text,
        url: receipt.url || undefined,
    }));

    const demandSignals =
        mock?.demandSignals?.length
            ? mock.demandSignals
            : (DEMAND_SIGNAL_CATALOG[sectorId] ?? []).slice(0, 3);

    const relatedStocks = mock?.relatedStocks ?? [];
    const insiderSummary = sanitizeInsiderSummary(signal.insider_summary);
    const parityRisks =
        mock?.parityRisks ??
        [
            insiderSummary ? `Institutional note: ${insiderSummary}` : "Live institutional coverage still maturing for this name",
            "Buzz can fade faster than fundamentals if virality cools",
        ];

    return {
        ticker: tickerMeta.ticker,
        name: tickerMeta.company || mock?.name || tickerMeta.ticker,
        sectorId,
        parityScore,
        alphaGapScore,
        priceChange30d: Number(signal.price_change_30d) || 0,
        currentPrice: resolveCurrentPrice(signal),
        demandSignals,
        socialReceipts:
            socialReceipts.length > 0
                ? socialReceipts
                : mock?.socialReceipts ?? [],
        parityRisks,
        relatedStocks,
        priceRunUp,
        socialVelocity,
        scarcityIntent: demandConviction,
        revenueMateriality: materiality,
        volumeInsiderSurge: hasInsiderBuy ? Math.max(volumeSurge, 70) : clampScore(volumeSurge * 0.65),
        mainstreamNewsHits: parityScore,
        breadth,
        volumeSurge,
        institutional: {
            hasInsiderBuy,
            insiderSummary,
            darkPoolSummary: signal.dark_pool_summary ?? null,
            optionsSummary: signal.options_summary ?? null,
        },
        sparklineData: signal.sparkline_data ?? null,
        signalDate: signal.signal_date,
        isLive: true,
    };
}

/** Overlay live stocks onto mock universe; live wins on ticker collisions. */
export function mergeLiveWithMock(liveStocks: Stock[], mockStocks: Stock[]): Stock[] {
    if (liveStocks.length === 0) return mockStocks;

    const byTicker = new Map<string, Stock>();
    for (const stock of mockStocks) byTicker.set(stock.ticker, stock);
    for (const stock of liveStocks) byTicker.set(stock.ticker, stock);
    return Array.from(byTicker.values());
}
