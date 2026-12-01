"use client";

import { useMemo, useState } from "react";
import type { SocialReceipt } from "@/src/types/stock";
import { cx } from "@/utils/cx";

type BuzzPlatformFilter = "all" | "Reddit" | "TikTok" | "Instagram" | "Facebook";

const PLATFORM_FILTERS: BuzzPlatformFilter[] = [
    "all",
    "Reddit",
    "TikTok",
    "Instagram",
    "Facebook",
];
const PREVIEW_COUNT = 5;

function receiptPlatform(receipt: SocialReceipt): BuzzPlatformFilter | "Other" {
    const source = (receipt.source || "").trim().toLowerCase();
    if (source === "reddit" || source.startsWith("r/")) return "Reddit";
    if (source.includes("tiktok")) return "TikTok";
    if (source.includes("instagram")) return "Instagram";
    if (source.includes("facebook")) return "Facebook";
    return "Other";
}

interface ConsumerBuzzFeedProps {
    ticker: string;
    receipts: SocialReceipt[];
}

export function ConsumerBuzzFeed({ ticker, receipts }: ConsumerBuzzFeedProps) {
    const [platform, setPlatform] = useState<BuzzPlatformFilter>("all");
    const [expanded, setExpanded] = useState(false);

    const counts = useMemo(() => {
        const next = {
            all: receipts.length,
            Reddit: 0,
            TikTok: 0,
            Instagram: 0,
            Facebook: 0,
        };
        for (const receipt of receipts) {
            const label = receiptPlatform(receipt);
            if (
                label === "Reddit" ||
                label === "TikTok" ||
                label === "Instagram" ||
                label === "Facebook"
            ) {
                next[label] += 1;
            }
        }
        return next;
    }, [receipts]);

    const filtered = useMemo(() => {
        if (platform === "all") return receipts;
        return receipts.filter((receipt) => receiptPlatform(receipt) === platform);
    }, [receipts, platform]);

    const visible = expanded ? filtered : filtered.slice(0, PREVIEW_COUNT);
    const canExpand = filtered.length > PREVIEW_COUNT;

    return (
        <section className="mt-10">
            <h2 className="text-lg font-semibold text-slate-900">Real consumer proof</h2>
            <p className="mt-1 text-sm text-slate-600">
                Gatekeeper-filtered receipts from Reddit, TikTok, Instagram, and Facebook for{" "}
                {ticker} — investing-sub threads are excluded.
            </p>

            <div className="mt-4 flex flex-wrap gap-2">
                {PLATFORM_FILTERS.map((id) => {
                    const count = id === "all" ? counts.all : counts[id];
                    const active = platform === id;
                    const label = id === "all" ? `All (${counts.all})` : `${id} (${count})`;
                    // Hide empty platform pills except All.
                    if (id !== "all" && count === 0) return null;
                    return (
                        <button
                            key={id}
                            type="button"
                            onClick={() => {
                                setPlatform(id);
                                setExpanded(false);
                            }}
                            aria-pressed={active}
                            className={cx(
                                "rounded-full px-3 py-1.5 text-xs font-semibold transition ring-1",
                                active
                                    ? "bg-slate-200 text-slate-800 ring-slate-500"
                                    : "bg-white text-slate-500 ring-slate-200 hover:text-slate-700",
                            )}
                        >
                            {label}
                        </button>
                    );
                })}
            </div>

            {filtered.length === 0 ? (
                <p className="mt-4 rounded-xl bg-white px-4 py-3 text-sm text-slate-700 ring-1 ring-slate-200">
                    No consumer receipts
                    {platform === "all" ? "" : ` from ${platform}`} for this signal date yet.
                </p>
            ) : (
                <>
                    <ul className="mt-4 space-y-3">
                        {visible.map((receipt, index) => {
                            const quote = receipt.quote.trim();
                            return (
                                <li
                                    key={`${receipt.source}-${receipt.url ?? index}-${index}`}
                                    className="rounded-xl bg-white px-4 py-3 ring-1 ring-slate-200"
                                >
                                    <p className="text-xs font-semibold text-slate-700">
                                        {receipt.signal} · {receipt.source}
                                    </p>
                                    <p className="mt-1 text-sm leading-snug text-slate-800">
                                        {quote
                                            ? `“${quote}”`
                                            : "No quote text captured for this receipt yet."}
                                    </p>
                                    {receipt.url && (
                                        <a
                                            href={receipt.url}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="mt-2 inline-block text-xs font-semibold text-emerald-700 hover:underline"
                                        >
                                            View source
                                        </a>
                                    )}
                                </li>
                            );
                        })}
                    </ul>

                    {canExpand && (
                        <button
                            type="button"
                            onClick={() => setExpanded((value) => !value)}
                            className="mt-4 text-sm font-semibold text-emerald-700 hover:underline"
                        >
                            {expanded
                                ? "Show fewer receipts"
                                : `Show all ${filtered.length} receipts`}
                        </button>
                    )}
                </>
            )}
        </section>
    );
}
