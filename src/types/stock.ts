export type ConsumerSectorId =
    | "beauty-skincare"
    | "apparel-footwear"
    | "restaurants-beverage"
    | "gaming-media"
    | "consumer-tech"
    | "home-retail"
    | "ai-space";

export type MarketCapTier = "Penny / Micro-Cap" | "Small-Cap" | "Mid-Cap" | "Large-Cap";

export type PlatformFilterId = "Reddit" | "TikTok" | "Instagram" | "Google Search";

export const MARKET_CAP_TIERS: MarketCapTier[] = [
    "Penny / Micro-Cap",
    "Small-Cap",
    "Mid-Cap",
    "Large-Cap",
];

export const PLATFORM_FILTERS: PlatformFilterId[] = [
    "Reddit",
    "TikTok",
    "Instagram",
    "Google Search",
];

export interface StockSignals {
    /** 30-day price run-up (0 = flat/unpriced, 100 = fully surged). */
    priceRunUp: number;
    /** Acceleration in Reddit mentions and Google Trends interest. */
    socialVelocity: number;
    /** Share of mentions referencing sell-outs, restocks, or dupes. */
    scarcityIntent: number;
    /** How strongly the viral product impacts top-line revenue. */
    revenueMateriality: number;
    /** Relative increase in volume and Form 4 insider buying. */
    volumeInsiderSurge: number;
    /** Coverage volume across financial media and analyst notes. */
    mainstreamNewsHits: number;
    /** Cross-platform spread of consumer chatter. */
    breadth: number;
    /** Relative increase in trading volume vs historical norms. */
    volumeSurge: number;
}

/** Sector-specific Buying Interest signal labels shown as pills. */
export type DemandSignalTag = string;

export interface SocialReceipt {
    /** Short label for the behavioral trigger, e.g. "Sell-Out Signal". */
    signal: string;
    /** Verifiable source, e.g. "r/MakeupAddiction", "Google Trends". */
    source: string;
    /** Consumer quote / mention evidence. */
    quote: string;
    /** Optional source URL (live Reddit receipt links). */
    url?: string;
}

/** True for finance-subreddit / meta-chatter receipts (never Real Consumer Proof). */
export function isInvestorBuzzReceipt(receipt: Pick<SocialReceipt, "signal" | "source">): boolean {
    if (/investor\s*buzz/i.test(receipt.signal)) return true;
    return /^r\/(wallstreetbets|stocks|valueinvesting|investing)$/i.test(receipt.source.trim());
}

/** Multi-platform hit counts from the daily pipeline. */
export interface SocialSources {
    reddit: number;
    tiktok: number;
    instagram: number;
    facebook: number;
    investor_subs: number;
    /** Sum of finance-sub upvotes over the 14d investor window. */
    investor_upvotes?: number;
    trends?: number;
}

export type InvestorChatterLevel = "quiet" | "early-dd" | "crowded";

/** Crowding only counts when finance-sub volume is high AND price already ran. */
export const INVESTOR_CROWD_POSTS = 12;
export const INVESTOR_CROWD_UPVOTES = 1500;
export const INVESTOR_CROWD_PRICE_PCT = 8;

export function isCrowdedInvestorWave(opts: {
    posts: number;
    upvotes: number;
    /** Signed 30d return as a percent (e.g. 8.5 for +8.5%). */
    priceChange30dPct: number;
}): boolean {
    const volumeCrowd =
        opts.posts > INVESTOR_CROWD_POSTS || opts.upvotes > INVESTOR_CROWD_UPVOTES;
    return volumeCrowd && opts.priceChange30dPct > INVESTOR_CROWD_PRICE_PCT;
}

export function investorChatterLevelFromActivity(opts: {
    posts: number;
    upvotes?: number;
    /** Signed 30d return as a percent. */
    priceChange30dPct: number;
}): InvestorChatterLevel {
    const upvotes = opts.upvotes ?? 0;
    if (
        isCrowdedInvestorWave({
            posts: opts.posts,
            upvotes,
            priceChange30dPct: opts.priceChange30dPct,
        })
    ) {
        return "crowded";
    }
    if (opts.posts >= 1) return "early-dd";
    return "quiet";
}

/** @deprecated Prefer investorChatterLevelFromActivity with post/upvote counts. */
export function investorChatterLevel(score: number | undefined | null): InvestorChatterLevel {
    const value = typeof score === "number" && Number.isFinite(score) ? score : 0;
    if (value >= 45) return "crowded";
    if (value >= 1) return "early-dd";
    return "quiet";
}

export function investorChatterLabel(level: InvestorChatterLevel): string {
    switch (level) {
        case "crowded":
            return "Crowded on WSB";
        case "early-dd":
            return "Early DD Spotted";
        default:
            return "Quiet";
    }
}

export interface InstitutionalSignals {
    hasInsiderBuy: boolean;
    insiderSummary: string | null;
    darkPoolSummary?: string | null;
    optionsSummary?: string | null;
}

export interface StockProfile {
    ticker: string;
    name: string;
    sectorId: ConsumerSectorId;
    /** 0 = brand-new consumer spark, 100 = full Wall Street parity. */
    parityScore: number;
    /** Market-cap bucket from tickers.market_cap_tier. */
    marketCapTier?: MarketCapTier;
    /** Brand domain for logos (tickers.domain). */
    domain?: string;
    /** Product / brand search keywords from the tickers table (e.g. hoka → DECK). */
    keywords?: string[];
    /** 2–3 sector-specific Buying Interest manifestations for this name. */
    demandSignals: DemandSignalTag[];
    socialReceipts: SocialReceipt[];
    parityRisks: string[];
    relatedStocks: string[];
}

export interface Stock extends StockSignals, StockProfile {
    /** Live pipeline alpha gap when present; otherwise computed client-side. */
    alphaGapScore?: number;
    /** Raw signed 30-day price change from daily_signals. */
    priceChange30d?: number;
    /** Latest closing share price from daily_signals / sparkline metadata. */
    currentPrice?: number;
    /**
     * 0–100 finance-subreddit crowding (WSB / r/stocks / ValueInvesting / investing).
     * High values push pricedInPct toward Catching On / Priced In.
     */
    investorChatterScore?: number;
    socialSources?: SocialSources;
    institutional?: InstitutionalSignals;
    sparklineData?: {
        price?: number[];
        social_velocity?: number[];
        current_price?: number;
        investor_chatter_score?: number;
        social_video_score?: number;
        social_sources?: SocialSources;
        updated_at?: string;
    } | null;
    /** ISO timestamp from the latest intraday / full pipeline write. */
    updatedAt?: string;
    signalDate?: string;
    isLive?: boolean;
}

export type StockMetricKey = keyof StockSignals;
