import type { StockSignals } from "@/src/types/stock";

/** Canonical 0–100 signal scores per ticker. Source of truth for scatterplot positioning. */
export const stockSignals: Record<string, StockSignals> = {
    // AI Infrastructure
    NVDA: { breadth: 97, momentum: 95, confirmation: 94, valuation: 60, sentiment: 92, volumeSurge: 88, marketCapEquivalent: 96 },
    PLTR: { breadth: 93, momentum: 92, confirmation: 89, valuation: 68, sentiment: 90, volumeSurge: 82, marketCapEquivalent: 78 },
    VRT: { breadth: 89, momentum: 88, confirmation: 84, valuation: 70, sentiment: 85, volumeSurge: 78, marketCapEquivalent: 72 },
    ANET: { breadth: 86, momentum: 84, confirmation: 88, valuation: 65, sentiment: 81, volumeSurge: 74, marketCapEquivalent: 76 },
    CRWV: { breadth: 81, momentum: 91, confirmation: 75, valuation: 55, sentiment: 87, volumeSurge: 92, marketCapEquivalent: 58 },
    AVGO: { breadth: 95, momentum: 82, confirmation: 93, valuation: 58, sentiment: 78, volumeSurge: 72, marketCapEquivalent: 92 },
    SMCI: { breadth: 83, momentum: 85, confirmation: 80, valuation: 62, sentiment: 82, volumeSurge: 86, marketCapEquivalent: 68 },
    NOW: { breadth: 84, momentum: 74, confirmation: 80, valuation: 86, sentiment: 72, volumeSurge: 61, marketCapEquivalent: 84 },
    AMD: { breadth: 85, momentum: 82, confirmation: 78, valuation: 79, sentiment: 84, volumeSurge: 73, marketCapEquivalent: 82 },
    MU: { breadth: 82, momentum: 76, confirmation: 77, valuation: 88, sentiment: 70, volumeSurge: 64, marketCapEquivalent: 80 },
    DELL: { breadth: 80, momentum: 68, confirmation: 74, valuation: 83, sentiment: 65, volumeSurge: 58, marketCapEquivalent: 74 },
    HPE: { breadth: 76, momentum: 65, confirmation: 71, valuation: 90, sentiment: 61, volumeSurge: 52, marketCapEquivalent: 70 },

    // Healthcare
    PFE: { breadth: 88, momentum: 42, confirmation: 79, valuation: 95, sentiment: 52, volumeSurge: 31, marketCapEquivalent: 88 },
    MRK: { breadth: 91, momentum: 48, confirmation: 84, valuation: 88, sentiment: 60, volumeSurge: 36, marketCapEquivalent: 86 },
    ABBV: { breadth: 89, momentum: 54, confirmation: 82, valuation: 85, sentiment: 66, volumeSurge: 42, marketCapEquivalent: 84 },
    GILD: { breadth: 82, momentum: 44, confirmation: 75, valuation: 92, sentiment: 54, volumeSurge: 28, marketCapEquivalent: 78 },
    BMY: { breadth: 80, momentum: 40, confirmation: 73, valuation: 96, sentiment: 49, volumeSurge: 25, marketCapEquivalent: 76 },
    LLY: { breadth: 95, momentum: 89, confirmation: 92, valuation: 45, sentiment: 94, volumeSurge: 78, marketCapEquivalent: 94 },
    NVO: { breadth: 94, momentum: 86, confirmation: 90, valuation: 48, sentiment: 92, volumeSurge: 75, marketCapEquivalent: 92 },
    VRTX: { breadth: 88, momentum: 82, confirmation: 84, valuation: 67, sentiment: 87, volumeSurge: 68, marketCapEquivalent: 80 },
    ISRG: { breadth: 84, momentum: 76, confirmation: 80, valuation: 72, sentiment: 80, volumeSurge: 61, marketCapEquivalent: 82 },
    MRNA: { breadth: 81, momentum: 83, confirmation: 69, valuation: 74, sentiment: 89, volumeSurge: 82, marketCapEquivalent: 72 },
    UNH: { breadth: 94, momentum: 72, confirmation: 90, valuation: 62, sentiment: 78, volumeSurge: 58, marketCapEquivalent: 95 },
    ELV: { breadth: 90, momentum: 69, confirmation: 88, valuation: 68, sentiment: 75, volumeSurge: 54, marketCapEquivalent: 88 },
    HCA: { breadth: 86, momentum: 65, confirmation: 84, valuation: 74, sentiment: 70, volumeSurge: 49, marketCapEquivalent: 82 },
    CI: { breadth: 84, momentum: 63, confirmation: 82, valuation: 72, sentiment: 68, volumeSurge: 46, marketCapEquivalent: 80 },
    HUM: { breadth: 79, momentum: 58, confirmation: 71, valuation: 81, sentiment: 60, volumeSurge: 39, marketCapEquivalent: 76 },
    RXRX: { breadth: 73, momentum: 86, confirmation: 55, valuation: 60, sentiment: 91, volumeSurge: 89, marketCapEquivalent: 48 },
    TEM: { breadth: 69, momentum: 88, confirmation: 50, valuation: 58, sentiment: 92, volumeSurge: 95, marketCapEquivalent: 44 },

    // Cybersecurity
    PANW: { breadth: 94, momentum: 86, confirmation: 91, valuation: 66, sentiment: 82, volumeSurge: 68, marketCapEquivalent: 93 },
    CRWD: { breadth: 92, momentum: 91, confirmation: 88, valuation: 58, sentiment: 89, volumeSurge: 81, marketCapEquivalent: 86 },
    ZS: { breadth: 88, momentum: 84, confirmation: 81, valuation: 62, sentiment: 84, volumeSurge: 70, marketCapEquivalent: 78 },
    S: { breadth: 79, momentum: 88, confirmation: 72, valuation: 55, sentiment: 87, volumeSurge: 92, marketCapEquivalent: 70 },
    OKTA: { breadth: 80, momentum: 73, confirmation: 75, valuation: 74, sentiment: 68, volumeSurge: 55, marketCapEquivalent: 76 },
    FTNT: { breadth: 89, momentum: 75, confirmation: 87, valuation: 72, sentiment: 73, volumeSurge: 60, marketCapEquivalent: 88 },
    CHKP: { breadth: 84, momentum: 58, confirmation: 84, valuation: 91, sentiment: 54, volumeSurge: 36, marketCapEquivalent: 82 },
    CYBR: { breadth: 78, momentum: 69, confirmation: 79, valuation: 70, sentiment: 72, volumeSurge: 52, marketCapEquivalent: 64 },

    // Space Economy
    RKLB: { breadth: 88, momentum: 90, confirmation: 84, valuation: 55, sentiment: 89, volumeSurge: 94, marketCapEquivalent: 62 },
    LUNR: { breadth: 82, momentum: 85, confirmation: 70, valuation: 60, sentiment: 87, volumeSurge: 92, marketCapEquivalent: 48 },
    RDW: { breadth: 78, momentum: 72, confirmation: 68, valuation: 73, sentiment: 70, volumeSurge: 64, marketCapEquivalent: 52 },
    PL: { breadth: 74, momentum: 65, confirmation: 60, valuation: 76, sentiment: 66, volumeSurge: 58, marketCapEquivalent: 46 },
    SIDU: { breadth: 68, momentum: 58, confirmation: 55, valuation: 82, sentiment: 60, volumeSurge: 52, marketCapEquivalent: 38 },
    ASTS: { breadth: 79, momentum: 88, confirmation: 68, valuation: 52, sentiment: 91, volumeSurge: 95, marketCapEquivalent: 56 },

    // Priceless Pennies
    BBAI: { breadth: 72, momentum: 78, confirmation: 62, valuation: 84, sentiment: 76, volumeSurge: 81, marketCapEquivalent: 42 },
    SOUN: { breadth: 74, momentum: 83, confirmation: 65, valuation: 79, sentiment: 82, volumeSurge: 88, marketCapEquivalent: 44 },
    QUBT: { breadth: 68, momentum: 85, confirmation: 58, valuation: 72, sentiment: 90, volumeSurge: 94, marketCapEquivalent: 36 },
    RGTI: { breadth: 66, momentum: 82, confirmation: 55, valuation: 76, sentiment: 88, volumeSurge: 90, marketCapEquivalent: 34 },
};

export function getSignalsForTicker(ticker: string): StockSignals | undefined {
    return stockSignals[ticker];
}
