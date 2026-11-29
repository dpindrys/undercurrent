import type { StockMetricKey } from "./stock";

export interface StrategyColorScale {
    /** Bubble color metric name shown in chart chrome. */
    colorLabel: string;
    leftLabel: string;
    rightLabel: string;
}

export interface Strategy {
    id: string;
    name: string;
    description: string;
    xAxis: StockMetricKey;
    yAxis: StockMetricKey;
    bubbleSize: StockMetricKey;
    /** Continuous bubble color legend (Buying Interest). */
    colorScale: StrategyColorScale;
}
