import type { ConsumerSectorId, DemandSignalTag } from "@/src/types/stock";

/** Canonical Buying Interest tags by consumer vertical. */
export const DEMAND_SIGNAL_CATALOG: Record<ConsumerSectorId, DemandSignalTag[]> = {
    "beauty-skincare": ["Sell-Out / Restock Hunt", "Repeat Haul", "Brand Switch"],
    "apparel-footwear": ["Sell-Out / Restock Hunt", "Repeat Haul", "Brand Switch"],
    "home-retail": ["Sell-Out / Restock Hunt", "Repeat Haul", "Brand Switch"],
    "restaurants-beverage": ["Long Lines / Traffic", "Menu Hack Viral", "Repeat Visits"],
    "gaming-media": ["Paid Upgrade", "Viral Feature", "Daily Engagement"],
    "consumer-tech": ["Paid Upgrade", "Viral Feature", "Daily Engagement"],
    "ai-space": ["Paid Upgrade", "Viral Feature", "Daily Engagement"],
};

/** Healthcare / B2B catalog reserved for future verticals. */
export const HEALTHCARE_B2B_DEMAND_SIGNALS: DemandSignalTag[] = [
    "Prescription / Rx Request",
    "Vendor Migration",
    "Supply Waitlist",
];
