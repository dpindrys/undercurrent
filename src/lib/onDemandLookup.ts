import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const YAHOO_SEARCH =
    "https://query1.finance.yahoo.com/v1/finance/search";
const YAHOO_CHART = "https://query1.finance.yahoo.com/v8/finance/chart";
const REDDIT_SEARCH = "https://www.reddit.com/search.json";
const USER_AGENT = "Undercurrent/1.0 (on-demand lookup; research)";
const US_EXCHANGES = new Set(["NYQ", "NMS", "NGM", "ASE"]);

const NEGATIVE_RE =
    /\b(worst|terrible|awful|trash|boycott\w*|unplayable|waste of money|disappointed|hate this|sucks|overpriced|skip this|regret\w*|refund|horrid|broken|scam|lawsuit)\b/i;
const BOILERPLATE_RE =
    /wikipedia|wikimedia|welcome to\s+|official website|shop by departments|investor relations|stock price|yahoo finance/i;
const INTENT_RE =
    /\b(bought|ordered|tried|obsessed|worth it|sold[\s-]?out|restock|recommend|favorite|favourite|lines?|waitlist|out of stock|must[\s-]?have|repurchase)\b/i;

export interface LookupResult {
    ticker: string;
    company: string;
    created: boolean;
    currentPrice: number | null;
    priceChange30d: number | null;
    receiptCount: number;
}

function getServiceClient(): SupabaseClient | null {
    const url = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(
        /\/$/,
        "",
    );
    const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || "";
    if (!url || !key) return null;
    return createClient(url, key, {
        auth: { persistSession: false, autoRefreshToken: false },
    });
}

async function yahooJson<T>(url: string): Promise<T> {
    const res = await fetch(url, {
        headers: {
            "User-Agent": USER_AGENT,
            Accept: "application/json",
        },
        cache: "no-store",
    });
    if (!res.ok) throw new Error(`Yahoo request failed (${res.status})`);
    return (await res.json()) as T;
}

function buildBrandTerms(company: string, keywords: string[], ticker: string): string[] {
    const terms: string[] = [];
    for (const raw of keywords) {
        const term = String(raw || "")
            .trim()
            .toLowerCase();
        if (term) terms.push(term);
    }
    const clean = company
        .replace(/\b(inc|corp|corporation|ltd|llc|co|company|group|holdings?)\.?\b/gi, "")
        .trim()
        .replace(/^[,.\s]+|[,.\s]+$/g, "");
    if (clean) terms.push(clean.toLowerCase());
    if (ticker && ticker.length >= 2) terms.push(ticker.toLowerCase());
    return [...new Set(terms.filter(Boolean))].sort((a, b) => b.length - a.length);
}

function termInText(term: string, blob: string): boolean {
    if (!term || !blob) return false;
    if (term.length <= 2) {
        return new RegExp(`\\b${term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(blob);
    }
    return blob.includes(term);
}

function matchesBrand(text: string, brandTerms: string[]): boolean {
    const blob = text.toLowerCase();
    return brandTerms.some((term) => termInText(term, blob));
}

function isNegative(text: string): boolean {
    return NEGATIVE_RE.test(text);
}

function isBoilerplate(text: string, url: string): boolean {
    return BOILERPLATE_RE.test(`${text}\n${url}`);
}

function stripMarkdown(text: string): string {
    return text
        .replace(/^#{1,6}\s*/gm, "")
        .replace(/[#*_`]{1,}/g, " ")
        .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
        .replace(/\s+/g, " ")
        .trim();
}

function clipQuote(text: string, max = 160): string {
    const cleaned = stripMarkdown(text.replace(/\s+/g, " ").trim());
    if (cleaned.length <= max) return cleaned;
    const cut = cleaned.slice(0, max - 1).replace(/\s+\S*$/, "");
    return `${cut || cleaned.slice(0, max - 1)}…`;
}

interface YahooQuote {
    symbol?: string;
    shortname?: string;
    longname?: string;
    quoteType?: string;
    exchange?: string;
    exchDisp?: string;
}

interface YahooSearchResponse {
    quotes?: YahooQuote[];
}

interface YahooChartResponse {
    chart?: {
        result?: Array<{
            meta?: { regularMarketPrice?: number; symbol?: string; shortName?: string; longName?: string };
            timestamp?: number[];
            indicators?: { quote?: Array<{ close?: Array<number | null> }> };
        }>;
    };
}

interface RedditChild {
    data?: {
        title?: string;
        selftext?: string;
        permalink?: string;
        url?: string;
        score?: number;
        num_comments?: number;
        subreddit?: string;
        created_utc?: number;
    };
}

export async function findExistingTicker(
    client: SupabaseClient,
    query: string,
): Promise<{ ticker: string; company: string } | null> {
    const q = query.trim();
    if (!q) return null;
    const upper = q.toUpperCase();

    const byTicker = await client
        .from("tickers")
        .select("ticker, company, keywords")
        .eq("ticker", upper)
        .maybeSingle();
    if (byTicker.data?.ticker) {
        return { ticker: String(byTicker.data.ticker).toUpperCase(), company: byTicker.data.company };
    }

    const safe = q.replace(/[%_,()]/g, " ").trim();
    const { data: rows } = await client
        .from("tickers")
        .select("ticker, company, keywords")
        .or(`company.ilike.%${safe}%,ticker.ilike.%${safe}%`)
        .limit(25);

    const needle = q.toLowerCase();
    for (const row of rows ?? []) {
        const company = String(row.company || "").toLowerCase();
        const ticker = String(row.ticker || "").toLowerCase();
        const keywords = Array.isArray(row.keywords)
            ? row.keywords.map((k: unknown) => String(k).toLowerCase())
            : [];
        if (
            company.includes(needle) ||
            ticker.includes(needle) ||
            keywords.some((k) => k.includes(needle) || needle.includes(k))
        ) {
            return { ticker: String(row.ticker).toUpperCase(), company: row.company };
        }
    }
    return null;
}

export async function resolveYahooEquity(query: string): Promise<{
    symbol: string;
    company: string;
    exchange: string;
}> {
    const url = `${YAHOO_SEARCH}?q=${encodeURIComponent(query)}&quotesCount=8&newsCount=0`;
    const json = await yahooJson<YahooSearchResponse>(url);
    const quotes = json.quotes ?? [];
    const equity = quotes.find(
        (q) =>
            String(q.quoteType || "").toUpperCase() === "EQUITY" &&
            US_EXCHANGES.has(String(q.exchange || "").toUpperCase()),
    );
    if (!equity?.symbol) {
        throw new Error(`No US-listed equity found for “${query}”`);
    }
    const company =
        String(equity.longname || equity.shortname || equity.symbol).trim() || equity.symbol;
    return {
        symbol: String(equity.symbol).toUpperCase().replace(/[^A-Z0-9.-]/g, ""),
        company,
        exchange: String(equity.exchange || ""),
    };
}

export async function fetchYahooPriceHistory(symbol: string): Promise<{
    currentPrice: number;
    priceChange30d: number;
    sparkline: number[];
}> {
    const url = `${YAHOO_CHART}/${encodeURIComponent(symbol)}?range=1mo&interval=1d&includePrePost=false`;
    const json = await yahooJson<YahooChartResponse>(url);
    const result = json.chart?.result?.[0];
    const closes = (result?.indicators?.quote?.[0]?.close ?? []).filter(
        (v): v is number => typeof v === "number" && Number.isFinite(v) && v > 0,
    );
    if (closes.length < 2) {
        throw new Error(`Insufficient price history for ${symbol}`);
    }
    const start = closes[0];
    const end = closes[closes.length - 1];
    const metaPrice = Number(result?.meta?.regularMarketPrice);
    const currentPrice = Number.isFinite(metaPrice) && metaPrice > 0 ? metaPrice : end;
    return {
        currentPrice,
        priceChange30d: (end - start) / start,
        sparkline: closes.slice(-30),
    };
}

async function fetchRedditMentions(brandName: string): Promise<
    Array<{
        title: string;
        selftext: string;
        quote: string;
        url: string;
        source: string;
        score: number;
    }>
> {
    const url =
        `${REDDIT_SEARCH}?q=${encodeURIComponent(brandName)}` +
        `&sort=relevance&t=month&limit=25&type=link`;
    const res = await fetch(url, {
        headers: {
            "User-Agent": USER_AGENT,
            Accept: "application/json",
        },
        cache: "no-store",
    });
    if (!res.ok) return [];
    const json = (await res.json()) as { data?: { children?: RedditChild[] } };
    const children = json.data?.children ?? [];
    const out: Array<{
        title: string;
        selftext: string;
        quote: string;
        url: string;
        source: string;
        score: number;
    }> = [];
    for (const child of children) {
        const data = child.data;
        if (!data) continue;
        const title = String(data.title || "").trim();
        const selftext = String(data.selftext || "").trim();
        const permalink = String(data.permalink || "").trim();
        const link = permalink
            ? `https://www.reddit.com${permalink}`
            : String(data.url || "").trim();
        if (!title || !link) continue;
        const sub = String(data.subreddit || "reddit").replace(/^r\//i, "");
        out.push({
            title,
            selftext,
            quote: clipQuote([title, selftext].filter(Boolean).join(". ")),
            url: link,
            source: `r/${sub}`,
            score: Number(data.score) || 0,
        });
    }
    return out;
}

function gatekeepReceipts(
    posts: Array<{
        title: string;
        selftext: string;
        quote: string;
        url: string;
        source: string;
        score: number;
    }>,
    brandTerms: string[],
): Array<{
    signal_type: string;
    source: string;
    quote_text: string;
    url: string;
}> {
    const kept: Array<{
        signal_type: string;
        source: string;
        quote_text: string;
        url: string;
        score: number;
    }> = [];
    for (const post of posts) {
        const blob = `${post.title}\n${post.selftext}\n${post.quote}`;
        if (!matchesBrand(blob, brandTerms)) continue;
        if (isNegative(blob)) continue;
        if (isBoilerplate(blob, post.url)) continue;
        if (post.quote.trim().length < 25) continue;
        const signalType = INTENT_RE.test(blob) ? "Purchase Intent" : "Social Signal";
        kept.push({
            signal_type: signalType,
            source: post.source,
            quote_text: post.quote,
            url: post.url,
            score: post.score,
        });
    }
    kept.sort((a, b) => b.score - a.score);
    return kept.slice(0, 25).map(({ signal_type, source, quote_text, url }) => ({
        signal_type,
        source,
        quote_text,
        url,
    }));
}

function inferCategory(company: string): string {
    const blob = company.toLowerCase();
    if (/beauty|cosmetic|skin|makeup/.test(blob)) return "Beauty & Skincare";
    if (/shoe|apparel|clothing|wear|fashion|retail|home|furniture|wayfair/.test(blob)) {
        return "Home & Retail";
    }
    if (/restaurant|coffee|beverage|food|eat/.test(blob)) return "Restaurants & Beverage";
    if (/game|gaming|media|entertain/.test(blob)) return "Gaming & Media";
    if (/tech|software|chip|semi|cloud|ai/.test(blob)) return "Consumer Tech";
    return "Home & Retail";
}

function brandKeywords(company: string, ticker: string): string[] {
    const base = company
        .replace(/\b(inc|corp|corporation|ltd|llc|co|company|group|holdings?)\.?\b/gi, "")
        .trim();
    const parts = base
        .split(/[\s,&/]+/)
        .map((p) => p.trim())
        .filter((p) => p.length >= 3)
        .slice(0, 4);
    return [...new Set([base, ...parts, ticker].map((s) => s.trim()).filter(Boolean))].slice(0, 6);
}

/**
 * Resolve any public brand/ticker query: cache hit in Supabase, or Yahoo+Reddit
 * scrape + permanent upsert into tickers / daily_signals / receipts.
 */
export async function lookupOrCreateTicker(query: string): Promise<LookupResult> {
    const q = query.trim();
    if (!q || q.length > 80) {
        throw new Error("Query must be 1–80 characters");
    }

    const client = getServiceClient();
    if (!client) {
        throw new Error("Server missing SUPABASE_SECRET_KEY — cannot run on-demand lookup");
    }

    const existing = await findExistingTicker(client, q);
    if (existing) {
        // Ensure we have a signal row; if missing, still enrich below.
        const signal = await client
            .from("daily_signals")
            .select("ticker, current_price, price_change_30d, sparkline_data")
            .eq("ticker", existing.ticker)
            .order("signal_date", { ascending: false })
            .limit(1)
            .maybeSingle();

        if (signal.data) {
            const spark =
                typeof signal.data.sparkline_data === "string"
                    ? (JSON.parse(signal.data.sparkline_data) as { current_price?: number })
                    : (signal.data.sparkline_data as { current_price?: number } | null);
            const price =
                Number(signal.data.current_price) ||
                Number(spark?.current_price) ||
                null;
            return {
                ticker: existing.ticker,
                company: existing.company,
                created: false,
                currentPrice: price && price > 0 ? price : null,
                priceChange30d:
                    typeof signal.data.price_change_30d === "number"
                        ? signal.data.price_change_30d
                        : null,
                receiptCount: 0,
            };
        }
    }

    const resolved = existing
        ? { symbol: existing.ticker, company: existing.company, exchange: "" }
        : await resolveYahooEquity(q);

    const price = await fetchYahooPriceHistory(resolved.symbol);
    const keywords = brandKeywords(resolved.company, resolved.symbol);
    const brandTerms = buildBrandTerms(resolved.company, keywords, resolved.symbol);
    const redditPosts = await fetchRedditMentions(resolved.company.split(/[,(]/)[0].trim() || resolved.company);
    const receipts = gatekeepReceipts(redditPosts, brandTerms);

    const mentionScore = receipts.reduce((sum, r, i) => sum + Math.max(1, 8 - i * 0.2), 0);
    const socialVelocity = Math.min(100, Math.round(mentionScore * 3.2));
    const intentHits = receipts.filter((r) => INTENT_RE.test(r.quote_text)).length;
    const demandConviction = Math.min(100, intentHits * 12);
    const breadth = Math.min(100, receipts.length * 4);
    const volumeSurge = 20;
    const parityScore = Math.min(
        100,
        Math.max(0, Math.round(Math.abs(price.priceChange30d) * 200 * 0.5 + socialVelocity * 0.2)),
    );
    const alphaGap = Math.min(
        100,
        Math.max(0, Math.round(socialVelocity * 0.4 + demandConviction * 0.3 + (100 - parityScore) * 0.3)),
    );

    const signalDate = new Date().toISOString().slice(0, 10);
    const updatedAt = new Date().toISOString();
    const socialSources = {
        reddit: receipts.length,
        tiktok: 0,
        instagram: 0,
        facebook: 0,
        investor_subs: 0,
        investor_upvotes: 0,
        trends: 0,
    };
    const sparkline = {
        price: price.sparkline,
        social_velocity: [],
        current_price: price.currentPrice,
        demand_strength: Math.round((socialVelocity + demandConviction) / 2),
        investor_chatter_score: 0,
        social_sources: socialSources,
        updated_at: updatedAt,
        source: "on-demand-lookup",
    };

    const tickerRow = {
        ticker: resolved.symbol,
        company: resolved.company,
        category: inferCategory(resolved.company),
        keywords,
        subreddits: [] as string[],
        materiality: `On-demand lookup for ${resolved.company} (${resolved.symbol}).`,
        materiality_score: 50,
    };

    const { error: tickerError } = await client.from("tickers").upsert(tickerRow, { onConflict: "ticker" });
    if (tickerError) throw new Error(`tickers upsert failed: ${tickerError.message}`);

    // Prefer optional columns; fall back when schema lacks them.
    const signalBase: Record<string, unknown> = {
        signal_date: signalDate,
        ticker: resolved.symbol,
        price_change_30d: price.priceChange30d,
        social_velocity: socialVelocity,
        demand_conviction: demandConviction,
        breadth,
        volume_surge: volumeSurge,
        parity_score: parityScore,
        alpha_gap_score: alphaGap,
        has_insider_buy: false,
        insider_summary: null,
        dark_pool_summary: null,
        options_summary: null,
        sparkline_data: sparkline,
    };
    const signalAttempts: Record<string, unknown>[] = [
        {
            ...signalBase,
            current_price: price.currentPrice,
            investor_chatter_score: 0,
            social_sources: socialSources,
        },
        signalBase,
    ];

    let signalError: { message?: string } | null = null;
    for (const row of signalAttempts) {
        const result = await client.from("daily_signals").upsert(row as never, {
            onConflict: "signal_date,ticker",
        });
        if (!result.error) {
            signalError = null;
            break;
        }
        signalError = result.error;
        const msg = (result.error.message || "").toLowerCase();
        if (
            !msg.includes("current_price") &&
            !msg.includes("investor_chatter") &&
            !msg.includes("social_sources")
        ) {
            break;
        }
    }
    if (signalError) throw new Error(`daily_signals upsert failed: ${signalError.message}`);

    await client.from("receipts").delete().eq("ticker", resolved.symbol).eq("signal_date", signalDate);
    if (receipts.length > 0) {
        const payload = receipts.map((r) => ({
            signal_date: signalDate,
            ticker: resolved.symbol,
            signal_type: r.signal_type,
            source: r.source,
            quote_text: r.quote_text,
            url: r.url,
        }));
        const { error: receiptsError } = await client.from("receipts").insert(payload);
        if (receiptsError) {
            console.error("on-demand receipts insert failed", receiptsError);
        }
    }

    return {
        ticker: resolved.symbol,
        company: resolved.company,
        created: !existing,
        currentPrice: price.currentPrice,
        priceChange30d: price.priceChange30d,
        receiptCount: receipts.length,
    };
}
