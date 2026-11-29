"use client";

import { ArrowDown, ArrowUp, LinkExternal01, XClose } from "@untitledui/icons";
import { Button } from "@/components/base/buttons/button";
import { MetricHelpLabel } from "@/src/components/explore/MetricHelpLabel";
import type { Stock } from "@/src/types/stock";
import type { Strategy } from "@/src/types/strategy";
import {
    computeAlphaGapScore,
    getParityBadgeStyle,
    getScoreLabel,
    getStockMetric,
    METRIC_HELP,
    METRIC_SHORT_LABELS,
    SCORE_HELP,
    SCORE_LABELS,
} from "@/src/lib/metrics";
import { buildWhyHereExplanation } from "@/src/lib/whyHere";
import { cx } from "@/utils/cx";

interface StockDetailPanelProps {
    stock: Stock;
    strategy: Strategy;
    onClose: () => void;
    onRelatedStockSelect: (ticker: string) => void;
}

const DETAIL_METRICS = [
    "socialVelocity",
    "scarcityIntent",
    "breadth",
    "revenueMateriality",
    "volumeSurge",
] as const;

function ProgressBar({ label, help, value }: { label: string; help: string; value: number }) {
    return (
        <div>
            <div className="mb-1.5 flex items-center justify-between gap-3 text-sm">
                <MetricHelpLabel label={label} help={help} className="min-w-0 font-medium text-secondary" />
                <span className="shrink-0 font-semibold text-primary">{value}</span>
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

function formatPrice(value: number): string {
    return `$${value.toFixed(2)}`;
}

function formatPriceChange(value: number): string {
    const pct = value * 100;
    return `${pct >= 0 ? "+" : ""}${pct.toFixed(1)}% (30d)`;
}

export function StockDetailPanel({ stock, strategy, onClose, onRelatedStockSelect }: StockDetailPanelProps) {
    const score = computeAlphaGapScore(stock);
    const scoreLabel = getScoreLabel(score);
    const parityBadge = getParityBadgeStyle(stock.parityScore);
    const priceUp = (stock.priceChange30d ?? 0) >= 0;
    const whyHere = buildWhyHereExplanation(stock, strategy);

    return (
        <aside className="flex h-full w-[360px] shrink-0 flex-col border-l border-secondary bg-primary">
            <div className="flex items-start justify-between gap-3 border-b border-secondary p-5">
                <div className="flex min-w-0 items-start gap-3">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-success-solid text-sm font-bold text-white">
                        {stock.ticker.slice(0, 2)}
                    </div>
                    <div className="min-w-0">
                        <p className="text-lg font-semibold text-primary">{stock.ticker}</p>
                        <p className="text-sm text-secondary">{stock.name}</p>
                        {(typeof stock.currentPrice === "number" || typeof stock.priceChange30d === "number") && (
                            <div className="mt-1.5 flex flex-wrap items-center gap-2">
                                {typeof stock.currentPrice === "number" && (
                                    <span className="text-md font-semibold text-primary">{formatPrice(stock.currentPrice)}</span>
                                )}
                                {typeof stock.priceChange30d === "number" && (
                                    <span
                                        className={cx(
                                            "inline-flex rounded-md px-2 py-0.5 text-xs font-semibold ring-1",
                                            priceUp
                                                ? "bg-utility-green-50 text-utility-green-700 ring-utility-green-200"
                                                : "bg-utility-red-50 text-utility-red-700 ring-utility-red-200",
                                        )}
                                    >
                                        {formatPriceChange(stock.priceChange30d)}
                                    </span>
                                )}
                            </div>
                        )}
                    </div>
                </div>
                <button
                    type="button"
                    aria-label="Close panel"
                    onClick={onClose}
                    className="rounded-md p-1.5 text-fg-secondary hover:bg-primary_hover hover:text-fg-secondary_hover"
                >
                    <XClose className="size-5" />
                </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5">
                <div className="mb-6">
                    <MetricHelpLabel
                        label={SCORE_LABELS.opportunity}
                        help={SCORE_HELP.opportunity}
                        className="text-sm font-medium text-secondary"
                    />
                    <p className="mt-1 text-display-xs font-semibold text-primary">
                        {score}
                        <span className="text-md font-semibold text-utility-green-700"> · {scoreLabel}</span>
                    </p>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                        <span
                            className="inline-flex max-w-full items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-black/10"
                            style={{ backgroundColor: parityBadge.backgroundColor, color: parityBadge.color }}
                        >
                            {SCORE_LABELS.marketAttention}: {stock.parityScore}/100
                        </span>
                        <MetricHelpLabel
                            help={SCORE_HELP.marketAttention}
                            helpTitle={SCORE_LABELS.marketAttention}
                        />
                    </div>
                </div>

                <div className="space-y-4">
                    {DETAIL_METRICS.map((metric) => (
                        <ProgressBar
                            key={metric}
                            label={METRIC_SHORT_LABELS[metric]}
                            help={METRIC_HELP[metric]}
                            value={getStockMetric(stock, metric)}
                        />
                    ))}
                </div>

                <section className="mt-6">
                    <h3 className="text-sm font-semibold text-primary">Why This Stock Appears Here</h3>
                    <p className="mt-2 text-sm text-secondary">{whyHere}</p>
                </section>

                <section className="mt-6">
                    <h3 className="text-sm font-semibold text-primary">Real Consumer Proof</h3>
                    {stock.demandSignals.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-1.5">
                            {stock.demandSignals.map((signal) => (
                                <span
                                    key={signal}
                                    className="inline-flex rounded-md bg-utility-brand-50 px-2 py-1 text-xs font-semibold text-utility-brand-700 ring-1 ring-utility-brand-200"
                                >
                                    {signal}
                                </span>
                            ))}
                        </div>
                    )}
                    <ul className="mt-4 space-y-3">
                        {stock.socialReceipts.map((receipt, index) => {
                            const signal = typeof receipt === "string" ? "Social Signal" : receipt.signal;
                            const source = typeof receipt === "string" ? "Consumer web" : receipt.source;
                            const quote = typeof receipt === "string" ? receipt : receipt.quote;
                            const url = typeof receipt === "string" ? undefined : receipt.url;

                            return (
                                <li key={`${stock.ticker}-receipt-${index}`} className="flex items-start gap-2 text-sm text-secondary">
                                    <ArrowUp className="mt-0.5 size-4 shrink-0 text-utility-green-700" aria-hidden="true" />
                                    <div className="min-w-0">
                                        <div className="mb-1 flex flex-wrap items-center gap-1.5">
                                            <span className="inline-flex rounded bg-utility-green-50 px-1.5 py-0.5 text-xs font-semibold tracking-wide text-utility-green-700 ring-1 ring-utility-green-200">
                                                [{signal}]
                                            </span>
                                            <span className="text-xs font-medium text-secondary">{source}</span>
                                        </div>
                                        {url ? (
                                            <a
                                                href={url}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="text-sm font-medium text-brand-secondary underline-offset-2 hover:underline"
                                            >
                                                {quote}
                                            </a>
                                        ) : (
                                            <p className="text-sm text-secondary">{quote}</p>
                                        )}
                                    </div>
                                </li>
                            );
                        })}
                    </ul>
                </section>

                {stock.institutional && (
                    <section className="mt-6">
                        <h3 className="text-sm font-semibold text-primary">Institutional Confirmation</h3>
                        <div className="mt-3 space-y-2 text-sm text-secondary">
                            <p>
                                <span className="font-semibold text-primary">Insider buying: </span>
                                {stock.institutional.hasInsiderBuy ? "Yes" : "No"}
                            </p>
                            {stock.institutional.insiderSummary && <p>{stock.institutional.insiderSummary}</p>}
                            {typeof stock.priceChange30d === "number" && (
                                <p>
                                    <span className="font-semibold text-primary">30-day price change: </span>
                                    {`${stock.priceChange30d >= 0 ? "+" : ""}${(stock.priceChange30d * 100).toFixed(1)}%`}
                                    {stock.isLive ? " (live)" : ""}
                                </p>
                            )}
                        </div>
                    </section>
                )}

                <section className="mt-6">
                    <h3 className="text-sm font-semibold text-primary">Risks & Deal-Breakers</h3>
                    <ul className="mt-3 space-y-2">
                        {stock.parityRisks.map((risk, index) => (
                            <li key={`${stock.ticker}-risk-${index}`} className="flex items-start gap-2 text-sm text-secondary">
                                <ArrowDown className="mt-0.5 size-4 shrink-0 text-error-primary" aria-hidden="true" />
                                <span>{typeof risk === "string" ? risk : String(risk)}</span>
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
                                    "rounded-full px-3 py-1 text-sm font-semibold text-brand-secondary ring-1 ring-brand-solid",
                                    "transition-colors hover:bg-brand-primary",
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
