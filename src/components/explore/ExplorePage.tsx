"use client";

import dynamic from "next/dynamic";
import { useCallback, useMemo, useState } from "react";
import {
    defaultThemeId,
    getDefaultStrategyForTheme,
    getStocksForStrategy,
    getStrategiesForTheme,
    stocksByTicker,
    strategiesById,
    themesById,
} from "@/src/data";
import { AppShell } from "@/src/components/layout/AppShell";
import { MarketUndercurrentsHeader } from "@/src/components/explore/MarketUndercurrentsHeader";
import { SignalsPanel } from "@/src/components/explore/SignalsPanel";
import { StockDetailPanel } from "@/src/components/explore/StockDetailPanel";
import { StrategyCards } from "@/src/components/explore/StrategyCards";
import { ThemeTabs } from "@/src/components/explore/ThemeTabs";

const BubbleChart = dynamic(() => import("@/src/components/explore/BubbleChart").then((mod) => mod.BubbleChart), {
    ssr: false,
    loading: () => <div className="h-[420px] animate-pulse rounded-xl bg-secondary" />,
});

export function ExplorePage() {
    const [selectedThemeId, setSelectedThemeId] = useState(defaultThemeId);
    const [selectedStrategyId, setSelectedStrategyId] = useState(
        themesById[defaultThemeId].defaultStrategyId,
    );
    const [selectedTicker, setSelectedTicker] = useState("NVDA");
    const [isPanelOpen, setIsPanelOpen] = useState(true);

    const selectedTheme = themesById[selectedThemeId];
    const selectedStrategy = strategiesById[selectedStrategyId];
    const themeStrategies = useMemo(() => getStrategiesForTheme(selectedThemeId), [selectedThemeId]);

    const visibleStocks = useMemo(
        () => getStocksForStrategy(selectedStrategyId),
        [selectedStrategyId],
    );

    const selectedStock = stocksByTicker[selectedTicker] ?? visibleStocks[0];
    const chartSelectedTicker = visibleStocks.some((s) => s.ticker === selectedTicker)
        ? selectedTicker
        : visibleStocks[0]?.ticker ?? "";

    const handleThemeChange = useCallback((themeId: string) => {
        const defaultStrategy = getDefaultStrategyForTheme(themeId);
        const stocks = getStocksForStrategy(defaultStrategy.id);

        setSelectedThemeId(themeId);
        setSelectedStrategyId(defaultStrategy.id);
        setSelectedTicker(stocks[0]?.ticker ?? "");
        setIsPanelOpen(true);
    }, []);

    const handleStrategyChange = useCallback((strategyId: string) => {
        const stocks = getStocksForStrategy(strategyId);

        setSelectedStrategyId(strategyId);
        setSelectedTicker((current) => {
            if (stocks.some((stock) => stock.ticker === current)) return current;
            return stocks[0]?.ticker ?? "";
        });
        setIsPanelOpen(true);
    }, []);

    const handleStockSelect = useCallback((ticker: string) => {
        setSelectedTicker(ticker);
        setIsPanelOpen(true);
    }, []);

    const chartTitle = `${selectedStrategy.name} in ${selectedTheme.name}`;

    return (
        <AppShell>
            <main className="min-w-0 flex-1 overflow-y-auto p-6">
                <MarketUndercurrentsHeader />

                <div className="mb-6">
                    <ThemeTabs selectedThemeId={selectedThemeId} onThemeChange={handleThemeChange} />
                </div>

                <div className="mb-8">
                    <StrategyCards
                        strategies={themeStrategies}
                        selectedStrategyId={selectedStrategyId}
                        onStrategyChange={handleStrategyChange}
                    />
                </div>

                <div className="space-y-8">
                    <BubbleChart
                        stocks={visibleStocks}
                        strategy={selectedStrategy}
                        selectedTicker={chartSelectedTicker}
                        onStockSelect={handleStockSelect}
                        title={chartTitle}
                    />

                    <SignalsPanel strategy={selectedStrategy} />
                </div>
            </main>

            {isPanelOpen && selectedStock && (
                <StockDetailPanel
                    stock={selectedStock}
                    strategy={selectedStrategy}
                    onClose={() => setIsPanelOpen(false)}
                    onRelatedStockSelect={handleStockSelect}
                />
            )}
        </AppShell>
    );
}
