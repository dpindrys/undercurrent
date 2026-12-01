import { NextResponse } from "next/server";
import { lookupOrCreateTicker } from "@/src/lib/onDemandLookup";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * On-demand brand/ticker lookup.
 * GET /api/lookup?q=Wayfair  →  { ok, ticker, company, created, ... }
 */
export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const q = (searchParams.get("q") || "").trim();
    if (!q) {
        return NextResponse.json({ ok: false, error: "Missing query parameter q" }, { status: 400 });
    }

    try {
        const result = await lookupOrCreateTicker(q);
        return NextResponse.json({
            ok: true,
            ticker: result.ticker,
            company: result.company,
            created: result.created,
            currentPrice: result.currentPrice,
            priceChange30d: result.priceChange30d,
            receiptCount: result.receiptCount,
        });
    } catch (error) {
        const message = error instanceof Error ? error.message : "Lookup failed";
        console.error("lookup API error", q, message);
        const status = /missing SUPABASE_SECRET_KEY/i.test(message)
            ? 503
            : /No US-listed equity/i.test(message)
              ? 404
              : 502;
        return NextResponse.json({ ok: false, error: message }, { status });
    }
}
