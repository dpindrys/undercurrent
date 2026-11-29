import type { Sector } from "@/src/types/sector";

export const sectors: Sector[] = [
    { id: "all", name: "All Sectors" },
    { id: "beauty-skincare", name: "Beauty & Skincare" },
    { id: "apparel-footwear", name: "Apparel & Footwear" },
    { id: "restaurants-beverage", name: "Restaurants & Beverage" },
    { id: "gaming-media", name: "Gaming & Media" },
    { id: "consumer-tech", name: "Consumer Tech" },
    { id: "home-retail", name: "Home & Retail" },
];

export const defaultSectorId = "all";
