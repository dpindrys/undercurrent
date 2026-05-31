import {
    Activity,
    Beaker02,
    Building07,
    CurrencyDollarCircle,
    Eye,
    LayersTwo02,
    Rocket02,
    Shield01,
    ShieldZap,
    Stars02,
    TrendUp02,
    Trophy01,
    Users01,
    Zap,
} from "@untitledui/icons";
import type { FC, HTMLAttributes } from "react";
import type { Strategy } from "@/src/types/strategy";
import type { Theme } from "@/src/types/theme";

export interface StrategyWithIcon extends Strategy {
    icon: FC<HTMLAttributes<HTMLOrSVGElement>>;
}

export const themes: Theme[] = [
    { id: "ai-infrastructure", name: "AI Infrastructure", defaultStrategyId: "ai-infrastructure--emerging-opportunities" },
    { id: "healthcare", name: "Healthcare", defaultStrategyId: "healthcare--underpriced-leaders" },
    { id: "cybersecurity", name: "Cybersecurity", defaultStrategyId: "cybersecurity--threat-escalation" },
    { id: "space-economy", name: "Space Economy", defaultStrategyId: "space-economy--infrastructure-buildout" },
    { id: "priceless-pennies", name: "Priceless Pennies", defaultStrategyId: "priceless-pennies--hidden-gems" },
];

export const strategies: StrategyWithIcon[] = [
    // ── AI Infrastructure ──────────────────────────────────────────────
    {
        id: "ai-infrastructure--emerging-opportunities",
        themeId: "ai-infrastructure",
        name: "Emerging Opportunities",
        description: "Companies gaining attention and supported by multiple independent AI-related drivers.",
        xAxis: "breadth",
        yAxis: "momentum",
        bubbleSize: "volumeSurge",
        tickers: ["NVDA", "PLTR", "VRT", "ANET", "CRWV"],
        icon: TrendUp02,
    },
    {
        id: "ai-infrastructure--infrastructure-leaders",
        themeId: "ai-infrastructure",
        name: "Infrastructure Leaders",
        description: "Critical infrastructure providers enabling AI growth.",
        xAxis: "breadth",
        yAxis: "confirmation",
        bubbleSize: "volumeSurge",
        tickers: ["NVDA", "AVGO", "ANET", "VRT", "SMCI"],
        icon: Trophy01,
    },
    {
        id: "ai-infrastructure--ai-enablers",
        themeId: "ai-infrastructure",
        name: "AI Enablers",
        description: "Companies benefiting from AI expansion without being the most obvious AI trades.",
        xAxis: "breadth",
        yAxis: "valuation",
        bubbleSize: "volumeSurge",
        tickers: ["NOW", "AMD", "MU", "DELL", "HPE"],
        icon: LayersTwo02,
    },
    {
        id: "ai-infrastructure--capital-flow-acceleration",
        themeId: "ai-infrastructure",
        name: "Capital Flow Acceleration",
        description: "Companies attracting capital and participation at an accelerating rate.",
        xAxis: "confirmation",
        yAxis: "momentum",
        bubbleSize: "volumeSurge",
        tickers: ["NVDA", "PLTR", "CRWV", "SMCI", "AMD"],
        icon: CurrencyDollarCircle,
    },

    // ── Healthcare ─────────────────────────────────────────────────────
    {
        id: "healthcare--underpriced-leaders",
        themeId: "healthcare",
        name: "Underpriced Leaders",
        description: "Established healthcare leaders trading at compelling valuations with durable fundamentals.",
        xAxis: "breadth",
        yAxis: "valuation",
        bubbleSize: "volumeSurge",
        tickers: ["PFE", "MRK", "ABBV", "GILD", "BMY"],
        icon: CurrencyDollarCircle,
    },
    {
        id: "healthcare--innovation-pipeline",
        themeId: "healthcare",
        name: "Innovation Pipeline",
        description: "Companies with breakthrough therapies driving accelerating research and commercial momentum.",
        xAxis: "breadth",
        yAxis: "momentum",
        bubbleSize: "sentiment",
        tickers: ["LLY", "NVO", "VRTX", "ISRG", "MRNA"],
        icon: Beaker02,
    },
    {
        id: "healthcare--demographic-tailwinds",
        themeId: "healthcare",
        name: "Demographic Tailwinds",
        description: "Beneficiaries of aging populations and expanding healthcare utilization trends.",
        xAxis: "breadth",
        yAxis: "confirmation",
        bubbleSize: "volumeSurge",
        tickers: ["UNH", "ELV", "HCA", "CI", "HUM"],
        icon: Users01,
    },
    {
        id: "healthcare--clinical-breakthroughs",
        themeId: "healthcare",
        name: "Clinical Breakthroughs",
        description: "High-conviction names where clinical data and sentiment are accelerating together.",
        xAxis: "momentum",
        yAxis: "sentiment",
        bubbleSize: "volumeSurge",
        tickers: ["LLY", "MRNA", "VRTX", "RXRX", "TEM"],
        icon: Activity,
    },

    // ── Cybersecurity ──────────────────────────────────────────────────
    {
        id: "cybersecurity--threat-escalation",
        themeId: "cybersecurity",
        name: "Threat Escalation",
        description: "Security vendors benefiting from rising threat complexity and enterprise urgency.",
        xAxis: "breadth",
        yAxis: "momentum",
        bubbleSize: "volumeSurge",
        tickers: ["PANW", "CRWD", "ZS", "S", "OKTA"],
        icon: ShieldZap,
    },
    {
        id: "cybersecurity--mission-critical-leaders",
        themeId: "cybersecurity",
        name: "Mission-Critical Leaders",
        description: "Platform leaders with durable installed bases and strong market confirmation.",
        xAxis: "breadth",
        yAxis: "confirmation",
        bubbleSize: "volumeSurge",
        tickers: ["PANW", "CRWD", "FTNT", "CHKP", "ZS"],
        icon: Shield01,
    },
    {
        id: "cybersecurity--platform-consolidators",
        themeId: "cybersecurity",
        name: "Platform Consolidators",
        description: "Large-scale security platforms consolidating enterprise spend at scale.",
        xAxis: "confirmation",
        yAxis: "valuation",
        bubbleSize: "marketCapEquivalent",
        tickers: ["PANW", "FTNT", "CHKP", "OKTA", "CYBR"],
        icon: LayersTwo02,
    },
    {
        id: "cybersecurity--narrative-breakouts",
        themeId: "cybersecurity",
        name: "Narrative Breakouts",
        description: "Names with accelerating security narratives and rising investor sentiment.",
        xAxis: "momentum",
        yAxis: "sentiment",
        bubbleSize: "volumeSurge",
        tickers: ["CRWD", "S", "ZS", "CYBR", "OKTA"],
        icon: Activity,
    },

    // ── Space Economy ──────────────────────────────────────────────────
    {
        id: "space-economy--infrastructure-buildout",
        themeId: "space-economy",
        name: "Infrastructure Buildout",
        description: "Companies building the physical and digital backbone of the space economy.",
        xAxis: "breadth",
        yAxis: "confirmation",
        bubbleSize: "volumeSurge",
        tickers: ["RKLB", "LUNR", "RDW", "PL", "SIDU"],
        icon: Building07,
    },
    {
        id: "space-economy--launch-momentum",
        themeId: "space-economy",
        name: "Launch Momentum",
        description: "Launch and deployment companies with accelerating cadence and market validation.",
        xAxis: "momentum",
        yAxis: "confirmation",
        bubbleSize: "volumeSurge",
        tickers: ["RKLB", "LUNR", "ASTS", "RDW", "PL"],
        icon: Rocket02,
    },
    {
        id: "space-economy--speculative-leaders",
        themeId: "space-economy",
        name: "Speculative Leaders",
        description: "High-beta space names with outsized narrative momentum and sentiment.",
        xAxis: "momentum",
        yAxis: "sentiment",
        bubbleSize: "volumeSurge",
        tickers: ["ASTS", "RKLB", "LUNR", "SIDU", "PL"],
        icon: Zap,
    },
    {
        id: "space-economy--hidden-enablers",
        themeId: "space-economy",
        name: "Hidden Enablers",
        description: "Under-the-radar suppliers and data providers enabling space infrastructure.",
        xAxis: "breadth",
        yAxis: "valuation",
        bubbleSize: "volumeSurge",
        tickers: ["RDW", "PL", "SIDU", "RKLB", "LUNR"],
        icon: Eye,
    },

    // ── Priceless Pennies ──────────────────────────────────────────────
    {
        id: "priceless-pennies--hidden-gems",
        themeId: "priceless-pennies",
        name: "Hidden Gems",
        description: "Small-cap names with attractive valuations and emerging thematic support.",
        xAxis: "breadth",
        yAxis: "valuation",
        bubbleSize: "volumeSurge",
        tickers: ["CRWV", "BBAI", "SOUN", "QUBT", "RGTI"],
        icon: Stars02,
    },
    {
        id: "priceless-pennies--narrative-breakouts",
        themeId: "priceless-pennies",
        name: "Narrative Breakouts",
        description: "Speculative names where narrative momentum and sentiment are surging together.",
        xAxis: "momentum",
        yAxis: "sentiment",
        bubbleSize: "volumeSurge",
        tickers: ["QUBT", "RGTI", "SOUN", "BBAI", "CRWV"],
        icon: Activity,
    },
    {
        id: "priceless-pennies--market-validation",
        themeId: "priceless-pennies",
        name: "Market Validation",
        description: "Small caps where market participation is confirming the underlying thesis.",
        xAxis: "confirmation",
        yAxis: "volumeSurge",
        bubbleSize: "sentiment",
        tickers: ["CRWV", "SOUN", "BBAI", "QUBT", "RGTI"],
        icon: Shield01,
    },
    {
        id: "priceless-pennies--early-adoption",
        themeId: "priceless-pennies",
        name: "Early Adoption",
        description: "Early-stage thematic plays gaining breadth and momentum before mainstream attention.",
        xAxis: "breadth",
        yAxis: "momentum",
        bubbleSize: "sentiment",
        tickers: ["CRWV", "QUBT", "RGTI", "SOUN", "BBAI"],
        icon: TrendUp02,
    },
];

export const defaultThemeId = "ai-infrastructure";

export const themesById = Object.fromEntries(themes.map((theme) => [theme.id, theme])) as Record<string, Theme>;

export const strategiesById = Object.fromEntries(strategies.map((strategy) => [strategy.id, strategy])) as Record<
    string,
    StrategyWithIcon
>;

export function getStrategiesForTheme(themeId: string): StrategyWithIcon[] {
    return strategies.filter((strategy) => strategy.themeId === themeId);
}

export function getDefaultStrategyForTheme(themeId: string): StrategyWithIcon {
    const theme = themesById[themeId];
    return strategiesById[theme.defaultStrategyId];
}
