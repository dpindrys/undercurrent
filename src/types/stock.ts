export interface Stock {
    ticker: string;
    name: string;

    breadth: number;
    momentum: number;
    confirmation: number;
    valuation: number;
    sentiment: number;
    volumeSurge: number;

    drivers: string[];
    risks: string[];
    relatedStocks: string[];
}

export type StockMetricKey = keyof Pick<
    Stock,
    "breadth" | "momentum" | "confirmation" | "valuation" | "sentiment" | "volumeSurge"
>;
