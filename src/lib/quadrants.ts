import { getPriceChangePct } from "@/src/lib/demandStrength";
import type { Stock } from "@/src/types/stock";

/** Default strong Buying Interest horizontal divider (Y score 0–100). */
export const DEFAULT_DEMAND_THRESHOLD = 65;

/** Default vertical divider: +5% 30-day price change. */
export const DEFAULT_PRICE_THRESHOLD_PCT = 5;

export type QuadrantId = "explore-entry" | "ride-momentum" | "wait-signal" | "proceed-caution";

export interface QuadrantMeta {
    id: QuadrantId;
    /** Zone title shown on-chart and in the detail drawer badge. */
    heading: string;
    /** Compact meaning line (on-chart subcopy). */
    meaning: string;
    /** Suggested research action (table Action Zone badge). */
    action: string;
    /** Longer tooltip / drawer body. */
    thesis: string;
    corner: "top-left" | "top-right" | "bottom-left" | "bottom-right";
}

/**
 * Research-signal zones — not buy/sell recommendations.
 * Y dimension is Buying Interest (scarcityIntent / demand_conviction).
 */
export const QUADRANTS: Record<QuadrantId, QuadrantMeta> = {
    "explore-entry": {
        id: "explore-entry",
        heading: "Emerging Opportunity",
        meaning: "Strong buying interest, limited price appreciation",
        action: "Explore an entry",
        thesis: "Buying interest is strong while price appreciation remains limited. Research whether an early entry is warranted.",
        corner: "top-left",
    },
    "ride-momentum": {
        id: "ride-momentum",
        heading: "Established Momentum",
        meaning: "Strong buying interest, significant price appreciation",
        action: "Ride the momentum",
        thesis: "Both buying interest and price appreciation are strong. Assess valuation before holding or adding.",
        corner: "top-right",
    },
    "wait-signal": {
        id: "wait-signal",
        heading: "Limited Signals",
        meaning: "Weak buying interest, limited price appreciation",
        action: "Wait for a signal",
        thesis: "Buying interest and price signals are both limited. Monitor for emerging consumer evidence before acting.",
        corner: "bottom-left",
    },
    "proceed-caution": {
        id: "proceed-caution",
        heading: "Potential Hype",
        meaning: "Weak buying interest, significant price appreciation",
        action: "Proceed with caution",
        thesis: "Price has moved without matching buying interest. Investigate drivers before treating it as demand-led.",
        corner: "bottom-right",
    },
};

export const QUADRANT_ORDER: QuadrantId[] = [
    "explore-entry",
    "ride-momentum",
    "wait-signal",
    "proceed-caution",
];

/** Buying Interest for chart Y / quadrant classification (0–100). */
export function getBuyingInterest(stock: Pick<Stock, "scarcityIntent">): number {
    const v = stock.scarcityIntent;
    if (typeof v !== "number" || !Number.isFinite(v)) return 0;
    return Math.min(100, Math.max(0, v));
}

export function classifyQuadrant(
    buyingInterest: number,
    priceChangePct: number,
    demandThreshold: number = DEFAULT_DEMAND_THRESHOLD,
    priceThresholdPct: number = DEFAULT_PRICE_THRESHOLD_PCT,
): QuadrantId {
    const highInterest = buyingInterest >= demandThreshold;
    const risingPrice = priceChangePct >= priceThresholdPct;

    if (highInterest && !risingPrice) return "explore-entry";
    if (highInterest && risingPrice) return "ride-momentum";
    if (!highInterest && !risingPrice) return "wait-signal";
    return "proceed-caution";
}

export function classifyStockQuadrant(
    stock: Stock,
    demandThreshold: number = DEFAULT_DEMAND_THRESHOLD,
    priceThresholdPct: number = DEFAULT_PRICE_THRESHOLD_PCT,
): QuadrantMeta | null {
    const pricePct = getPriceChangePct(stock);
    if (pricePct == null) return null;

    const id = classifyQuadrant(
        getBuyingInterest(stock),
        pricePct,
        demandThreshold,
        priceThresholdPct,
    );
    return QUADRANTS[id];
}
