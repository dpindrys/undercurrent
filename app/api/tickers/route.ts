import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

const CATEGORIES = [
    "Beauty & Skincare",
    "Apparel & Footwear",
    "Restaurants & Beverage",
    "Gaming & Media",
    "Consumer Tech",
    "Home & Retail",
] as const;

function getServiceClient() {
    const url = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/$/, "");
    const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || "";
    if (!url || !key) return null;
    return createClient(url, key, {
        auth: { persistSession: false, autoRefreshToken: false },
    });
}

export async function GET() {
    const client = getServiceClient() ?? createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL || "",
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "",
        { auth: { persistSession: false, autoRefreshToken: false } },
    );

    if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
        return NextResponse.json({ ok: false, error: "Supabase not configured", count: 0, tickers: [] }, { status: 503 });
    }

    const { data, error, count } = await client
        .from("tickers")
        .select("ticker, company, category, materiality_score", { count: "exact" })
        .order("ticker");

    if (error) {
        return NextResponse.json({ ok: false, error: error.message, count: 0, tickers: [] }, { status: 500 });
    }

    return NextResponse.json({
        ok: true,
        count: count ?? data?.length ?? 0,
        tickers: data ?? [],
    });
}

export async function POST(request: Request) {
    const client = getServiceClient();
    if (!client) {
        return NextResponse.json(
            { ok: false, error: "Server missing SUPABASE_SECRET_KEY — cannot insert tickers." },
            { status: 503 },
        );
    }

    let body: Record<string, unknown>;
    try {
        body = (await request.json()) as Record<string, unknown>;
    } catch {
        return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
    }

    const ticker = String(body.ticker || "")
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9.-]/g, "");
    const company = String(body.company || "").trim();
    const category = String(body.category || "").trim();
    const materiality = String(body.materiality || "").trim();
    const materialityScore = Number(body.materiality_score ?? 50);
    const keywords = Array.isArray(body.keywords)
        ? body.keywords.map((k) => String(k).trim()).filter(Boolean).slice(0, 8)
        : String(body.keywords || "")
              .split(",")
              .map((k) => k.trim())
              .filter(Boolean)
              .slice(0, 8);
    const subreddits = Array.isArray(body.subreddits)
        ? body.subreddits.map((s) => String(s).trim().replace(/^r\//i, "")).filter(Boolean).slice(0, 6)
        : String(body.subreddits || "")
              .split(",")
              .map((s) => s.trim().replace(/^r\//i, ""))
              .filter(Boolean)
              .slice(0, 6);

    if (!ticker || ticker.length > 12) {
        return NextResponse.json({ ok: false, error: "Ticker symbol is required (max 12 chars)." }, { status: 400 });
    }
    if (!company) {
        return NextResponse.json({ ok: false, error: "Company name is required." }, { status: 400 });
    }
    if (!CATEGORIES.includes(category as (typeof CATEGORIES)[number])) {
        return NextResponse.json(
            { ok: false, error: `Category must be one of: ${CATEGORIES.join(", ")}` },
            { status: 400 },
        );
    }
    if (!Number.isFinite(materialityScore) || materialityScore < 0 || materialityScore > 100) {
        return NextResponse.json({ ok: false, error: "materiality_score must be 0–100." }, { status: 400 });
    }
    if (keywords.length === 0) {
        return NextResponse.json({ ok: false, error: "At least one consumer keyword is required." }, { status: 400 });
    }

    const row = {
        ticker,
        company,
        category,
        keywords,
        subreddits,
        materiality: materiality || `Custom ticker ${ticker} added from Undercurrent.`,
        materiality_score: Math.round(materialityScore),
    };

    const { data, error } = await client.from("tickers").upsert(row, { onConflict: "ticker" }).select().single();
    if (error) {
        return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true, ticker: data });
}
