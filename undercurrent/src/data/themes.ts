import type { Theme } from "@/src/types/theme";

export const themes: Theme[] = [
    {
        id: "ai-infrastructure",
        name: "AI Infrastructure",
        stockTickers: ["NVDA", "PLTR", "AMD", "AVGO", "META", "GOOGL", "RKLB", "CRWV", "MU", "SMCI", "NOW"],
    },
    {
        id: "healthcare",
        name: "Healthcare",
        stockTickers: ["PLTR", "GOOGL", "META", "NOW"],
    },
    {
        id: "cybersecurity",
        name: "Cybersecurity",
        stockTickers: ["PLTR", "GOOGL", "NOW", "META"],
    },
    {
        id: "space-economy",
        name: "Space Economy",
        stockTickers: ["RKLB", "PLTR", "NVDA", "SMCI"],
    },
    {
        id: "priceless-pennies",
        name: "Priceless Pennies",
        stockTickers: ["RKLB", "CRWV", "SMCI", "AMD", "MU"],
    },
];

export const defaultThemeId = "ai-infrastructure";

export const themesById = Object.fromEntries(themes.map((theme) => [theme.id, theme])) as Record<string, Theme>;
