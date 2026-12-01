/**
 * Lightweight SPY ~30-day total return proxy via Yahoo Finance chart API.
 * Returns percentage points (e.g. 3.2 for +3.2%). No invented precision —
 * if Yahoo is unreachable the client keeps the +5% threshold.
 */
export async function GET() {
    try {
        const url =
            "https://query1.finance.yahoo.com/v8/finance/chart/SPY?range=1mo&interval=1d&includePrePost=false";
        const res = await fetch(url, {
            headers: {
                "User-Agent": "Undercurrent/1.0 (research; contact@undercurrent.local)",
                Accept: "application/json",
            },
            next: { revalidate: 3600 },
        });

        if (!res.ok) {
            return Response.json(
                { ok: false, error: `Upstream ${res.status}`, pct: null },
                { status: 502 },
            );
        }

        const json = (await res.json()) as {
            chart?: {
                result?: Array<{
                    timestamp?: number[];
                    indicators?: { quote?: Array<{ close?: Array<number | null> }> };
                }>;
            };
        };

        const result = json.chart?.result?.[0];
        const closes = (result?.indicators?.quote?.[0]?.close ?? []).filter(
            (v): v is number => typeof v === "number" && Number.isFinite(v),
        );

        if (closes.length < 2) {
            return Response.json({ ok: false, error: "Insufficient bars", pct: null }, { status: 502 });
        }

        const start = closes[0];
        const end = closes[closes.length - 1];
        if (!start || start === 0) {
            return Response.json({ ok: false, error: "Invalid open", pct: null }, { status: 502 });
        }

        const pct = ((end - start) / start) * 100;

        return Response.json({
            ok: true,
            pct: Number(pct.toFixed(2)),
            source: "yahoo-finance-chart",
            bars: closes.length,
        });
    } catch (error) {
        const message = error instanceof Error ? error.message : "Unknown error";
        return Response.json({ ok: false, error: message, pct: null }, { status: 502 });
    }
}
