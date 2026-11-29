import type { StockSignals } from "@/src/types/stock";

/**
 * Canonical 0–100 Social Arbitrage signals.
 * Low priceRunUp + high socialVelocity/scarcityIntent = Alpha Zone (top-left).
 */
export const stockSignals: Record<string, StockSignals> = {
    // ── Beauty & Skincare ──────────────────────────────────────────────
    // Alpha Zone: ELF — viral lip oil / halo effect, price still digesting
    ELF: {
        priceRunUp: 18,
        socialVelocity: 94,
        scarcityIntent: 94,
        revenueMateriality: 86,
        volumeInsiderSurge: 72,
        mainstreamNewsHits: 28,
        breadth: 91,
        volumeSurge: 78,
    },
    ULTA: {
        priceRunUp: 42,
        socialVelocity: 71,
        scarcityIntent: 64,
        revenueMateriality: 58,
        volumeInsiderSurge: 55,
        mainstreamNewsHits: 48,
        breadth: 76,
        volumeSurge: 52,
    },
    IPAR: {
        priceRunUp: 35,
        socialVelocity: 68,
        scarcityIntent: 55,
        revenueMateriality: 72,
        volumeInsiderSurge: 48,
        mainstreamNewsHits: 32,
        breadth: 62,
        volumeSurge: 44,
    },

    // ── Apparel & Footwear ─────────────────────────────────────────────
    // Alpha Zone: ONON — Cloudmonster / Cloudsurfer chatter before big move
    ONON: {
        priceRunUp: 22,
        socialVelocity: 89,
        scarcityIntent: 86,
        revenueMateriality: 84,
        volumeInsiderSurge: 68,
        mainstreamNewsHits: 34,
        breadth: 87,
        volumeSurge: 74,
    },
    // Alpha Zone-adjacent: DECK — Hoka restock frenzy, moderate run-up
    DECK: {
        priceRunUp: 31,
        socialVelocity: 86,
        scarcityIntent: 91,
        revenueMateriality: 88,
        volumeInsiderSurge: 61,
        mainstreamNewsHits: 45,
        breadth: 84,
        volumeSurge: 69,
    },
    LULU: {
        priceRunUp: 58,
        socialVelocity: 74,
        scarcityIntent: 60,
        revenueMateriality: 80,
        volumeInsiderSurge: 52,
        mainstreamNewsHits: 62,
        breadth: 79,
        volumeSurge: 48,
    },
    NKE: {
        priceRunUp: 48,
        socialVelocity: 66,
        scarcityIntent: 52,
        revenueMateriality: 70,
        volumeInsiderSurge: 44,
        mainstreamNewsHits: 71,
        breadth: 73,
        volumeSurge: 41,
    },

    // ── Restaurants & Beverage ─────────────────────────────────────────
    // Alpha Zone: CAVA — Mediterranean craze + TikTok lines, price lagging
    CAVA: {
        priceRunUp: 16,
        socialVelocity: 92,
        scarcityIntent: 71,
        revenueMateriality: 81,
        volumeInsiderSurge: 70,
        mainstreamNewsHits: 30,
        breadth: 88,
        volumeSurge: 82,
    },
    CELH: {
        priceRunUp: 24,
        socialVelocity: 90,
        scarcityIntent: 91,
        revenueMateriality: 85,
        volumeInsiderSurge: 76,
        mainstreamNewsHits: 38,
        breadth: 90,
        volumeSurge: 80,
    },
    WING: {
        priceRunUp: 44,
        socialVelocity: 81,
        scarcityIntent: 69,
        revenueMateriality: 77,
        volumeInsiderSurge: 58,
        mainstreamNewsHits: 50,
        breadth: 75,
        volumeSurge: 56,
    },
    CMG: {
        priceRunUp: 62,
        socialVelocity: 70,
        scarcityIntent: 48,
        revenueMateriality: 74,
        volumeInsiderSurge: 49,
        mainstreamNewsHits: 68,
        breadth: 72,
        volumeSurge: 42,
    },

    // ── Gaming & Media ─────────────────────────────────────────────────
    RBLX: {
        priceRunUp: 38,
        socialVelocity: 84,
        scarcityIntent: 45,
        revenueMateriality: 79,
        volumeInsiderSurge: 64,
        mainstreamNewsHits: 55,
        breadth: 86,
        volumeSurge: 67,
    },
    TTWO: {
        priceRunUp: 52,
        socialVelocity: 76,
        scarcityIntent: 28,
        revenueMateriality: 82,
        volumeInsiderSurge: 57,
        mainstreamNewsHits: 60,
        breadth: 71,
        volumeSurge: 53,
    },
    // Alpha Zone: DUOL — streak/culture virality ahead of Street coverage
    DUOL: {
        priceRunUp: 20,
        socialVelocity: 88,
        scarcityIntent: 52,
        revenueMateriality: 73,
        volumeInsiderSurge: 66,
        mainstreamNewsHits: 26,
        breadth: 85,
        volumeSurge: 71,
    },

    // ── Consumer Tech ──────────────────────────────────────────────────
    AAPL: {
        priceRunUp: 55,
        socialVelocity: 72,
        scarcityIntent: 34,
        revenueMateriality: 65,
        volumeInsiderSurge: 48,
        mainstreamNewsHits: 88,
        breadth: 80,
        volumeSurge: 46,
    },
    SONO: {
        priceRunUp: 33,
        socialVelocity: 69,
        scarcityIntent: 62,
        revenueMateriality: 70,
        volumeInsiderSurge: 51,
        mainstreamNewsHits: 35,
        breadth: 64,
        volumeSurge: 49,
    },
    PTON: {
        priceRunUp: 41,
        socialVelocity: 63,
        scarcityIntent: 50,
        revenueMateriality: 68,
        volumeInsiderSurge: 46,
        mainstreamNewsHits: 52,
        breadth: 61,
        volumeSurge: 54,
    },

    // ── Home & Retail ──────────────────────────────────────────────────
    WSM: {
        priceRunUp: 47,
        socialVelocity: 77,
        scarcityIntent: 64,
        revenueMateriality: 76,
        volumeInsiderSurge: 59,
        mainstreamNewsHits: 44,
        breadth: 74,
        volumeSurge: 58,
    },
    RH: {
        priceRunUp: 54,
        socialVelocity: 61,
        scarcityIntent: 56,
        revenueMateriality: 72,
        volumeInsiderSurge: 43,
        mainstreamNewsHits: 49,
        breadth: 58,
        volumeSurge: 40,
    },
    COST: {
        priceRunUp: 36,
        socialVelocity: 78,
        scarcityIntent: 83,
        revenueMateriality: 55,
        volumeInsiderSurge: 50,
        mainstreamNewsHits: 64,
        breadth: 82,
        volumeSurge: 47,
    },
};

export function getSignalsForTicker(ticker: string): StockSignals | undefined {
    return stockSignals[ticker];
}
