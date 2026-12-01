"use client";

/**
 * Decision Matrix (2×2 quadrant scatter) — uniform logo badges for checked stocks.
 * Y = Buying Interest; X = 30-Day Price Change (%).
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { forceCollide, forceSimulation, forceX, forceY } from "d3-force";
import {
    CartesianGrid,
    ReferenceLine,
    ResponsiveContainer,
    Scatter,
    ScatterChart,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";
import { formatPriceChangePct, getPriceChangePct } from "@/src/lib/demandStrength";
import { computeAlphaGapScore, METRIC_SHORT_LABELS } from "@/src/lib/metrics";
import { getBuyingInterest, QUADRANT_ORDER, QUADRANTS, type QuadrantId } from "@/src/lib/quadrants";
import type { Stock } from "@/src/types/stock";

interface BubbleChartProps {
    /** Stocks to plot (already filtered to checkedTickers). */
    stocks: Stock[];
    selectedTicker: string;
    onStockSelect: (ticker: string) => void;
    demandThreshold: number;
    priceThresholdPct: number;
}

interface ChartPoint {
    ticker: string;
    name: string;
    x: number;
    y: number;
    trueX: number;
    trueY: number;
    currentPrice?: number;
    priceChangePct: number;
    opportunity: number;
    buyingInterest: number;
    radius: number;
}

interface ForceNode {
    ticker: string;
    x: number;
    y: number;
    radius: number;
    minPx: number;
    maxPx: number;
    minPy: number;
    maxPy: number;
}

const BADGE_SIZE = 38;
const BADGE_RADIUS = BADGE_SIZE / 2;
const COLLIDE_PAD = 5;
const X_HALF_SPAN = 28;
const CHART_HEIGHT_MIN = 420;
const CHART_MARGIN = { top: 24, right: 28, bottom: 38, left: 56 };

const PLOT_BG = "#FFFFFF";
const TEXT_PRIMARY = "#101828";
const TEXT_SECONDARY = "#667085";
const BORDER = "#D0D5DD";
const GRID = "#EAECF0";
const DIVIDER = "#475467";
const CROSSHAIR = "#98A2B3";
const SELECT_RING = "#0052CC";
const BADGE_STROKE = "#E2E8F0";

function padDomainForBubbles(domain: [number, number], axisPixels: number): [number, number] {
    const span = domain[1] - domain[0] || 1;
    const pad = (BADGE_RADIUS / Math.max(axisPixels, 1)) * span * 1.35;
    return [domain[0] - pad, domain[1] + pad];
}

function dataToPlotPx(
    x: number,
    y: number,
    xDomain: [number, number],
    yDomain: [number, number],
    plotWidth: number,
    plotHeight: number,
): { px: number; py: number } {
    const xRange = xDomain[1] - xDomain[0] || 1;
    const yRange = yDomain[1] - yDomain[0] || 1;
    return {
        px: ((x - xDomain[0]) / xRange) * plotWidth,
        py: ((yDomain[1] - y) / yRange) * plotHeight,
    };
}

function plotPxToData(
    px: number,
    py: number,
    xDomain: [number, number],
    yDomain: [number, number],
    plotWidth: number,
    plotHeight: number,
): { x: number; y: number } {
    const xRange = xDomain[1] - xDomain[0] || 1;
    const yRange = yDomain[1] - yDomain[0] || 1;
    return {
        x: xDomain[0] + (px / Math.max(plotWidth, 1)) * xRange,
        y: yDomain[1] - (py / Math.max(plotHeight, 1)) * yRange,
    };
}

function quadrantPixelBounds(
    trueX: number,
    trueY: number,
    priceThresholdPct: number,
    demandThreshold: number,
    xDomain: [number, number],
    yDomain: [number, number],
    plotWidth: number,
    plotHeight: number,
): { minPx: number; maxPx: number; minPy: number; maxPy: number } {
    const splitX = dataToPlotPx(priceThresholdPct, trueY, xDomain, yDomain, plotWidth, plotHeight).px;
    const splitY = dataToPlotPx(trueX, demandThreshold, xDomain, yDomain, plotWidth, plotHeight).py;
    const left = trueX < priceThresholdPct;
    const upper = trueY >= demandThreshold;
    return {
        minPx: left ? 0 : splitX,
        maxPx: left ? splitX : plotWidth,
        minPy: upper ? 0 : splitY,
        maxPy: upper ? splitY : plotHeight,
    };
}

function clampNodeToQuadrant(node: ForceNode) {
    const pad = node.radius + 1;
    const minPx = node.minPx + pad;
    const maxPx = node.maxPx - pad;
    const minPy = node.minPy + pad;
    const maxPy = node.maxPy - pad;
    if (minPx <= maxPx) node.x = Math.min(maxPx, Math.max(minPx, node.x));
    else node.x = (node.minPx + node.maxPx) / 2;
    if (minPy <= maxPy) node.y = Math.min(maxPy, Math.max(minPy, node.y));
    else node.y = (node.minPy + node.maxPy) / 2;
}

function layoutWithoutOverlap(
    points: ChartPoint[],
    xDomain: [number, number],
    yDomain: [number, number],
    plotWidth: number,
    plotHeight: number,
    priceThresholdPct: number,
    demandThreshold: number,
): ChartPoint[] {
    if (points.length === 0 || plotWidth < 40 || plotHeight < 40) return points;

    const targets = new Map<string, { px: number; py: number }>();
    const nodes: ForceNode[] = points.map((p) => {
        const { px, py } = dataToPlotPx(p.trueX, p.trueY, xDomain, yDomain, plotWidth, plotHeight);
        targets.set(p.ticker, { px, py });
        const bounds = quadrantPixelBounds(
            p.trueX,
            p.trueY,
            priceThresholdPct,
            demandThreshold,
            xDomain,
            yDomain,
            plotWidth,
            plotHeight,
        );
        return { ticker: p.ticker, x: px, y: py, radius: p.radius, ...bounds };
    });

    const sim = forceSimulation(nodes)
        .force(
            "x",
            forceX<ForceNode>((d) => targets.get(d.ticker)!.px).strength(0.7),
        )
        .force(
            "y",
            forceY<ForceNode>((d) => targets.get(d.ticker)!.py).strength(0.7),
        )
        .force(
            "collide",
            forceCollide<ForceNode>((d) => d.radius + COLLIDE_PAD).iterations(2),
        )
        .stop();

    for (let i = 0; i < 50; i++) {
        sim.tick();
        for (const node of nodes) clampNodeToQuadrant(node);
    }

    const byTicker = new Map(nodes.map((n) => [n.ticker, n]));
    return points.map((p) => {
        const node = byTicker.get(p.ticker);
        if (!node) return p;
        const mapped = plotPxToData(node.x, node.y, xDomain, yDomain, plotWidth, plotHeight);
        return { ...p, x: mapped.x, y: mapped.y };
    });
}

function buildPriceTicks(domain: [number, number], threshold: number): number[] {
    const [min, max] = domain;
    const span = max - min || 1;
    const step = span > 80 ? 20 : span > 50 ? 10 : 5;
    const ticks = new Set<number>();
    const start = Math.ceil(min / step) * step;
    for (let v = start; v <= max; v += step) ticks.add(Math.round(v * 10) / 10);
    ticks.add(0);
    ticks.add(Math.round(threshold * 10) / 10);
    return [...ticks].filter((v) => v >= min && v <= max).sort((a, b) => a - b);
}

const QUADRANT_LABEL_ANCHOR: Record<QuadrantId, "top" | "bottom"> = {
    "explore-entry": "top",
    "ride-momentum": "top",
    "wait-signal": "bottom",
    "proceed-caution": "bottom",
};

function QuadrantLabels({
    xDomain,
    yDomain,
    demandThreshold,
    priceThresholdPct,
}: {
    xDomain: [number, number];
    yDomain: [number, number];
    demandThreshold: number;
    priceThresholdPct: number;
}) {
    const xRange = xDomain[1] - xDomain[0] || 1;
    const yRange = yDomain[1] - yDomain[0] || 1;
    const xSplitPct = ((priceThresholdPct - xDomain[0]) / xRange) * 100;
    const yTopPct = ((yDomain[1] - demandThreshold) / yRange) * 100;

    const cells: Record<QuadrantId, { top: string; left: string; width: string; height: string }> = {
        "explore-entry": { top: "0%", left: "0%", width: `${xSplitPct}%`, height: `${yTopPct}%` },
        "ride-momentum": {
            top: "0%",
            left: `${xSplitPct}%`,
            width: `${100 - xSplitPct}%`,
            height: `${yTopPct}%`,
        },
        "wait-signal": {
            top: `${yTopPct}%`,
            left: "0%",
            width: `${xSplitPct}%`,
            height: `${100 - yTopPct}%`,
        },
        "proceed-caution": {
            top: `${yTopPct}%`,
            left: `${xSplitPct}%`,
            width: `${100 - xSplitPct}%`,
            height: `${100 - yTopPct}%`,
        },
    };

    return (
        <div
            className="pointer-events-none absolute inset-0 z-0"
            style={{
                top: CHART_MARGIN.top,
                right: CHART_MARGIN.right,
                bottom: CHART_MARGIN.bottom,
                left: CHART_MARGIN.left,
            }}
            aria-hidden="true"
        >
            {QUADRANT_ORDER.map((id) => {
                const q = QUADRANTS[id];
                const cell = cells[id];
                const anchor = QUADRANT_LABEL_ANCHOR[id];
                return (
                    <div
                        key={id}
                        className="absolute overflow-hidden"
                        style={{
                            top: cell.top,
                            left: cell.left,
                            width: cell.width,
                            height: cell.height,
                            background:
                                id === "explore-entry"
                                    ? "rgba(23, 92, 211, 0.04)"
                                    : id === "ride-momentum"
                                      ? "rgba(6, 118, 71, 0.04)"
                                      : id === "proceed-caution"
                                        ? "rgba(181, 71, 8, 0.04)"
                                        : "rgba(100, 116, 139, 0.03)",
                        }}
                    >
                        <div
                            className="absolute max-w-[min(100%-16px,14rem)] px-2.5 py-1 text-center"
                            style={{
                                left: "50%",
                                top: anchor === "top" ? 8 : undefined,
                                bottom: anchor === "bottom" ? 24 : undefined,
                                transform: "translateX(-50%)",
                                color: TEXT_SECONDARY,
                            }}
                        >
                            <span className="block text-xs font-medium leading-tight">{q.heading}</span>
                            <span className="mt-0.5 block text-[11px] leading-snug">{q.action}</span>
                        </div>
                    </div>
                );
            })}
        </div>
    );
}

function LogoBadgeShape(props: {
    cx?: number;
    cy?: number;
    payload?: ChartPoint;
    selectedTicker: string;
    hoveredTicker: string | null;
    onStockSelect: (ticker: string) => void;
    onHoverChange: (ticker: string | null) => void;
}) {
    const { cx = 0, cy = 0, payload, selectedTicker, hoveredTicker, onStockSelect, onHoverChange } =
        props;
    if (!payload) return null;

    const isSelected = payload.ticker === selectedTicker;
    const isHovered = payload.ticker === hoveredTicker;
    const scale = isHovered ? 1.06 : 1;
    const r = BADGE_RADIUS;
    const monogram = payload.ticker.slice(0, 2);

    return (
        <g
            className="cursor-pointer"
            style={{ transition: "transform 100ms ease-out" }}
            transform={`translate(${cx} ${cy}) scale(${scale}) translate(${-cx} ${-cy})`}
            onClick={() => onStockSelect(payload.ticker)}
            onMouseEnter={() => onHoverChange(payload.ticker)}
            onMouseLeave={() => onHoverChange(null)}
            role="button"
            tabIndex={0}
            aria-label={`Select ${payload.ticker}`}
            onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    onStockSelect(payload.ticker);
                }
            }}
        >
            {isSelected && (
                <circle cx={cx} cy={cy} r={r + 4} fill="none" stroke={SELECT_RING} strokeWidth={2} />
            )}
            <circle
                cx={cx}
                cy={cy}
                r={r}
                fill={PLOT_BG}
                stroke={BADGE_STROKE}
                strokeWidth={1.5}
                style={{ filter: "drop-shadow(0 1px 2px rgba(16,24,40,0.08))" }}
            />
            <circle cx={cx} cy={cy - 2} r={11} fill="#344054" />
            <text
                x={cx}
                y={cy + 2}
                textAnchor="middle"
                fill="#FFFFFF"
                fontSize={9}
                fontWeight={700}
                className="pointer-events-none select-none"
            >
                {monogram}
            </text>
            <text
                x={cx}
                y={cy + r - 6}
                textAnchor="middle"
                fill={TEXT_PRIMARY}
                fontSize={8}
                fontWeight={600}
                className="pointer-events-none select-none"
            >
                {payload.ticker}
            </text>
        </g>
    );
}

export function BubbleChart({
    stocks,
    selectedTicker,
    onStockSelect,
    demandThreshold,
    priceThresholdPct,
}: BubbleChartProps) {
    const [hoveredTicker, setHoveredTicker] = useState<string | null>(null);
    const plotRef = useRef<HTMLDivElement>(null);
    const [plotSize, setPlotSize] = useState({ width: 520, height: 520 });

    useEffect(() => {
        const el = plotRef.current;
        if (!el || typeof ResizeObserver === "undefined") return;
        const ro = new ResizeObserver((entries) => {
            const entry = entries[0];
            if (!entry) return;
            const { width, height } = entry.contentRect;
            if (width < 40 || height < 40) return;
            setPlotSize((prev) =>
                Math.abs(prev.width - width) < 1 && Math.abs(prev.height - height) < 1
                    ? prev
                    : { width, height },
            );
        });
        ro.observe(el);
        return () => ro.disconnect();
    }, []);

    const innerPlotWidth = Math.max(plotSize.width - CHART_MARGIN.left - CHART_MARGIN.right, 120);
    const innerPlotHeight = Math.max(plotSize.height - CHART_MARGIN.top - CHART_MARGIN.bottom, 120);

    const xDomain = useMemo<[number, number]>(() => {
        let min = priceThresholdPct - X_HALF_SPAN;
        let max = priceThresholdPct + X_HALF_SPAN;
        const xs = stocks
            .map((s) => getPriceChangePct(s))
            .filter((v): v is number => typeof v === "number");
        if (xs.length) {
            const dataPad = 2;
            min = Math.min(min, Math.min(...xs) - dataPad);
            max = Math.max(max, Math.max(...xs) + dataPad);
            const span = Math.max(priceThresholdPct - min, max - priceThresholdPct, X_HALF_SPAN);
            min = priceThresholdPct - span;
            max = priceThresholdPct + span;
        }
        return padDomainForBubbles([min, max], innerPlotWidth);
    }, [stocks, priceThresholdPct, innerPlotWidth]);

    const yDomain = useMemo<[number, number]>(
        () => padDomainForBubbles([0, 100], innerPlotHeight),
        [innerPlotHeight],
    );

    const chartData = useMemo(() => {
        const base: ChartPoint[] = stocks.flatMap((stock) => {
            const priceChangePct = getPriceChangePct(stock);
            if (priceChangePct == null) return [];
            const buyingInterest = getBuyingInterest(stock);
            return [
                {
                    ticker: stock.ticker,
                    name: stock.name,
                    x: priceChangePct,
                    y: buyingInterest,
                    trueX: priceChangePct,
                    trueY: buyingInterest,
                    currentPrice: stock.currentPrice,
                    priceChangePct,
                    opportunity: computeAlphaGapScore(stock),
                    buyingInterest,
                    radius: BADGE_RADIUS,
                },
            ];
        });

        let points = layoutWithoutOverlap(
            base,
            xDomain,
            yDomain,
            innerPlotWidth,
            innerPlotHeight,
            priceThresholdPct,
            demandThreshold,
        );

        const raise = (ticker: string | null, list: ChartPoint[]) => {
            if (!ticker) return list;
            const idx = list.findIndex((p) => p.ticker === ticker);
            if (idx < 0) return list;
            const next = [...list];
            const [item] = next.splice(idx, 1);
            next.push(item);
            return next;
        };
        points = raise(selectedTicker, points);
        points = raise(hoveredTicker, points);
        return points;
    }, [
        stocks,
        xDomain,
        yDomain,
        innerPlotWidth,
        innerPlotHeight,
        priceThresholdPct,
        demandThreshold,
        selectedTicker,
        hoveredTicker,
    ]);

    const xTicks = buildPriceTicks(xDomain, priceThresholdPct);
    const yTicks = Array.from(new Set([0, demandThreshold, 100])).sort((a, b) => a - b);

    return (
        <section
            className="flex w-full min-w-0 flex-col overflow-hidden rounded-xl ring-1"
            style={{ borderColor: BORDER, background: PLOT_BG }}
        >
            <div
                className="flex items-center justify-between gap-2 border-b px-3 py-2.5"
                style={{ borderColor: BORDER }}
            >
                <div>
                    <h2 className="font-semibold" style={{ color: TEXT_PRIMARY, fontSize: 14 }}>
                        Decision Matrix
                    </h2>
                    <p className="text-xs" style={{ color: TEXT_SECONDARY }}>
                        Buying Interest vs 30-day price · {chartData.length} plotted
                    </p>
                </div>
            </div>

            <div
                ref={plotRef}
                className="relative w-full min-w-0"
                style={{
                    height: `clamp(${CHART_HEIGHT_MIN}px, 56vh, 560px)`,
                    minHeight: CHART_HEIGHT_MIN,
                    background: PLOT_BG,
                }}
            >
                <p
                    className="pointer-events-none absolute top-1/2 z-[1] font-medium whitespace-nowrap"
                    style={{
                        color: TEXT_PRIMARY,
                        fontSize: 13,
                        left: 12,
                        transform: "translate(-50%, -50%) rotate(-90deg)",
                    }}
                >
                    {METRIC_SHORT_LABELS.scarcityIntent} (0–100)
                </p>
                <p
                    className="pointer-events-none absolute left-1/2 z-[1] -translate-x-1/2 font-medium"
                    style={{ color: TEXT_PRIMARY, fontSize: 13, bottom: 8 }}
                >
                    30-Day Price Change (%)
                </p>

                <QuadrantLabels
                    xDomain={xDomain}
                    yDomain={yDomain}
                    demandThreshold={demandThreshold}
                    priceThresholdPct={priceThresholdPct}
                />

                <ResponsiveContainer width="100%" height="100%" debounce={50} className="relative z-[1]">
                    <ScatterChart margin={CHART_MARGIN}>
                        <CartesianGrid stroke={GRID} strokeDasharray="2 4" strokeWidth={1} />
                        <ReferenceLine
                            y={demandThreshold}
                            stroke={DIVIDER}
                            strokeDasharray="6 4"
                            strokeWidth={2}
                            ifOverflow="extendDomain"
                        />
                        <ReferenceLine
                            x={priceThresholdPct}
                            stroke={DIVIDER}
                            strokeDasharray="6 4"
                            strokeWidth={2}
                            ifOverflow="extendDomain"
                        />
                        <XAxis
                            type="number"
                            dataKey="x"
                            domain={xDomain}
                            ticks={xTicks}
                            axisLine={{ stroke: BORDER }}
                            tickLine={{ stroke: BORDER }}
                            interval={0}
                            tick={(props) => {
                                const { x, y, payload } = props as {
                                    x: number;
                                    y: number;
                                    payload: { value: number };
                                };
                                const value = Number(payload?.value);
                                if (!Number.isFinite(value)) return null;
                                const isThreshold = Math.abs(value - priceThresholdPct) < 0.05;
                                return (
                                    <text
                                        x={x}
                                        y={(y as number) + 12}
                                        textAnchor="middle"
                                        fill={isThreshold ? TEXT_PRIMARY : TEXT_SECONDARY}
                                        fontSize={11}
                                        fontWeight={isThreshold ? 600 : 500}
                                    >
                                        {`${value >= 0 ? "+" : ""}${Math.round(value)}%`}
                                    </text>
                                );
                            }}
                            allowDataOverflow
                        />
                        <YAxis
                            type="number"
                            dataKey="y"
                            domain={yDomain}
                            ticks={yTicks}
                            axisLine={{ stroke: BORDER }}
                            tickLine={{ stroke: BORDER }}
                            interval={0}
                            width={44}
                            tick={(props) => {
                                const { x, y, payload } = props as {
                                    x: number;
                                    y: number;
                                    payload: { value: number };
                                };
                                const value = Number(payload?.value);
                                if (!Number.isFinite(value)) return null;
                                const isThreshold = value === demandThreshold;
                                return (
                                    <text
                                        x={(x as number) - 6}
                                        y={(y as number) + 4}
                                        textAnchor="end"
                                        fill={isThreshold ? TEXT_PRIMARY : TEXT_SECONDARY}
                                        fontSize={11}
                                        fontWeight={isThreshold ? 600 : 500}
                                    >
                                        {value}
                                    </text>
                                );
                            }}
                            allowDataOverflow
                        />
                        <Tooltip
                            cursor={{ stroke: CROSSHAIR, strokeDasharray: "3 3", strokeWidth: 1 }}
                            allowEscapeViewBox={{ x: true, y: true }}
                            wrapperStyle={{ zIndex: 100, outline: "none", pointerEvents: "none" }}
                            content={({ active, payload }) => {
                                if (!active || !payload?.length) return null;
                                const point = payload[0].payload as ChartPoint;
                                return (
                                    <div
                                        className="max-w-[220px] rounded-md px-3 py-2 text-xs shadow-lg ring-1"
                                        style={{
                                            background: PLOT_BG,
                                            borderColor: BORDER,
                                            color: TEXT_SECONDARY,
                                        }}
                                    >
                                        <p className="font-semibold" style={{ color: TEXT_PRIMARY }}>
                                            {point.ticker} · {point.name}
                                        </p>
                                        <p className="mt-1">
                                            Price{" "}
                                            {typeof point.currentPrice === "number"
                                                ? `$${point.currentPrice.toFixed(2)}`
                                                : "—"}{" "}
                                            · 30d {formatPriceChangePct(point.priceChangePct)}
                                        </p>
                                        <p>
                                            Buying Interest: {point.buyingInterest} (score 0–100)
                                        </p>
                                        <p>Opportunity: {point.opportunity}</p>
                                    </div>
                                );
                            }}
                        />
                        <Scatter
                            data={chartData}
                            isAnimationActive={false}
                            shape={(props) => (
                                <LogoBadgeShape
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

            <div
                className="border-t px-3 py-2 text-xs"
                style={{ borderColor: BORDER, color: TEXT_SECONDARY }}
            >
                Y = Buying Interest · X = 30d price · thresholds {demandThreshold} / +
                {priceThresholdPct}%
            </div>
        </section>
    );
}
