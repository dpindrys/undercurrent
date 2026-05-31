import type { Stock, StockMetricKey } from "@/src/types/stock";

export const METRIC_LABELS: Record<StockMetricKey, string> = {
    breadth: "Breadth (Cross-Sector)",
    momentum: "Narrative Momentum",
    confirmation: "Confirmation",
    valuation: "Valuation",
    sentiment: "Sentiment",
    volumeSurge: "Volume Surge",
    marketCapEquivalent: "Market Cap Equivalent",
};

export const METRIC_SHORT_LABELS: Record<StockMetricKey, string> = {
    breadth: "Breadth",
    momentum: "Narrative Momentum",
    confirmation: "Confirmation",
    valuation: "Valuation",
    sentiment: "Sentiment",
    volumeSurge: "Volume Surge",
    marketCapEquivalent: "Market Cap",
};

export const METRIC_DESCRIPTIONS: Record<StockMetricKey, string> = {
    breadth: "Number and diversity of independent forces supporting a company",
    momentum: "Acceleration in news, analyst activity, search interest, and investor discussion",
    confirmation: "Evidence that market participants are validating the investment thesis",
    valuation: "Relative pricing versus peers and historical norms",
    sentiment: "Aggregate investor and analyst sentiment signals",
    volumeSurge: "Relative increase in trading volume versus historical norms",
    marketCapEquivalent: "Relative scale of market participation and institutional ownership depth",
};

export function getStockMetric(stock: Stock, key: StockMetricKey): number {
    return stock[key];
}

export function computeUndercurrentScore(stock: Stock): number {
    const values = [stock.breadth, stock.momentum, stock.confirmation, stock.sentiment, stock.volumeSurge];
    return Math.round(values.reduce((sum, value) => sum + value, 0) / values.length);
}

export function getScoreLabel(score: number): string {
    if (score >= 85) return "Very Strong";
    if (score >= 70) return "Strong";
    if (score >= 55) return "Moderate";
    return "Weak";
}

export function getBubbleSentiment(stock: Stock): "positive" | "neutral" | "negative" {
    const composite = (stock.momentum + stock.sentiment + stock.confirmation) / 3;
    if (composite >= 70) return "positive";
    if (composite >= 45) return "neutral";
    return "negative";
}

export const BUBBLE_COLORS = {
    positive: "#17B26A",
    neutral: "#98A2B3",
    negative: "#F04438",
} as const;
