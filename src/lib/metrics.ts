import type { Stock, StockMetricKey } from "@/src/types/stock";

/** User-facing score labels (presentation only — ids/calculations unchanged). */
export const SCORE_LABELS = {
    opportunity: "Opportunity Score",
    marketAttention: "Market Attention",
} as const;

/**
 * Help copy for composite scores.
 * Market Attention maps to parityScore (price run-up + fading consumer edge),
 * not a dedicated news/analyst feed — wording reflects that calculation.
 */
export const SCORE_HELP = {
    opportunity: "Overall strength of the signals behind this potential opportunity.",
    marketAttention:
        "How much attention this trend already seems to have in the market. Higher means more of the move may already be priced in.",
} as const;

export const METRIC_LABELS: Record<StockMetricKey, string> = {
    priceRunUp: "30-Day Price Change (%)",
    socialVelocity: "Buzz Growth",
    scarcityIntent: "Buying Interest",
    revenueMateriality: "Potential Revenue Impact",
    volumeInsiderSurge: "Trading Activity",
    mainstreamNewsHits: "Market Attention",
    breadth: "Where It’s Trending",
    volumeSurge: "Trading Activity",
};

export const METRIC_SHORT_LABELS: Record<StockMetricKey, string> = {
    priceRunUp: "30-Day Price Change (%)",
    socialVelocity: "Buzz Growth",
    scarcityIntent: "Buying Interest",
    revenueMateriality: "Potential Revenue Impact",
    volumeInsiderSurge: "Trading Activity",
    mainstreamNewsHits: "Market Attention",
    breadth: "Where It’s Trending",
    volumeSurge: "Trading Activity",
};

/** Presentation-only composite used as Unpriced Buzz Y-axis. */
export const DEMAND_STRENGTH_LABEL = "Consumer Demand Strength";
export const DEMAND_STRENGTH_HELP =
    "0–100 composite score of buzz growth and buying intent — not a percentage.";
export const DEMAND_STRENGTH_DESCRIPTION =
    "Equal-weight blend of social velocity and buying intent (score 0–100). Higher means stronger measured consumer demand.";

/** Concise help text for metric labels (tooltip / signal cards). */
export const METRIC_HELP: Record<StockMetricKey, string> = {
    priceRunUp:
        "Chart X uses signed 30-day % return (`priceChange30d`). The 0–100 `priceRunUp` field is a separate normalized score and is not plotted as %.",
    socialVelocity: "How quickly online discussion and search interest are growing (0–100 score).",
    scarcityIntent:
        "Normalized 0–100 intensity of purchase-intent language in tracked consumer sources (restocks, buy intent, sell-outs). Not a growth rate, not a percentage, and not verified purchases.",
    revenueMateriality:
        "Estimated significance of the consumer trend to the company’s overall revenue (curated 0–100 score). Not a percentage of revenue.",
    volumeInsiderSurge: "How unusual trading volume is, with insider buying when available.",
    mainstreamNewsHits: SCORE_HELP.marketAttention,
    breadth: "How widely the trend is spreading across the sources we track.",
    volumeSurge: "How unusual the stock’s trading volume is compared with its usual level.",
};

/** Longer chart / signal-card supporting sentences. */
export const METRIC_DESCRIPTIONS: Record<StockMetricKey, string> = {
    priceRunUp: "Signed 30-day percentage return (supports negative and positive values).",
    socialVelocity: METRIC_HELP.socialVelocity,
    scarcityIntent: METRIC_HELP.scarcityIntent,
    revenueMateriality: METRIC_HELP.revenueMateriality,
    volumeInsiderSurge: METRIC_HELP.volumeInsiderSurge,
    mainstreamNewsHits: METRIC_HELP.mainstreamNewsHits,
    breadth: METRIC_HELP.breadth,
    volumeSurge: METRIC_HELP.volumeSurge,
};

/** Chart / signal-card axis labels, strategy-aware for Unpriced Buzz composites. */
export function getChartAxisPresentation(strategyId: string, axis: "x" | "y" | "bubble", metricKey: StockMetricKey) {
    if (strategyId === "information-gap") {
        if (axis === "y") {
            // Decision Matrix Y = Buying Interest (scarcityIntent / demand_conviction).
            return {
                label: METRIC_SHORT_LABELS.scarcityIntent,
                help: METRIC_HELP.scarcityIntent,
                description: METRIC_DESCRIPTIONS.scarcityIntent,
            };
        }
    }
    return {
        label: METRIC_SHORT_LABELS[metricKey],
        help: METRIC_HELP[metricKey],
        description: METRIC_DESCRIPTIONS[metricKey],
    };
}

export function getStockMetric(stock: Stock, key: StockMetricKey): number {
    return stock[key];
}

/** Opportunity Score rewards high social demand with low price run-up and limited market attention. */
export function computeAlphaGapScore(stock: Stock): number {
    if (typeof stock.alphaGapScore === "number") {
        return Math.round(Math.min(100, Math.max(0, stock.alphaGapScore)));
    }

    const unpricedDemand = Math.max(0, 100 - stock.priceRunUp);
    const raw =
        stock.socialVelocity * 0.35 +
        stock.scarcityIntent * 0.2 +
        unpricedDemand * 0.25 +
        stock.revenueMateriality * 0.1 +
        Math.max(0, 100 - stock.mainstreamNewsHits) * 0.1;
    return Math.round(Math.min(100, Math.max(0, raw)));
}

export function getScoreLabel(score: number): string {
    if (score >= 85) return "Very Strong";
    if (score >= 70) return "Strong";
    if (score >= 55) return "Moderate";
    return "Weak";
}

/** Format like `77 · Strong` for Opportunity Score. */
export function formatOpportunityScore(score: number): string {
    return `${score} · ${getScoreLabel(score)}`;
}

type ColorStop = { at: number; color: string; opacity: number };

/** Solid stops for badges — avoid translucent fills that tank text contrast. */
const PARITY_COLOR_STOPS: ColorStop[] = [
    { at: 0, color: "#059669", opacity: 1 },
    { at: 50, color: "#D97706", opacity: 1 },
    { at: 100, color: "#E11D48", opacity: 1 },
];

/** Missing-data fill — never map null interest to the low end of the ramp. */
export const MISSING_METRIC_FILL = "#D0D5DD";

/**
 * Buying Interest bubble color — near-white → mid mint → deep emerald.
 * Used for Unpriced Buzz bubble fills (scarcityIntent / demand_conviction).
 * Low end is white/mint-white (not slate/grey) so the scale reads green→white.
 */
export const BUYING_INTEREST_STOPS: ReadonlyArray<{ at: number; color: string }> = [
    { at: 0, color: "#F0FDFA" },
    { at: 25, color: "#A7F3D0" },
    { at: 50, color: "#34D399" },
    { at: 75, color: "#10B981" },
    { at: 100, color: "#047857" },
];

const BUYING_INTEREST_COLOR_STOPS: ColorStop[] = BUYING_INTEREST_STOPS.map((s) => ({
    ...s,
    opacity: 1,
}));

/** @deprecated Alias — same white→emerald ramp as Buying Interest. */
export const DEMAND_STRENGTH_COLOR_STOPS = BUYING_INTEREST_STOPS;

function hexToRgb(hex: string): { r: number; g: number; b: number } {
    const normalized = hex.replace("#", "");
    return {
        r: Number.parseInt(normalized.slice(0, 2), 16),
        g: Number.parseInt(normalized.slice(2, 4), 16),
        b: Number.parseInt(normalized.slice(4, 6), 16),
    };
}

function parseRgb(color: string): { r: number; g: number; b: number } {
    if (color.startsWith("#")) return hexToRgb(color);
    const match = color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
    if (match) {
        return { r: Number(match[1]), g: Number(match[2]), b: Number(match[3]) };
    }
    return { r: 15, g: 23, b: 42 };
}

function channelToLinear(channel: number): number {
    const c = channel / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

/** Relative luminance (WCAG). */
export function relativeLuminance(color: string): number {
    const { r, g, b } = parseRgb(color);
    return 0.2126 * channelToLinear(r) + 0.7152 * channelToLinear(g) + 0.0722 * channelToLinear(b);
}

/** Near-black / near-white ink chosen for readable contrast against a fill. */
export function getContrastingInk(background: string): "#0F172A" | "#FFFFFF" {
    // Dark ink only on very light / near-white fills. Mid greens (#6BBFA5 ≈ 0.43,
    // #34D399 ≈ 0.50) must use white — prior ~0.42–0.45 thresholds left them black.
    return relativeLuminance(background) > 0.58 ? "#0F172A" : "#FFFFFF";
}

function lerp(a: number, b: number, t: number): number {
    return a + (b - a) * t;
}

export interface ScaleColor {
    /** Solid RGB fill for SVG / CSS. */
    fill: string;
    /** Interpolated opacity. */
    opacity: number;
    /** Convenience `rgba(...)` string for badges and CSS fills. */
    rgba: string;
    /** Accessible text/ink color for this fill. */
    ink: "#0F172A" | "#FFFFFF";
    /** True when the metric was missing and a sentinel fill was used. */
    missing?: boolean;
}

function interpolateScaleColor(value: number, stops: ColorStop[]): ScaleColor {
    const score = Math.min(100, Math.max(0, value));
    const upperIndex = stops.findIndex((stop) => score <= stop.at);
    const end = stops[upperIndex === -1 ? stops.length - 1 : upperIndex];
    const start = stops[Math.max(0, (upperIndex === -1 ? stops.length - 1 : upperIndex) - 1)];

    const span = end.at - start.at || 1;
    const t = (score - start.at) / span;
    const from = hexToRgb(start.color);
    const to = hexToRgb(end.color);
    const r = Math.round(lerp(from.r, to.r, t));
    const g = Math.round(lerp(from.g, to.g, t));
    const b = Math.round(lerp(from.b, to.b, t));
    const opacity = Number(lerp(start.opacity, end.opacity, t).toFixed(3));
    const fill = `rgb(${r}, ${g}, ${b})`;

    return {
        fill,
        opacity,
        rgba: `rgba(${r}, ${g}, ${b}, ${opacity})`,
        ink: getContrastingInk(fill),
    };
}

/** Detail-panel Market Attention badge scale (fresh → crowded). */
export function getParityColor(parityScore: number): ScaleColor {
    return interpolateScaleColor(parityScore, PARITY_COLOR_STOPS);
}

/** Accessible solid badge colors for Market Attention (no translucent wash). */
export function getParityBadgeStyle(parityScore: number): { backgroundColor: string; color: string } {
    const { fill, ink } = getParityColor(parityScore);
    return { backgroundColor: fill, color: ink };
}

/** Piecewise-linear RGB fill for Buying Interest (0–100). */
export function interpolateBuyingInterestFill(value: number): string {
    return interpolateScaleColor(value, BUYING_INTEREST_COLOR_STOPS).fill;
}

/**
 * Buying Interest → near-white → mint → deep emerald.
 * Used as Unpriced Buzz bubble color encoding.
 */
export function getInterestGrowthColor(value: number | null | undefined): ScaleColor {
    if (typeof value !== "number" || !Number.isFinite(value)) {
        const fill = MISSING_METRIC_FILL;
        return {
            fill,
            opacity: 1,
            rgba: fill,
            ink: getContrastingInk(fill),
            missing: true,
        };
    }

    const color = interpolateScaleColor(value, BUYING_INTEREST_COLOR_STOPS);
    return { ...color, missing: false };
}

/** @deprecated Prefer getInterestGrowthColor. */
export function getDemandStrengthColor(value: number | null | undefined): ScaleColor {
    return getInterestGrowthColor(value);
}

/** @deprecated Prefer getInterestGrowthColor. */
export function interpolateDemandStrengthFill(value: number): string {
    return interpolateBuyingInterestFill(value);
}

/** @deprecated Prefer getInterestGrowthColor. */
export function getScarcityColor(scarcityIntent: number): ScaleColor {
    return getInterestGrowthColor(scarcityIntent);
}

/** Horizontal Buying Interest legend gradient (0 → 100 left to right). */
export const BUYING_INTEREST_SCALE_GRADIENT = (() => {
    const stops = BUYING_INTEREST_STOPS.map(
        (s) => `${interpolateBuyingInterestFill(s.at)} ${s.at}%`,
    );
    return `linear-gradient(to right, ${stops.join(", ")})`;
})();

/** Vertical legend: high interest at top → low at bottom. */
export const BUYING_INTEREST_SCALE_GRADIENT_VERTICAL = (() => {
    const stops = [...BUYING_INTEREST_STOPS]
        .reverse()
        .map((s, i, arr) => `${interpolateBuyingInterestFill(s.at)} ${(i / (arr.length - 1)) * 100}%`);
    return `linear-gradient(to bottom, ${stops.join(", ")})`;
})();

/** @deprecated Use BUYING_INTEREST_SCALE_GRADIENT. */
export const DEMAND_STRENGTH_SCALE_GRADIENT = BUYING_INTEREST_SCALE_GRADIENT;
/** @deprecated Use BUYING_INTEREST_SCALE_GRADIENT_VERTICAL. */
export const DEMAND_STRENGTH_SCALE_GRADIENT_VERTICAL = BUYING_INTEREST_SCALE_GRADIENT_VERTICAL;
/** @deprecated Use BUYING_INTEREST_SCALE_GRADIENT. */
export const CIVIDIS_SCALE_GRADIENT = BUYING_INTEREST_SCALE_GRADIENT;
/** @deprecated Use BUYING_INTEREST_SCALE_GRADIENT_VERTICAL. */
export const CIVIDIS_SCALE_GRADIENT_VERTICAL = BUYING_INTEREST_SCALE_GRADIENT_VERTICAL;
/** @deprecated Use BUYING_INTEREST_SCALE_GRADIENT. */
export const SCARCITY_SCALE_GRADIENT = BUYING_INTEREST_SCALE_GRADIENT;
