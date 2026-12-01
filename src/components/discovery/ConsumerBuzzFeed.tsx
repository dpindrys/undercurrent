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

function platformLabel(receipt: SocialReceipt): string {
    const platform = receiptPlatform(receipt);
    const source = (receipt.source || "").trim();
    if (platform === "Reddit") {
        if (source.toLowerCase().startsWith("r/")) return source;
        return "Reddit";
    }
    if (platform === "Other") return source || "Social";
    return platform;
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
        <section className="mt-12 border-t border-slate-200 pt-10">
            <h2 className="font-serif text-2xl font-semibold tracking-tight text-slate-950">
                What people are saying
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
                Recent consumer posts mentioning {ticker} across Reddit, TikTok, Instagram, and
                Facebook. Finance-sub threads are left out so this feed stays focused on real-world
                demand chatter.
            </p>

            <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="Filter posts by platform">
                {PLATFORM_FILTERS.map((id) => {
                    const count = id === "all" ? counts.all : counts[id];
                    const active = platform === id;
                    const label = id === "all" ? `All (${counts.all})` : `${id} (${count})`;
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
                                "rounded-full px-3 py-1.5 text-xs font-semibold transition ring-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2",
                                active
                                    ? "bg-slate-900 text-white ring-slate-900"
                                    : "bg-white text-slate-600 ring-slate-200 hover:text-slate-900",
                            )}
                        >
                            {label}
                        </button>
                    );
                })}
            </div>

            {filtered.length === 0 ? (
                <p className="mt-6 border-t border-slate-200 pt-6 text-sm text-slate-600">
                    No consumer posts
                    {platform === "all" ? "" : ` from ${platform}`} are available for this signal
                    yet.
                </p>
            ) : (
                <>
                    <ul className="mt-6 divide-y divide-slate-200 border-t border-slate-200">
                        {visible.map((receipt, index) => {
                            const quote = receipt.quote.trim();
                            return (
                                <li
                                    key={`${receipt.source}-${receipt.url ?? index}-${index}`}
                                    className="py-5"
                                >
                                    <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                                        {platformLabel(receipt)}
                                    </p>
                                    <p className="mt-2 text-[15px] leading-relaxed text-slate-800">
                                        {quote
                                            ? `“${quote}”`
                                            : "No quote text was captured for this post."}
                                    </p>
                                    {receipt.url && (
                                        <a
                                            href={receipt.url}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="mt-3 inline-flex text-sm font-semibold text-emerald-700 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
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
                            className="mt-4 text-sm font-semibold text-emerald-700 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
                        >
                            {expanded
                                ? "Show fewer posts"
                                : `Show all ${filtered.length} posts`}
                        </button>
                    )}
                </>
            )}
        </section>
    );
}
