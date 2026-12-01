import { DEMAND_SIGNAL_CATALOG } from "@/src/data/demand-signals";
import { getProfileForTicker } from "@/src/data/profiles";
import type {
    ConsumerSectorId,
    MarketCapTier,
    SocialReceipt,
    SocialSources,
    Stock,
} from "@/src/types/stock";

export interface LiveTickerRow {
    ticker: string;
    company: string;
    category: string;
    materiality_score: number;
    market_cap_tier?: string | null;
    domain?: string | null;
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
    investor_chatter_score?: number | null;
    social_sources?: SocialSources | null;
    breadth: number;
    volume_surge: number;
    parity_score: number;
    alpha_gap_score: number;
    has_insider_buy: boolean | null;
    insider_summary: string | null;
    dark_pool_summary?: string | null;
    options_summary?: string | null;
    sparkline_data?: {
        price?: number[];
        social_velocity?: number[];
        current_price?: number;
        investor_chatter_score?: number;
        social_video_score?: number;
        social_sources?: SocialSources;
        updated_at?: string;
    } | null;
    tickers?: LiveTickerRow | LiveTickerRow[] | null;
}

function resolveSparklineData(
    spark: LiveSignalRow["sparkline_data"] | string | null | undefined,
): LiveSignalRow["sparkline_data"] | null {
    if (!spark) return null;
    if (typeof spark === "string") {
        try {
            return JSON.parse(spark) as LiveSignalRow["sparkline_data"];
        } catch {
            return null;
        }
    }
    return spark;
}

function resolveCurrentPrice(signal: LiveSignalRow): number | undefined {
    const fromColumn = Number(signal.current_price);
    if (Number.isFinite(fromColumn) && fromColumn > 0) return fromColumn;
    const spark = resolveSparklineData(signal.sparkline_data);
    const fromSpark = Number(spark?.current_price);
    if (Number.isFinite(fromSpark) && fromSpark > 0) return fromSpark;
    return undefined;
}

function resolveInvestorChatter(signal: LiveSignalRow): number {
    const fromColumn = Number(signal.investor_chatter_score);
    if (Number.isFinite(fromColumn)) return clampScore(fromColumn);
    const spark = resolveSparklineData(signal.sparkline_data);
    const fromSpark = Number(spark?.investor_chatter_score);
    if (Number.isFinite(fromSpark)) return clampScore(fromSpark);
    return 0;
}

function asCount(value: unknown): number {
    const n = Number(value);
    return Number.isFinite(n) && n > 0 ? Math.round(n) : 0;
}

function parseSocialSources(raw: unknown): SocialSources | null {
    if (!raw) return null;
    let value = raw;
    if (typeof value === "string") {
        try {
            value = JSON.parse(value);
        } catch {
            return null;
        }
    }
    if (typeof value !== "object") return null;
    const obj = value as Record<string, unknown>;
    return {
        reddit: asCount(obj.reddit),
        tiktok: asCount(obj.tiktok),
        instagram: asCount(obj.instagram),
        facebook: asCount(obj.facebook),
        investor_subs: asCount(obj.investor_subs),
        investor_upvotes: asCount(obj.investor_upvotes),
        trends: asCount(obj.trends),
    };
}

function resolveSocialSources(signal: LiveSignalRow): SocialSources {
    const spark = resolveSparklineData(signal.sparkline_data);
    return (
        parseSocialSources(signal.social_sources) ??
        parseSocialSources(spark?.social_sources) ?? {
            reddit: 0,
            tiktok: 0,
            instagram: 0,
            facebook: 0,
            investor_subs: 0,
            investor_upvotes: 0,
            trends: 0,
        }
    );
}

/** Backfill platform counts from live receipt sources when social_sources is empty. */
function enrichSocialSourcesFromReceipts(
    sources: SocialSources,
    receipts: LiveReceiptRow[],
): SocialSources {
    const hasAny =
        sources.reddit + sources.tiktok + sources.instagram + sources.facebook + (sources.trends ?? 0) >
        0;
    if (hasAny || receipts.length === 0) return sources;

    const next: SocialSources = { ...sources };
    for (const receipt of receipts) {
        if (/investor\s*buzz/i.test(receipt.signal_type || "")) continue;
        const source = (receipt.source || "").trim().toLowerCase();
        if (source === "reddit" || source.startsWith("r/")) next.reddit += 1;
        else if (source.includes("tiktok")) next.tiktok += 1;
        else if (source.includes("instagram")) next.instagram += 1;
        else if (source.includes("facebook")) next.facebook += 1;
        else if (source.includes("google") || source.includes("trends")) {
            next.trends = (next.trends ?? 0) + 1;
        }
    }
    return next;
}

function resolveMarketCapTier(raw: string | null | undefined): MarketCapTier {
    if (raw === "Penny / Micro-Cap") return "Penny / Micro-Cap";
    if (raw === "Small-Cap") return "Small-Cap";
    if (raw === "Large-Cap") return "Large-Cap";
    if (raw === "Mid-Cap" || raw === "Mid/Large-Cap") return "Mid-Cap";
    return "Mid-Cap";
}

function resolveUpdatedAt(signal: LiveSignalRow): string | undefined {
    const spark = resolveSparklineData(signal.sparkline_data);
    const fromSpark = spark?.updated_at;
    if (typeof fromSpark === "string" && fromSpark.trim()) return fromSpark.trim();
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
    Space: "ai-space",
    AI: "ai-space",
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
    const joined = Array.isArray(raw) ? raw[0] ?? null : raw;
    if (joined?.ticker) return joined;
    // Join can be missing under RLS / schema cache — still map the live row.
    const ticker = String(signal.ticker || "").trim().toUpperCase();
    if (!ticker) return null;
    return {
        ticker,
        company: ticker,
        category: "",
        materiality_score: 50,
    };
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
    const investorChatterScore = resolveInvestorChatter(signal);
    const materiality = clampScore(Number(tickerMeta.materiality_score) || mock?.parityScore || 50);
    const hasInsiderBuy = Boolean(signal.has_insider_buy);

    const socialReceipts: SocialReceipt[] = receipts.map((receipt) => ({
        signal: receipt.signal_type || "Social Signal",
        source: (receipt.source || "Reddit").trim() || "Reddit",
        // Preserve empty strings so the card can show a clean fallback under the source.
        quote: String(receipt.quote_text ?? "").trim(),
        url: receipt.url || undefined,
    }));
    const socialSources = enrichSocialSourcesFromReceipts(
        resolveSocialSources(signal),
        receipts,
    );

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

    const keywords = Array.isArray(tickerMeta.keywords)
        ? tickerMeta.keywords.map((k) => String(k).trim()).filter(Boolean)
        : mock?.keywords;

    return {
        ticker: tickerMeta.ticker,
        name: tickerMeta.company || mock?.name || tickerMeta.ticker,
        sectorId,
        marketCapTier: resolveMarketCapTier(tickerMeta.market_cap_tier),
        domain: tickerMeta.domain?.trim() || undefined,
        parityScore,
        alphaGapScore,
        priceChange30d: Number(signal.price_change_30d) || 0,
        currentPrice: resolveCurrentPrice(signal),
        investorChatterScore,
        socialSources,
        keywords,
        demandSignals,
        // Live path: only real fetched receipts — never invent placeholder proof copy.
        socialReceipts,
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
        updatedAt: resolveUpdatedAt(signal),
        signalDate: signal.signal_date,
        isLive: true,
    };
}

/** Overlay live stocks onto mock universe; live wins on ticker collisions. */
export function mergeLiveWithMock(liveStocks: Stock[], mockStocks: Stock[]): Stock[] {
    if (liveStocks.length === 0) return mockStocks;

    const byTicker = new Map<string, Stock>();
    for (const stock of mockStocks) {
        // Never show hardcoded profile quotes once a live feed is available.
        byTicker.set(stock.ticker, {
            ...stock,
            socialReceipts: [],
            socialSources: {
                reddit: 0,
                tiktok: 0,
                instagram: 0,
                facebook: 0,
                investor_subs: 0,
                investor_upvotes: 0,
                trends: 0,
            },
            isLive: false,
        });
    }
    for (const stock of liveStocks) byTicker.set(stock.ticker, stock);
    return Array.from(byTicker.values());
}
