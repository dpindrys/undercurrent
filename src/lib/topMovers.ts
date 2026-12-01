import { getPriceChangePct } from "@/src/lib/demandStrength";
import { computeAlphaGapScore } from "@/src/lib/metrics";
import {
    classifyQuadrant,
    DEFAULT_DEMAND_THRESHOLD,
    DEFAULT_PRICE_THRESHOLD_PCT,
    getBuyingInterest,
    type QuadrantId,
} from "@/src/lib/quadrants";
import type { Stock } from "@/src/types/stock";

/** Default checked set size for the Decision Matrix. */
export const TOP_OPPORTUNITY_COUNT = 6;

/**
 * Default chart selection: top N by Opportunity Score (alphaGapScore).
 * Prefer stocks with a signed 30d price (plottable); fill from remaining if needed.
 */
export function selectTopByOpportunity(stocks: Stock[], count: number = TOP_OPPORTUNITY_COUNT): Stock[] {
    const ranked = [...stocks].sort((a, b) => {
        const d = computeAlphaGapScore(b) - computeAlphaGapScore(a);
        if (d !== 0) return d;
        return a.ticker.localeCompare(b.ticker);
    });
    const withPrice = ranked.filter((s) => getPriceChangePct(s) != null);
    const pool = withPrice.length >= count ? withPrice : ranked;
    return pool.slice(0, Math.min(count, pool.length));
}

export function filterStocksByTickers(stocks: Stock[], tickers: string[]): Stock[] {
    const set = new Set(tickers.map((t) => t.toUpperCase()));
    return stocks.filter((s) => set.has(s.ticker.toUpperCase()));
}

export function stockQuadrantId(
    stock: Stock,
    demandThreshold: number = DEFAULT_DEMAND_THRESHOLD,
    priceThresholdPct: number = DEFAULT_PRICE_THRESHOLD_PCT,
): QuadrantId | null {
    const pricePct = getPriceChangePct(stock);
    if (pricePct == null) return null;
    return classifyQuadrant(
        getBuyingInterest(stock),
        pricePct,
        demandThreshold,
        priceThresholdPct,
    );
}
