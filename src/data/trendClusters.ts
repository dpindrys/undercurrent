/**
 * Cultural Trend Clusters — emerging consumer behaviors mapped to public tickers
 * that benefit (or face headwinds). Keep in sync with `scripts/trend_clusters.json`.
 */

export interface TrendCluster {
    id: string;
    label: string;
    /** Short pill label for the Trending Themes bar. */
    shortLabel: string;
    description: string;
    /** Tickers that stand to benefit from the cultural shift. */
    tickers: string[];
    /** Tickers that may face headwinds from the same shift. */
    harmedTickers?: string[];
}

export const TREND_CLUSTERS: TrendCluster[] = [
    {
        id: "functional-beverages",
        label: "Functional Beverages & Protein Sodas",
        shortLabel: "Protein Sodas",
        description: "High-protein and functional drinks displacing sugary soda and energy defaults.",
        tickers: ["CELH", "OTLY", "VITL"],
        harmedTickers: ["COST"],
    },
    {
        id: "at-home-aesthetics",
        label: "At-Home Aesthetics & GLP-1 Access",
        shortLabel: "GLP-1 & Beauty",
        description: "Telehealth weight-loss, skin, and beauty routines shifting spend online.",
        tickers: ["HIMS", "ELF", "ODD", "ULTA"],
        harmedTickers: ["PTON", "PLNT"],
    },
    {
        id: "run-club-recovery",
        label: "Run Club & Recovery Footwear Boom",
        shortLabel: "Run Club",
        description: "Community running culture driving premium trainers and recovery footwear.",
        tickers: ["ONON", "DECK", "LULU", "NKE", "BIRK"],
        harmedTickers: ["CROX"],
    },
    {
        id: "fast-casual-better",
        label: "Fast-Casual Mediterranean & Better Chicken",
        shortLabel: "Fast-Casual",
        description: "Better-for-you bowls and chicken concepts taking share from legacy QSR.",
        tickers: ["CAVA", "WING", "SHAK", "BROS", "SG"],
        harmedTickers: ["CMG"],
    },
    {
        id: "outdoor-soft-goods",
        label: "Outdoor Soft Goods & Everyday Carry",
        shortLabel: "Outdoor Gear",
        description: "Trail-to-town soft goods and coolers riding outdoor lifestyle demand.",
        tickers: ["YETI", "DECK", "ASO", "DKS"],
    },
    {
        id: "creator-commerce",
        label: "Creator Commerce & Social Shopping",
        shortLabel: "Creator Shop",
        description: "Social-native brands winning discovery through TikTok and Instagram shoppable culture.",
        tickers: ["ODD", "BIRD", "FIGS", "REAL", "THUP"],
        harmedTickers: ["GAP", "URBN"],
    },
];

export const TREND_CLUSTERS_BY_ID: Record<string, TrendCluster> = Object.fromEntries(
    TREND_CLUSTERS.map((cluster) => [cluster.id, cluster]),
);

/** All tickers (benefit + harmed) tied to a cluster. */
export function clusterTickerSet(cluster: TrendCluster): Set<string> {
    return new Set(
        [...cluster.tickers, ...(cluster.harmedTickers ?? [])].map((t) => t.toUpperCase()),
    );
}

export function findTrendClustersForTicker(ticker: string): TrendCluster[] {
    const upper = ticker.toUpperCase();
    return TREND_CLUSTERS.filter((cluster) => clusterTickerSet(cluster).has(upper));
}
