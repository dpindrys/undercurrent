"use client";

import { useMemo, useState } from "react";
import { useSocialSignals } from "@/hooks/useSocialSignals";
import { BrandSearch } from "@/src/components/discovery/BrandSearch";
import { DiscoveryToolbar } from "@/src/components/discovery/DiscoveryToolbar";
import { DiscoveryTopBar } from "@/src/components/discovery/DiscoveryTopBar";
import { SignalCard } from "@/src/components/discovery/SignalCard";
import { TodaysTopSignals } from "@/src/components/discovery/TodaysTopSignals";
import { TrendingThemes } from "@/src/components/discovery/TrendingThemes";
import { TREND_CLUSTERS_BY_ID, clusterTickerSet } from "@/src/data/trendClusters";
import {
    filterAndSortCards,
    mapStockToSignalCard,
    pickTodaysTopSignals,
    type DiscoveryFilterState,
    type SortMode,
    type SpectrumFilter,
} from "@/src/lib/signalCards";

function formatIntradayTime(iso: string): string {
    try {
        return new Intl.DateTimeFormat("en-US", {
            hour: "numeric",
            minute: "2-digit",
            timeZone: "America/New_York",
        }).format(new Date(iso));
    } catch {
        return iso;
    }
}

/** Empty arrays = "All" highlighted for that filter row. */
const DEFAULT_FILTERS: DiscoveryFilterState = {
    sectors: [],
    marketCaps: [],
    platforms: [],
    quietOnWsb: false,
};

export function DiscoveryPage() {
    const { stocks, isLoading, isLive, error, liveTickerCount, signalDate, lastUpdatedAt } =
        useSocialSignals("all");
    const [filters, setFilters] = useState<DiscoveryFilterState>(DEFAULT_FILTERS);
    const [sort, setSort] = useState<SortMode>("most-unpriced");
    const [spectrum, setSpectrum] = useState<SpectrumFilter>("all");
    const [trendClusterId, setTrendClusterId] = useState<string | null>(null);

    // Homepage only shows live pipeline tickers with a real share price (hide delisted EA, etc.).
    const liveStocks = useMemo(() => {
        const priced = (list: typeof stocks) =>
            list.filter(
                (s) =>
                    typeof s.currentPrice === "number" &&
                    Number.isFinite(s.currentPrice) &&
                    s.currentPrice > 0,
            );
        if (isLive) return priced(stocks.filter((s) => s.isLive));
        return priced(stocks);
    }, [stocks, isLive]);
    const cards = useMemo(() => liveStocks.map(mapStockToSignalCard), [liveStocks]);
    const spotlights = useMemo(() => pickTodaysTopSignals(cards), [cards]);

    const themeFiltered = useMemo(() => {
        if (!trendClusterId) return cards;
        const cluster = TREND_CLUSTERS_BY_ID[trendClusterId];
        if (!cluster) return cards;
        const tickers = clusterTickerSet(cluster);
        return cards.filter((card) => tickers.has(card.ticker.toUpperCase()));
    }, [cards, trendClusterId]);

    const visible = useMemo(
        () => filterAndSortCards(themeFiltered, { spectrum, filters, sort }),
        [themeFiltered, spectrum, filters, sort],
    );
    const brandCount = isLive ? liveTickerCount : cards.length;

    const updatedPill =
        lastUpdatedAt != null
            ? `Updated intraday · ${formatIntradayTime(lastUpdatedAt)}`
            : signalDate
              ? `Updated intraday · ${signalDate}`
              : null;

    const statusLine = isLoading
        ? "Loading live consumer signals…"
        : error
          ? `Live feed unavailable — showing fallback universe (${error})`
          : isLive
            ? `Tracking ${liveTickerCount} brands · signals ${signalDate}`
            : "Showing sample Social Arbitrage universe";

    return (
        <div className="min-h-screen bg-[#F7F8FA] text-slate-900">
            <DiscoveryTopBar />

            <main className="mx-auto max-w-6xl px-4 pt-12 pb-16 sm:px-6">
                <section className="mx-auto max-w-3xl overflow-visible text-center">
                    <p className="text-xs font-semibold tracking-[0.18em] text-emerald-700 uppercase">
                        Is it priced in yet?
                    </p>
                    <h1 className="mt-5 overflow-visible py-1.5 font-serif text-3xl leading-[1.25] font-semibold text-slate-950 sm:text-4xl sm:leading-[1.22] md:text-[2.75rem] md:leading-[1.2]">
                        Heard about a trend?
                        <br />
                        Check if Wall Street has already priced the buzz in.
                    </h1>
                    <p className="mt-4 text-base leading-relaxed text-slate-700 sm:text-lg">
                        Tracking real-world consumer buzz against 30-day stock moves across{" "}
                        {brandCount || "…"} consumer brands.
                    </p>
                    <div className="mt-8">
                        <BrandSearch cards={cards} />
                    </div>
                    <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                        {updatedPill && (
                            <span className="inline-flex items-center rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-700 ring-1 ring-slate-200">
                                {updatedPill}
                            </span>
                        )}
                        <p className="text-sm text-slate-600">{statusLine}</p>
                    </div>
                </section>

                <section className="mt-10">
                    {!isLoading && <TodaysTopSignals signals={spotlights} />}

                    <DiscoveryToolbar
                        sort={sort}
                        onSortChange={setSort}
                        filters={filters}
                        onFiltersChange={setFilters}
                        spectrum={spectrum}
                        onSpectrumChange={setSpectrum}
                    />

                    <TrendingThemes activeId={trendClusterId} onChange={setTrendClusterId} />

                    {isLoading ? (
                        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                            {Array.from({ length: 6 }).map((_, i) => (
                                <div
                                    key={i}
                                    className="aspect-[4/5] animate-pulse rounded-2xl bg-slate-200/70"
                                />
                            ))}
                        </div>
                    ) : visible.length === 0 ? (
                        <p className="mt-12 text-center text-sm font-medium text-slate-700">
                            No brands match these filters. Open Filters, clear a theme, or broaden
                            sectors.
                        </p>
                    ) : (
                        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                            {visible.map((card) => (
                                <SignalCard
                                    key={card.ticker}
                                    card={card}
                                    href={card.sharePath}
                                    totalBrands={brandCount || liveTickerCount || 65}
                                />
                            ))}
                        </div>
                    )}
                </section>
            </main>
        </div>
    );
}
