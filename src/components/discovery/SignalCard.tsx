"use client";

import Link from "next/link";
import { useState, type MouseEvent } from "react";
import { Share04 } from "@untitledui/icons";
import { CompanyLogo } from "@/src/components/discovery/CompanyLogo";
import {
    buyingBuzzTooltip,
    buyingBuzzTier,
    buyingBuzzTierHint,
    buyingBuzzTierLabel,
    type SignalCardModel,
} from "@/src/lib/signalCards";
import { cx } from "@/utils/cx";

function bandStyles(band: SignalCardModel["band"]) {
    switch (band) {
        case "unpriced":
            return "border-emerald-200 bg-gradient-to-b from-emerald-50 to-white";
        case "catching-on":
            return "border-amber-200 bg-gradient-to-b from-amber-50 to-white";
        case "priced-in":
            return "border-rose-200 bg-gradient-to-b from-rose-50 to-white";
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
    /** Live universe size for the Buying Buzz tooltip. */
    totalBrands?: number;
}

export function SignalCard({
    card,
    href,
    showShare = true,
    className,
    totalBrands = 65,
}: SignalCardProps) {
    const bandClass = bandStyles(card.band);
    const buzzTier = buyingBuzzTier(card.buyingBuzz);
    const buzzTierLabel = buyingBuzzTierLabel(buzzTier);
    const buzzTierHint = buyingBuzzTierHint(buzzTier);
    const buzzTooltip = buyingBuzzTooltip(totalBrands);
    const [copied, setCopied] = useState(false);
    const priceLabel =
        typeof card.currentPrice === "number" ? `$${card.currentPrice.toFixed(2)}` : "—";
    const moveLabel = `${card.priceChange30d >= 0 ? "+" : ""}${card.priceChange30d.toFixed(1)}%`;
    const movePositive = card.priceChange30d >= 0;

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
            title={`${card.bandLabel} · ${card.pricedInPct}% priced in`}
            className={cx(
                "flex aspect-[4/5] h-full flex-col overflow-hidden rounded-2xl border p-5 shadow-sm transition hover:shadow-md",
                bandClass,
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
                        <span className="text-base font-bold tracking-tight text-slate-900">{card.ticker}</span>
                        <span className="truncate text-sm text-slate-600">{card.company}</span>
                    </div>
                    <p className="mt-1 text-sm font-semibold text-slate-900">{priceLabel}</p>
                </div>
            </header>

            <p className="mt-4 line-clamp-2 shrink-0 text-[15px] leading-snug font-semibold break-words text-slate-900">
                {card.editorialSummary}
            </p>

            <div className="mt-4 grid shrink-0 grid-cols-2 gap-2">
                <div
                    className="rounded-xl bg-white/80 px-3 py-2.5 ring-1 ring-slate-200/80"
                    title={buzzTooltip}
                >
                    <p className="text-xs font-semibold tracking-wide text-slate-600 uppercase">
                        Buying Buzz
                    </p>
                    <p className="mt-1 text-lg font-bold text-slate-900">
                        {card.buyingBuzz}
                        <span className="text-sm font-semibold text-slate-500">/100</span>
                    </p>
                    <p
                        className="mt-0.5 text-[11px] font-semibold text-slate-700"
                        title={`${buzzTierLabel}: ${buzzTierHint}. ${buzzTooltip}`}
                    >
                        {buzzTierLabel}
                    </p>
                </div>
                <div className="rounded-xl bg-white/80 px-3 py-2.5 ring-1 ring-slate-200/80">
                    <p className="text-xs font-semibold tracking-wide text-slate-600 uppercase">
                        30d Stock Move
                    </p>
                    <p
                        className={cx(
                            "mt-1 text-lg font-bold",
                            movePositive ? "text-emerald-700" : "text-red-700",
                        )}
                    >
                        {moveLabel}
                    </p>
                </div>
            </div>

            <div className="mt-4 min-h-0 flex-1 overflow-hidden">
                {card.featuredReceipt ? (
                    <blockquote className="flex h-full min-h-0 flex-col overflow-hidden rounded-xl bg-white/80 px-3 py-2.5 ring-1 ring-slate-200/70">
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
                    <div className="rounded-xl bg-white/70 px-3 py-2.5 text-sm text-slate-600 ring-1 ring-slate-200/60">
                        No live consumer receipt for this signal date yet.
                    </div>
                )}
            </div>

            <footer className="relative z-10 mt-auto flex shrink-0 items-center justify-between gap-2 border-t border-slate-200/80 bg-white/90 pt-3 backdrop-blur-[2px]">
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
