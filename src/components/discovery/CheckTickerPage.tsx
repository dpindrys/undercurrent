"use client";

import Link from "next/link";
import { useMemo, useState, type FormEvent } from "react";
import { useSocialSignals } from "@/hooks/useSocialSignals";
import { DiscoveryTopBar } from "@/src/components/discovery/DiscoveryTopBar";
import { SignalCard } from "@/src/components/discovery/SignalCard";
import {
    BUYING_BUZZ_TOOLTIP,
    buyingBuzzTier,
    buyingBuzzTierHint,
    buyingBuzzTierLabel,
    mapStockToSignalCard,
} from "@/src/lib/signalCards";

interface CheckTickerPageProps {
    ticker: string;
}

export function CheckTickerPage({ ticker }: CheckTickerPageProps) {
    const upper = ticker.toUpperCase();
    const { stocks, isLoading, error } = useSocialSignals("all");
    const [email, setEmail] = useState("");
    const [submitted, setSubmitted] = useState(false);

    const card = useMemo(() => {
        const stock = stocks.find((s) => s.ticker.toUpperCase() === upper);
        return stock ? mapStockToSignalCard(stock) : null;
    }, [stocks, upper]);

    const buzzTier = card ? buyingBuzzTier(card.buyingBuzz) : null;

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

                {isLoading ? (
                    <div className="mx-auto mt-8 aspect-[4/5] max-w-md animate-pulse rounded-2xl bg-slate-200/70" />
                ) : !card ? (
                    <div className="mt-10 rounded-2xl bg-white p-8 text-center ring-1 ring-slate-200">
                        <h1 className="text-xl font-semibold text-slate-900">No signal for {upper}</h1>
                        <p className="mt-2 text-sm text-slate-600">
                            {error
                                ? `Live feed error: ${error}`
                                : "That ticker isn’t in today’s Undercurrent universe yet."}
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
                            <SignalCard card={card} />
                        </div>

                        <section className="mx-auto mt-4 max-w-md space-y-3">
                            <div className="rounded-xl bg-white px-4 py-3 ring-1 ring-slate-200">
                                <p className="text-sm font-semibold text-slate-900">
                                    {card.bandLabel} · {card.pricedInPct}% priced in
                                </p>
                                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                                    Spectrum score from consumer buzz versus the 30-day move and
                                    finance-subreddit crowding.
                                </p>
                            </div>
                            {buzzTier && (
                                <div className="rounded-xl bg-white px-4 py-3 ring-1 ring-slate-200">
                                    <p className="text-sm font-semibold text-slate-900">
                                        Buying Buzz · {card.buyingBuzz}/100 ·{" "}
                                        {buyingBuzzTierLabel(buzzTier)}
                                    </p>
                                    <p className="mt-1 text-xs leading-relaxed text-slate-600">
                                        {buyingBuzzTierHint(buzzTier)}. {BUYING_BUZZ_TOOLTIP}
                                    </p>
                                </div>
                            )}
                        </section>

                        <section className="mt-10 rounded-2xl bg-white p-5 ring-1 ring-slate-200">
                            <h2 className="text-lg font-semibold text-slate-900">Where the buzz is</h2>
                            <p className="mt-1 text-sm text-slate-600">
                                Consumer platforms feed Buying Buzz; finance subs feed Priced In.
                            </p>
                            <div className="mt-4 flex flex-wrap gap-1.5">
                                {card.sourcePills.length > 0 ? (
                                    card.sourcePills.map((pill) => (
                                        <span
                                            key={pill}
                                            className="rounded-md bg-slate-50 px-2 py-1 text-xs font-semibold text-slate-700 ring-1 ring-slate-200"
                                        >
                                            {pill}
                                            {pill === "Reddit" && card.socialSources.reddit > 0
                                                ? ` · ${card.socialSources.reddit}`
                                                : pill === "TikTok" && card.socialSources.tiktok > 0
                                                  ? ` · ${card.socialSources.tiktok}`
                                                  : pill === "Instagram" && card.socialSources.instagram > 0
                                                    ? ` · ${card.socialSources.instagram}`
                                                    : pill === "Facebook" && card.socialSources.facebook > 0
                                                      ? ` · ${card.socialSources.facebook}`
                                                      : ""}
                                        </span>
                                    ))
                                ) : (
                                    <span className="text-sm text-slate-600">No consumer platform hits yet.</span>
                                )}
                            </div>
                            <p className="mt-3 text-sm text-slate-700">
                                <span className="font-semibold text-slate-900">Investor Chatter:</span>{" "}
                                {card.investorChatterLabel}
                                {card.socialSources.investor_subs > 0
                                    ? ` · ${card.socialSources.investor_subs} finance-sub posts (14d)`
                                    : " · finance subs quiet"}
                            </p>
                        </section>

                        <section className="mt-10">
                            <h2 className="text-lg font-semibold text-slate-900">Real consumer proof</h2>
                            <p className="mt-1 text-sm text-slate-600">
                                Live receipts from tracked consumer sources for {card.ticker} — investing-sub
                                threads are excluded.
                            </p>
                            {card.receipts.length === 0 ? (
                                <p className="mt-4 rounded-xl bg-white px-4 py-3 text-sm text-slate-700 ring-1 ring-slate-200">
                                    No non-complaint receipts for this signal date.
                                </p>
                            ) : (
                                <ul className="mt-4 space-y-3">
                                    {card.receipts.slice(0, 3).map((receipt, index) => (
                                        <li
                                            key={`${receipt.source}-${index}`}
                                            className="rounded-xl bg-white px-4 py-3 ring-1 ring-slate-200"
                                        >
                                            <p className="text-xs font-semibold text-slate-700">
                                                {receipt.signal} · {receipt.source}
                                            </p>
                                            <p className="mt-1 text-sm leading-snug text-slate-800">
                                                {receipt.quote.trim()
                                                    ? `“${receipt.quote.trim()}”`
                                                    : "No quote text captured for this receipt yet."}
                                            </p>
                                            {receipt.url && (
                                                <a
                                                    href={receipt.url}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    className="mt-2 inline-block text-xs font-semibold text-emerald-700 hover:underline"
                                                >
                                                    View source
                                                </a>
                                            )}
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </section>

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
                                <form className="mt-4 flex flex-col gap-2 sm:flex-row" onSubmit={handleAlert}>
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
