"use client";

import { useMemo, useState } from "react";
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
import type { SectorFilterId } from "@/src/types/sector";
import { getScarcityColor, getStockMetric, METRIC_LABELS, SCARCITY_SCALE_GRADIENT } from "@/src/lib/metrics";
import { cx } from "@/utils/cx";
import { SectorFilterDropdown } from "@/src/components/explore/SectorFilterDropdown";

interface BubbleChartProps {
    stocks: Stock[];
    strategy: Strategy;
    selectedTicker: string;
    onStockSelect: (ticker: string) => void;
    title: string;
    selectedSectorId: SectorFilterId;
    onSectorChange: (sectorId: SectorFilterId) => void;
}

interface ChartPoint {
    ticker: string;
    x: number;
    y: number;
    z: number;
    scarcityIntent: number;
    currentPrice?: number;
    priceChange30d?: number;
    fill: string;
    ink: string;
}

const BUBBLE_FILL_OPACITY = 0.92;
const HOVER_SCALE = 1.08;

function BubbleShape(props: {
    cx?: number;
    cy?: number;
    payload?: ChartPoint;
    selectedTicker: string;
    hoveredTicker: string | null;
    onStockSelect: (ticker: string) => void;
    onHoverChange: (ticker: string | null) => void;
}) {
    const { cx = 0, cy = 0, payload, selectedTicker, hoveredTicker, onStockSelect, onHoverChange } = props;
    if (!payload) return null;

    const radius = Math.max(16, Math.min(36, payload.z / 3.5));
    const isSelected = payload.ticker === selectedTicker;
    const isHovered = payload.ticker === hoveredTicker;
    const scale = isHovered ? HOVER_SCALE : 1;

    return (
        <g
            className="cursor-pointer"
            style={{ transition: "transform 120ms ease-out" }}
            transform={`translate(${cx} ${cy}) scale(${scale}) translate(${-cx} ${-cy})`}
            filter={isHovered ? "url(#bubble-hover-shadow)" : undefined}
            onClick={() => onStockSelect(payload.ticker)}
            onMouseEnter={() => onHoverChange(payload.ticker)}
            onMouseLeave={() => onHoverChange(null)}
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
            <circle
                cx={cx}
                cy={cy}
                r={radius}
                fill={payload.fill}
                fillOpacity={BUBBLE_FILL_OPACITY}
                stroke="#FFFFFF"
                strokeWidth={1.5}
            />
            <text
                x={cx}
                y={cy + 4}
                textAnchor="middle"
                fill={payload.ink}
                stroke={payload.ink === "#FFFFFF" ? "rgba(15,23,42,0.35)" : "rgba(255,255,255,0.55)"}
                strokeWidth={2.5}
                paintOrder="stroke"
                className="pointer-events-none select-none text-xs font-bold"
            >
                {payload.ticker}
            </text>
        </g>
    );
}

export function BubbleChart({
    stocks,
    strategy,
    selectedTicker,
    onStockSelect,
    title,
    selectedSectorId,
    onSectorChange,
}: BubbleChartProps) {
    const [hoveredTicker, setHoveredTicker] = useState<string | null>(null);

    const chartData = useMemo<ChartPoint[]>(() => {
        const points = stocks.map((stock) => {
            const color = getScarcityColor(stock.scarcityIntent);
            return {
                ticker: stock.ticker,
                x: getStockMetric(stock, strategy.xAxis),
                y: getStockMetric(stock, strategy.yAxis),
                z: getStockMetric(stock, strategy.bubbleSize),
                scarcityIntent: stock.scarcityIntent,
                currentPrice: stock.currentPrice,
                priceChange30d: stock.priceChange30d,
                fill: color.fill,
                ink: color.ink,
            };
        });

        if (!hoveredTicker) return points;

        const hoveredIndex = points.findIndex((point) => point.ticker === hoveredTicker);
        if (hoveredIndex < 0) return points;

        const reordered = [...points];
        const [hovered] = reordered.splice(hoveredIndex, 1);
        reordered.push(hovered);
        return reordered;
    }, [stocks, strategy, hoveredTicker]);

    const xLabel = METRIC_LABELS[strategy.xAxis];
    const yLabel = METRIC_LABELS[strategy.yAxis];
    const bubbleLabel = METRIC_LABELS[strategy.bubbleSize];

    return (
        <section className="rounded-xl bg-primary ring-1 ring-secondary">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-secondary px-6 py-4">
                <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-3">
                        <h2 className="text-md font-semibold text-primary">{title}</h2>
                        <SectorFilterDropdown selectedSectorId={selectedSectorId} onSectorChange={onSectorChange} />
                    </div>
                    <div className="mt-3 w-full max-w-sm">
                        <p className="mb-1.5 text-xs font-semibold text-secondary">{strategy.colorScale.colorLabel}</p>
                        <div
                            className="h-2.5 w-full rounded-full ring-1 ring-secondary"
                            style={{ background: SCARCITY_SCALE_GRADIENT }}
                            role="img"
                            aria-label={`${strategy.colorScale.leftLabel} to ${strategy.colorScale.rightLabel}`}
                        />
                        <div className="mt-1.5 flex items-center justify-between gap-3 text-xs font-medium text-secondary">
                            <span>{strategy.colorScale.leftLabel}</span>
                            <span className="text-right">{strategy.colorScale.rightLabel}</span>
                        </div>
                    </div>
                </div>
                <div className="flex items-center gap-1 rounded-lg bg-secondary p-1" role="group" aria-label="Time range">
                    {["1M", "3M", "6M", "1Y", "5Y"].map((range) => (
                        <button
                            key={range}
                            type="button"
                            aria-pressed={range === "3M"}
                            className={cx(
                                "rounded-md px-2.5 py-1.5 text-xs font-semibold",
                                range === "3M"
                                    ? "bg-primary text-primary shadow-xs ring-1 ring-secondary"
                                    : "text-secondary hover:text-primary",
                            )}
                        >
                            {range}
                        </button>
                    ))}
                </div>
            </div>

            <div className="relative h-[420px] px-2 py-4">
                <p className="absolute top-6 left-6 z-10 text-sm font-semibold text-utility-green-700">{yLabel}</p>
                <p className="absolute right-6 bottom-8 z-10 text-sm font-semibold text-utility-brand-700">{xLabel}</p>

                <ResponsiveContainer width="100%" height="100%">
                    <ScatterChart margin={{ top: 40, right: 24, bottom: 36, left: 24 }}>
                        <defs>
                            <filter id="bubble-hover-shadow" x="-50%" y="-50%" width="200%" height="200%">
                                <feDropShadow dx="0" dy="2" stdDeviation="3" floodColor="#0F172A" floodOpacity="0.28" />
                            </filter>
                        </defs>
                        <CartesianGrid stroke="var(--color-border-secondary)" strokeDasharray="3 3" />
                        <XAxis
                            type="number"
                            dataKey="x"
                            domain={[0, 100]}
                            tick={{ fill: "var(--color-text-secondary)", fontSize: 12, fontWeight: 500 }}
                        />
                        <YAxis
                            type="number"
                            dataKey="y"
                            domain={[0, 110]}
                            tick={{ fill: "var(--color-text-secondary)", fontSize: 12, fontWeight: 500 }}
                        />
                        <ZAxis type="number" dataKey="z" range={[400, 2500]} />
                        <Tooltip
                            cursor={{ strokeDasharray: "3 3" }}
                            content={({ active, payload }) => {
                                if (!active || !payload?.length) return null;
                                const point = payload[0].payload as ChartPoint;
                                const priceLabel =
                                    typeof point.currentPrice === "number"
                                        ? `$${point.currentPrice.toFixed(2)}`
                                        : "—";
                                const changeLabel =
                                    typeof point.priceChange30d === "number"
                                        ? `${point.priceChange30d >= 0 ? "+" : ""}${(point.priceChange30d * 100).toFixed(1)}%`
                                        : "—";
                                return (
                                    <div className="rounded-lg bg-primary px-3 py-2 text-xs shadow-lg ring-1 ring-secondary">
                                        <p className="font-semibold text-primary">{point.ticker}</p>
                                        <p className="text-secondary">
                                            Price: {priceLabel} ({changeLabel})
                                        </p>
                                        <p className="text-secondary">
                                            {strategy.colorScale.colorLabel}: {point.scarcityIntent}
                                        </p>
                                        <p className="text-secondary">
                                            {xLabel}: {point.x}
                                        </p>
                                        <p className="text-secondary">
                                            {yLabel}: {point.y}
                                        </p>
                                        <p className="text-secondary">
                                            {bubbleLabel}: {point.z}
                                        </p>
                                    </div>
                                );
                            }}
                        />
                        <Scatter
                            data={chartData}
                            isAnimationActive={false}
                            shape={(props) => (
                                <BubbleShape
                                    {...props}
                                    selectedTicker={selectedTicker}
                                    hoveredTicker={hoveredTicker}
                                    onStockSelect={onStockSelect}
                                    onHoverChange={setHoveredTicker}
                                />
                            )}
                        />
                    </ScatterChart>
                </ResponsiveContainer>
            </div>

            <div className="border-t border-secondary px-6 py-3 text-xs text-secondary">
                Bubble size shows <span className="font-semibold text-primary">{bubbleLabel}</span>
                {" · "}
                Color shows <span className="font-semibold text-primary">{strategy.colorScale.colorLabel}</span>
                {" · "}
                Updated daily
            </div>
        </section>
    );
}
