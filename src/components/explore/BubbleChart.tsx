"use client";

import { useMemo } from "react";
import {
    CartesianGrid,
    ResponsiveContainer,
    Scatter,
    ScatterChart,
    Tooltip,
    XAxis,
    YAxis,
    ZAxis,
} from "recharts";
import type { Strategy } from "@/src/types/strategy";
import type { Stock } from "@/src/types/stock";
import { BUBBLE_COLORS, getBubbleSentiment, getStockMetric, METRIC_LABELS } from "@/src/lib/metrics";
import { cx } from "@/utils/cx";

interface BubbleChartProps {
    stocks: Stock[];
    strategy: Strategy;
    selectedTicker: string;
    onStockSelect: (ticker: string) => void;
    title: string;
}

interface ChartPoint {
    ticker: string;
    x: number;
    y: number;
    z: number;
    sentiment: "positive" | "neutral" | "negative";
}

function BubbleShape(props: {
    cx?: number;
    cy?: number;
    payload?: ChartPoint;
    selectedTicker: string;
    onStockSelect: (ticker: string) => void;
}) {
    const { cx = 0, cy = 0, payload, selectedTicker, onStockSelect } = props;
    if (!payload) return null;

    const radius = Math.max(14, Math.min(36, payload.z / 3.5));
    const isSelected = payload.ticker === selectedTicker;
    const fill = BUBBLE_COLORS[payload.sentiment];

    return (
        <g
            className="cursor-pointer"
            onClick={() => onStockSelect(payload.ticker)}
            onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    onStockSelect(payload.ticker);
                }
            }}
            role="button"
            tabIndex={0}
            aria-label={`Select ${payload.ticker}`}
        >
            {isSelected && <circle cx={cx} cy={cy} r={radius + 6} fill="none" stroke="#2E90FA" strokeWidth={3} />}
            <circle cx={cx} cy={cy} r={radius} fill={fill} fillOpacity={0.85} />
            <text
                x={cx}
                y={cy + 4}
                textAnchor="middle"
                className="pointer-events-none select-none fill-white text-[11px] font-semibold"
            >
                {payload.ticker}
            </text>
        </g>
    );
}

export function BubbleChart({ stocks, strategy, selectedTicker, onStockSelect, title }: BubbleChartProps) {
    const chartData = useMemo<ChartPoint[]>(
        () =>
            stocks.map((stock) => ({
                ticker: stock.ticker,
                x: getStockMetric(stock, strategy.xAxis),
                y: getStockMetric(stock, strategy.yAxis),
                z: getStockMetric(stock, strategy.bubbleSize),
                sentiment: getBubbleSentiment(stock),
            })),
        [stocks, strategy],
    );

    const xLabel = METRIC_LABELS[strategy.xAxis];
    const yLabel = METRIC_LABELS[strategy.yAxis];
    const bubbleLabel = METRIC_LABELS[strategy.bubbleSize];

    return (
        <section className="rounded-xl bg-primary ring-1 ring-secondary">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-secondary px-6 py-4">
                <div>
                    <h2 className="text-md font-semibold text-primary">{title}</h2>
                    <div className="mt-2 flex items-center gap-4 text-xs text-tertiary">
                        <span className="flex items-center gap-1.5">
                            <span className="size-2 rounded-full bg-success-solid" />
                            Positive
                        </span>
                        <span className="flex items-center gap-1.5">
                            <span className="size-2 rounded-full bg-quaternary" />
                            Neutral
                        </span>
                        <span className="flex items-center gap-1.5">
                            <span className="size-2 rounded-full bg-error-solid" />
                            Negative
                        </span>
                    </div>
                </div>
                <div className="flex items-center gap-1 rounded-lg bg-secondary p-1">
                    {["1M", "3M", "6M", "1Y", "5Y"].map((range) => (
                        <button
                            key={range}
                            type="button"
                            className={cx(
                                "rounded-md px-2.5 py-1 text-xs font-semibold",
                                range === "3M" ? "bg-primary text-primary shadow-xs ring-1 ring-secondary" : "text-tertiary",
                            )}
                        >
                            {range}
                        </button>
                    ))}
                </div>
            </div>

            <div className="relative h-[420px] px-2 py-4">
                <p className="absolute top-6 left-6 z-10 text-xs font-semibold text-utility-green-600">{yLabel}</p>
                <p className="absolute right-6 bottom-8 z-10 text-xs font-semibold text-utility-brand-600">{xLabel}</p>

                <ResponsiveContainer width="100%" height="100%">
                    <ScatterChart margin={{ top: 24, right: 24, bottom: 36, left: 24 }}>
                        <CartesianGrid stroke="#EAECF0" strokeDasharray="3 3" />
                        <XAxis type="number" dataKey="x" domain={[0, 100]} tick={{ fill: "#667085", fontSize: 12 }} />
                        <YAxis type="number" dataKey="y" domain={[0, 100]} tick={{ fill: "#667085", fontSize: 12 }} />
                        <ZAxis type="number" dataKey="z" range={[400, 2500]} />
                        <Tooltip
                            cursor={{ strokeDasharray: "3 3" }}
                            content={({ active, payload }) => {
                                if (!active || !payload?.length) return null;
                                const point = payload[0].payload as ChartPoint;
                                return (
                                    <div className="rounded-lg bg-primary px-3 py-2 text-xs shadow-lg ring-1 ring-secondary">
                                        <p className="font-semibold text-primary">{point.ticker}</p>
                                        <p className="text-tertiary">
                                            {xLabel}: {point.x}
                                        </p>
                                        <p className="text-tertiary">
                                            {yLabel}: {point.y}
                                        </p>
                                        <p className="text-tertiary">
                                            {bubbleLabel}: {point.z}
                                        </p>
                                    </div>
                                );
                            }}
                        />
                        <Scatter
                            data={chartData}
                            shape={(props) => (
                                <BubbleShape {...props} selectedTicker={selectedTicker} onStockSelect={onStockSelect} />
                            )}
                        />
                    </ScatterChart>
                </ResponsiveContainer>
            </div>

            <div className="border-t border-secondary px-6 py-3 text-xs text-tertiary">
                Bubble size represents <span className="font-semibold text-primary">{bubbleLabel}</span> (30D vs 30D
                average) • Data updated daily
            </div>
        </section>
    );
}
