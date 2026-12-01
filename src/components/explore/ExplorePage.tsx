"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useState } from "react";
import { defaultLensId, lenses, lensesById } from "@/src/data";
import { useSocialSignals } from "@/hooks/useSocialSignals";
import { AppShell, type AppNavId } from "@/src/components/layout/AppShell";
import { MarketUndercurrentsHeader } from "@/src/components/explore/MarketUndercurrentsHeader";
import { StockDetailPanel } from "@/src/components/explore/StockDetailPanel";
import { StockUniverseTable } from "@/src/components/explore/StockUniverseTable";
import { StrategyCards } from "@/src/components/explore/StrategyCards";
import { WatchlistPanel } from "@/src/components/explore/WatchlistPanel";
import {
    DEFAULT_DEMAND_THRESHOLD,
    DEFAULT_PRICE_THRESHOLD_PCT,
} from "@/src/lib/quadrants";
import { filterStocksByTickers, selectTopByOpportunity, TOP_OPPORTUNITY_COUNT } from "@/src/lib/topMovers";
import type { SectorFilterId } from "@/src/types/sector";

const BubbleChart = dynamic(() => import("@/src/components/explore/BubbleChart").then((mod) => mod.BubbleChart), {
    ssr: false,
    loading: () => <div className="h-[420px] w-full min-w-0 animate-pulse rounded-xl bg-secondary" />,
});

export function ExplorePage() {
    const [activeNav, setActiveNav] = useState<AppNavId>("Explore");
    const [selectedSectorId, setSelectedSectorId] = useState<SectorFilterId>("all");
    const [selectedLensId, setSelectedLensId] = useState(defaultLensId);
    const [selectedTicker, setSelectedTicker] = useState("ELF");
    const [isPanelOpen, setIsPanelOpen] = useState(true);
    const [checkedTickers, setCheckedTickers] = useState<string[]>([]);
    const [top6Seeded, setTop6Seeded] = useState(false);

    /** Full universe — sector filtering is table-local so chart checkboxes stay stable. */
    const { stocks, stocksByTicker, signalDate, isLoading, isLive, error, liveTickerCount } =
        useSocialSignals("all");

    const selectedLens = lensesById[selectedLensId];
    const demandThreshold = DEFAULT_DEMAND_THRESHOLD;
    const priceThresholdPct = DEFAULT_PRICE_THRESHOLD_PCT;

    const top6 = useMemo(
        () => selectTopByOpportunity(stocks, TOP_OPPORTUNITY_COUNT),
        [stocks],
    );

    /** Initial state: never empty — seed Top 6 by Opportunity Score once stocks load. */
    useEffect(() => {
        if (top6Seeded || top6.length === 0) return;
        setCheckedTickers(top6.map((s) => s.ticker));
        setTop6Seeded(true);
        if (!stocks.some((s) => s.ticker === selectedTicker)) {
            setSelectedTicker(top6[0].ticker);
        }
    }, [top6, top6Seeded, stocks, selectedTicker]);

    const plottedStocks = useMemo(
        () => filterStocksByTickers(stocks, checkedTickers),
        [stocks, checkedTickers],
    );

    const selectedStock = stocksByTicker[selectedTicker] ?? stocks[0];

    useEffect(() => {
        if (!stocks.length) return;
        if (!stocks.some((stock) => stock.ticker === selectedTicker)) {
            setSelectedTicker(stocks[0].ticker);
        }
    }, [stocks, selectedTicker]);

    const statusLine = useMemo(() => {
        if (isLoading) return "Connecting to live Supabase signals…";
        if (error) return `Live feed unavailable — showing mock data (${error})`;
        if (isLive) return `Live signals for ${liveTickerCount} tickers · ${signalDate}`;
        return "No live daily_signals yet — showing mock Social Arbitrage universe";
    }, [error, isLive, isLoading, liveTickerCount, signalDate]);

    const handleSectorChange = useCallback((sectorId: SectorFilterId) => {
        setSelectedSectorId(sectorId);
    }, []);

    const handleLensChange = useCallback((lensId: string) => {
        setSelectedLensId(lensId);
        setIsPanelOpen(true);
    }, []);

    const handleStockSelect = useCallback((ticker: string) => {
        setSelectedTicker(ticker);
        setIsPanelOpen(true);
    }, []);

    const handleToggleChecked = useCallback((ticker: string) => {
        const upper = ticker.toUpperCase();
        setCheckedTickers((prev) => {
            if (prev.some((t) => t.toUpperCase() === upper)) {
                return prev.filter((t) => t.toUpperCase() !== upper);
            }
            return [...prev, upper];
        });
    }, []);

    const handleResetTop6 = useCallback(() => {
        const next = selectTopByOpportunity(stocks, TOP_OPPORTUNITY_COUNT).map((s) => s.ticker);
        setCheckedTickers(next);
        if (next[0]) setSelectedTicker(next[0]);
    }, [stocks]);

    return (
        <AppShell activeNav={activeNav} onNavigate={setActiveNav}>
            <main className="min-w-0 flex-1 overflow-y-auto p-6">
                <MarketUndercurrentsHeader />
                <p className="mb-6 text-sm text-secondary">{statusLine}</p>

                {activeNav === "Watchlist" ? (
                    <WatchlistPanel
                        stocks={stocks}
                        selectedTicker={selectedTicker}
                        onStockSelect={handleStockSelect}
                        signalDate={signalDate}
                        isLive={isLive}
                        isLoading={isLoading}
                    />
                ) : (
                    <>
                        <div className="mb-6">
                            <StrategyCards
                                strategies={lenses}
                                selectedStrategyId={selectedLensId}
                                onStrategyChange={handleLensChange}
                            />
                        </div>

                        {/* Split-pane Decision Workspace: table | sticky matrix */}
                        <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
                            <div className="order-2 flex min-h-[480px] min-w-0 flex-1 flex-col lg:order-1 lg:max-h-[calc(100vh-8rem)]">
                                <StockUniverseTable
                                    stocks={stocks}
                                    checkedTickers={checkedTickers}
                                    onToggleChecked={handleToggleChecked}
                                    selectedTicker={selectedTicker}
                                    onStockSelect={handleStockSelect}
                                    selectedSectorId={selectedSectorId}
                                    onSectorChange={handleSectorChange}
                                    onResetTop6={handleResetTop6}
                                    demandThreshold={demandThreshold}
                                    priceThresholdPct={priceThresholdPct}
                                />
                            </div>

                            <div className="order-1 w-full shrink-0 lg:order-2 lg:sticky lg:top-6 lg:w-[min(100%,440px)] xl:w-[480px]">
                                <BubbleChart
                                    stocks={plottedStocks}
                                    selectedTicker={selectedTicker}
                                    onStockSelect={handleStockSelect}
                                    demandThreshold={demandThreshold}
                                    priceThresholdPct={priceThresholdPct}
                                />
                            </div>
                        </div>
                    </>
                )}
            </main>

            {isPanelOpen && selectedStock && (
                <StockDetailPanel
                    stock={selectedStock}
                    strategy={selectedLens}
                    onClose={() => setIsPanelOpen(false)}
                    onRelatedStockSelect={handleStockSelect}
                    demandThreshold={demandThreshold}
                    priceThresholdPct={priceThresholdPct}
                />
            )}
        </AppShell>
    );
}
