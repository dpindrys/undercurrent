import type { StockMetricKey } from "./stock";

export interface Strategy {
    id: string;
    name: string;
    description: string;
    xAxis: StockMetricKey;
    yAxis: StockMetricKey;
    bubbleSize: StockMetricKey;
}
