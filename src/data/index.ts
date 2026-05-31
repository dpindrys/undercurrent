import { getProfileForTicker } from "@/src/data/profiles";
import { getSignalsForTicker } from "@/src/data/metrics";
import {
    getDefaultStrategyForTheme,
    getStrategiesForTheme,
    strategiesById,
    themes,
    themesById,
    defaultThemeId,
} from "@/src/data/theme-strategies";
import type { Stock } from "@/src/types/stock";
import type { StrategyWithIcon } from "@/src/data/theme-strategies";

export { themes, themesById, defaultThemeId, strategiesById, getStrategiesForTheme, getDefaultStrategyForTheme };
export type { StrategyWithIcon };

export function buildStock(ticker: string): Stock | undefined {
    const signals = getSignalsForTicker(ticker);
    const profile = getProfileForTicker(ticker);

    if (!signals || !profile) return undefined;

    return { ...signals, ...profile };
}

export function getStocksForStrategy(strategyId: string): Stock[] {
    const strategy = strategiesById[strategyId];
    if (!strategy) return [];

    return strategy.tickers.map((ticker) => buildStock(ticker)).filter((stock): stock is Stock => stock !== undefined);
}

export function getStocksForTickers(tickers: string[]): Stock[] {
    return tickers.map((ticker) => buildStock(ticker)).filter((stock): stock is Stock => stock !== undefined);
}

export const stocksByTicker: Record<string, Stock> = Object.fromEntries(
    [...new Set(Object.values(strategiesById).flatMap((s) => s.tickers))]
        .map((ticker) => {
            const stock = buildStock(ticker);
            return stock ? [ticker, stock] as const : null;
        })
        .filter((entry): entry is [string, Stock] => entry !== null),
);
