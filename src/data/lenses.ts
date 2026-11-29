import { Activity, AlertCircle, Eye } from "@untitledui/icons";
import type { FC, HTMLAttributes } from "react";
import type { Strategy, StrategyColorScale } from "@/src/types/strategy";

export interface StrategyWithIcon extends Strategy {
    icon: FC<HTMLAttributes<HTMLOrSVGElement>>;
}

/** Shared bubble color scale: scarcityIntent → Buying Interest. */
export const DEMAND_CONVICTION_COLOR_SCALE: StrategyColorScale = {
    colorLabel: "Buying Interest",
    leftLabel: "Low Buying Interest",
    rightLabel: "High Buying Interest",
};

export const lenses: StrategyWithIcon[] = [
    {
        id: "information-gap",
        name: "Unpriced Buzz",
        description: "Consumer buzz is rising fast while the stock price hasn't moved yet.",
        xAxis: "priceRunUp",
        yAxis: "socialVelocity",
        bubbleSize: "revenueMateriality",
        colorScale: DEMAND_CONVICTION_COLOR_SCALE,
        icon: Eye,
    },
    {
        id: "smart-money-confirmation",
        name: "Smart Money Confirmation",
        description: "Consumer buzz backed by unusual trading volume or insider buying.",
        xAxis: "volumeInsiderSurge",
        yAxis: "socialVelocity",
        bubbleSize: "revenueMateriality",
        colorScale: DEMAND_CONVICTION_COLOR_SCALE,
        icon: Activity,
    },
    {
        id: "parity-watch",
        name: "Media Watch (Exits)",
        description: "Viral trends crossing into mainstream financial news—signaling it may be time to exit.",
        xAxis: "mainstreamNewsHits",
        yAxis: "socialVelocity",
        bubbleSize: "priceRunUp",
        colorScale: DEMAND_CONVICTION_COLOR_SCALE,
        icon: AlertCircle,
    },
];

export const defaultLensId = "information-gap";

export const lensesById = Object.fromEntries(lenses.map((lens) => [lens.id, lens])) as Record<
    string,
    StrategyWithIcon
>;

/** @deprecated Use lenses — kept as alias for component naming continuity. */
export const strategies = lenses;
export const strategiesById = lensesById;
export const defaultStrategyId = defaultLensId;
