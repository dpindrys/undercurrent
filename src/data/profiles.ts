import type { StockProfile } from "@/src/types/stock";

export const stockProfiles: Record<string, StockProfile> = {
    ELF: {
        ticker: "ELF",
        name: "e.l.f. Beauty",
        sectorId: "beauty-skincare",
        parityScore: 12,
        demandSignals: ["Sell-Out / Restock Hunt", "Brand Switch", "Repeat Haul"],
        socialReceipts: [
            {
                signal: "Sell-Out Signal",
                source: "TikTok / Ulta",
                quote: "Halo Glow and lip oils sold out again at Ulta — restock alerts everywhere on TikTok",
            },
            {
                signal: "Competitor Switch",
                source: "r/MakeupAddiction",
                quote: "+340% mention spike on e.l.f. dupe threads this month as shoppers trade down from prestige",
            },
            {
                signal: "Search Velocity",
                source: "Google Trends",
                quote: "'elf halo glow' at a 2-year high while the Street still debates margin durability",
            },
            {
                signal: "Restock Hunt",
                source: "Sephora / Ulta waitlists",
                quote: "'Notify me' restock posts dominating beauty creator feeds across Sephora and Ulta",
            },
        ],
        parityRisks: [
            "Wall Street still treating demand as promotional rather than structural brand power",
            "Category competition from denser prestige and indie launches",
            "Any deceleration in TikTok beauty spend could compress near-term comps",
        ],
        relatedStocks: ["ULTA", "IPAR", "LULU"],
    },
    ULTA: {
        ticker: "ULTA",
        name: "Ulta Beauty",
        sectorId: "beauty-skincare",
        parityScore: 48,
        demandSignals: ["Sell-Out / Restock Hunt", "Repeat Haul"],
        socialReceipts: [
            {
                signal: "Traffic Signal",
                source: "Store chatter",
                quote: "Store traffic chatter rising around viral brand shop-ins",
            },
            {
                signal: "Restock Hunt",
                source: "Beauty Discord",
                quote: "Loyalty app restock notifications trending in beauty Discord communities",
            },
            {
                signal: "Brand Switch",
                source: "Gen-Z threads",
                quote: "Cross-platform mentions of Ulta exclusives outpacing Sephora in Gen-Z threads",
            },
        ],
        parityRisks: [
            "Retail traffic already partially priced into mid-teens run-up",
            "Margin pressure if promotional intensity rises into holiday",
        ],
        relatedStocks: ["ELF", "IPAR", "COST"],
    },
    IPAR: {
        ticker: "IPAR",
        name: "Interparfums",
        sectorId: "beauty-skincare",
        parityScore: 42,
        demandSignals: ["Sell-Out / Restock Hunt", "Repeat Haul"],
        socialReceipts: [
            {
                signal: "Viral Feature",
                source: "Creator unboxings",
                quote: "Licensed fragrance launches drawing creator unboxing volume",
            },
            {
                signal: "Restock Hunt",
                source: "Fragrance forums",
                quote: "Duty-free and travel retail restock anecdotes in fragrance forums",
            },
        ],
        parityRisks: [
            "Licensing concentration risk if key brands slow",
            "Less pure-play social virality vs e.l.f.-style mass beauty",
        ],
        relatedStocks: ["ELF", "ULTA"],
    },
    ONON: {
        ticker: "ONON",
        name: "On Holding",
        sectorId: "apparel-footwear",
        parityScore: 18,
        demandSignals: ["Sell-Out / Restock Hunt", "Brand Switch", "Repeat Haul"],
        socialReceipts: [
            {
                signal: "Sell-Out Signal",
                source: "Running Discord / TikTok",
                quote: "Cloudmonster sold out in my size for the third week — people camping restocks",
            },
            {
                signal: "Repeat Haul",
                source: "Strava / TikTok",
                quote: "Running TikTok and Strava communities pushing Cloudsurfer as daily trainer",
            },
            {
                signal: "Restock Hunt",
                source: "DTC waitlists",
                quote: "DTC waitlists and boutique allocation chatter ahead of broad wholesale awareness",
            },
            {
                signal: "Search Velocity",
                source: "Google Trends",
                quote: "'on cloudmonster' accelerating while price action stays contained",
            },
        ],
        parityRisks: [
            "NKE/Adidas competitive responses not fully priced by sell-side models",
            "Inventory/allocation misses could flip scarcity narrative into disappointment",
            "Still early for broad Wall Street coverage of specific SKU sell-through",
        ],
        relatedStocks: ["DECK", "NKE", "LULU"],
    },
    DECK: {
        ticker: "DECK",
        name: "Deckers Outdoor",
        sectorId: "apparel-footwear",
        parityScore: 45,
        demandSignals: ["Sell-Out / Restock Hunt", "Repeat Haul"],
        socialReceipts: [
            {
                signal: "Restock Hunt",
                source: "r/Running",
                quote: "Hoka Bondi/Clifton restock posts flooding Reddit running communities",
            },
            {
                signal: "Sell-Out Signal",
                source: "Specialty retailers",
                quote: "'Out of stock in wide sizes' scarcity language dominating specialty retailer chatter",
            },
            {
                signal: "Repeat Haul",
                source: "TikTok",
                quote: "UGG seasonal demand spillover amplifying brand heat across TikTok",
            },
        ],
        parityRisks: [
            "Analyst coverage catching up — Stage 2 retail spillover already visible",
            "Fashion cycle risk if Hoka silhouette fatigue sets in",
        ],
        relatedStocks: ["ONON", "NKE", "LULU"],
    },
    LULU: {
        ticker: "LULU",
        name: "Lululemon Athletica",
        sectorId: "apparel-footwear",
        parityScore: 82,
        demandSignals: ["Repeat Haul", "Sell-Out / Restock Hunt"],
        socialReceipts: [
            {
                signal: "Restock Hunt",
                source: "TikTok Shop",
                quote: "Define jacket and Align restock culture remains sticky on TikTok Shop",
            },
            {
                signal: "Brand Switch",
                source: "Men's training forums",
                quote: "Men's training launch chatter broadening addressable conversation",
            },
        ],
        parityRisks: [
            "Stage 3 parity — financial media already covers every print/traffic miss",
            "China demand narrative frequently swings Street positioning",
        ],
        relatedStocks: ["ONON", "NKE", "DECK"],
    },
    NKE: {
        ticker: "NKE",
        name: "Nike",
        sectorId: "apparel-footwear",
        parityScore: 88,
        demandSignals: ["Sell-Out / Restock Hunt", "Brand Switch"],
        socialReceipts: [
            {
                signal: "Sell-Out Signal",
                source: "SNKRS / Discord",
                quote: "Select collab drops still drive scarcity language, but breadth is uneven",
            },
            {
                signal: "Competitor Switch",
                source: "Retailer chatter",
                quote: "Retailer markdown chatter competing with hype SKU sell-outs",
            },
        ],
        parityRisks: [
            "Fully in Wall Street parity — news flow dominates social edge",
            "Wholesale cleanup narrative can overwhelm consumer signal",
        ],
        relatedStocks: ["ONON", "DECK", "LULU"],
    },
    CAVA: {
        ticker: "CAVA",
        name: "Cava Group",
        sectorId: "restaurants-beverage",
        parityScore: 14,
        demandSignals: ["Long Lines / Traffic", "Menu Hack Viral", "Repeat Visits"],
        socialReceipts: [
            {
                signal: "Long Lines Signal",
                source: "TikTok lunch-runs",
                quote: "30-minute line for CAVA again — spicy lamb and harissa avocado going viral",
            },
            {
                signal: "Menu Hack Viral",
                source: "TikTok",
                quote: "TikTok lunch-run videos driving local store discovery before national media",
            },
            {
                signal: "Traffic Signal",
                source: "Reddit city threads",
                quote: "City threads tracking unit openings as demand proxies",
            },
            {
                signal: "Search Velocity",
                source: "Google Trends",
                quote: "Search interest rising faster than 30-day price appreciation",
            },
        ],
        parityRisks: [
            "Street still debating unit economics vs CMG comps",
            "Throughput/labor constraints could mute same-store sales capture",
            "Limited analyst focus on social velocity as leading indicator",
        ],
        relatedStocks: ["CMG", "WING", "CELH"],
    },
    CELH: {
        ticker: "CELH",
        name: "Celsius Holdings",
        sectorId: "restaurants-beverage",
        parityScore: 22,
        demandSignals: ["Repeat Visits", "Menu Hack Viral", "Long Lines / Traffic"],
        socialReceipts: [
            {
                signal: "Sell-Out Signal",
                source: "Gym / creator shelves",
                quote: "Fitness creator shelves and gym cooler restocks cited as 'always empty'",
            },
            {
                signal: "Menu Hack Viral",
                source: "Flavor-drop TikTok",
                quote: "Flavor drop chatter (Pepsi distribution) amplifying search velocity",
            },
            {
                signal: "Repeat Visits",
                source: "r/celsius",
                quote: "Brand loyalty loops on Reddit ahead of a quiet tape",
            },
        ],
        parityRisks: [
            "Category competition from Alani/Ghost not fully reflected in models",
            "Distribution-driven estimates can lag store-level scarcity signals",
        ],
        relatedStocks: ["CAVA", "WING", "COST"],
    },
    WING: {
        ticker: "WING",
        name: "Wingstop",
        sectorId: "restaurants-beverage",
        parityScore: 52,
        demandSignals: ["Menu Hack Viral", "Repeat Visits"],
        socialReceipts: [
            {
                signal: "Menu Hack Viral",
                source: "TikTok order screenshots",
                quote: "Flavor LTO drops consistently spike TikTok order screenshots",
            },
            {
                signal: "Repeat Visits",
                source: "Delivery app ranks",
                quote: "Delivery app rank chatter and late-night demand anecdotes remain strong",
            },
        ],
        parityRisks: [
            "Unit growth story already well covered by restaurant analysts",
            "Protein cost spikes can flip narrative quickly",
        ],
        relatedStocks: ["CAVA", "CMG", "CELH"],
    },
    CMG: {
        ticker: "CMG",
        name: "Chipotle Mexican Grill",
        sectorId: "restaurants-beverage",
        parityScore: 78,
        demandSignals: ["Menu Hack Viral", "Repeat Visits"],
        socialReceipts: [
            {
                signal: "Menu Hack Viral",
                source: "TikTok LTOs",
                quote: "Menu LTOs still generate social spikes, but baseline awareness is saturated",
            },
            {
                signal: "Repeat Visits",
                source: "Digital order mix chatter",
                quote: "Digital order mix chatter is mature and widely reported",
            },
        ],
        parityRisks: [
            "Stage 3 Wall Street parity — limited information gap remaining",
            "High valuation leaves little room if traffic softens",
        ],
        relatedStocks: ["CAVA", "WING"],
    },
    RBLX: {
        ticker: "RBLX",
        name: "Roblox",
        sectorId: "gaming-media",
        parityScore: 55,
        demandSignals: ["Viral Feature", "Daily Engagement", "Paid Upgrade"],
        socialReceipts: [
            {
                signal: "Viral Feature",
                source: "UGC Discord / TikTok",
                quote: "UGC experience virality cycles driving engagement spikes across Gen Alpha",
            },
            {
                signal: "Paid Upgrade",
                source: "Creator Discord",
                quote: "Creator economy payout chatter and Discord server growth as demand proxies",
            },
        ],
        parityRisks: [
            "Safety/regulatory headlines can override consumer engagement signals",
            "Monetization debates already frequent in mainstream tech media",
        ],
        relatedStocks: ["TTWO", "DUOL"],
    },
    TTWO: {
        ticker: "TTWO",
        name: "Take-Two Interactive",
        sectorId: "gaming-media",
        parityScore: 58,
        demandSignals: ["Viral Feature", "Paid Upgrade"],
        socialReceipts: [
            {
                signal: "Daily Engagement",
                source: "GTA Online community",
                quote: "GTA Online event chatter and wishlist intensity remain elevated",
            },
            {
                signal: "Viral Feature",
                source: "Leak / hype cycles",
                quote: "Community leak/hype cycles precede formal marketing windows",
            },
        ],
        parityRisks: [
            "GTA VI timing already heavily covered by financial media",
            "Delayed release narrative can dominate over organic social heat",
        ],
        relatedStocks: ["RBLX", "DUOL"],
    },
    DUOL: {
        ticker: "DUOL",
        name: "Duolingo",
        sectorId: "gaming-media",
        parityScore: 16,
        demandSignals: ["Viral Feature", "Daily Engagement", "Paid Upgrade"],
        socialReceipts: [
            {
                signal: "Viral Feature",
                source: "TikTok / Duo memes",
                quote: "Duo mascot memes and streak culture driving organic reach without paid media",
            },
            {
                signal: "Daily Engagement",
                source: "TikTok",
                quote: "'I finally opened Duolingo' humor correlating with app rank jumps",
            },
            {
                signal: "Search Velocity",
                source: "Google Trends",
                quote: "Search interest in language courses rising while equity tape stays quiet",
            },
        ],
        parityRisks: [
            "Engagement-to-booking conversion still debated by software analysts",
            "Meme saturation risk if mascot fatigue sets in",
        ],
        relatedStocks: ["RBLX", "TTWO", "SONO"],
    },
    AAPL: {
        ticker: "AAPL",
        name: "Apple",
        sectorId: "consumer-tech",
        parityScore: 92,
        demandSignals: ["Viral Feature", "Paid Upgrade"],
        socialReceipts: [
            {
                signal: "Viral Feature",
                source: "Launch-week social",
                quote: "Product launch week still dominates social conversation globally",
            },
            {
                signal: "Sell-Out Signal",
                source: "Carrier allocation posts",
                quote: "Scarce colorways and carrier allocation posts appear every cycle",
            },
        ],
        parityRisks: [
            "Zero information gap — every datapoint is Stage 3 Wall Street parity",
            "Social chatter rarely precedes price; usually confirms it",
        ],
        relatedStocks: ["SONO", "PTON"],
    },
    SONO: {
        ticker: "SONO",
        name: "Sonos",
        sectorId: "consumer-tech",
        parityScore: 40,
        demandSignals: ["Viral Feature", "Paid Upgrade", "Daily Engagement"],
        socialReceipts: [
            {
                signal: "Viral Feature",
                source: "r/audiophile",
                quote: "Home theater + multi-room setup threads rising on Reddit AV communities",
            },
            {
                signal: "Paid Upgrade",
                source: "Holiday gift guides",
                quote: "Holiday gift-guide mentions accelerating for Era/Arc SKUs",
            },
        ],
        parityRisks: [
            "Software missteps historically amplify negative social faster than positive",
            "Competitive pressure from Amazon/Google speakers",
        ],
        relatedStocks: ["AAPL", "WSM", "PTON"],
    },
    PTON: {
        ticker: "PTON",
        name: "Peloton Interactive",
        sectorId: "consumer-tech",
        parityScore: 50,
        demandSignals: ["Daily Engagement", "Paid Upgrade"],
        socialReceipts: [
            {
                signal: "Daily Engagement",
                source: "Instructor fandom Discord",
                quote: "Instructor fandom and challenge streaks still drive engaged communities",
            },
            {
                signal: "Sell-Out Signal",
                source: "Local marketplaces",
                quote: "Used-bike scarcity anecdotes appearing in local marketplace chatter",
            },
        ],
        parityRisks: [
            "Hardware demand recovery narrative already contested on the Street",
            "Subscription churn headlines can overwhelm social proof",
        ],
        relatedStocks: ["SONO", "LULU", "AAPL"],
    },
    WSM: {
        ticker: "WSM",
        name: "Williams-Sonoma",
        sectorId: "home-retail",
        parityScore: 46,
        demandSignals: ["Repeat Haul", "Sell-Out / Restock Hunt"],
        socialReceipts: [
            {
                signal: "Repeat Haul",
                source: "TikTok room makeovers",
                quote: "Pottery Barn / West Elm room-makeover content driving traffic intent",
            },
            {
                signal: "Restock Hunt",
                source: "TikTok / registry alerts",
                quote: "Registry and restock alerts for viral furniture SKUs on TikTok",
            },
        ],
        parityRisks: [
            "Housing/macro sensitivity frequently dominates equity narrative",
            "Promo cadence can dilute scarcity signal",
        ],
        relatedStocks: ["RH", "COST", "SONO"],
    },
    RH: {
        ticker: "RH",
        name: "RH",
        sectorId: "home-retail",
        parityScore: 54,
        demandSignals: ["Sell-Out / Restock Hunt", "Brand Switch"],
        socialReceipts: [
            {
                signal: "Brand Switch",
                source: "Design audience forums",
                quote: "Gallery opening and membership chatter among high-intent design audiences",
            },
            {
                signal: "Supply Waitlist",
                source: "Luxury home forums",
                quote: "Lead-time / backorder language appearing in luxury home forums",
            },
        ],
        parityRisks: [
            "Aspiring demand may not translate if high-end housing softens",
            "Street already watches RH as a housing high-beta proxy",
        ],
        relatedStocks: ["WSM", "COST"],
    },
    COST: {
        ticker: "COST",
        name: "Costco Wholesale",
        sectorId: "home-retail",
        parityScore: 74,
        demandSignals: ["Sell-Out / Restock Hunt", "Repeat Haul"],
        socialReceipts: [
            {
                signal: "Sell-Out Signal",
                source: "TikTok / store chatter",
                quote: "Viral Kirkland / seasonal drops routinely hit 'sold out by noon' posts",
            },
            {
                signal: "Repeat Haul",
                source: "Membership FOMO content",
                quote: "Membership FOMO and treasure-hunt content remain structurally strong",
            },
        ],
        parityRisks: [
            "Stage 3 coverage — social proof rarely creates new information for equities",
            "Price run-up and news hits already compress alpha gap",
        ],
        relatedStocks: ["WSM", "CELH", "ULTA"],
    },
};

export function getProfileForTicker(ticker: string): StockProfile | undefined {
    return stockProfiles[ticker];
}
