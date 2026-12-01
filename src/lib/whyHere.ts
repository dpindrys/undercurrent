import { formatPriceChangePct, getPriceChangePct } from "@/src/lib/demandStrength";
import { getChartAxisPresentation, getStockMetric } from "@/src/lib/metrics";
import {
    classifyStockQuadrant,
    DEFAULT_DEMAND_THRESHOLD,
    DEFAULT_PRICE_THRESHOLD_PCT,
    getBuyingInterest,
} from "@/src/lib/quadrants";
import type { Stock } from "@/src/types/stock";
import type { Strategy } from "@/src/types/strategy";

function describeLevel(value: number, threshold: number): string {
    if (value >= threshold) return "at or above the configured threshold";
    if (value >= threshold * 0.5) return "below the configured threshold";
    return "well below the configured threshold";
}

/**
 * “Why This Stock Appears Here” — same metrics/thresholds as quadrant classification.
 */
export function buildWhyHereExplanation(
    stock: Stock,
    strategy: Strategy,
    demandThreshold: number = DEFAULT_DEMAND_THRESHOLD,
    priceThresholdPct: number = DEFAULT_PRICE_THRESHOLD_PCT,
): string {
    const yPresentation = getChartAxisPresentation(strategy.id, "y", strategy.yAxis);
    const xPresentation = getChartAxisPresentation(strategy.id, "x", strategy.xAxis);
    const sizePresentation = getChartAxisPresentation(strategy.id, "bubble", strategy.bubbleSize);
    const sizeValue = getStockMetric(stock, strategy.bubbleSize);

    if (strategy.id === "information-gap") {
        const buyingInterest = getBuyingInterest(stock);
        const pricePct = getPriceChangePct(stock);
        const quadrant = classifyStockQuadrant(stock, demandThreshold, priceThresholdPct);

        if (pricePct == null || !quadrant) {
            return `${stock.name} cannot be placed in a quadrant until a signed 30-day price change is available.`;
        }

        return (
            `${stock.name} is classified as ${quadrant.heading} — ${quadrant.meaning.toLowerCase()}. ` +
            `Buying Interest is ${buyingInterest} (${describeLevel(buyingInterest, demandThreshold)} of ${demandThreshold}). ` +
            `30-day price change is ${formatPriceChangePct(pricePct)} (price threshold ${formatPriceChangePct(priceThresholdPct)}). ` +
            `${sizePresentation.label} is ${sizeValue}. Suggested research action: ${quadrant.action}.`
        );
    }

    const yValue = getStockMetric(stock, strategy.yAxis);
    const xValue = getStockMetric(stock, strategy.xAxis);
    return (
        `${stock.name} appears under ${strategy.name} based on ${yPresentation.label} (${yValue}) ` +
        `relative to ${xPresentation.label} (${xValue}), with ${sizePresentation.label} (${sizeValue}) as context.`
    );
}
