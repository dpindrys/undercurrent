"use client";

import { ArrowDown, ArrowUp, LinkExternal01, XClose } from "@untitledui/icons";
import { Button } from "@/components/base/buttons/button";
import { MetricHelpLabel } from "@/src/components/explore/MetricHelpLabel";
import { isInvestorBuzzReceipt, type Stock } from "@/src/types/stock";
import type { Strategy } from "@/src/types/strategy";
import { formatPriceChangePct, getPriceChangePct } from "@/src/lib/demandStrength";
import {
    computeAlphaGapScore,
    getScoreLabel,
    getStockMetric,
    METRIC_HELP,
    METRIC_SHORT_LABELS,
    SCORE_HELP,
    SCORE_LABELS,
} from "@/src/lib/metrics";
import { classifyStockQuadrant, getBuyingInterest } from "@/src/lib/quadrants";
import { buildWhyHereExplanation } from "@/src/lib/whyHere";
import { cx } from "@/utils/cx";

interface StockDetailPanelProps {
    stock: Stock;
    strategy: Strategy;
    onClose: () => void;
    onRelatedStockSelect: (ticker: string) => void;
    demandThreshold: number;
    priceThresholdPct: number;
}

const DETAIL_METRICS = [
    "socialVelocity",
    "scarcityIntent",
    "breadth",
    "revenueMateriality",
    "volumeSurge",
] as const;

const MEASURE_FILL = "#64748B";
const MEASURE_TRACK = "#EAECF0";
const POSITIVE = "#15803D";
const NEGATIVE = "#B91C1C";
const CAUTION = "#B45309";
const TEXT_PRIMARY = "#101828";
const TEXT_SECONDARY = "#667085";
const BORDER = "#D0D5DD";

function MetricRow({
    label,
    help,
    value,
}: {
    label: string;
    help: string;
    value: number | null | undefined;
}) {
    const missing = typeof value !== "number" || !Number.isFinite(value);
    const display = missing ? "—" : Math.round(value);
    const width = missing ? 0 : Math.min(100, Math.max(0, value));

    return (
        <div>
            <div className="mb-1 flex items-center justify-between gap-3 text-sm">
                <MetricHelpLabel
                    label={label}
                    help={help}
                    className="min-w-0 font-medium"
                    // style via parent text color
                />
                <span className="shrink-0 font-semibold tabular-nums" style={{ color: TEXT_PRIMARY }}>
                    {display}
                    {!missing && <span className="font-normal" style={{ color: TEXT_SECONDARY }}> / 100</span>}
                </span>
            </div>
            <div className="h-1 overflow-hidden rounded-sm" style={{ backgroundColor: MEASURE_TRACK }}>
                <div
                    className="h-full rounded-sm transition-all duration-300"
                    style={{ width: `${width}%`, backgroundColor: missing ? MEASURE_TRACK : MEASURE_FILL }}
                />
            </div>
            {missing && (
                <p className="mt-1 text-[11px]" style={{ color: TEXT_SECONDARY }}>
                    Unavailable
                </p>
            )}
        </div>
    );
}

function formatPrice(value: number): string {
    return `$${value.toFixed(2)}`;
}

export function StockDetailPanel({
    stock,
    strategy,
    onClose,
    onRelatedStockSelect,
    demandThreshold,
    priceThresholdPct,
}: StockDetailPanelProps) {
    const score = computeAlphaGapScore(stock);
    const scoreLabel = getScoreLabel(score);
    const pricePct = getPriceChangePct(stock);
    const priceUp = (pricePct ?? 0) >= 0;
    const whyHere = buildWhyHereExplanation(stock, strategy, demandThreshold, priceThresholdPct);
    const quadrant = classifyStockQuadrant(stock, demandThreshold, priceThresholdPct);
    const buyingInterest = getBuyingInterest(stock);

    return (
        <aside
            className="flex h-full w-[360px] shrink-0 flex-col border-l bg-primary"
            style={{ borderColor: BORDER }}
        >
            <div className="flex items-start justify-between gap-3 border-b p-5" style={{ borderColor: BORDER }}>
                <div className="flex min-w-0 items-start gap-3">
                    <div
                        className="flex size-10 shrink-0 items-center justify-center rounded-md text-sm font-bold text-white"
                        style={{ backgroundColor: "#344054" }}
                    >
                        {stock.ticker.slice(0, 2)}
                    </div>
                    <div className="min-w-0">
                        <p className="text-lg font-semibold" style={{ color: TEXT_PRIMARY }}>
                            {stock.ticker}
                        </p>
                        <p className="text-sm" style={{ color: TEXT_SECONDARY }}>
                            {stock.name}
                        </p>
                        {(typeof stock.currentPrice === "number" || pricePct != null) && (
                            <div className="mt-1.5 flex flex-wrap items-center gap-2">
                                {typeof stock.currentPrice === "number" && (
                                    <span className="text-md font-semibold" style={{ color: TEXT_PRIMARY }}>
                                        {formatPrice(stock.currentPrice)}
                                    </span>
                                )}
                                {pricePct != null && (
                                    <span
                                        className="inline-flex rounded-md px-2 py-0.5 text-xs font-semibold ring-1"
                                        style={{
                                            color: priceUp ? POSITIVE : NEGATIVE,
                                            backgroundColor: priceUp ? "#F0FDF4" : "#FEF2F2",
                                            borderColor: priceUp ? "#BBF7D0" : "#FECACA",
                                        }}
                                    >
                                        {formatPriceChangePct(pricePct)} (30d)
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
                    className="rounded-md p-1.5 hover:bg-secondary"
                    style={{ color: TEXT_SECONDARY }}
                >
                    <XClose className="size-5" />
                </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5">
                {quadrant ? (
                    <div className="mb-4">
                        <p className="text-sm font-semibold" style={{ color: TEXT_PRIMARY }}>
                            {quadrant.heading}
                        </p>
                        <p className="mt-0.5 text-xs" style={{ color: TEXT_SECONDARY }}>
                            {quadrant.meaning}
                        </p>
                        <p
                            className="mt-1 text-xs font-semibold"
                            style={{ color: quadrant.id === "proceed-caution" ? CAUTION : TEXT_PRIMARY }}
                        >
                            {quadrant.action}
                        </p>
                    </div>
                ) : (
                    <p className="mb-4 text-sm" style={{ color: TEXT_SECONDARY }}>
                        Quadrant unavailable — missing 30-day price change.
                    </p>
                )}

                <div className="mb-5 flex gap-3">
                    <Button color="secondary" size="md" className="flex-1">
                        Compare
                    </Button>
                    <Button color="primary" size="md" className="flex-1" iconTrailing={LinkExternal01}>
                        View Full Report
                    </Button>
                </div>

                <div className="mb-5">
                    <MetricHelpLabel
                        label={SCORE_LABELS.opportunity}
                        help={SCORE_HELP.opportunity}
                        className="text-sm font-medium"
                    />
                    <p className="mt-1 text-display-xs font-semibold" style={{ color: TEXT_PRIMARY }}>
                        {score}
                        <span className="text-md font-semibold" style={{ color: TEXT_SECONDARY }}>
                            {" "}
                            · {scoreLabel}
                        </span>
                    </p>
                    <p className="mt-2 text-sm" style={{ color: TEXT_SECONDARY }}>
                        <span className="font-medium" style={{ color: TEXT_PRIMARY }}>
                            {SCORE_LABELS.marketAttention}:
                        </span>{" "}
                        {stock.parityScore}/100
                    </p>
                    <p className="mt-1 text-sm" style={{ color: TEXT_SECONDARY }}>
                        <span className="font-medium" style={{ color: TEXT_PRIMARY }}>
                            Buying Interest:
                        </span>{" "}
                        {buyingInterest}/100
                        <span className="text-xs"> (threshold {demandThreshold})</span>
                    </p>
                </div>

                <div className="space-y-3.5">
                    {DETAIL_METRICS.map((metric) => (
                        <MetricRow
                            key={metric}
                            label={METRIC_SHORT_LABELS[metric]}
                            help={METRIC_HELP[metric]}
                            value={getStockMetric(stock, metric)}
                        />
                    ))}
                </div>

                <section className="mt-6">
                    <h3 className="text-sm font-semibold" style={{ color: TEXT_PRIMARY }}>
                        Why This Stock Appears Here
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed" style={{ color: TEXT_SECONDARY }}>
                        {whyHere}
                    </p>
                </section>

                <section className="mt-6">
                    <h3 className="text-sm font-semibold" style={{ color: TEXT_PRIMARY }}>
                        Real Consumer Proof
                    </h3>
                    {stock.demandSignals.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-1.5">
                            {stock.demandSignals.map((signal) => (
                                <span
                                    key={signal}
                                    className="inline-flex rounded-md px-2 py-1 text-xs font-semibold ring-1"
                                    style={{
                                        color: "#0043A8",
                                        backgroundColor: "#EFF4FF",
                                        borderColor: "#B7D0FF",
                                    }}
                                >
                                    {signal}
                                </span>
                            ))}
                        </div>
                    )}
                    <ul className="mt-4 space-y-3">
                        {stock.socialReceipts
                            .filter((receipt) => typeof receipt === "string" || !isInvestorBuzzReceipt(receipt))
                            .map((receipt, index) => {
                            const signal = typeof receipt === "string" ? "Social Signal" : receipt.signal;
                            const source = typeof receipt === "string" ? "Consumer web" : receipt.source;
                            const quote = typeof receipt === "string" ? receipt : receipt.quote;
                            const url = typeof receipt === "string" ? undefined : receipt.url;

                            return (
                                <li
                                    key={`${stock.ticker}-receipt-${index}`}
                                    className="flex items-start gap-2 text-sm"
                                    style={{ color: TEXT_SECONDARY }}
                                >
                                    <ArrowUp
                                        className="mt-0.5 size-4 shrink-0"
                                        style={{ color: TEXT_SECONDARY }}
                                        aria-hidden="true"
                                    />
                                    <div className="min-w-0">
                                        <div className="mb-1 flex flex-wrap items-center gap-1.5">
                                            <span
                                                className="inline-flex rounded px-1.5 py-0.5 text-xs font-semibold tracking-wide ring-1"
                                                style={{
                                                    color: TEXT_PRIMARY,
                                                    backgroundColor: MEASURE_TRACK,
                                                    borderColor: BORDER,
                                                }}
                                            >
                                                [{signal}]
                                            </span>
                                            <span className="text-xs font-medium">{source}</span>
                                        </div>
                                        {url ? (
                                            <a
                                                href={url}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="text-sm font-medium underline-offset-2 hover:underline"
                                                style={{ color: "#0052CC" }}
                                            >
                                                {quote}
                                            </a>
                                        ) : (
                                            <p className="text-sm">{quote}</p>
                                        )}
                                    </div>
                                </li>
                            );
                        })}
                    </ul>
                </section>

                {stock.institutional && (
                    <section className="mt-6">
                        <h3 className="text-sm font-semibold" style={{ color: TEXT_PRIMARY }}>
                            Institutional Confirmation
                        </h3>
                        <div className="mt-3 space-y-2 text-sm" style={{ color: TEXT_SECONDARY }}>
                            <p>
                                <span className="font-semibold" style={{ color: TEXT_PRIMARY }}>
                                    Insider buying:{" "}
                                </span>
                                {stock.institutional.hasInsiderBuy ? "Yes" : "No"}
                            </p>
                            {stock.institutional.insiderSummary && <p>{stock.institutional.insiderSummary}</p>}
                            {pricePct != null && (
                                <p>
                                    <span className="font-semibold" style={{ color: TEXT_PRIMARY }}>
                                        30-day price change:{" "}
                                    </span>
                                    {formatPriceChangePct(pricePct)}
                                    {stock.isLive ? " (live)" : ""}
                                </p>
                            )}
                        </div>
                    </section>
                )}

                <section className="mt-6">
                    <h3 className="text-sm font-semibold" style={{ color: TEXT_PRIMARY }}>
                        Risks & Deal-Breakers
                    </h3>
                    <ul className="mt-3 space-y-2">
                        {stock.parityRisks.map((risk, index) => (
                            <li
                                key={`${stock.ticker}-risk-${index}`}
                                className="flex items-start gap-2 text-sm"
                                style={{ color: TEXT_SECONDARY }}
                            >
                                <ArrowDown
                                    className="mt-0.5 size-4 shrink-0"
                                    style={{ color: CAUTION }}
                                    aria-hidden="true"
                                />
                                <span>{typeof risk === "string" ? risk : String(risk)}</span>
                            </li>
                        ))}
                    </ul>
                </section>

                <section className="mt-6">
                    <h3 className="text-sm font-semibold" style={{ color: TEXT_PRIMARY }}>
                        Related Stocks
                    </h3>
                    <div className="mt-3 flex flex-wrap gap-2">
                        {stock.relatedStocks.map((ticker) => (
                            <button
                                key={ticker}
                                type="button"
                                onClick={() => onRelatedStockSelect(ticker)}
                                className={cx(
                                    "rounded-md px-3 py-1 text-sm font-semibold ring-1 transition-colors hover:bg-secondary",
                                )}
                                style={{ color: "#0052CC", borderColor: BORDER }}
                            >
                                {ticker}
                            </button>
                        ))}
                    </div>
                </section>
            </div>
        </aside>
    );
}
