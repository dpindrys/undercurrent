"use client";

import Link from "next/link";
import { useState, type MouseEvent } from "react";
import { HelpCircle, Share04 } from "@untitledui/icons";
import { CompanyLogo } from "@/src/components/discovery/CompanyLogo";
import {
    UNPRICED_SCORE_TOOLTIP,
    unpricedGapAccentClass,
    unpricedGapBadgeClass,
    unpricedGapLabelClass,
    unpricedGapPanelClass,
    unpricedScoreBreakdown,
    type SignalCardModel,
} from "@/src/lib/signalCards";
import { cx } from "@/utils/cx";

const EMPTY_QUOTE_FALLBACK = "No quote text captured for this receipt yet.";

function receiptQuoteText(quote: string | null | undefined, isSummary: boolean): string {
    const trimmed = (quote ?? "").trim();
    if (trimmed) return isSummary ? trimmed : `“${trimmed}”`;
    return EMPTY_QUOTE_FALLBACK;
}

interface SignalCardProps {
    card: SignalCardModel;
    href?: string;
    showShare?: boolean;
    className?: string;
    /** Kept for call-site compatibility; homepage cards no longer surface Buying Buzz. */
    totalBrands?: number;
}

export function SignalCard({
    card,
    href,
    showShare = true,
    className,
}: SignalCardProps) {
    const accentClass = unpricedGapAccentClass(card.unpricedGapTier);
    const [copied, setCopied] = useState(false);
    const priceLabel =
        typeof card.currentPrice === "number" ? `$${card.currentPrice.toFixed(2)}` : "—";

    async function handleShare(event: MouseEvent) {
        event.preventDefault();
        event.stopPropagation();
        const url = `${window.location.origin}${card.sharePath}`;
        try {
            await navigator.clipboard.writeText(url);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1800);
        } catch {
            setCopied(false);
        }
    }

    const body = (
        <article
            title={`Unpriced score ${card.unpricedGap}/100 · ${card.unpricedGapLabel}`}
            className={cx(
                "flex aspect-[4/5] h-full flex-col overflow-hidden rounded-2xl border border-slate-200 border-t-4 bg-white p-5 shadow-sm transition hover:shadow-md",
                accentClass,
                className,
            )}
        >
            <header className="flex shrink-0 items-start gap-3">
                <CompanyLogo
                    ticker={card.ticker}
                    company={card.company}
                    domain={card.domain}
                    size={40}
                />
                <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                        <span className="text-base font-bold tracking-tight text-slate-900">
                            {card.ticker}
                        </span>
                        <span className="truncate text-sm text-slate-600">{card.company}</span>
                    </div>
                    <p className="mt-1 text-sm font-semibold text-slate-900">{priceLabel}</p>
                </div>
            </header>

            <p className="mt-4 line-clamp-2 shrink-0 text-[15px] leading-snug font-semibold break-words text-slate-900">
                {card.editorialSummary}
            </p>

            <div
                className={cx(
                    "mt-4 shrink-0 border-l-4 px-4 py-3.5",
                    unpricedGapPanelClass(card.unpricedGapTier),
                )}
            >
                <div className="flex items-stretch justify-between gap-3">
                    <div className="flex min-w-0 flex-col justify-between gap-2">
                        <p
                            className={cx(
                                "inline-flex items-center gap-1 text-xs font-semibold tracking-[0.16em] uppercase",
                                unpricedGapLabelClass(card.unpricedGapTier),
                            )}
                        >
                            Unpriced score
                            <span
                                className="inline-flex"
                                title={UNPRICED_SCORE_TOOLTIP}
                                aria-label={UNPRICED_SCORE_TOOLTIP}
                            >
                                <HelpCircle className="size-3.5 opacity-70" aria-hidden="true" />
                            </span>
                        </p>
                        <span
                            className={cx(
                                "inline-flex w-fit items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1",
                                unpricedGapBadgeClass(card.unpricedGapTier),
                            )}
                        >
                            {card.unpricedGapLabel}
                        </span>
                    </div>
                    <p className="flex items-center justify-end self-stretch text-right text-4xl leading-none font-semibold tracking-tight text-slate-950">
                        {card.unpricedGap}
                        <span className="text-lg font-semibold text-slate-500">/100</span>
                    </p>
                </div>
                <p className="mt-2.5 text-[11px] leading-snug font-medium text-slate-600">
                    {unpricedScoreBreakdown(card.buyingBuzz, card.priceChange30d)}
                </p>
            </div>

            <div className="mt-4 min-h-0 flex-1 overflow-hidden">
                {card.featuredReceipt ? (
                    <blockquote className="flex h-full min-h-0 flex-col overflow-hidden rounded-xl bg-white px-3 py-2.5 ring-1 ring-slate-200/70">
                        <p className="shrink-0 text-xs font-semibold text-slate-600">
                            {card.featuredReceipt.source}
                        </p>
                        <p className="mt-1 min-h-0 flex-1 overflow-hidden text-sm leading-snug text-slate-800 [display:-webkit-box] [-webkit-box-orient:vertical] [-webkit-line-clamp:4]">
                            {receiptQuoteText(
                                card.featuredReceipt.quote,
                                card.featuredReceipt.signal === "Channel Summary",
                            )}
                        </p>
                    </blockquote>
                ) : (
                    <div className="rounded-xl bg-white px-3 py-2.5 text-sm text-slate-600 ring-1 ring-slate-200/60">
                        No live consumer receipt for this signal date yet.
                    </div>
                )}
            </div>

            <footer className="relative z-10 mt-auto flex shrink-0 items-center justify-between gap-2 border-t border-slate-200/80 bg-white pt-3">
                <span className="truncate text-xs font-medium text-slate-600">
                    undercurrent.app{card.sharePath}
                </span>
                {showShare && (
                    <button
                        type="button"
                        onClick={handleShare}
                        className="inline-flex shrink-0 items-center gap-1 rounded-md bg-white px-2 py-1 text-xs font-semibold text-slate-800 ring-1 ring-slate-300"
                    >
                        <Share04 className="size-3.5" aria-hidden="true" />
                        {copied ? "Copied" : "Share"}
                    </button>
                )}
            </footer>
        </article>
    );

    if (href) {
        return (
            <Link
                href={href}
                className="block h-full rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
            >
                {body}
            </Link>
        );
    }
    return body;
}
