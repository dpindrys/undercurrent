"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { SearchLg } from "@untitledui/icons";
import { CompanyLogo } from "@/src/components/discovery/CompanyLogo";
import {
    formatConsumerBuzzMetric,
    formatStockMovePct,
    type SignalCardModel,
} from "@/src/lib/signalCards";
import { cx } from "@/utils/cx";

interface BrandSearchProps {
    cards: SignalCardModel[];
    className?: string;
}

export function BrandSearch({ cards, className }: BrandSearchProps) {
    const router = useRouter();
    const [query, setQuery] = useState("");
    const [open, setOpen] = useState(false);
    const [activeIndex, setActiveIndex] = useState(0);
    const [lookupBusy, setLookupBusy] = useState(false);
    const [lookupError, setLookupError] = useState<string | null>(null);
    const rootRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    const trimmed = query.trim();
    const exactTicker = useMemo(
        () => cards.find((card) => card.ticker.toLowerCase() === trimmed.toLowerCase()) ?? null,
        [cards, trimmed],
    );

    const results = useMemo(() => {
        const q = trimmed.toLowerCase();
        if (!q) {
            return [...cards].sort((a, b) => b.unpricedGap - a.unpricedGap).slice(0, 5);
        }
        return cards
            .filter(
                (card) =>
                    card.ticker.toLowerCase().includes(q) ||
                    card.company.toLowerCase().includes(q) ||
                    card.keywords.some((k) => k.toLowerCase().includes(q)),
            )
            .slice(0, 8);
    }, [cards, trimmed]);

    const showLiveAction = trimmed.length > 0 && !exactTicker;
    const optionCount = results.length + (showLiveAction ? 1 : 0);

    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            const tag = (event.target as HTMLElement | null)?.tagName;
            if (event.key === "/" && tag !== "INPUT" && tag !== "TEXTAREA") {
                event.preventDefault();
                inputRef.current?.focus();
                setOpen(true);
            }
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, []);

    useEffect(() => {
        const onPointer = (event: MouseEvent) => {
            if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
        };
        window.addEventListener("mousedown", onPointer);
        return () => window.removeEventListener("mousedown", onPointer);
    }, []);

    useEffect(() => {
        setActiveIndex(0);
        setLookupError(null);
    }, [query, open]);

    function select(ticker: string) {
        setOpen(false);
        setQuery("");
        setLookupError(null);
        router.push(`/check/${ticker}`);
    }

    async function runLiveLookup(rawQuery: string) {
        const q = rawQuery.trim();
        if (!q || lookupBusy) return;
        setLookupBusy(true);
        setLookupError(null);
        setOpen(true);
        try {
            const res = await fetch(`/api/lookup?q=${encodeURIComponent(q)}`, {
                method: "GET",
                cache: "no-store",
            });
            const data = (await res.json()) as {
                ok?: boolean;
                ticker?: string;
                error?: string;
            };
            if (!res.ok || !data.ok || !data.ticker) {
                throw new Error(data.error || "Could not resolve that brand or ticker");
            }
            select(data.ticker.toUpperCase());
        } catch (error) {
            setLookupError(error instanceof Error ? error.message : "Lookup failed");
        } finally {
            setLookupBusy(false);
        }
    }

    function onEnter() {
        if (exactTicker) {
            select(exactTicker.ticker);
            return;
        }
        if (showLiveAction && activeIndex >= results.length) {
            void runLiveLookup(trimmed);
            return;
        }
        if (results[activeIndex]) {
            select(results[activeIndex].ticker);
            return;
        }
        if (trimmed) void runLiveLookup(trimmed);
    }

    return (
        <div ref={rootRef} className={cx("relative mx-auto w-full max-w-xl", className)}>
            <div className="flex items-center gap-2 rounded-2xl bg-white px-4 py-3 shadow-sm ring-1 ring-slate-200">
                <SearchLg className="size-5 shrink-0 text-slate-400" aria-hidden="true" />
                <input
                    ref={inputRef}
                    value={query}
                    onChange={(e) => {
                        setQuery(e.target.value);
                        setOpen(true);
                    }}
                    onFocus={() => setOpen(true)}
                    onKeyDown={(e) => {
                        if (e.key === "ArrowDown") {
                            e.preventDefault();
                            setOpen(true);
                            setActiveIndex((i) => Math.min(i + 1, Math.max(optionCount - 1, 0)));
                        } else if (e.key === "ArrowUp") {
                            e.preventDefault();
                            setActiveIndex((i) => Math.max(i - 1, 0));
                        } else if (e.key === "Enter") {
                            e.preventDefault();
                            onEnter();
                        } else if (e.key === "Escape") {
                            setOpen(false);
                        }
                    }}
                    placeholder="Check a brand or stock (e.g. Wayfair, Cava, Hoka, ASTS)..."
                    className="min-w-0 flex-1 bg-transparent text-[15px] text-slate-900 outline-none placeholder:text-slate-500"
                    aria-label="Search brands and stocks"
                    aria-expanded={open}
                    aria-autocomplete="list"
                    role="combobox"
                    disabled={lookupBusy}
                />
                <kbd className="hidden rounded border border-slate-300 bg-slate-50 px-1.5 py-0.5 text-xs font-semibold text-slate-600 sm:inline">
                    /
                </kbd>
            </div>

            {lookupBusy && (
                <p className="mt-2 text-center text-sm font-medium text-emerald-700">
                    Checking live buzz & stock move for “{trimmed}”…
                </p>
            )}
            {lookupError && !lookupBusy && (
                <p className="mt-2 text-center text-sm font-medium text-rose-700">{lookupError}</p>
            )}

            {open && !lookupBusy && (
                <div
                    className="absolute z-30 mt-2 w-full overflow-hidden rounded-xl bg-white shadow-lg ring-1 ring-slate-200"
                    role="listbox"
                >
                    <p className="border-b border-slate-100 px-3 py-2 text-xs font-semibold tracking-wide text-slate-600 uppercase">
                        {trimmed ? "Matches" : "Suggested movers"}
                    </p>
                    {results.length === 0 && !showLiveAction ? (
                        <p className="px-3 py-4 text-sm text-slate-700">
                            No brands match “{trimmed}”.
                        </p>
                    ) : (
                        <ul className="max-h-80 overflow-y-auto py-1">
                            {results.map((card, index) => {
                                const keywordHit = card.keywords.find((k) =>
                                    k.toLowerCase().includes(trimmed.toLowerCase()),
                                );
                                return (
                                    <li key={card.ticker}>
                                        <button
                                            type="button"
                                            role="option"
                                            aria-selected={index === activeIndex}
                                            className={cx(
                                                "flex w-full items-center gap-3 px-3 py-2.5 text-left hover:bg-slate-50",
                                                index === activeIndex && "bg-slate-50",
                                            )}
                                            onMouseEnter={() => setActiveIndex(index)}
                                            onClick={() => select(card.ticker)}
                                        >
                                            <CompanyLogo
                                                ticker={card.ticker}
                                                company={card.company}
                                                domain={card.domain}
                                                size={36}
                                            />
                                            <span className="min-w-0 flex-1">
                                                <span className="block text-sm font-semibold text-slate-900">
                                                    {card.ticker}{" "}
                                                    <span className="font-normal text-slate-600">
                                                        · {card.company}
                                                    </span>
                                                </span>
                                                <span className="block truncate text-xs text-slate-600">
                                                    {keywordHit
                                                        ? `Matches “${keywordHit}”`
                                                        : `${formatConsumerBuzzMetric(card.socialSources)} · Stock ${formatStockMovePct(card.priceChange30d)}`}
                                                </span>
                                            </span>
                                        </button>
                                    </li>
                                );
                            })}
                            {showLiveAction && (
                                <li className="border-t border-slate-100">
                                    <button
                                        type="button"
                                        role="option"
                                        aria-selected={activeIndex === results.length}
                                        className={cx(
                                            "flex w-full items-center gap-2 px-3 py-3 text-left text-sm font-semibold text-emerald-800 hover:bg-emerald-50",
                                            activeIndex === results.length && "bg-emerald-50",
                                        )}
                                        onMouseEnter={() => setActiveIndex(results.length)}
                                        onClick={() => void runLiveLookup(trimmed)}
                                    >
                                        <span aria-hidden="true">🔍</span>
                                        <span>
                                            Check live buzz for “{trimmed}”{" "}
                                            <span className="font-bold">→</span>
                                        </span>
                                    </button>
                                </li>
                            )}
                        </ul>
                    )}
                </div>
            )}
        </div>
    );
}
