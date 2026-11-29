import { getStockMetric, METRIC_SHORT_LABELS } from "@/src/lib/metrics";
import type { Stock } from "@/src/types/stock";
import type { Strategy } from "@/src/types/strategy";

function describeLevel(value: number): string {
    if (value >= 70) return "high";
    if (value >= 45) return "elevated";
    if (value >= 25) return "moderate";
    return "limited";
}

/**
 * Natural-language “Why This Stock Appears Here” copy.
 * Avoids implying low Market Attention alone equals an undiscovered opportunity,
 * and matches wording to the stock’s actual metric levels.
 */
export function buildWhyHereExplanation(stock: Stock, strategy: Strategy): string {
    const yLabel = METRIC_SHORT_LABELS[strategy.yAxis];
    const xLabel = METRIC_SHORT_LABELS[strategy.xAxis];
    const sizeLabel = METRIC_SHORT_LABELS[strategy.bubbleSize];
    const yLevel = describeLevel(getStockMetric(stock, strategy.yAxis));
    const xLevel = describeLevel(getStockMetric(stock, strategy.xAxis));
    const sizeLevel = describeLevel(getStockMetric(stock, strategy.bubbleSize));

    switch (strategy.id) {
        case "information-gap":
            return `${stock.name} appears under ${strategy.name} because ${yLabel} looks ${yLevel} while ${xLabel} remains ${xLevel}. ${sizeLabel} is ${sizeLevel}, which helps show whether the consumer trend could matter to the business.`;
        case "smart-money-confirmation":
            return `${stock.name} appears under ${strategy.name} because ${yLabel} (${yLevel}) lines up with ${xLabel} that is ${xLevel}. ${sizeLabel} is ${sizeLevel} and is included as context for how material the consumer trend may be.`;
        case "parity-watch":
            return `${stock.name} appears under ${strategy.name} because ${xLabel} is already ${xLevel} alongside ${yLabel} that is ${yLevel}. That mix can mean the story is getting crowded — a cue to reassess rather than treat it as early.`;
        default:
            return `${stock.name} appears under ${strategy.name} based on ${yLabel} (${yLevel}) relative to ${xLabel} (${xLevel}), with ${sizeLabel} (${sizeLevel}) as supporting context.`;
    }
}
