"use client";

import Link from "next/link";
import { useState, type MouseEvent } from "react";
import { Share04 } from "@untitledui/icons";
import { CompanyLogo } from "@/src/components/discovery/CompanyLogo";
import type { SignalCardModel, UnpricedGapTier } from "@/src/lib/signalCards";
import { cx } from "@/utils/cx";

function gapAccent(tier: UnpricedGapTier) {
    switch (tier) {
        case "wide":
            return "border-t-emerald-500";
        case "narrowing":
            return "border-t-amber-500";
        case "priced-in":
            return "border-t-rose-500";
    }
}

function gapBadgeClass(tier: UnpricedGapTier) {
    switch (tier) {
        case "wide":
            return "bg-emerald-100 text-emerald-800 ring-emerald-200";
        case "narrowing":
            return "bg-amber-100 text-amber-900 ring-amber-200";
        case "priced-in":
            return "bg-rose-100 text-rose-800 ring-rose-200";
    }
}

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
    const accentClass = gapAccent(card.unpricedGapTier);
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
            title={`Unpriced Gap ${card.unpricedGap}/100 · ${card.unpricedGapLabel}`}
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

            <div className="mt-4 shrink-0 rounded-xl border border-slate-200 bg-white px-4 py-3.5">
                <p className="text-xs font-semibold tracking-[0.14em] text-slate-500 uppercase">
                    Unpriced Gap
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2.5">
                    <p className="text-3xl font-bold tracking-tight text-slate-950">
                        {card.unpricedGap}
                        <span className="text-base font-semibold text-slate-500">/100</span>
                    </p>
                    <span
                        className={cx(
                            "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1",
                            gapBadgeClass(card.unpricedGapTier),
                        )}
                    >
                        {card.unpricedGapLabel}
                    </span>
                </div>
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
