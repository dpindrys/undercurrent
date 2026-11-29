import { getProfileForTicker } from "@/src/data/profiles";
import { getSignalsForTicker, stockSignals } from "@/src/data/metrics";
import { defaultLensId, lenses, lensesById, strategies, strategiesById, defaultStrategyId } from "@/src/data/lenses";
import { defaultSectorId, sectors } from "@/src/data/sectors";
import type { Stock } from "@/src/types/stock";
import type { SectorFilterId } from "@/src/types/sector";
import type { StrategyWithIcon } from "@/src/data/lenses";

export {
    sectors,
    defaultSectorId,
    lenses,
    lensesById,
    defaultLensId,
    strategies,
    strategiesById,
    defaultStrategyId,
};
export type { StrategyWithIcon };

export function buildStock(ticker: string): Stock | undefined {
    const signals = getSignalsForTicker(ticker);
    const profile = getProfileForTicker(ticker);

    if (!signals || !profile) return undefined;

    return { ...signals, ...profile };
}

export function getStocksForSector(sectorId: SectorFilterId): Stock[] {
    const tickers = Object.keys(stockSignals);

    return tickers
        .map((ticker) => buildStock(ticker))
        .filter((stock): stock is Stock => {
            if (!stock) return false;
            if (sectorId === "all") return true;
            return stock.sectorId === sectorId;
        });
}

export function getStocksForTickers(tickers: string[]): Stock[] {
    return tickers.map((ticker) => buildStock(ticker)).filter((stock): stock is Stock => stock !== undefined);
}

export const stocksByTicker: Record<string, Stock> = Object.fromEntries(
    Object.keys(stockSignals)
        .map((ticker) => {
            const stock = buildStock(ticker);
            return stock ? ([ticker, stock] as const) : null;
        })
        .filter((entry): entry is [string, Stock] => entry !== null),
);
