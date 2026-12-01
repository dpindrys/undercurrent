"use client";

import { useEffect, useState, type FormEvent } from "react";
import { HelpCircle, Plus } from "@untitledui/icons";
import { cx } from "@/utils/cx";

const BORDER = "#D0D5DD";
const TEXT_PRIMARY = "#101828";
const TEXT_SECONDARY = "#667085";
const PAGE = "#F9FAFB";
const PLOT_BG = "#FFFFFF";
const BRAND = "#0052CC";

const CATEGORIES = [
    "Beauty & Skincare",
    "Apparel & Footwear",
    "Restaurants & Beverage",
    "Gaming & Media",
    "Consumer Tech",
    "Home & Retail",
] as const;

interface UniverseControlsProps {
    className?: string;
    onTickerAdded?: (ticker: string) => void;
    /** Compact methodology affordance only (Add Ticker lives in compare combobox). */
    methodologyOnly?: boolean;
    addOpen?: boolean;
    onAddOpenChange?: (open: boolean) => void;
    addTickerPrefill?: string;
}

export function UniverseControls({
    className,
    onTickerAdded,
    methodologyOnly = false,
    addOpen: addOpenControlled,
    onAddOpenChange,
    addTickerPrefill,
}: UniverseControlsProps) {
    const [count, setCount] = useState<number | null>(null);
    const [methodOpen, setMethodOpen] = useState(false);
    const [addOpenInternal, setAddOpenInternal] = useState(false);
    const addOpen = addOpenControlled ?? addOpenInternal;
    const setAddOpen = (open: boolean | ((prev: boolean) => boolean)) => {
        const next = typeof open === "function" ? open(addOpen) : open;
        if (addOpenControlled === undefined) setAddOpenInternal(next);
        onAddOpenChange?.(next);
    };

    useEffect(() => {
        let cancelled = false;
        fetch("/api/tickers")
            .then(async (res) => {
                const body = (await res.json()) as { ok?: boolean; count?: number };
                if (!cancelled && body.ok && typeof body.count === "number") {
                    setCount(body.count);
                }
            })
            .catch(() => {
                /* keep null — label falls back to curated */
            });
        return () => {
            cancelled = true;
        };
    }, [addOpen]);

    useEffect(() => {
        if (!methodOpen && !addOpen) return;
        const onKey = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                setMethodOpen(false);
                setAddOpen(false);
            }
        };
        const onPointer = (event: MouseEvent) => {
            const target = event.target as HTMLElement | null;
            if (target?.closest("[data-universe-controls]")) return;
            setMethodOpen(false);
            setAddOpen(false);
        };
        window.addEventListener("keydown", onKey);
        window.addEventListener("mousedown", onPointer);
        return () => {
            window.removeEventListener("keydown", onKey);
            window.removeEventListener("mousedown", onPointer);
        };
    }, [methodOpen, addOpen]);

    const labelCount = count ?? 54;

    return (
        <div className={cx("relative flex flex-wrap items-center gap-2", className)} data-universe-controls>
            <button
                type="button"
                aria-expanded={methodOpen}
                aria-haspopup="dialog"
                onClick={() => {
                    setMethodOpen((open) => !open);
                    setAddOpen(false);
                }}
                className="inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-semibold ring-1"
                style={{ color: TEXT_PRIMARY, borderColor: BORDER, background: PAGE, fontSize: 12 }}
                title="How the universe is selected"
            >
                <HelpCircle className="size-3.5" style={{ color: TEXT_SECONDARY }} aria-hidden="true" />
                {methodologyOnly ? "Methodology" : `${labelCount} Curated`}
            </button>

            {!methodologyOnly && (
                <button
                    type="button"
                    aria-expanded={addOpen}
                    aria-haspopup="dialog"
                    onClick={() => {
                        setAddOpen((open) => !open);
                        setMethodOpen(false);
                    }}
                    className="inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-semibold ring-1"
                    style={{ color: TEXT_PRIMARY, borderColor: BORDER, background: PAGE, fontSize: 12 }}
                >
                    <Plus className="size-3.5" aria-hidden="true" />
                    Add Ticker
                </button>
            )}

            {methodOpen && (
                <div
                    className="absolute top-full left-0 z-40 mt-2 w-[340px] rounded-md p-4 shadow-md ring-1"
                    style={{ background: PLOT_BG, borderColor: BORDER }}
                    role="dialog"
                    aria-label="Curated ticker methodology"
                >
                    <p className="font-semibold" style={{ color: TEXT_PRIMARY, fontSize: 14 }}>
                        How the universe is selected
                    </p>
                    <ul className="mt-2 space-y-2 text-xs leading-snug" style={{ color: TEXT_SECONDARY }}>
                        <li>
                            <span className="font-semibold" style={{ color: TEXT_PRIMARY }}>
                                Consumer-facing brands
                            </span>{" "}
                            with measurable social demand (beauty, apparel, food, gaming, tech, retail).
                        </li>
                        <li>
                            <span className="font-semibold" style={{ color: TEXT_PRIMARY }}>
                                Keyword + subreddit coverage
                            </span>{" "}
                            so Reddit and search signals map to real products, not just ticker symbols.
                        </li>
                        <li>
                            <span className="font-semibold" style={{ color: TEXT_PRIMARY }}>
                                Revenue materiality
                            </span>{" "}
                            scored 0–100 for how much a consumer trend could move company results.
                        </li>
                        <li>
                            <span className="font-semibold" style={{ color: TEXT_PRIMARY }}>
                                Daily recalibration
                            </span>{" "}
                            — Buying Intent and Demand Strength are cohort-normalized so breakouts rise into
                            the upper quadrants.
                        </li>
                    </ul>
                    <p className="mt-3 text-xs" style={{ color: TEXT_SECONDARY }}>
                        Current universe: <span className="font-semibold">{labelCount}</span> tickers in
                        Supabase. Add custom names with + Add Ticker.
                    </p>
                    <div className="mt-3 flex justify-end">
                        <button
                            type="button"
                            className="rounded-md px-2.5 py-1.5 text-xs font-semibold ring-1"
                            style={{ color: TEXT_PRIMARY, borderColor: BORDER }}
                            onClick={() => setMethodOpen(false)}
                        >
                            Close
                        </button>
                    </div>
                </div>
            )}

            {addOpen && (
                <AddTickerModal
                    key={addTickerPrefill || "add-ticker"}
                    initialTicker={addTickerPrefill}
                    onClose={() => setAddOpen(false)}
                    onAdded={(ticker) => {
                        setCount((prev) => (typeof prev === "number" ? prev + 1 : prev));
                        setAddOpen(false);
                        onTickerAdded?.(ticker);
                    }}
                />
            )}
        </div>
    );
}

function AddTickerModal({
    onClose,
    onAdded,
    initialTicker,
}: {
    onClose: () => void;
    onAdded: (ticker: string) => void;
    initialTicker?: string;
}) {
    const [ticker, setTicker] = useState(() =>
        (initialTicker || "").toUpperCase().replace(/[^A-Z0-9.-]/g, ""),
    );
    const [company, setCompany] = useState("");
    const [category, setCategory] = useState<(typeof CATEGORIES)[number]>("Consumer Tech");
    const [keywords, setKeywords] = useState("");
    const [subreddits, setSubreddits] = useState("");
    const [materialityScore, setMaterialityScore] = useState(55);
    const [materiality, setMateriality] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);

    async function handleSubmit(event: FormEvent) {
        event.preventDefault();
        setSaving(true);
        setError(null);
        try {
            const res = await fetch("/api/tickers", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    ticker,
                    company,
                    category,
                    keywords,
                    subreddits,
                    materiality_score: materialityScore,
                    materiality,
                }),
            });
            const body = (await res.json()) as { ok?: boolean; error?: string; ticker?: { ticker?: string } };
            if (!res.ok || !body.ok) {
                setError(body.error || `Save failed (${res.status})`);
                return;
            }
            onAdded(body.ticker?.ticker || ticker.toUpperCase());
        } catch (err) {
            setError(err instanceof Error ? err.message : "Network error");
        } finally {
            setSaving(false);
        }
    }

    const fieldClass = "mt-1 w-full rounded-md px-2.5 py-1.5 text-xs ring-1 outline-none";
    const fieldStyle = { borderColor: BORDER, color: TEXT_PRIMARY, background: PLOT_BG };

    return (
        <div
            className="absolute top-full right-0 z-40 mt-2 w-[360px] rounded-md p-4 shadow-md ring-1"
            style={{ background: PLOT_BG, borderColor: BORDER }}
            role="dialog"
            aria-label="Add ticker"
        >
            <p className="font-semibold" style={{ color: TEXT_PRIMARY, fontSize: 14 }}>
                Add ticker to universe
            </p>
            <p className="mt-1 text-xs leading-snug" style={{ color: TEXT_SECONDARY }}>
                Inserts into the Supabase <span className="font-semibold">tickers</span> table. Run the daily
                pipeline to score new names.
            </p>

            <form className="mt-3 space-y-2.5" onSubmit={handleSubmit}>
                <label className="block text-xs font-medium" style={{ color: TEXT_PRIMARY }}>
                    Ticker
                    <input
                        required
                        value={ticker}
                        onChange={(e) => setTicker(e.target.value.toUpperCase())}
                        maxLength={12}
                        placeholder="e.g. LULU"
                        className={fieldClass}
                        style={fieldStyle}
                    />
                </label>
                <label className="block text-xs font-medium" style={{ color: TEXT_PRIMARY }}>
                    Company
                    <input
                        required
                        value={company}
                        onChange={(e) => setCompany(e.target.value)}
                        placeholder="e.g. Lululemon Athletica"
                        className={fieldClass}
                        style={fieldStyle}
                    />
                </label>
                <label className="block text-xs font-medium" style={{ color: TEXT_PRIMARY }}>
                    Category
                    <select
                        value={category}
                        onChange={(e) => setCategory(e.target.value as (typeof CATEGORIES)[number])}
                        className={fieldClass}
                        style={fieldStyle}
                    >
                        {CATEGORIES.map((c) => (
                            <option key={c} value={c}>
                                {c}
                            </option>
                        ))}
                    </select>
                </label>
                <label className="block text-xs font-medium" style={{ color: TEXT_PRIMARY }}>
                    Consumer keywords (comma-separated)
                    <input
                        required
                        value={keywords}
                        onChange={(e) => setKeywords(e.target.value)}
                        placeholder="product names, restock phrases…"
                        className={fieldClass}
                        style={fieldStyle}
                    />
                </label>
                <label className="block text-xs font-medium" style={{ color: TEXT_PRIMARY }}>
                    Subreddits (optional, comma-separated)
                    <input
                        value={subreddits}
                        onChange={(e) => setSubreddits(e.target.value)}
                        placeholder="Running, sneakers"
                        className={fieldClass}
                        style={fieldStyle}
                    />
                </label>
                <label className="block text-xs font-medium" style={{ color: TEXT_PRIMARY }}>
                    Revenue impact score ({materialityScore})
                    <input
                        type="range"
                        min={0}
                        max={100}
                        value={materialityScore}
                        onChange={(e) => setMaterialityScore(Number(e.target.value))}
                        className="mt-2 w-full accent-[#0052CC]"
                    />
                </label>
                <label className="block text-xs font-medium" style={{ color: TEXT_PRIMARY }}>
                    Materiality note (optional)
                    <input
                        value={materiality}
                        onChange={(e) => setMateriality(e.target.value)}
                        placeholder="Why consumer trends matter for this company"
                        className={fieldClass}
                        style={fieldStyle}
                    />
                </label>

                {error && (
                    <p className="text-xs font-medium" style={{ color: "#b91c1c" }}>
                        {error}
                    </p>
                )}

                <div className="flex items-center justify-end gap-2 pt-1">
                    <button
                        type="button"
                        className="rounded-md px-2.5 py-1.5 text-xs font-semibold ring-1"
                        style={{ color: TEXT_PRIMARY, borderColor: BORDER }}
                        onClick={onClose}
                        disabled={saving}
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={saving}
                        className="rounded-md px-2.5 py-1.5 text-xs font-semibold text-white"
                        style={{ background: BRAND, opacity: saving ? 0.7 : 1 }}
                    >
                        {saving ? "Saving…" : "Add to universe"}
                    </button>
                </div>
            </form>
        </div>
    );
}
