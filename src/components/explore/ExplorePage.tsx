"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useState } from "react";
import { defaultLensId, lenses, lensesById } from "@/src/data";
import { useSocialSignals } from "@/hooks/useSocialSignals";
import { AppShell, type AppNavId } from "@/src/components/layout/AppShell";
import { MarketUndercurrentsHeader } from "@/src/components/explore/MarketUndercurrentsHeader";
import { SignalsPanel } from "@/src/components/explore/SignalsPanel";
import { StockDetailPanel } from "@/src/components/explore/StockDetailPanel";
import { StrategyCards } from "@/src/components/explore/StrategyCards";
import { WatchlistPanel } from "@/src/components/explore/WatchlistPanel";
import type { SectorFilterId } from "@/src/types/sector";

const BubbleChart = dynamic(() => import("@/src/components/explore/BubbleChart").then((mod) => mod.BubbleChart), {
    ssr: false,
    loading: () => <div className="h-[420px] animate-pulse rounded-xl bg-secondary" />,
});

export function ExplorePage() {
    const [activeNav, setActiveNav] = useState<AppNavId>("Explore");
    const [selectedSectorId, setSelectedSectorId] = useState<SectorFilterId>("all");
    const [selectedLensId, setSelectedLensId] = useState(defaultLensId);
    const [selectedTicker, setSelectedTicker] = useState("ELF");
    const [isPanelOpen, setIsPanelOpen] = useState(true);

    const { stocks, stocksByTicker, signalDate, isLoading, isLive, error, liveTickerCount } =
        useSocialSignals(selectedSectorId);

    const selectedLens = lensesById[selectedLensId];
    const selectedStock = stocksByTicker[selectedTicker] ?? stocks[0];
    const chartSelectedTicker = stocks.some((stock) => stock.ticker === selectedTicker)
        ? selectedTicker
        : (stocks[0]?.ticker ?? "");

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
        setIsPanelOpen(true);
    }, []);

    const handleLensChange = useCallback((lensId: string) => {
        setSelectedLensId(lensId);
        setIsPanelOpen(true);
    }, []);

    const handleStockSelect = useCallback((ticker: string) => {
        setSelectedTicker(ticker);
        setIsPanelOpen(true);
    }, []);

    return (
        <AppShell activeNav={activeNav} onNavigate={setActiveNav}>
            <main className="min-w-0 flex-1 overflow-y-auto p-6">
                <MarketUndercurrentsHeader />
                <p className="mb-6 text-sm text-secondary">{statusLine}</p>

                {activeNav === "Watchlist" ? (
                    <WatchlistPanel
                        stocks={stocks}
                        selectedTicker={chartSelectedTicker}
                        onStockSelect={handleStockSelect}
                        signalDate={signalDate}
                        isLive={isLive}
                        isLoading={isLoading}
                    />
                ) : (
                    <>
                        <div className="mb-8">
                            <StrategyCards
                                strategies={lenses}
                                selectedStrategyId={selectedLensId}
                                onStrategyChange={handleLensChange}
                            />
                        </div>

                        <div className="space-y-8">
                            <BubbleChart
                                stocks={stocks}
                                strategy={selectedLens}
                                selectedTicker={chartSelectedTicker}
                                onStockSelect={handleStockSelect}
                                title={selectedLens.name}
                                selectedSectorId={selectedSectorId}
                                onSectorChange={handleSectorChange}
                            />

                            <SignalsPanel strategy={selectedLens} />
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
                />
            )}
        </AppShell>
    );
}
