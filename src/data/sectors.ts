import type { Sector } from "@/src/types/sector";

export const sectors: Sector[] = [
    { id: "all", name: "All Sectors" },
    { id: "beauty-skincare", name: "Beauty & Skincare" },
    { id: "apparel-footwear", name: "Apparel & Footwear" },
    { id: "restaurants-beverage", name: "Restaurants & Beverage" },
    { id: "gaming-media", name: "Gaming & Media" },
    { id: "consumer-tech", name: "Consumer Tech" },
    { id: "home-retail", name: "Home & Retail" },
    { id: "ai-space", name: "AI & Space" },
];

/** Specific sector pills for the Filters drawer (paired with an All Sectors pill in UI). */
export const FILTER_SECTOR_PILLS: Array<{ id: Exclude<Sector["id"], "all">; label: string }> = [
    { id: "beauty-skincare", label: "Beauty & Skincare" },
    { id: "apparel-footwear", label: "Apparel & Footwear" },
    { id: "restaurants-beverage", label: "Restaurants & Beverage" },
    { id: "gaming-media", label: "Gaming & Media" },
    { id: "consumer-tech", label: "Consumer Tech" },
    { id: "home-retail", label: "Home & Retail" },
    { id: "ai-space", label: "AI & Space" },
];

export const defaultSectorId = "all";
