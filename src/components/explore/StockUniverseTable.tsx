"use client";

import { useMemo, useState } from "react";
import { computeAlphaGapScore } from "@/src/lib/metrics";
import { formatPriceChangePct, getPriceChangePct } from "@/src/lib/demandStrength";
import {
    classifyStockQuadrant,
    getBuyingInterest,
    type QuadrantId,
} from "@/src/lib/quadrants";
import { SectorFilterDropdown } from "@/src/components/explore/SectorFilterDropdown";
import type { SectorFilterId } from "@/src/types/sector";
import type { Stock } from "@/src/types/stock";

const BORDER = "#D0D5DD";
const TEXT_PRIMARY = "#101828";
const TEXT_SECONDARY = "#667085";
const PAGE = "#F9FAFB";
const PLOT_BG = "#FFFFFF";
const POSITIVE = "#15803d";
const NEGATIVE = "#b91c1c";
const BRAND = "#0052CC";

type SortKey = "opportunity" | "buyingInterest" | "priceChange" | "ticker";
type SortDir = "asc" | "desc";

const ZONE_STYLES: Record<QuadrantId, { bg: string; fg: string; border: string }> = {
    "explore-entry": { bg: "#EFF8FF", fg: "#175CD3", border: "#B2DDFF" },
    "ride-momentum": { bg: "#ECFDF3", fg: "#067647", border: "#ABEFC6" },
    "wait-signal": { bg: "#F9FAFB", fg: "#344054", border: "#E4E7EC" },
    "proceed-caution": { bg: "#FFFAEB", fg: "#B54708", border: "#FEDF89" },
};

interface StockUniverseTableProps {
    stocks: Stock[];
    checkedTickers: string[];
    onToggleChecked: (ticker: string) => void;
    selectedTicker: string;
    onStockSelect: (ticker: string) => void;
    selectedSectorId: SectorFilterId;
    onSectorChange: (sectorId: SectorFilterId) => void;
    onResetTop6: () => void;
    demandThreshold: number;
    priceThresholdPct: number;
}

export function StockUniverseTable({
    stocks,
    checkedTickers,
    onToggleChecked,
    selectedTicker,
    onStockSelect,
    selectedSectorId,
    onSectorChange,
    onResetTop6,
    demandThreshold,
    priceThresholdPct,
}: StockUniverseTableProps) {
    const [query, setQuery] = useState("");
    const [sortKey, setSortKey] = useState<SortKey>("opportunity");
    const [sortDir, setSortDir] = useState<SortDir>("desc");

    const checkedSet = useMemo(
        () => new Set(checkedTickers.map((t) => t.toUpperCase())),
        [checkedTickers],
    );

    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();
        let rows = stocks;
        if (selectedSectorId !== "all") {
            rows = rows.filter((s) => s.sectorId === selectedSectorId);
        }
        if (q) {
            rows = rows.filter((s) => {
                const hay = [
                    s.ticker,
                    s.name,
                    ...(s.keywords ?? []),
                    ...(s.demandSignals ?? []),
                ]
                    .join(" ")
                    .toLowerCase();
                return hay.includes(q);
            });
        }
        const sorted = [...rows].sort((a, b) => {
            let av = 0;
            let bv = 0;
            if (sortKey === "opportunity") {
                av = computeAlphaGapScore(a);
                bv = computeAlphaGapScore(b);
            } else if (sortKey === "buyingInterest") {
                av = getBuyingInterest(a);
                bv = getBuyingInterest(b);
            } else if (sortKey === "priceChange") {
                av = getPriceChangePct(a) ?? Number.NEGATIVE_INFINITY;
                bv = getPriceChangePct(b) ?? Number.NEGATIVE_INFINITY;
            } else {
                return sortDir === "asc"
                    ? a.ticker.localeCompare(b.ticker)
                    : b.ticker.localeCompare(a.ticker);
            }
            const d = av - bv;
            if (d === 0) return a.ticker.localeCompare(b.ticker);
            return sortDir === "asc" ? d : -d;
        });
        return sorted;
    }, [stocks, selectedSectorId, query, sortKey, sortDir]);

    const toggleSort = (key: SortKey) => {
        if (sortKey === key) {
            setSortDir((d) => (d === "asc" ? "desc" : "asc"));
        } else {
            setSortKey(key);
            setSortDir(key === "ticker" ? "asc" : "desc");
        }
    };

    return (
        <section
            className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-xl ring-1"
            style={{ borderColor: BORDER, background: PLOT_BG }}
        >
            <div
                className="flex flex-wrap items-center gap-2 border-b px-3 py-2.5"
                style={{ borderColor: BORDER }}
            >
                <SectorFilterDropdown selectedSectorId={selectedSectorId} onSectorChange={onSectorChange} />
                <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search ticker, company, or brand…"
                    className="h-8 min-w-[160px] flex-1 rounded-md px-2.5 text-xs ring-1 outline-none sm:max-w-[280px]"
                    style={{ borderColor: BORDER, color: TEXT_PRIMARY, background: PAGE }}
                    aria-label="Search stocks"
                />
                <button
                    type="button"
                    onClick={onResetTop6}
                    className="h-8 rounded-md px-2.5 text-xs font-semibold ring-1"
                    style={{ color: BRAND, borderColor: BORDER, background: PAGE }}
                >
                    Reset to Top 6
                </button>
                <span className="text-xs" style={{ color: TEXT_SECONDARY }}>
                    {checkedSet.size} plotted · {filtered.length} shown
                </span>
            </div>

            <div className="min-h-0 flex-1 overflow-auto">
                <table className="w-full min-w-[720px] border-collapse text-left text-xs">
                    <thead
                        className="sticky top-0 z-[1]"
                        style={{ background: PAGE, color: TEXT_SECONDARY }}
                    >
                        <tr className="border-b" style={{ borderColor: BORDER }}>
                            <th className="w-10 px-2 py-2 font-semibold" title="Plot on Quad">
                                <span className="sr-only">Plot</span>
                            </th>
                            <SortHeader label="Stock" active={sortKey === "ticker"} dir={sortDir} onClick={() => toggleSort("ticker")} />
                            <th className="px-2 py-2 font-semibold">Action Zone</th>
                            <SortHeader
                                label="Opportunity"
                                active={sortKey === "opportunity"}
                                dir={sortDir}
                                onClick={() => toggleSort("opportunity")}
                            />
                            <SortHeader
                                label="Buying Interest"
                                active={sortKey === "buyingInterest"}
                                dir={sortDir}
                                onClick={() => toggleSort("buyingInterest")}
                            />
                            <SortHeader
                                label="30d Price"
                                active={sortKey === "priceChange"}
                                dir={sortDir}
                                onClick={() => toggleSort("priceChange")}
                            />
                            <th className="px-2 py-2 font-semibold">Buzz vs Price</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filtered.map((stock) => {
                            const checked = checkedSet.has(stock.ticker.toUpperCase());
                            const selected = stock.ticker === selectedTicker;
                            const opportunity = computeAlphaGapScore(stock);
                            const interest = getBuyingInterest(stock);
                            const pricePct = getPriceChangePct(stock);
                            const quadrant = classifyStockQuadrant(
                                stock,
                                demandThreshold,
                                priceThresholdPct,
                            );
                            const zoneStyle = quadrant ? ZONE_STYLES[quadrant.id] : null;

                            return (
                                <tr
                                    key={stock.ticker}
                                    className="border-b transition-colors hover:bg-secondary/60"
                                    style={{
                                        borderColor: BORDER,
                                        background: selected ? "#F0F9FF" : undefined,
                                    }}
                                    onClick={() => onStockSelect(stock.ticker)}
                                >
                                    <td
                                        className="px-2 py-2"
                                        onClick={(e) => e.stopPropagation()}
                                    >
                                        <input
                                            type="checkbox"
                                            checked={checked}
                                            onChange={() => onToggleChecked(stock.ticker)}
                                            aria-label={`Plot ${stock.ticker} on quadrant chart`}
                                            className="size-3.5 accent-[#0052CC]"
                                        />
                                    </td>
                                    <td className="px-2 py-2">
                                        <div className="flex min-w-0 items-center gap-2">
                                            <TickerAvatar ticker={stock.ticker} />
                                            <div className="min-w-0">
                                                <p className="font-semibold" style={{ color: TEXT_PRIMARY }}>
                                                    {stock.ticker}
                                                </p>
                                                <p className="truncate" style={{ color: TEXT_SECONDARY }}>
                                                    {stock.name}
                                                </p>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-2 py-2">
                                        {quadrant && zoneStyle ? (
                                            <span
                                                className="inline-flex max-w-[9.5rem] truncate rounded-md px-1.5 py-0.5 text-[10px] font-semibold ring-1"
                                                style={{
                                                    background: zoneStyle.bg,
                                                    color: zoneStyle.fg,
                                                    borderColor: zoneStyle.border,
                                                }}
                                                title={quadrant.heading}
                                            >
                                                {quadrant.action}
                                            </span>
                                        ) : (
                                            <span style={{ color: TEXT_SECONDARY }}>—</span>
                                        )}
                                    </td>
                                    <td className="px-2 py-2 font-semibold tabular-nums" style={{ color: TEXT_PRIMARY }}>
                                        {opportunity}
                                    </td>
                                    <td className="px-2 py-2 tabular-nums" style={{ color: TEXT_PRIMARY }}>
                                        {interest}
                                    </td>
                                    <td
                                        className="px-2 py-2 font-semibold tabular-nums"
                                        style={{
                                            color:
                                                pricePct == null
                                                    ? TEXT_SECONDARY
                                                    : pricePct >= 0
                                                      ? POSITIVE
                                                      : NEGATIVE,
                                        }}
                                    >
                                        {pricePct == null ? "—" : formatPriceChangePct(pricePct)}
                                    </td>
                                    <td className="px-2 py-2">
                                        <DivergenceSparkline stock={stock} />
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </section>
    );
}

function SortHeader({
    label,
    active,
    dir,
    onClick,
}: {
    label: string;
    active: boolean;
    dir: SortDir;
    onClick: () => void;
}) {
    return (
        <th className="px-2 py-2">
            <button
                type="button"
                onClick={onClick}
                className="inline-flex items-center gap-1 font-semibold"
                style={{ color: active ? TEXT_PRIMARY : TEXT_SECONDARY }}
            >
                {label}
                <span aria-hidden="true" className="text-[10px]">
                    {active ? (dir === "asc" ? "↑" : "↓") : "↕"}
                </span>
            </button>
        </th>
    );
}

function TickerAvatar({ ticker }: { ticker: string }) {
    return (
        <span
            className="flex size-7 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white"
            style={{ backgroundColor: "#344054" }}
            aria-hidden="true"
        >
            {ticker.slice(0, 2)}
        </span>
    );
}

/** Mini dual-line: social buzz (emerald) vs price (slate). */
function DivergenceSparkline({ stock }: { stock: Stock }) {
    const price = stock.sparklineData?.price;
    const buzz = stock.sparklineData?.social_velocity;
    if ((!price || price.length < 2) && (!buzz || buzz.length < 2)) {
        return <span style={{ color: TEXT_SECONDARY }}>—</span>;
    }

    const w = 72;
    const h = 28;
    const pad = 2;

    const toPath = (series: number[] | undefined, color: string) => {
        if (!series || series.length < 2) return null;
        const lo = Math.min(...series);
        const hi = Math.max(...series);
        const span = hi - lo || 1;
        const pts = series.map((v, i) => {
            const x = pad + (i / (series.length - 1)) * (w - pad * 2);
            const y = h - pad - ((v - lo) / span) * (h - pad * 2);
            return `${x.toFixed(1)},${y.toFixed(1)}`;
        });
        return (
            <polyline
                key={color}
                fill="none"
                stroke={color}
                strokeWidth="1.5"
                strokeLinejoin="round"
                strokeLinecap="round"
                points={pts.join(" ")}
            />
        );
    };

    return (
        <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true" className="block">
            {toPath(buzz, "#059669")}
            {toPath(price, "#64748B")}
        </svg>
    );
}
