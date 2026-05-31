export interface StockSignals {
    breadth: number;
    momentum: number;
    confirmation: number;
    valuation: number;
    sentiment: number;
    volumeSurge: number;
    /** Relative market-cap tier used for bubble sizing in platform strategies. */
    marketCapEquivalent: number;
}

export interface StockProfile {
    ticker: string;
    name: string;
    drivers: string[];
    risks: string[];
    relatedStocks: string[];
}

export interface Stock extends StockSignals, StockProfile {}

export type StockMetricKey = keyof StockSignals;
