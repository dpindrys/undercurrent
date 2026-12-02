import type {
    Stock,
    SocialReceipt,
    SocialSources,
    MarketCapTier,
    PlatformFilterId,
    ConsumerSectorId,
} from "@/src/types/stock";
import {
    investorChatterLabel,
    investorChatterLevelFromActivity,
    isCrowdedInvestorWave,
    isInvestorBuzzReceipt,
    type InvestorChatterLevel,
} from "@/src/types/stock";
import { sectors } from "@/src/data/sectors";
import { resolveTickerDomain } from "@/src/data/tickerDomains";

export type SpectrumBand = "unpriced" | "catching-on" | "priced-in" | "fading-buzz";

export type SourcePill = "Reddit" | "TikTok" | "Instagram" | "Facebook" | "Trends";

export type UnpricedGapTier = "huge" | "wide" | "narrowing" | "priced-in";

export interface SignalCardModel {
    ticker: string;
    company: string;
    sectorId: string;
    sectorLabel: string;
    currentPrice?: number;
    /** Signed 30-day return as a percent (e.g. -4.1 for −4.1%). */
    priceChange30d: number;
    /** Baseline Buying Buzz from the full multi-platform blend. */
    buyingBuzz: number;
    /**
     * Disconnect between consumer buzz and what the market has already paid for.
     * Higher = more unpriced opportunity.
     */
    unpricedGap: number;
    unpricedGapTier: UnpricedGapTier;
    unpricedGapLabel: string;
    /** True when consumer chatter is cooling while the stock is still elevated. */
    fadingBuzz: boolean;
    /** @deprecated Prefer unpricedGap for ranking; kept for spectrum tooling. */
    pricedInPct: number;
    band: SpectrumBand;
    bandLabel: string;
    editorialSummary: string;
    featuredReceipt: SocialReceipt | null;
    receipts: SocialReceipt[];
    keywords: string[];
    sharePath: string;
    sourcePills: SourcePill[];
    socialSources: SocialSources;
    investorChatterScore: number;
    investorChatterLevel: InvestorChatterLevel;
    investorChatterLabel: string;
    marketCapTier: MarketCapTier;
    /** Pipeline parity (0–100); used when re-scoring spectrum after channel filters. */
    parityScore: number;
    /** Consumer brand domain for logo lookup (e.g. hoka.com). */
    domain?: string;
}

function emptySocialSources(): SocialSources {
    return {
        reddit: 0,
        tiktok: 0,
        instagram: 0,
        facebook: 0,
        investor_subs: 0,
        investor_upvotes: 0,
        trends: 0,
    };
}

export function buildSourcePills(sources: SocialSources | undefined | null): SourcePill[] {
    const s = sources ?? emptySocialSources();
    const pills: SourcePill[] = [];
    if (s.reddit > 0) pills.push("Reddit");
    if (s.tiktok > 0) pills.push("TikTok");
    if (s.instagram > 0) pills.push("Instagram");
    if (s.facebook > 0) pills.push("Facebook");
    if ((s.trends ?? 0) > 0) pills.push("Trends");
    return pills;
}

const COMPLAINT_RE =
    /\b(issue|horrid|broken|fake|fakes|defect|customer service|refund|scam|lawsuit|worst|terrible|awful|trash|boycott\w*|unplayable|waste of money|disappointed|hate this|sucks|overpriced|skip this|regret\w*)\b/i;

const BOILERPLATE_RE =
    /wikipedia|wikimedia|welcome to\s+|official website|shop by departments|investor relations|stock price|yahoo finance|case study|organic strategy|community participation|the site owner hides|link to reddit\.com/i;

function isBoilerplateReceipt(receipt: SocialReceipt): boolean {
    const blob = `${receipt.quote || ""}\n${receipt.url || ""}\n${receipt.source || ""}`;
    return BOILERPLATE_RE.test(blob);
}

function isValidPlatformReceipt(receipt: SocialReceipt): boolean {
    const source = (receipt.source || "").trim().toLowerCase();
    const url = (receipt.url || "").toLowerCase();
    if (source === "r/reddit" || source === "reddit") return false;
    if (source === "tiktok") return url.includes("tiktok.com");
    if (source === "instagram") return url.includes("instagram.com");
    if (source === "facebook") return url.includes("facebook.com");
    return true;
}

/**
 * Continuous Buying Buzz (15–98).
 * Avoids the flat `60` plateau from `0.6*velocity + 0.4*intent` when Reddit
 * blocks cloud IPs (velocity≈100, intent≈0 → every card stuck at 60).
 */
export function computeBuyingBuzz(
    stock: Pick<Stock, "socialVelocity" | "scarcityIntent" | "socialSources" | "breadth">,
): number {
    const sources = stock.socialSources;
    const reddit = sources?.reddit ?? 0;
    const tiktok = sources?.tiktok ?? 0;
    const instagram = sources?.instagram ?? 0;
    const facebook = sources?.facebook ?? 0;
    const trends = sources?.trends ?? 0;

    // Soft-saturating platform volume so post counts stay distinctive.
    const volumeScore = Math.min(
        100,
        Math.log1p(reddit) * 14 +
            Math.log1p(tiktok) * 18 +
            Math.log1p(instagram) * 16 +
            Math.log1p(facebook) * 12 +
            (trends > 0 ? 12 : 0),
    );
    const intentDensity = Math.min(100, stock.scarcityIntent);
    const velocity = Math.min(100, stock.socialVelocity);
    const breadth = Math.min(100, stock.breadth ?? 0);
    const trendDelta = trends > 0 ? 8 + Math.min(10, trends * 4) : 0;

    const raw =
        volumeScore * 0.34 +
        intentDensity * 0.28 +
        velocity * 0.22 +
        breadth * 0.1 +
        trendDelta * 0.06;

    return Math.round(Math.min(98, Math.max(15, raw)));
}

function clampScore(value: number): number {
    return Math.min(100, Math.max(0, Math.round(value)));
}

/**
 * Continuous Unpriced Score (0–100).
 * Clamps the 30d move so steep crashes can't alone max the score, weights
 * buying buzz higher so 85+ needs strong consumer chatter, and soft-caps
 * the top end so strong setups land around 84–94 instead of 100/100.
 */
export function computeUnpricedGap(
    buyingBuzz: number,
    priceChange30dPct: number,
    crowdingScore: number,
): number {
    const clampedPrice = Math.max(-15, Math.min(35, priceChange30dPct));
    const raw = buyingBuzz * 1.15 - clampedPrice * 1.1 - crowdingScore * 0.4;
    let gap = Math.max(0, Math.min(100, raw));
    // Under the Radar (85+) requires real consumer heat — not just a beaten-down chart.
    if (buyingBuzz < 65) {
        gap = Math.min(gap, 84);
    }
    // Soft-compress the top so strong names cluster ~84–94 instead of pinning 100.
    if (gap > 84) {
        gap = 84 + (gap - 84) * 0.55;
    }
    return Math.max(0, Math.min(94, Math.round(gap)));
}

export function unpricedGapTier(gap: number): UnpricedGapTier {
    if (gap >= 85) return "huge";
    if (gap >= 65) return "wide";
    if (gap >= 35) return "narrowing";
    return "priced-in";
}

export function unpricedGapLabel(tier: UnpricedGapTier): string {
    switch (tier) {
        case "huge":
            return "Under the Radar";
        case "wide":
            return "Early Buzz";
        case "narrowing":
            return "Catching On";
        case "priced-in":
            return "Priced In";
    }
}

/** Sum of consumer-platform mention hits over the pipeline's 14-day window. */
export function totalConsumerMentions(
    sources: SocialSources | null | undefined,
): number {
    const s = sources ?? emptySocialSources();
    return Math.max(
        0,
        Math.round(
            (s.reddit ?? 0) +
                (s.tiktok ?? 0) +
                (s.instagram ?? 0) +
                (s.facebook ?? 0),
        ),
    );
}

/** Concrete consumer-activity label — never an arbitrary /100 score. */
export function formatConsumerBuzzMetric(
    sources: SocialSources | null | undefined,
): string {
    const n = totalConsumerMentions(sources);
    if (n <= 0) return "Quiet (14d)";
    return `${n.toLocaleString("en-US")} posts (14d)`;
}

export function formatStockMovePct(priceChange30dPct: number): string {
    const sign = priceChange30dPct > 0 ? "+" : "";
    return `${sign}${priceChange30dPct.toFixed(1)}%`;
}

/**
 * Semantic stock color for the lag/chase question:
 * green/neutral when the chart is still lagging, amber/red when already chased.
 */
export function stockLagToneClass(priceChange30dPct: number): string {
    if (priceChange30dPct < 5) return "text-emerald-800";
    if (priceChange30dPct < 15) return "text-amber-800";
    return "text-rose-800";
}

/** @deprecated Prefer formatConsumerBuzzMetric + formatStockMovePct. */
export function unpricedScoreBreakdown(
    buyingBuzz: number,
    priceChange30dPct: number,
): string {
    const move = formatStockMovePct(priceChange30dPct);
    return `Buzz ${buyingBuzz}/100 · Stock ${move} (30d)`;
}

/** Shared badge classes for homepage cards + check-page hero. */
export function unpricedGapBadgeClass(tier: UnpricedGapTier): string {
    switch (tier) {
        case "huge":
            return "bg-emerald-600 text-white ring-emerald-700";
        case "wide":
            return "bg-emerald-100 text-emerald-800 ring-emerald-200";
        case "narrowing":
            return "bg-amber-100 text-amber-800 ring-amber-200";
        case "priced-in":
            return "bg-rose-100 text-rose-700 ring-rose-200";
    }
}

export function unpricedGapAccentClass(tier: UnpricedGapTier): string {
    switch (tier) {
        case "huge":
            return "border-t-emerald-600";
        case "wide":
            return "border-t-emerald-500";
        case "narrowing":
            return "border-t-amber-500";
        case "priced-in":
            return "border-t-rose-500";
    }
}

/** Shared surface tint for homepage + detail metric panels. */
export function unpricedGapPanelClass(tier: UnpricedGapTier): string {
    switch (tier) {
        case "huge":
        case "wide":
            return "bg-emerald-50/60";
        case "narrowing":
            return "bg-amber-50/50";
        case "priced-in":
            return "bg-rose-50/50";
    }
}

export function unpricedGapLabelClass(tier: UnpricedGapTier): string {
    switch (tier) {
        case "huge":
        case "wide":
            return "text-emerald-800";
        case "narrowing":
            return "text-amber-900";
        case "priced-in":
            return "text-rose-800";
    }
}

/** 1-based rank by unpricedGap desc (ties broken by ticker). */
export function rankByUnpricedGap(
    cards: Array<Pick<SignalCardModel, "ticker" | "unpricedGap">>,
    ticker: string,
): { rank: number; total: number } | null {
    if (cards.length === 0) return null;
    const sorted = [...cards].sort(
        (a, b) => b.unpricedGap - a.unpricedGap || a.ticker.localeCompare(b.ticker),
    );
    const index = sorted.findIndex((card) => card.ticker.toUpperCase() === ticker.toUpperCase());
    if (index < 0) return null;
    return { rank: index + 1, total: sorted.length };
}

export function gapRankExplanation(input: {
    company: string;
    rank: number;
    total: number;
}): string {
    const brand = (input.company || "This brand").trim() || "This brand";
    const n = input.total;
    if (input.rank === 1) {
        return `${brand} has the highest unpriced score among the ${n} tracked brands.`;
    }
    if (input.rank === 2) {
        return `${brand} has the 2nd-highest unpriced score among the ${n} tracked brands.`;
    }
    if (input.rank === 3) {
        return `${brand} has the 3rd-highest unpriced score among the ${n} tracked brands.`;
    }
    return `${brand} ranks #${input.rank} by unpriced score among the ${n} tracked brands.`;
}

/** Pair a 30d percent move with a plain-English stock-price label. */
export function priceMoveLabel(priceChange30dPct: number): string {
    if (priceChange30dPct <= -5) return "Pullback";
    if (priceChange30dPct < 5) return "Flat / Unmoved";
    if (priceChange30dPct < 15) return "Climbing";
    return "Already Rallied";
}

/**
 * Consumer chatter is cooling (or already soft) while the 30-day chart is still
 * elevated — the inverse of Under the Radar.
 */
export function isFadingBuzz(buyingBuzz: number, priceChange30dPct: number): boolean {
    return buyingBuzz < 48 && priceChange30dPct >= 8;
}

function gapBandFromUnpriced(
    gap: number,
    buyingBuzz: number,
    priceChange30dPct: number,
): SpectrumBand {
    if (isFadingBuzz(buyingBuzz, priceChange30dPct)) return "fading-buzz";
    const tier = unpricedGapTier(gap);
    if (tier === "huge" || tier === "wide") return "unpriced";
    if (tier === "narrowing") return "catching-on";
    return "priced-in";
}

/** 0–100 contribution for one consumer channel from raw hit counts. */
export function platformHitScore(sources: SocialSources, platform: PlatformFilterId): number {
    switch (platform) {
        case "Reddit":
            return clampScore((sources.reddit || 0) * 3.5);
        case "TikTok":
            return clampScore((sources.tiktok || 0) * 10);
        case "Instagram":
            return clampScore((sources.instagram || 0) * 10);
        case "Google Search":
            return (sources.trends ?? 0) > 0 ? 70 : 0;
    }
}

/**
 * Buying Buzz from the currently selected Signal Source pills.
 * Empty selection (= All Sources) returns the pipeline baseline `fallbackBuzz`.
 */
export function computeChannelBuyingBuzz(
    sources: SocialSources,
    selected: PlatformFilterId[],
    fallbackBuzz: number,
): number {
    if (selected.length === 0) return fallbackBuzz;
    const scores = selected.map((platform) => platformHitScore(sources, platform));
    const avg = scores.reduce((sum, value) => sum + value, 0) / scores.length;
    return clampScore(avg);
}

/**
 * 0–30 Unpriced · 31–70 Catching On · 71–100 Priced In
 * Blends parity, recent price appreciation, and Buying Buzz.
 * Finance-sub crowding only pushes priced-in when it's a confirmed meme wave
 * (>12 posts or >1,500 upvotes) AND 30d price change > +8%.
 */
export function computePricedInPct(
    stock: Pick<
        Stock,
        "parityScore" | "priceChange30d" | "investorChatterScore" | "socialSources"
    >,
    buyingBuzz: number,
): number {
    const pricePct = (stock.priceChange30d ?? 0) * 100;
    const posts = stock.socialSources?.investor_subs ?? 0;
    const upvotes = stock.socialSources?.investor_upvotes ?? 0;
    const crowded = isCrowdedInvestorWave({
        posts,
        upvotes,
        priceChange30dPct: pricePct,
    });
    // Early DD (light/moderate finance chatter, price flat/down) stays Unpriced.
    const investor = crowded
        ? Math.min(100, Math.max(0, stock.investorChatterScore ?? 0))
        : 0;
    const earlyDdRelief = !crowded && posts >= 1 && pricePct <= 8 ? 12 : 0;
    const unpricedPressure =
        Math.max(0, buyingBuzz - Math.max(0, pricePct)) * 0.35 + earlyDdRelief;
    const raw =
        stock.parityScore * 0.4 +
        Math.max(0, pricePct + 5) * 1.15 +
        investor * 0.32 -
        unpricedPressure;
    return clampScore(raw);
}

export function receiptMatchesPlatform(
    receipt: SocialReceipt,
    platform: PlatformFilterId,
): boolean {
    const source = (receipt.source || "").trim().toLowerCase();
    switch (platform) {
        case "Reddit":
            return source === "reddit" || source.startsWith("r/");
        case "TikTok":
            return source.includes("tiktok");
        case "Instagram":
            return source.includes("instagram");
        case "Google Search":
            return (
                source.includes("google") ||
                source.includes("trends") ||
                source.includes("search")
            );
    }
}

export function filterReceiptsForPlatforms(
    receipts: SocialReceipt[],
    selected: PlatformFilterId[],
): SocialReceipt[] {
    if (selected.length === 0) return receipts;
    return receipts.filter((receipt) =>
        selected.some((platform) => receiptMatchesPlatform(receipt, platform)),
    );
}

function platformFallbackReceipt(platforms: PlatformFilterId[]): SocialReceipt {
    const labels =
        platforms.length === 1
            ? platforms[0]
            : platforms.length === 2
              ? `${platforms[0]} or ${platforms[1]}`
              : `${platforms.slice(0, -1).join(", ")}, or ${platforms[platforms.length - 1]}`;
    return {
        signal: "Channel Summary",
        source: platforms.length === 1 ? platforms[0] : "Selected sources",
        quote: `No live consumer receipt from ${labels} for this signal date yet.`,
    };
}

/**
 * Re-score Buying Buzz / spectrum and swap the featured quote for the active
 * Signal Source selection. Does not hide cards — empty selection = All Sources.
 */
export function projectCardForPlatforms(
    card: SignalCardModel,
    selected: PlatformFilterId[],
): SignalCardModel {
    if (selected.length === 0) {
        return {
            ...card,
            featuredReceipt: pickFeaturedReceipt(card.receipts),
        };
    }

    const buyingBuzz = computeChannelBuyingBuzz(
        card.socialSources,
        selected,
        card.buyingBuzz,
    );
    const unpricedGap = computeUnpricedGap(
        buyingBuzz,
        card.priceChange30d,
        card.investorChatterScore,
    );
    const gapTier = unpricedGapTier(unpricedGap);
    const pricedInPct = computePricedInPct(
        {
            parityScore: card.parityScore,
            priceChange30d: card.priceChange30d / 100,
            investorChatterScore: card.investorChatterScore,
            socialSources: card.socialSources,
        },
        buyingBuzz,
    );
    const band = gapBandFromUnpriced(unpricedGap, buyingBuzz, card.priceChange30d);
    const fadingBuzz = isFadingBuzz(buyingBuzz, card.priceChange30d);
    const channelReceipts = filterReceiptsForPlatforms(card.receipts, selected);
    const featuredReceipt =
        pickFeaturedReceipt(channelReceipts) ?? platformFallbackReceipt(selected);

    return {
        ...card,
        buyingBuzz,
        unpricedGap,
        unpricedGapTier: gapTier,
        unpricedGapLabel: unpricedGapLabel(gapTier),
        fadingBuzz,
        pricedInPct,
        band,
        bandLabel: spectrumBandLabel(band),
        editorialSummary: buildEditorialSummary(
            {
                name: card.company,
                priceChange30d: card.priceChange30d / 100,
                parityScore: card.parityScore,
            },
            buyingBuzz,
        ),
        featuredReceipt,
        receipts: channelReceipts,
        sourcePills: buildSourcePills(card.socialSources).filter((pill) => {
            if (pill === "Trends") return selected.includes("Google Search");
            if (pill === "Facebook") return false;
            return selected.includes(pill as PlatformFilterId);
        }),
    };
}

export function spectrumBand(pricedInPct: number): SpectrumBand {
    if (pricedInPct <= 30) return "unpriced";
    if (pricedInPct <= 70) return "catching-on";
    return "priced-in";
}

export function spectrumBandLabel(band: SpectrumBand): string {
    switch (band) {
        case "unpriced":
            return "Under the Radar";
        case "catching-on":
            return "Catching On";
        case "priced-in":
            return "Priced In";
        case "fading-buzz":
            return "Fading Buzz";
    }
}

export type BuyingBuzzTier = "viral-surge" | "rising-fast" | "steady" | "quiet";

export function buyingBuzzTier(score: number): BuyingBuzzTier {
    if (score >= 80) return "viral-surge";
    if (score >= 55) return "rising-fast";
    if (score >= 30) return "steady";
    return "quiet";
}

export function buyingBuzzTierLabel(tier: BuyingBuzzTier): string {
    switch (tier) {
        case "viral-surge":
            return "Viral Surge";
        case "rising-fast":
            return "Strong Chatter";
        case "steady":
            return "Steady";
        case "quiet":
            return "Quiet";
    }
}

export function buyingBuzzTierHint(tier: BuyingBuzzTier): string {
    switch (tier) {
        case "viral-surge":
            return "Top 10% consumer acceleration";
        case "rising-fast":
            return "Above-average chatter & search growth";
        case "steady":
            return "Normal baseline activity";
        case "quiet":
            return "Low recent buying chatter";
    }
}

/** Shared plain-English explanation for Buying Buzz (0–100). */
export function buyingBuzzTooltip(totalBrands: number): string {
    const n = Number.isFinite(totalBrands) && totalBrands > 0 ? Math.round(totalBrands) : 65;
    return `Combines 14-day Reddit & social mention acceleration with active buying intent relative to all ${n} tracked brands.`;
}

/** @deprecated Prefer buyingBuzzTooltip(totalBrands) for the live universe size. */
export const BUYING_BUZZ_TOOLTIP = buyingBuzzTooltip(65);

function pickFeaturedReceipt(receipts: SocialReceipt[]): SocialReceipt | null {
    if (receipts.length === 0) return null;
    const reddit = receipts.find((receipt) => {
        const source = (receipt.source || "").trim().toLowerCase();
        return source === "reddit" || source.startsWith("r/");
    });
    return reddit ?? receipts[0] ?? null;
}

/** Plain investor-chatter label for the check-page metrics row. */
export function plainInvestorChatterLabel(level: InvestorChatterLevel): string {
    switch (level) {
        case "crowded":
            return "Crowded";
        case "early-dd":
            return "Early discussion";
        default:
            return "Quiet";
    }
}

/**
 * Plain-language “why this ranks” sentence for the check page.
 * Generated from live values — never hardcodes a brand story.
 */
export function buildGapWhySentence(input: {
    buyingBuzz: number;
    priceChange30dPct: number;
    investorChatterLevel: InvestorChatterLevel;
}): string {
    const tier = buyingBuzzTier(input.buyingBuzz);
    const buzzPhrase =
        tier === "viral-surge"
            ? "Buying buzz is surging"
            : tier === "rising-fast"
              ? "Buying buzz is strong"
              : tier === "steady"
                ? "Buying buzz is steady"
                : "Buying buzz is quiet";

    const pct = input.priceChange30dPct;
    const abs = Math.abs(pct).toFixed(1);
    const movePhrase =
        pct <= -0.5
            ? `shares are down ${abs}% over 30 days`
            : pct >= 0.5
              ? `shares are up ${abs}% over 30 days`
              : "shares are roughly flat over 30 days";

    const chatterPhrase =
        input.investorChatterLevel === "quiet"
            ? "investor chatter remains quiet"
            : input.investorChatterLevel === "early-dd"
              ? "investor chatter shows early discussion"
              : "investor chatter is already crowded";

    return `${buzzPhrase} while ${movePhrase} and ${chatterPhrase}.`;
}

/** Punchy 14–18 word card summary — short enough to avoid mid-word truncation. */
export function buildEditorialSummary(
    stock: Pick<Stock, "name" | "priceChange30d" | "parityScore">,
    buyingBuzz: number,
): string {
    const pricePct = (stock.priceChange30d ?? 0) * 100;
    const move = `${pricePct >= 0 ? "+" : ""}${pricePct.toFixed(1)}%`;
    const brand = stock.name || "This brand";

    if (buyingBuzz >= 65 && pricePct < 5) {
        return `${brand} buzz is heating up while shares stay quiet at ${move} over 30 days.`;
    }
    if (buyingBuzz >= 55 && pricePct >= 5 && pricePct < 20) {
        return `${brand} buying buzz is solid as the stock starts responding (${move} over 30 days).`;
    }
    if (buyingBuzz < 40 && pricePct >= 15) {
        return `${brand} already ran ${move} over 30 days while measured buying buzz stays modest.`;
    }
    if (buyingBuzz >= 40 && pricePct >= 20) {
        return `${brand} couples strong consumer interest with a ${move} move — much of the buzz looks priced in.`;
    }
    if (stock.parityScore >= 70) {
        return `${brand} already draws elevated market attention versus today's consumer chatter.`;
    }
    return `${brand} shows measured consumer chatter with a ${move} move over 30 days.`;
}

function isComplaintReceipt(receipt: SocialReceipt): boolean {
    return COMPLAINT_RE.test(receipt.quote) || COMPLAINT_RE.test(receipt.signal);
}

export function mapStockToSignalCard(stock: Stock): SignalCardModel {
    const buyingBuzz = computeBuyingBuzz(stock);
    const socialSources = stock.socialSources ?? emptySocialSources();
    const priceChange30dPct = (stock.priceChange30d ?? 0) * 100;
    const crowdingScore = stock.investorChatterScore ?? 0;
    const unpricedGap = computeUnpricedGap(buyingBuzz, priceChange30dPct, crowdingScore);
    const gapTier = unpricedGapTier(unpricedGap);
    const pricedInPct = computePricedInPct(stock, buyingBuzz);
    const band = gapBandFromUnpriced(unpricedGap, buyingBuzz, priceChange30dPct);
    const fadingBuzz = isFadingBuzz(buyingBuzz, priceChange30dPct);
    const receipts = (stock.socialReceipts ?? [])
        .map((r) => ({
            ...r,
            quote: (r.quote ?? "").trim(),
            source: (r.source ?? "").trim() || "Reddit",
        }))
        .filter(
            (r) =>
                (r.quote.length > 0 || r.source.length > 0) &&
                !isComplaintReceipt(r) &&
                !isInvestorBuzzReceipt(r) &&
                !isBoilerplateReceipt(r) &&
                isValidPlatformReceipt(r),
        );
    const sectorLabel = sectors.find((s) => s.id === stock.sectorId)?.name ?? "Consumer";
    const chatterLevel = investorChatterLevelFromActivity({
        posts: socialSources.investor_subs ?? 0,
        upvotes: socialSources.investor_upvotes ?? 0,
        priceChange30dPct,
    });

    return {
        ticker: stock.ticker,
        company: stock.name,
        sectorId: stock.sectorId,
        sectorLabel,
        currentPrice: stock.currentPrice,
        priceChange30d: priceChange30dPct,
        buyingBuzz,
        unpricedGap,
        unpricedGapTier: gapTier,
        unpricedGapLabel: unpricedGapLabel(gapTier),
        fadingBuzz,
        pricedInPct,
        band,
        bandLabel: spectrumBandLabel(band),
        editorialSummary: buildEditorialSummary(stock, buyingBuzz),
        featuredReceipt: pickFeaturedReceipt(receipts),
        receipts,
        keywords: stock.keywords ?? [],
        sharePath: `/check/${stock.ticker}`,
        sourcePills: buildSourcePills(socialSources),
        socialSources,
        investorChatterScore: crowdingScore,
        investorChatterLevel: chatterLevel,
        investorChatterLabel: investorChatterLabel(chatterLevel),
        marketCapTier: stock.marketCapTier ?? "Mid-Cap",
        parityScore: stock.parityScore ?? 0,
        domain: resolveTickerDomain(stock.ticker, stock.domain) ?? undefined,
    };
}

export type SpectrumFilter = "all" | SpectrumBand;
export type SortMode = "most-unpriced" | "highest-buzz" | "biggest-drop" | "biggest-rally";

export interface DiscoveryFilterState {
    sectors: ConsumerSectorId[];
    marketCaps: MarketCapTier[];
    platforms: PlatformFilterId[];
    quietOnWsb: boolean;
}

export type SpotlightKind = "buzz-surge" | "small-cap-radar" | "fading-brand";

export interface SpotlightSignal {
    kind: SpotlightKind;
    title: string;
    blurb: string;
    card: SignalCardModel;
}

const SMALL_CAP_TIERS: MarketCapTier[] = ["Penny / Micro-Cap", "Small-Cap"];

/**
 * Pick today's three discovery spotlights from the live card universe.
 * Uses buyingBuzz + lag as a 24h-surge proxy until day-over-day deltas ship.
 */
export function pickTodaysTopSignals(cards: SignalCardModel[]): SpotlightSignal[] {
    if (cards.length === 0) return [];

    const used = new Set<string>();
    const take = (
        kind: SpotlightKind,
        title: string,
        blurb: string,
        rank: (pool: SignalCardModel[]) => SignalCardModel | null,
    ): SpotlightSignal | null => {
        const pool = cards.filter((card) => !used.has(card.ticker));
        const card = rank(pool);
        if (!card) return null;
        used.add(card.ticker);
        return { kind, title, blurb, card };
    };

    const buzzSurge = take(
        "buzz-surge",
        "Biggest 24h Buzz Surge",
        "Highest consumer mention heat while the stock is still flat or lagging.",
        (pool) => {
            const lagging = pool.filter((card) => card.priceChange30d < 5);
            const source = lagging.length > 0 ? lagging : pool;
            return (
                [...source].sort(
                    (a, b) =>
                        b.buyingBuzz - a.buyingBuzz ||
                        b.unpricedGap - a.unpricedGap ||
                        a.ticker.localeCompare(b.ticker),
                )[0] ?? null
            );
        },
    );

    const smallCap = take(
        "small-cap-radar",
        "Small-Cap Under the Radar",
        "Top small or micro-cap brand with accelerating consumer chatter.",
        (pool) => {
            const small = pool.filter((card) => SMALL_CAP_TIERS.includes(card.marketCapTier));
            const source = small.length > 0 ? small : pool;
            return (
                [...source].sort(
                    (a, b) =>
                        b.unpricedGap - a.unpricedGap ||
                        b.buyingBuzz - a.buyingBuzz ||
                        a.ticker.localeCompare(b.ticker),
                )[0] ?? null
            );
        },
    );

    const fading = take(
        "fading-brand",
        "Fading Brand / Bearish Shift",
        "Cooling consumer chatter while the stock is still priced high.",
        (pool) => {
            const cooling = pool.filter(
                (card) => card.fadingBuzz || (card.buyingBuzz < 52 && card.priceChange30d >= 5),
            );
            const source = cooling.length > 0 ? cooling : pool;
            return (
                [...source].sort(
                    (a, b) =>
                        b.priceChange30d - a.priceChange30d ||
                        a.buyingBuzz - b.buyingBuzz ||
                        a.ticker.localeCompare(b.ticker),
                )[0] ?? null
            );
        },
    );

    return [buzzSurge, smallCap, fading].filter((row): row is SpotlightSignal => row != null);
}

export function filterAndSortCards(
    cards: SignalCardModel[],
    opts: {
        spectrum: SpectrumFilter;
        sort: SortMode;
        filters: DiscoveryFilterState;
        query?: string;
        /** @deprecated single-sector filter; prefer filters.sectors */
        sectorId?: string;
    },
): SignalCardModel[] {
    const q = (opts.query ?? "").trim().toLowerCase();
    const { sectors: sectorFilter, marketCaps, platforms, quietOnWsb } = opts.filters;

    // Signal Source pills re-score buzz / spectrum / quotes — they do not hide cards.
    let next = cards.map((card) => projectCardForPlatforms(card, platforms));

    next = next.filter((card) => {
        if (opts.spectrum !== "all" && card.band !== opts.spectrum) return false;
        // Empty arrays mean "All" for that row.
        if (sectorFilter.length > 0 && !sectorFilter.includes(card.sectorId as ConsumerSectorId)) {
            return false;
        }
        if (marketCaps.length > 0 && !marketCaps.includes(card.marketCapTier)) return false;
        if (quietOnWsb && card.investorChatterLevel === "crowded") return false;
        if (!q) return true;
        return (
            card.ticker.toLowerCase().includes(q) ||
            card.company.toLowerCase().includes(q) ||
            card.keywords.some((k) => k.toLowerCase().includes(q))
        );
    });

    next = [...next].sort((a, b) => {
        switch (opts.sort) {
            case "highest-buzz":
                return b.buyingBuzz - a.buyingBuzz || a.ticker.localeCompare(b.ticker);
            case "biggest-drop":
                return a.priceChange30d - b.priceChange30d || a.ticker.localeCompare(b.ticker);
            case "biggest-rally":
                return b.priceChange30d - a.priceChange30d || a.ticker.localeCompare(b.ticker);
            case "most-unpriced":
            default:
                return b.unpricedGap - a.unpricedGap || a.ticker.localeCompare(b.ticker);
        }
    });

    return next;
}
