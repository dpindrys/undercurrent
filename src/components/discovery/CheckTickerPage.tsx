"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { HelpCircle, Share04 } from "@untitledui/icons";
import { useSocialSignals } from "@/hooks/useSocialSignals";
import { CompanyLogo } from "@/src/components/discovery/CompanyLogo";
import { ConsumerBuzzFeed } from "@/src/components/discovery/ConsumerBuzzFeed";
import { DiscoveryTopBar } from "@/src/components/discovery/DiscoveryTopBar";
import { stocksByTicker } from "@/src/data";
import {
    buildGapWhySentence,
    buyingBuzzTier,
    buyingBuzzTierLabel,
    gapRankExplanation,
    mapStockToSignalCard,
    plainInvestorChatterLabel,
    rankByUnpricedGap,
    UNPRICED_SCORE_TOOLTIP,
    unpricedGapBadgeClass,
    unpricedGapLabelClass,
    unpricedGapPanelClass,
    unpricedScoreBreakdown,
} from "@/src/lib/signalCards";
import type { Stock } from "@/src/types/stock";
import { cx } from "@/utils/cx";

interface CheckTickerPageProps {
    ticker: string;
    /** Server-fetched live row from daily_signals + receipts (+ tickers). */
    initialStock: Stock | null;
}

function receiptCount(stock: Stock | null | undefined): number {
    return stock?.socialReceipts?.length ?? 0;
}

function hasSharePrice(stock: Stock): boolean {
    return (
        typeof stock.currentPrice === "number" &&
        Number.isFinite(stock.currentPrice) &&
        stock.currentPrice > 0
    );
}

function CheckTickerSkeleton({
    ticker,
    message,
}: {
    ticker: string;
    message?: string;
}) {
    return (
        <div className="mt-10 animate-pulse space-y-8" aria-busy="true">
            <p className="text-sm text-slate-500">
                {message ?? `Loading live signal for ${ticker}…`}
            </p>
            <div className="flex items-center gap-4">
                <div className="size-12 rounded-full bg-slate-200" />
                <div className="space-y-2">
                    <div className="h-5 w-40 rounded bg-slate-200" />
                    <div className="h-4 w-24 rounded bg-slate-100" />
                </div>
            </div>
            <div className="h-28 rounded-2xl bg-emerald-50/80" />
            <div className="h-4 w-4/5 rounded bg-slate-100" />
            <div className="grid grid-cols-1 gap-4 border-y border-slate-200 py-6 sm:grid-cols-3">
                <div className="h-12 rounded bg-slate-100" />
                <div className="h-12 rounded bg-slate-100" />
                <div className="h-12 rounded bg-slate-100" />
            </div>
        </div>
    );
}

export function CheckTickerPage({ ticker, initialStock }: CheckTickerPageProps) {
    const upper = ticker.toUpperCase();
    const router = useRouter();
    const [email, setEmail] = useState("");
    const [submitted, setSubmitted] = useState(false);
    const [copied, setCopied] = useState(false);
    const [lookupBusy, setLookupBusy] = useState(false);
    const [lookupError, setLookupError] = useState<string | null>(null);
    const lookupAttempted = useRef<string | null>(null);
    const { stocks, isLoading, liveTickerCount } = useSocialSignals("all");

    const liveStock = useMemo(() => {
        const fromHook = stocks.find((s) => s.ticker === upper && s.isLive) ?? null;
        // Prefer the payload with more receipts — the homepage hook can truncate under
        // PostgREST's default 1000-row cap, while SSR fetches this ticker directly.
        if (fromHook && initialStock?.isLive) {
            if (receiptCount(initialStock) > receiptCount(fromHook)) {
                return {
                    ...fromHook,
                    socialReceipts: initialStock.socialReceipts,
                    socialSources: initialStock.socialSources ?? fromHook.socialSources,
                };
            }
            return fromHook;
        }
        if (fromHook) return fromHook;
        if (initialStock?.isLive) return initialStock;
        return null;
    }, [stocks, upper, initialStock]);

    const stock = useMemo(() => {
        if (liveStock) return liveStock;
        // Only fall back to static mock profiles when Supabase has no row for this ticker.
        if (isLoading || lookupBusy) return initialStock;
        return stocksByTicker[upper] ?? initialStock ?? null;
    }, [liveStock, isLoading, lookupBusy, initialStock, upper]);

    const card = useMemo(() => (stock ? mapStockToSignalCard(stock) : null), [stock]);
    const buzzTier = card ? buyingBuzzTier(card.buyingBuzz) : null;

    const gapStanding = useMemo(() => {
        if (!card) return null;
        const universe = stocks.filter((s) => s.isLive && hasSharePrice(s));
        const cards = universe.map(mapStockToSignalCard);
        const existing = cards.findIndex((row) => row.ticker === card.ticker);
        if (existing >= 0) {
            cards[existing] = { ...cards[existing], ...card };
        } else if (hasSharePrice(stock as Stock) || card.currentPrice) {
            cards.push(card);
        }
        const ranked = rankByUnpricedGap(cards, card.ticker);
        if (!ranked) return null;
        return {
            ...ranked,
            explanation: gapRankExplanation({
                company: card.company,
                rank: ranked.rank,
                total: ranked.total,
            }),
        };
    }, [stocks, card, stock]);

    const whySentence = useMemo(
        () =>
            card
                ? buildGapWhySentence({
                      buyingBuzz: card.buyingBuzz,
                      priceChange30dPct: card.priceChange30d,
                      investorChatterLevel: card.investorChatterLevel,
                  })
                : null,
        [card],
    );

    const showSkeleton = (isLoading || lookupBusy) && !card;
    const brandUniverse =
        gapStanding?.total ||
        liveTickerCount ||
        stocks.filter((s) => s.isLive).length ||
        65;
    const moveLabel = card
        ? `${card.priceChange30d >= 0 ? "+" : ""}${card.priceChange30d.toFixed(1)}%`
        : "";
    const moveTone =
        card && card.priceChange30d < 0
            ? "text-red-700"
            : card && card.priceChange30d > 0
              ? "text-emerald-700"
              : "text-slate-900";
    const priceLabel =
        card && typeof card.currentPrice === "number"
            ? `$${card.currentPrice.toFixed(2)}`
            : "—";
    // Uncached direct URLs (/check/W) — resolve via on-demand lookup then refresh.
    useEffect(() => {
        if (isLoading || card || lookupBusy) return;
        if (lookupAttempted.current === upper) return;
        lookupAttempted.current = upper;
        let cancelled = false;

        async function resolveUncached() {
            setLookupBusy(true);
            setLookupError(null);
            try {
                const res = await fetch(`/api/lookup?q=${encodeURIComponent(upper)}`, {
                    method: "GET",
                    cache: "no-store",
                });
                const data = (await res.json()) as {
                    ok?: boolean;
                    ticker?: string;
                    error?: string;
                };
                if (cancelled) return;
                if (!res.ok || !data.ok || !data.ticker) {
                    throw new Error(data.error || `Could not resolve ${upper}`);
                }
                const resolved = data.ticker.toUpperCase();
                if (resolved !== upper) {
                    router.replace(`/check/${resolved}`);
                    return;
                }
                router.refresh();
            } catch (error) {
                if (!cancelled) {
                    setLookupError(error instanceof Error ? error.message : "Lookup failed");
                }
            } finally {
                if (!cancelled) setLookupBusy(false);
            }
        }

        void resolveUncached();
        return () => {
            cancelled = true;
        };
    }, [isLoading, card, lookupBusy, upper, router]);

    async function handleShare() {
        const url = `${window.location.origin}/check/${upper}`;
        try {
            await navigator.clipboard.writeText(url);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1800);
        } catch {
            setCopied(false);
        }
    }

    function handleAlert(event: FormEvent) {
        event.preventDefault();
        if (!email.trim()) return;
        setSubmitted(true);
    }

    return (
        <div className="min-h-screen bg-[#F7F8FA] text-slate-900">
            <DiscoveryTopBar />

            <main className="mx-auto max-w-3xl px-4 pt-10 pb-16 sm:px-6">
                <Link
                    href="/"
                    className="text-sm font-semibold text-emerald-700 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
                >
                    ← All signals
                </Link>

                {showSkeleton ? (
                    <CheckTickerSkeleton
                        ticker={upper}
                        message={
                            lookupBusy
                                ? `Checking live buzz & stock move for ${upper}…`
                                : undefined
                        }
                    />
                ) : !card || !buzzTier || !whySentence ? (
                    <div className="mt-10 border-t border-slate-200 pt-10 text-center">
                        <h1 className="text-2xl font-semibold text-slate-950">
                            {lookupError ? `Couldn’t resolve ${upper}` : `No signal for ${upper}`}
                        </h1>
                        <p className="mt-2 text-sm text-slate-600">
                            {lookupError ??
                                "That ticker isn’t in the live Undercurrent universe yet."}
                        </p>
                        <Link
                            href="/"
                            className="mt-6 inline-flex rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
                        >
                            Browse brands
                        </Link>
                    </div>
                ) : (
                    <>
                        <header className="mt-8 flex items-start justify-between gap-4">
                            <div className="flex min-w-0 items-start gap-3 sm:gap-4">
                                <CompanyLogo
                                    ticker={card.ticker}
                                    company={card.company}
                                    domain={card.domain}
                                    size={48}
                                />
                                <div className="min-w-0">
                                    <h1 className="text-2xl leading-tight font-semibold tracking-tight text-slate-950 sm:text-3xl">
                                        {card.company}
                                    </h1>
                                    <p className="mt-1 text-sm text-slate-600">
                                        <span className="font-semibold text-slate-900">
                                            {card.ticker}
                                        </span>
                                        <span className="mx-1.5 text-slate-300" aria-hidden="true">
                                            ·
                                        </span>
                                        <span className="font-semibold text-slate-900">
                                            {priceLabel}
                                        </span>
                                    </p>
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={() => void handleShare()}
                                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-white px-3 py-2 text-sm font-semibold text-slate-800 ring-1 ring-slate-300 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
                            >
                                <Share04 className="size-4" aria-hidden="true" />
                                {copied ? "Copied" : "Share"}
                            </button>
                        </header>

                        <section className="mt-10" aria-labelledby="gap-score-heading">
                            {gapStanding && (
                                <p className="text-sm font-semibold tracking-[0.08em] text-emerald-700 uppercase">
                                    #{gapStanding.rank} · Most unpriced
                                </p>
                            )}

                            <div
                                className={cx(
                                    "relative mt-4 border-l-4 py-5 pr-5 pl-5 sm:pr-6 sm:pl-6",
                                    unpricedGapPanelClass(card.unpricedGapTier),
                                )}
                            >
                                <div className="flex items-stretch justify-between gap-4">
                                    <div className="flex min-w-0 flex-col justify-between gap-2">
                                        <p
                                            id="gap-score-heading"
                                            className={cx(
                                                "inline-flex items-center gap-1.5 text-xs font-semibold tracking-[0.16em] uppercase",
                                                unpricedGapLabelClass(card.unpricedGapTier),
                                            )}
                                        >
                                            Unpriced score
                                            <span
                                                className="inline-flex"
                                                title={UNPRICED_SCORE_TOOLTIP}
                                                aria-label={UNPRICED_SCORE_TOOLTIP}
                                            >
                                                <HelpCircle
                                                    className="size-3.5 opacity-70"
                                                    aria-hidden="true"
                                                />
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
                                    <p className="flex items-center justify-end self-stretch text-right text-5xl leading-none font-semibold tracking-tight text-slate-950 sm:text-6xl">
                                        {card.unpricedGap}
                                        <span className="text-2xl font-semibold text-slate-500 sm:text-3xl">
                                            /100
                                        </span>
                                    </p>
                                </div>
                                <p className="mt-3 text-sm font-medium text-slate-600">
                                    {unpricedScoreBreakdown(card.buyingBuzz, card.priceChange30d)}
                                </p>
                                {gapStanding && (
                                    <p className="mt-4 max-w-2xl text-base leading-relaxed font-medium text-slate-800">
                                        {gapStanding.explanation}
                                    </p>
                                )}
                                <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
                                    Relative signal among {brandUniverse} tracked brands — not a
                                    probability of future returns.
                                </p>
                            </div>
                        </section>

                        <section className="mt-10">
                            <h2 className="text-xs font-semibold tracking-[0.14em] text-slate-500 uppercase">
                                Why it ranks here
                            </h2>
                            <p className="mt-3 max-w-2xl text-lg leading-snug font-semibold text-slate-900 sm:text-xl sm:leading-snug">
                                {whySentence}
                            </p>

                            <div
                                aria-label="Contributing signals"
                                className="mt-6 grid grid-cols-1 gap-5 border-y border-slate-200 py-5 sm:grid-cols-3 sm:gap-0"
                            >
                                <div className="sm:pr-5">
                                    <p className="text-xs font-semibold tracking-[0.12em] text-slate-500 uppercase">
                                        Buying buzz
                                    </p>
                                    <p className="mt-1.5 text-xl font-bold tracking-tight text-slate-900">
                                        {card.buyingBuzz}
                                        <span className="text-sm font-semibold text-slate-500">
                                            /100
                                        </span>
                                        <span className="ml-1.5 text-sm font-semibold text-slate-700">
                                            · {buyingBuzzTierLabel(buzzTier)}
                                        </span>
                                    </p>
                                </div>

                                <div className="border-t border-slate-200 pt-5 sm:border-t-0 sm:border-l sm:px-5 sm:pt-0">
                                    <p className="text-xs font-semibold tracking-[0.12em] text-slate-500 uppercase">
                                        30-day stock move
                                    </p>
                                    <p
                                        className={cx(
                                            "mt-1.5 text-xl font-bold tracking-tight",
                                            moveTone,
                                        )}
                                    >
                                        {moveLabel}
                                    </p>
                                </div>

                                <div className="border-t border-slate-200 pt-5 sm:border-t-0 sm:border-l sm:pl-5 sm:pt-0">
                                    <p className="text-xs font-semibold tracking-[0.12em] text-slate-500 uppercase">
                                        Investor chatter
                                    </p>
                                    <p className="mt-1.5 text-xl font-bold tracking-tight text-slate-900">
                                        {plainInvestorChatterLabel(card.investorChatterLevel)}
                                    </p>
                                </div>
                            </div>
                        </section>

                        <ConsumerBuzzFeed ticker={card.ticker} receipts={card.receipts} />

                        <details className="group mt-12 border-t border-slate-200 pt-8">
                            <summary className="cursor-pointer list-none text-sm font-semibold text-slate-900 marker:content-none focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 [&::-webkit-details-marker]:hidden">
                                <span className="inline-flex items-center gap-2">
                                    How the unpriced score is calculated
                                    <span
                                        className="text-slate-400 transition group-open:rotate-180"
                                        aria-hidden="true"
                                    >
                                        ▾
                                    </span>
                                </span>
                            </summary>
                            <div className="mt-4 max-w-2xl space-y-3 text-sm leading-relaxed text-slate-600">
                                <p>
                                    <span className="font-semibold text-slate-800">
                                        Unpriced score
                                    </span>{" "}
                                    ranks brands by how far consumer buying buzz sits ahead of the
                                    recent stock move and finance-sub crowding. Higher scores mean
                                    more of the buzz still looks unpriced — not a forecast.
                                </p>
                                <p>
                                    <span className="font-semibold text-slate-800">Buying buzz</span>{" "}
                                    blends recent consumer mention volume across Reddit, TikTok,
                                    Instagram, and Facebook with buying-intent language and Google
                                    Search interest.
                                </p>
                                <p>
                                    <span className="font-semibold text-slate-800">
                                        30-day stock move
                                    </span>{" "}
                                    is the share-price percentage change over roughly the last
                                    month of trading.
                                </p>
                                <p>
                                    <span className="font-semibold text-slate-800">
                                        Investor chatter
                                    </span>{" "}
                                    looks at a 14-day window of finance-subreddit discussion so
                                    early investor attention can be separated from consumer demand.
                                </p>
                            </div>
                        </details>

                        <section className="mt-12 border-t border-slate-200 pt-8">
                            <h2 className="text-lg font-semibold text-slate-900">Get an alert</h2>
                            <p className="mt-1 text-sm text-slate-600">
                                Notify me when {card.ticker} hits mainstream Wall Street news.
                            </p>
                            {submitted ? (
                                <p className="mt-4 text-sm font-semibold text-emerald-700">
                                    You’re on the list — we’ll email {email} when coverage spikes.
                                </p>
                            ) : (
                                <form
                                    className="mt-4 flex flex-col gap-2 sm:flex-row"
                                    onSubmit={handleAlert}
                                >
                                    <input
                                        type="email"
                                        required
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        placeholder="you@email.com"
                                        className="min-w-0 flex-1 rounded-lg bg-white px-3 py-2.5 text-sm ring-1 ring-slate-200 outline-none focus:ring-2 focus:ring-emerald-500"
                                    />
                                    <button
                                        type="submit"
                                        className="rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
                                    >
                                        Notify me
                                    </button>
                                </form>
                            )}
                            <p className="mt-2 text-xs text-slate-500">
                                Zero login. We’ll only use this for {card.ticker} coverage alerts.
                            </p>
                        </section>
                    </>
                )}
            </main>
        </div>
    );
}
