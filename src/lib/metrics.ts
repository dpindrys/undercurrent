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
    priceRunUp: "30-Day Price Change",
    socialVelocity: "Buzz Growth",
    scarcityIntent: "Buying Interest",
    revenueMateriality: "Revenue Impact",
    volumeInsiderSurge: "Trading Activity",
    mainstreamNewsHits: "Market Attention",
    breadth: "Where It’s Trending",
    volumeSurge: "Trading Activity",
};

export const METRIC_SHORT_LABELS: Record<StockMetricKey, string> = {
    priceRunUp: "30-Day Price Change",
    socialVelocity: "Buzz Growth",
    scarcityIntent: "Buying Interest",
    revenueMateriality: "Revenue Impact",
    volumeInsiderSurge: "Trading Activity",
    mainstreamNewsHits: "Market Attention",
    breadth: "Where It’s Trending",
    volumeSurge: "Trading Activity",
};

/** Concise help text for metric labels (tooltip / signal cards). */
export const METRIC_HELP: Record<StockMetricKey, string> = {
    priceRunUp: "How much the stock price has moved over the past 30 days.",
    socialVelocity: "How quickly online discussion and search interest are growing.",
    scarcityIntent:
        "Signals that people want to buy the company’s products — not a count of verified purchases or share trades.",
    revenueMateriality: "How much this trend could matter to the company’s revenue.",
    volumeInsiderSurge: "How unusual trading volume is, with insider buying when available.",
    mainstreamNewsHits: SCORE_HELP.marketAttention,
    breadth: "How widely the trend is spreading across the sources we track.",
    volumeSurge: "How unusual the stock’s trading volume is compared with its usual level.",
};

/** Longer chart / signal-card supporting sentences. */
export const METRIC_DESCRIPTIONS: Record<StockMetricKey, string> = {
    priceRunUp: "Stock price change over the past 30 days (left = little move, right = large move).",
    socialVelocity: METRIC_HELP.socialVelocity,
    scarcityIntent: METRIC_HELP.scarcityIntent,
    revenueMateriality: METRIC_HELP.revenueMateriality,
    volumeInsiderSurge: METRIC_HELP.volumeInsiderSurge,
    mainstreamNewsHits: METRIC_HELP.mainstreamNewsHits,
    breadth: METRIC_HELP.breadth,
    volumeSurge: METRIC_HELP.volumeSurge,
};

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

/** Buying Interest bubble scale: low → high (from scarcityIntent). */
const SCARCITY_COLOR_STOPS: ColorStop[] = [
    { at: 0, color: "#94A3B8", opacity: 1 },
    { at: 50, color: "#F59E0B", opacity: 1 },
    { at: 100, color: "#10B981", opacity: 1 },
];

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

/** Near-black / near-white ink chosen for ≥4.5:1 contrast against a fill. */
export function getContrastingInk(background: string): "#0F172A" | "#FFFFFF" {
    return relativeLuminance(background) > 0.45 ? "#0F172A" : "#FFFFFF";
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

/** Scatter bubble color scale driven by Buying Interest (scarcityIntent). */
export function getScarcityColor(scarcityIntent: number): ScaleColor {
    return interpolateScaleColor(scarcityIntent, SCARCITY_COLOR_STOPS);
}

/** CSS gradient for the chart Buying Interest legend bar. */
export const SCARCITY_SCALE_GRADIENT =
    "linear-gradient(to right, #94A3B8 0%, #F59E0B 50%, #10B981 100%)";
