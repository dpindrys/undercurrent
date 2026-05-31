"use client";

import { ArrowDown, ArrowUp, LinkExternal01, XClose } from "@untitledui/icons";
import { Button } from "@/components/base/buttons/button";
import type { Stock } from "@/src/types/stock";
import type { Strategy } from "@/src/types/strategy";
import {
    computeUndercurrentScore,
    getScoreLabel,
    getStockMetric,
    METRIC_SHORT_LABELS,
} from "@/src/lib/metrics";
import { cx } from "@/utils/cx";

interface StockDetailPanelProps {
    stock: Stock;
    strategy: Strategy;
    onClose: () => void;
    onRelatedStockSelect: (ticker: string) => void;
}

const DETAIL_METRICS = ["breadth", "momentum", "confirmation", "sentiment", "volumeSurge"] as const;

function ProgressBar({ label, value }: { label: string; value: number }) {
    return (
        <div>
            <div className="mb-1.5 flex items-center justify-between text-sm">
                <span className="text-secondary">{label}</span>
                <span className="font-semibold text-primary">{value}</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-secondary">
                <div
                    className="h-full rounded-full bg-success-solid transition-all duration-300"
                    style={{ width: `${value}%` }}
                />
            </div>
        </div>
    );
}

export function StockDetailPanel({ stock, strategy, onClose, onRelatedStockSelect }: StockDetailPanelProps) {
    const score = computeUndercurrentScore(stock);
    const scoreLabel = getScoreLabel(score);

    const whyHere = `${stock.name} ranks highly on ${METRIC_SHORT_LABELS[strategy.yAxis].toLowerCase()} and ${METRIC_SHORT_LABELS[strategy.xAxis].toLowerCase()} under the ${strategy.name} lens, with elevated ${METRIC_SHORT_LABELS[strategy.bubbleSize].toLowerCase()} confirming active market interest.`;

    return (
        <aside className="flex h-full w-[360px] shrink-0 flex-col border-l border-secondary bg-primary">
            <div className="flex items-start justify-between gap-3 border-b border-secondary p-5">
                <div className="flex items-start gap-3">
                    <div className="flex size-10 items-center justify-center rounded-lg bg-success-solid text-sm font-bold text-white">
                        {stock.ticker.slice(0, 2)}
                    </div>
                    <div>
                        <p className="text-lg font-semibold text-primary">{stock.ticker}</p>
                        <p className="text-sm text-tertiary">{stock.name}</p>
                    </div>
                </div>
                <button
                    type="button"
                    aria-label="Close panel"
                    onClick={onClose}
                    className="rounded-md p-1 text-fg-quaternary hover:bg-primary_hover hover:text-fg-quaternary_hover"
                >
                    <XClose className="size-5" />
                </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5">
                <div className="mb-6">
                    <p className="text-sm text-tertiary">Undercurrent Score</p>
                    <p className="mt-1 text-display-xs font-semibold text-primary">
                        {score}{" "}
                        <span className="text-md font-semibold text-success-primary">{scoreLabel}</span>
                    </p>
                </div>

                <div className="space-y-4">
                    {DETAIL_METRICS.map((metric) => (
                        <ProgressBar
                            key={metric}
                            label={METRIC_SHORT_LABELS[metric]}
                            value={getStockMetric(stock, metric)}
                        />
                    ))}
                </div>

                <section className="mt-6">
                    <h3 className="text-sm font-semibold text-primary">Why This Stock Appears Here</h3>
                    <p className="mt-2 text-sm text-tertiary">{whyHere}</p>
                </section>

                <section className="mt-6">
                    <h3 className="text-sm font-semibold text-primary">Key Drivers</h3>
                    <ul className="mt-3 space-y-2">
                        {stock.drivers.map((driver) => (
                            <li key={driver} className="flex items-start gap-2 text-sm text-secondary">
                                <ArrowUp className="mt-0.5 size-4 shrink-0 text-success-primary" />
                                <span>{driver}</span>
                            </li>
                        ))}
                    </ul>
                </section>

                <section className="mt-6">
                    <h3 className="text-sm font-semibold text-primary">Risks</h3>
                    <ul className="mt-3 space-y-2">
                        {stock.risks.map((risk) => (
                            <li key={risk} className="flex items-start gap-2 text-sm text-secondary">
                                <ArrowDown className="mt-0.5 size-4 shrink-0 text-error-primary" />
                                <span>{risk}</span>
                            </li>
                        ))}
                    </ul>
                </section>

                <section className="mt-6">
                    <h3 className="text-sm font-semibold text-primary">Related Stocks</h3>
                    <div className="mt-3 flex flex-wrap gap-2">
                        {stock.relatedStocks.map((ticker) => (
                            <button
                                key={ticker}
                                type="button"
                                onClick={() => onRelatedStockSelect(ticker)}
                                className={cx(
                                    "rounded-full px-3 py-1 text-sm font-semibold ring-1 ring-brand-solid text-brand-secondary",
                                    "hover:bg-brand-primary transition-colors",
                                )}
                            >
                                {ticker}
                            </button>
                        ))}
                    </div>
                </section>
            </div>

            <div className="flex gap-3 border-t border-secondary p-5">
                <Button color="secondary" size="md" className="flex-1">
                    Compare
                </Button>
                <Button color="primary" size="md" className="flex-1" iconTrailing={LinkExternal01}>
                    View Full Report
                </Button>
            </div>
        </aside>
    );
}
