"use client";

import type { Stock } from "@/src/types/stock";
import { computeAlphaGapScore, getScoreLabel, METRIC_SHORT_LABELS, SCORE_LABELS } from "@/src/lib/metrics";
import { cx } from "@/utils/cx";

interface WatchlistPanelProps {
    stocks: Stock[];
    selectedTicker: string;
    onStockSelect: (ticker: string) => void;
    signalDate: string | null;
    isLive: boolean;
    isLoading: boolean;
}

export function WatchlistPanel({
    stocks,
    selectedTicker,
    onStockSelect,
    signalDate,
    isLive,
    isLoading,
}: WatchlistPanelProps) {
    const ranked = [...stocks].sort((a, b) => computeAlphaGapScore(b) - computeAlphaGapScore(a));

    return (
        <section className="rounded-xl bg-primary ring-1 ring-secondary">
            <div className="flex flex-wrap items-end justify-between gap-3 border-b border-secondary px-6 py-4">
                <div>
                    <h2 className="text-md font-semibold text-primary">Watchlist</h2>
                    <p className="mt-1 text-sm text-secondary">
                        {isLoading
                            ? "Loading live signals…"
                            : isLive
                              ? `Live Social Arbitrage names ranked by ${SCORE_LABELS.opportunity}${signalDate ? ` · ${signalDate}` : ""}`
                              : "Mock watchlist (no live daily_signals yet)"}
                    </p>
                </div>
                <p className="text-xs font-semibold text-secondary">{ranked.length} names</p>
            </div>

            <div className="overflow-x-auto">
                <table className="min-w-full text-left text-sm">
                    <thead className="bg-secondary text-xs font-semibold uppercase tracking-wide text-secondary">
                        <tr>
                            <th className="px-6 py-3">Ticker</th>
                            <th className="px-4 py-3">Opportunity</th>
                            <th className="px-4 py-3">{METRIC_SHORT_LABELS.socialVelocity}</th>
                            <th className="px-4 py-3">{METRIC_SHORT_LABELS.scarcityIntent}</th>
                            <th className="px-4 py-3">30D Δ</th>
                            <th className="px-4 py-3">{SCORE_LABELS.marketAttention}</th>
                            <th className="px-4 py-3">Source</th>
                        </tr>
                    </thead>
                    <tbody>
                        {ranked.map((stock) => {
                            const alpha = computeAlphaGapScore(stock);
                            const selected = stock.ticker === selectedTicker;
                            const priceLabel =
                                typeof stock.priceChange30d === "number"
                                    ? `${stock.priceChange30d >= 0 ? "+" : ""}${(stock.priceChange30d * 100).toFixed(1)}%`
                                    : "—";

                            return (
                                <tr
                                    key={stock.ticker}
                                    className={cx(
                                        "cursor-pointer border-t border-secondary transition-colors",
                                        selected ? "bg-brand-primary" : "hover:bg-primary_hover",
                                    )}
                                    onClick={() => onStockSelect(stock.ticker)}
                                >
                                    <td className="px-6 py-3">
                                        <p className="font-semibold text-primary">{stock.ticker}</p>
                                        <p className="text-xs text-secondary">{stock.name}</p>
                                    </td>
                                    <td className="px-4 py-3">
                                        <span className="font-semibold text-primary">{alpha}</span>
                                        <span className="ml-2 text-xs text-secondary">· {getScoreLabel(alpha)}</span>
                                    </td>
                                    <td className="px-4 py-3 text-secondary">{stock.socialVelocity}</td>
                                    <td className="px-4 py-3 text-secondary">{stock.scarcityIntent}</td>
                                    <td className="px-4 py-3 text-secondary">{priceLabel}</td>
                                    <td className="px-4 py-3 text-secondary">{stock.parityScore}</td>
                                    <td className="px-4 py-3">
                                        <span
                                            className={cx(
                                                "inline-flex rounded-md px-2 py-0.5 text-xs font-semibold ring-1",
                                                stock.isLive
                                                    ? "bg-utility-green-50 text-utility-green-700 ring-utility-green-200"
                                                    : "bg-secondary text-secondary ring-secondary",
                                            )}
                                        >
                                            {stock.isLive ? "Live" : "Mock"}
                                        </span>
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
