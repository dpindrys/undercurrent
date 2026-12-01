import type { Stock } from "@/src/types/stock";

/**
 * Consumer Demand Strength (0–100 score): equal-weight blend of social velocity
 * and buying-intent / scarcityIntent. Used as the Unpriced Buzz Y-axis.
 * This is a composite score — not a percentage.
 */
export function computeDemandStrength(stock: Pick<Stock, "socialVelocity" | "scarcityIntent">): number {
    const raw = (stock.socialVelocity + stock.scarcityIntent) / 2;
    return Math.round(Math.min(100, Math.max(0, raw)));
}

/**
 * 30-day price change as percentage points (e.g. -5.2 for −5.2%).
 * Returns null when live `priceChange30d` is unavailable — never invents a value
 * from normalized `priceRunUp` (that would silently fabricate signed returns).
 */
export function getPriceChangePct(stock: Pick<Stock, "priceChange30d">): number | null {
    if (typeof stock.priceChange30d === "number" && Number.isFinite(stock.priceChange30d)) {
        return stock.priceChange30d * 100;
    }
    return null;
}

export function formatPriceChangePct(pct: number, digits = 1): string {
    return `${pct >= 0 ? "+" : ""}${pct.toFixed(digits)}%`;
}

/**
 * Map Potential Revenue Impact (0–100) → bubble radius such that **area ∝ value**.
 * Radius alone must not be linear in the metric.
 */
export function radiusFromMateriality(
    value: number,
    valueMin: number,
    valueMax: number,
    minRadius = 11,
    maxRadius = 30,
): number {
    const minArea = Math.PI * minRadius * minRadius;
    const maxArea = Math.PI * maxRadius * maxRadius;
    const span = valueMax - valueMin;
    const t = span <= 0 ? 0.5 : Math.min(1, Math.max(0, (value - valueMin) / span));
    const area = minArea + t * (maxArea - minArea);
    return Math.sqrt(area / Math.PI);
}
