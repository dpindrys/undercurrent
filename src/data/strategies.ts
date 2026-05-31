import { Activity, Shield01, TrendUp02, Trophy01 } from "@untitledui/icons";
import type { FC, HTMLAttributes } from "react";
import type { Strategy } from "@/src/types/strategy";

export interface StrategyWithIcon extends Strategy {
    icon: FC<HTMLAttributes<HTMLOrSVGElement>>;
}

export const strategies: StrategyWithIcon[] = [
    {
        id: "emerging-opportunities",
        name: "Emerging Opportunities",
        description: "Find companies gaining attention and supported by multiple independent drivers.",
        xAxis: "breadth",
        yAxis: "momentum",
        bubbleSize: "volumeSurge",
        icon: TrendUp02,
    },
    {
        id: "market-validation",
        name: "Market Validation",
        description: "Identify companies whose thesis is being confirmed by market participation.",
        xAxis: "breadth",
        yAxis: "confirmation",
        bubbleSize: "volumeSurge",
        icon: Shield01,
    },
    {
        id: "infrastructure-leaders",
        name: "Infrastructure Leaders",
        description: "Spot critical infrastructure companies powering AI growth.",
        xAxis: "breadth",
        yAxis: "valuation",
        bubbleSize: "volumeSurge",
        icon: Trophy01,
    },
    {
        id: "narrative-breakouts",
        name: "Narrative Breakouts",
        description: "Find companies with accelerating narratives and momentum.",
        xAxis: "momentum",
        yAxis: "confirmation",
        bubbleSize: "volumeSurge",
        icon: Activity,
    },
];

export const defaultStrategyId = "emerging-opportunities";

export const strategiesById = Object.fromEntries(strategies.map((strategy) => [strategy.id, strategy])) as Record<
    string,
    StrategyWithIcon
>;
