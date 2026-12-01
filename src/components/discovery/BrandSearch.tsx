"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { SearchLg } from "@untitledui/icons";
import { CompanyLogo } from "@/src/components/discovery/CompanyLogo";
import type { SignalCardModel } from "@/src/lib/signalCards";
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
    const rootRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    const results = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q) {
            return [...cards].sort((a, b) => a.pricedInPct - b.pricedInPct).slice(0, 5);
        }
        return cards
            .filter(
                (card) =>
                    card.ticker.toLowerCase().includes(q) ||
                    card.company.toLowerCase().includes(q) ||
                    card.keywords.some((k) => k.toLowerCase().includes(q)),
            )
            .slice(0, 8);
    }, [cards, query]);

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
    }, [query, open]);

    function select(ticker: string) {
        setOpen(false);
        setQuery("");
        router.push(`/check/${ticker}`);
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
                        if (!open) return;
                        if (e.key === "ArrowDown") {
                            e.preventDefault();
                            setActiveIndex((i) => Math.min(i + 1, Math.max(results.length - 1, 0)));
                        } else if (e.key === "ArrowUp") {
                            e.preventDefault();
                            setActiveIndex((i) => Math.max(i - 1, 0));
                        } else if (e.key === "Enter" && results[activeIndex]) {
                            e.preventDefault();
                            select(results[activeIndex].ticker);
                        } else if (e.key === "Escape") {
                            setOpen(false);
                        }
                    }}
                    placeholder="Check a brand or stock (e.g. Cava, Hoka, Duolingo, ASTS)..."
                    className="min-w-0 flex-1 bg-transparent text-[15px] text-slate-900 outline-none placeholder:text-slate-500"
                    aria-label="Search brands and stocks"
                    aria-expanded={open}
                    aria-autocomplete="list"
                    role="combobox"
                />
                <kbd className="hidden rounded border border-slate-300 bg-slate-50 px-1.5 py-0.5 text-xs font-semibold text-slate-600 sm:inline">
                    /
                </kbd>
            </div>

            {open && (
                <div
                    className="absolute z-30 mt-2 w-full overflow-hidden rounded-xl bg-white shadow-lg ring-1 ring-slate-200"
                    role="listbox"
                >
                    <p className="border-b border-slate-100 px-3 py-2 text-xs font-semibold tracking-wide text-slate-600 uppercase">
                        {query.trim() ? "Matches" : "Suggested movers"}
                    </p>
                    {results.length === 0 ? (
                        <p className="px-3 py-4 text-sm text-slate-700">No brands match “{query.trim()}”.</p>
                    ) : (
                        <ul className="max-h-72 overflow-y-auto py-1">
                            {results.map((card, index) => {
                                const keywordHit = card.keywords.find((k) =>
                                    k.toLowerCase().includes(query.trim().toLowerCase()),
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
                                                    <span className="font-normal text-slate-600">· {card.company}</span>
                                                </span>
                                                <span className="block truncate text-xs text-slate-600">
                                                    {keywordHit
                                                        ? `Matches “${keywordHit}”`
                                                        : `${card.bandLabel} · ${card.pricedInPct}% priced in`}
                                                </span>
                                            </span>
                                        </button>
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </div>
            )}
        </div>
    );
}
