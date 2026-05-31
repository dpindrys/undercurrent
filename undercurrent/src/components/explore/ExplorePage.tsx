"use client";

import dynamic from "next/dynamic";
import { useCallback, useMemo, useState } from "react";
import { AppShell } from "@/src/components/layout/AppShell";
import { MarketUndercurrentsHeader } from "@/src/components/explore/MarketUndercurrentsHeader";
import { SignalsPanel } from "@/src/components/explore/SignalsPanel";
import { StockDetailPanel } from "@/src/components/explore/StockDetailPanel";
import { StrategyCards } from "@/src/components/explore/StrategyCards";
import { ThemeTabs } from "@/src/components/explore/ThemeTabs";
import { getStocksForTickers, stocksByTicker } from "@/src/data/stocks";
import { defaultStrategyId, strategiesById } from "@/src/data/strategies";
import { defaultThemeId, themesById } from "@/src/data/themes";

const BubbleChart = dynamic(() => import("@/src/components/explore/BubbleChart").then((mod) => mod.BubbleChart), {
    ssr: false,
    loading: () => <div className="h-[420px] animate-pulse rounded-xl bg-secondary" />,
});

const DEFAULT_TICKER = "NVDA";

export function ExplorePage() {
    const [selectedThemeId, setSelectedThemeId] = useState(defaultThemeId);
    const [selectedStrategyId, setSelectedStrategyId] = useState(defaultStrategyId);
    const [selectedTicker, setSelectedTicker] = useState(DEFAULT_TICKER);
    const [isPanelOpen, setIsPanelOpen] = useState(true);

    const selectedTheme = themesById[selectedThemeId];
    const selectedStrategy = strategiesById[selectedStrategyId];

    const visibleStocks = useMemo(
        () => getStocksForTickers(selectedTheme.stockTickers),
        [selectedTheme.stockTickers],
    );

    const selectedStock = stocksByTicker[selectedTicker] ?? visibleStocks[0];

    const handleThemeChange = useCallback(
        (themeId: string) => {
            setSelectedThemeId(themeId);
            const theme = themesById[themeId];
            if (!theme.stockTickers.includes(selectedTicker)) {
                setSelectedTicker(theme.stockTickers[0]);
            }
        },
        [selectedTicker],
    );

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
                    <StrategyCards selectedStrategyId={selectedStrategyId} onStrategyChange={setSelectedStrategyId} />
                </div>

                <div className="space-y-8">
                    <BubbleChart
                        stocks={visibleStocks}
                        strategy={selectedStrategy}
                        selectedTicker={selectedStock.ticker}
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
