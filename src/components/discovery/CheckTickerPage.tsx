"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useSocialSignals } from "@/hooks/useSocialSignals";
import { ConsumerBuzzFeed } from "@/src/components/discovery/ConsumerBuzzFeed";
import { DiscoveryTopBar } from "@/src/components/discovery/DiscoveryTopBar";
import { SignalCard } from "@/src/components/discovery/SignalCard";
import { stocksByTicker } from "@/src/data";
import {
    buyingBuzzTooltip,
    buyingBuzzTier,
    buyingBuzzTierHint,
    buyingBuzzTierLabel,
    mapStockToSignalCard,
    priceMoveLabel,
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

function CheckTickerSkeleton({
    ticker,
    message,
}: {
    ticker: string;
    message?: string;
}) {
    return (
        <div className="mx-auto mt-8 max-w-md animate-pulse space-y-4" aria-busy="true">
            <p className="text-center text-sm text-slate-500">
                {message ?? `Loading live signal for ${ticker}…`}
            </p>
            <div className="h-64 rounded-2xl bg-white ring-1 ring-slate-200">
                <div className="space-y-3 p-5">
                    <div className="h-4 w-24 rounded bg-slate-100" />
                    <div className="h-8 w-40 rounded bg-slate-100" />
                    <div className="h-3 w-full rounded bg-slate-100" />
                    <div className="h-3 w-4/5 rounded bg-slate-100" />
                    <div className="mt-6 h-16 rounded-xl bg-slate-50" />
                </div>
            </div>
            <div className="h-24 rounded-xl bg-white ring-1 ring-slate-200" />
            <div className="h-40 rounded-2xl bg-white ring-1 ring-slate-200" />
        </div>
    );
}

export function CheckTickerPage({ ticker, initialStock }: CheckTickerPageProps) {
    const upper = ticker.toUpperCase();
    const router = useRouter();
    const [email, setEmail] = useState("");
    const [submitted, setSubmitted] = useState(false);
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
    const showSkeleton = (isLoading || lookupBusy) && !card;
    const totalBrands = liveTickerCount > 0 ? liveTickerCount : stocks.filter((s) => s.isLive).length;
    const buzzTooltip = buyingBuzzTooltip(totalBrands || 65);
    const moveLabel = card
        ? `${card.priceChange30d >= 0 ? "+" : ""}${card.priceChange30d.toFixed(1)}%`
        : "";
    const moveTone =
        card && card.priceChange30d < 0
            ? "text-red-700"
            : card && card.priceChange30d > 0
              ? "text-emerald-700"
              : "text-slate-900";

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

    function handleAlert(event: FormEvent) {
        event.preventDefault();
        if (!email.trim()) return;
        setSubmitted(true);
    }

    return (
        <div className="min-h-screen bg-[#F7F8FA] text-slate-900">
            <DiscoveryTopBar />

            <main className="mx-auto max-w-3xl px-4 pt-10 pb-16 sm:px-6">
                <Link href="/" className="text-sm font-semibold text-emerald-700 hover:underline">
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
                ) : !card ? (
                    <div className="mt-10 rounded-2xl bg-white p-8 text-center ring-1 ring-slate-200">
                        <h1 className="text-xl font-semibold text-slate-900">
                            {lookupError ? `Couldn’t resolve ${upper}` : `No signal for ${upper}`}
                        </h1>
                        <p className="mt-2 text-sm text-slate-600">
                            {lookupError ??
                                "That ticker isn’t in the live Undercurrent universe yet."}
                        </p>
                        <Link
                            href="/"
                            className="mt-6 inline-flex rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white"
                        >
                            Browse brands
                        </Link>
                    </div>
                ) : (
                    <>
                        <div className="mx-auto mt-8 max-w-md">
                            <SignalCard card={card} totalBrands={totalBrands || 65} />
                        </div>

                        <section className="mx-auto mt-6 max-w-md rounded-2xl border border-slate-200 bg-white p-5">
                            <h2 className="text-lg font-semibold text-slate-900">Behind the Gap</h2>
                            <p className="mt-1 text-sm leading-relaxed text-slate-600">
                                Unpriced Gap blends Buying Buzz against the 30-day stock move and
                                finance-sub crowding so you can see what the market has — and hasn&apos;t —
                                paid for yet.
                            </p>

                            <div className="mt-5 space-y-3">
                                <div className="rounded-xl bg-slate-50 px-4 py-3 ring-1 ring-slate-200/80">
                                    <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                                        Buying Buzz
                                    </p>
                                    <p className="mt-1 text-xl font-bold text-slate-900">
                                        {card.buyingBuzz}
                                        <span className="text-sm font-semibold text-slate-500">
                                            /100
                                        </span>
                                        {buzzTier && (
                                            <span className="ml-2 text-sm font-semibold text-slate-700">
                                                · {buyingBuzzTierLabel(buzzTier)}
                                            </span>
                                        )}
                                    </p>
                                    {buzzTier && (
                                        <p className="mt-1 text-xs leading-relaxed text-slate-600">
                                            {buyingBuzzTierHint(buzzTier)}. {buzzTooltip}
                                        </p>
                                    )}
                                </div>

                                <div className="rounded-xl bg-slate-50 px-4 py-3 ring-1 ring-slate-200/80">
                                    <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                                        30d Stock Move
                                    </p>
                                    <p className={cx("mt-1 text-xl font-bold", moveTone)}>
                                        {moveLabel}
                                        <span className="ml-2 text-sm font-semibold text-slate-700">
                                            · {priceMoveLabel(card.priceChange30d)}
                                        </span>
                                    </p>
                                </div>

                                <div className="rounded-xl bg-slate-50 px-4 py-3 ring-1 ring-slate-200/80">
                                    <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                                        Where the Buzz Is
                                    </p>
                                    <div className="mt-2 flex flex-wrap gap-1.5">
                                        {(
                                            [
                                                { id: "Reddit", count: card.socialSources.reddit },
                                                { id: "TikTok", count: card.socialSources.tiktok },
                                                {
                                                    id: "Instagram",
                                                    count: card.socialSources.instagram,
                                                },
                                                {
                                                    id: "Facebook",
                                                    count: card.socialSources.facebook,
                                                },
                                                {
                                                    id: "Google Search",
                                                    count: card.socialSources.trends ?? 0,
                                                },
                                            ] as const
                                        )
                                            .filter((row) => row.count > 0)
                                            .map((row) => (
                                                <span
                                                    key={row.id}
                                                    className="rounded-md bg-white px-2 py-1 text-xs font-semibold text-slate-700 ring-1 ring-slate-200"
                                                >
                                                    {row.id} · {row.count}
                                                </span>
                                            ))}
                                        {[
                                            card.socialSources.reddit,
                                            card.socialSources.tiktok,
                                            card.socialSources.instagram,
                                            card.socialSources.facebook,
                                            card.socialSources.trends ?? 0,
                                        ].every((n) => n <= 0) && (
                                            <span className="text-sm text-slate-600">
                                                No consumer platform hits yet.
                                            </span>
                                        )}
                                    </div>
                                    <p className="mt-3 text-sm text-slate-700">
                                        <span className="font-semibold text-slate-900">
                                            Investor Chatter:
                                        </span>{" "}
                                        {card.investorChatterLabel}
                                        {card.socialSources.investor_subs > 0
                                            ? ` · ${card.socialSources.investor_subs} finance-sub posts (14d)`
                                            : " · finance subs quiet"}
                                    </p>
                                </div>
                            </div>
                        </section>

                        <ConsumerBuzzFeed ticker={card.ticker} receipts={card.receipts} />

                        <section className="mt-10 rounded-2xl bg-white p-5 ring-1 ring-slate-200">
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
                                        className="min-w-0 flex-1 rounded-xl px-3 py-2.5 text-sm ring-1 ring-slate-200 outline-none focus:ring-emerald-500"
                                    />
                                    <button
                                        type="submit"
                                        className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white"
                                    >
                                        Notify me
                                    </button>
                                </form>
                            )}
                            <p className="mt-2 text-xs text-slate-600">
                                Zero login. We’ll only use this for {card.ticker} coverage alerts.
                            </p>
                        </section>
                    </>
                )}
            </main>
        </div>
    );
}
