export type ConsumerSectorId =
    | "beauty-skincare"
    | "apparel-footwear"
    | "restaurants-beverage"
    | "gaming-media"
    | "consumer-tech"
    | "home-retail";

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
    institutional?: InstitutionalSignals;
    sparklineData?: { price?: number[]; social_velocity?: number[]; current_price?: number } | null;
    signalDate?: string;
    isLive?: boolean;
}

export type StockMetricKey = keyof StockSignals;
