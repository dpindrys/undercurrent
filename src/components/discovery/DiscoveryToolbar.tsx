"use client";

import { useMemo, useState, type ReactNode } from "react";
import { ChevronDown, FilterFunnel01 } from "@untitledui/icons";
import { FILTER_SECTOR_PILLS } from "@/src/data/sectors";
import type {
    DiscoveryFilterState,
    SortMode,
    SpectrumFilter,
} from "@/src/lib/signalCards";
import {
    MARKET_CAP_TIERS,
    PLATFORM_FILTERS,
    type ConsumerSectorId,
    type MarketCapTier,
    type PlatformFilterId,
} from "@/src/types/stock";
import { cx } from "@/utils/cx";

const SPECTRUM_OPTIONS: Array<{
    id: SpectrumFilter;
    label: string;
    activeClass: string;
    dotClass: string;
}> = [
    {
        id: "unpriced",
        label: "Under the Radar",
        activeClass: "bg-emerald-100 text-emerald-800 ring-emerald-500",
        dotClass: "bg-emerald-500",
    },
    {
        id: "catching-on",
        label: "Catching On",
        activeClass: "bg-amber-100 text-amber-900 ring-amber-500",
        dotClass: "bg-amber-500",
    },
    {
        id: "priced-in",
        label: "Priced In",
        activeClass: "bg-rose-100 text-rose-700 ring-rose-500",
        dotClass: "bg-rose-500",
    },
    {
        id: "fading-buzz",
        label: "Fading Buzz",
        activeClass: "bg-slate-200 text-slate-800 ring-slate-500",
        dotClass: "bg-slate-500",
    },
];

const SORT_OPTIONS: Array<{ id: SortMode; label: string }> = [
    { id: "most-unpriced", label: "Most Unpriced First" },
    { id: "highest-buzz", label: "Most Social Buzz" },
    { id: "biggest-drop", label: "Biggest 30d Price Drop" },
    { id: "biggest-rally", label: "Biggest 30d Rally" },
];

const SORT_EXPLAINERS: Record<SortMode, string> = {
    "most-unpriced":
        "Ordered by biggest disconnect — strong consumer buying buzz while the 30-day stock price is still flat or lagging.",
    "highest-buzz":
        "Ordered by strongest real-world consumer chatter across Reddit, TikTok, Instagram, and search.",
    "biggest-drop":
        "Ordered by steepest 30-day stock pullback — spotting contrarian dips where customer demand holds firm.",
    "biggest-rally":
        "Ordered by strongest 30-day stock gain — showing which consumer trends Wall Street has already chased.",
};

const SELECT_CLASS =
    "appearance-none rounded-lg bg-white py-2 pr-10 pl-3 text-sm font-semibold text-slate-900 ring-1 ring-slate-300 outline-none";

const SIZE_LABELS: Record<MarketCapTier, string> = {
    "Penny / Micro-Cap": "Penny / Micro-Cap (<$300M)",
    "Small-Cap": "Small-Cap ($300M–$2B)",
    "Mid-Cap": "Mid-Cap ($2B–$10B)",
    "Large-Cap": "Large-Cap ($10B+)",
};

interface DiscoveryToolbarProps {
    sort: SortMode;
    onSortChange: (value: SortMode) => void;
    filters: DiscoveryFilterState;
    onFiltersChange: (next: DiscoveryFilterState) => void;
    spectrum: SpectrumFilter;
    onSpectrumChange: (value: SpectrumFilter) => void;
}

function FilterPill({
    active,
    onClick,
    children,
}: {
    active: boolean;
    onClick: () => void;
    children: ReactNode;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            aria-pressed={active}
            className={cx(
                "rounded-full px-3 py-1.5 text-xs font-semibold transition ring-1",
                active
                    ? "bg-slate-200 text-slate-800 ring-slate-500"
                    : "bg-white text-slate-500 ring-slate-200 hover:text-slate-700",
            )}
        >
            {children}
        </button>
    );
}

function PillSection({ title, children }: { title: string; children: ReactNode }) {
    return (
        <div>
            <p className="text-sm font-semibold text-slate-800">{title}</p>
            <div className="mt-2.5 flex flex-wrap gap-2">{children}</div>
        </div>
    );
}

/** Toggle a specific value; empty list means "All". */
function toggleSpecific<T extends string>(list: T[], value: T): T[] {
    const next = list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
    return next;
}

export function DiscoveryToolbar({
    sort,
    onSortChange,
    filters,
    onFiltersChange,
    spectrum,
    onSpectrumChange,
}: DiscoveryToolbarProps) {
    const [open, setOpen] = useState(false);

    const allSectors = filters.sectors.length === 0;
    const allSizes = filters.marketCaps.length === 0;
    const allPlatforms = filters.platforms.length === 0;

    const activeFilterCount = useMemo(() => {
        return (
            filters.sectors.length +
            filters.marketCaps.length +
            filters.platforms.length +
            (filters.quietOnWsb ? 1 : 0)
        );
    }, [filters]);

    return (
        <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between lg:gap-8">
                <div className="min-w-0 max-w-md flex-1">
                    <div className="flex flex-wrap items-end gap-3">
                        <label className="flex flex-col gap-2 text-sm font-semibold text-slate-800">
                            Sort by
                            <span className="relative inline-flex min-w-[12rem]">
                                <select
                                    value={sort}
                                    onChange={(e) => onSortChange(e.target.value as SortMode)}
                                    className={SELECT_CLASS}
                                >
                                    {SORT_OPTIONS.map((option) => (
                                        <option key={option.id} value={option.id}>
                                            {option.label}
                                        </option>
                                    ))}
                                </select>
                                <ChevronDown
                                    className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-slate-500"
                                    aria-hidden="true"
                                />
                            </span>
                        </label>

                        <button
                            type="button"
                            onClick={() => setOpen((value) => !value)}
                            aria-expanded={open}
                            className={cx(
                                "inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-slate-900 ring-1 ring-slate-300",
                                open ? "bg-white ring-slate-900" : "bg-transparent",
                            )}
                        >
                            <FilterFunnel01 className="size-4 text-slate-600" aria-hidden="true" />
                            Filters
                            {activeFilterCount > 0 && (
                                <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-slate-900 px-1.5 py-0.5 text-[11px] font-bold text-white">
                                    {activeFilterCount}
                                </span>
                            )}
                        </button>
                    </div>

                    <p className="mt-3 text-sm leading-relaxed text-slate-500">
                        {SORT_EXPLAINERS[sort]}
                    </p>
                </div>

                <div className="min-w-0 w-full max-w-md shrink-0">
                    <p className="text-sm font-semibold text-slate-800">Priced-in spectrum</p>
                    <div
                        className="mt-2 h-2.5 w-full rounded-full bg-gradient-to-r from-emerald-500 via-amber-400 to-slate-500"
                        role="img"
                        aria-label="Color spectrum from Under the Radar through Catching On, Priced In, and Fading Buzz"
                    />
                    <div className="mt-2 flex flex-wrap gap-2" role="listbox" aria-label="Spectrum filters">
                        <button
                            type="button"
                            role="option"
                            aria-selected={spectrum === "all"}
                            onClick={() => onSpectrumChange("all")}
                            className={cx(
                                "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 transition",
                                spectrum === "all"
                                    ? "bg-slate-900 text-white ring-slate-900"
                                    : "bg-white text-slate-600 ring-slate-200 hover:text-slate-800",
                            )}
                        >
                            All
                        </button>
                        {SPECTRUM_OPTIONS.map((option) => {
                            const active = spectrum === option.id;
                            return (
                                <button
                                    key={option.id}
                                    type="button"
                                    role="option"
                                    aria-selected={active}
                                    onClick={() =>
                                        onSpectrumChange(active ? "all" : option.id)
                                    }
                                    className={cx(
                                        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 transition",
                                        active
                                            ? option.activeClass
                                            : "bg-white text-slate-600 ring-slate-200 hover:text-slate-800",
                                    )}
                                >
                                    <span
                                        className={cx("size-1.5 rounded-full", option.dotClass)}
                                        aria-hidden="true"
                                    />
                                    {option.label}
                                </button>
                            );
                        })}
                    </div>
                    <p className="mt-3 text-sm leading-relaxed text-slate-500">
                        From Under the Radar (buzz ahead of the move) to Fading Buzz (chatter cooling
                        while the stock is still elevated).
                    </p>
                </div>
            </div>

            <div
                className={cx(
                    "grid transition-[grid-template-rows] duration-300 ease-out",
                    open ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
                )}
            >
                <div className="overflow-hidden">
                    <div
                        className={cx(
                            "rounded-2xl p-4 sm:p-5",
                            open && "bg-white ring-1 ring-slate-200",
                        )}
                    >
                        <div className="space-y-5">
                            <PillSection title="Sectors">
                                <FilterPill
                                    active={allSectors}
                                    onClick={() => onFiltersChange({ ...filters, sectors: [] })}
                                >
                                    All Sectors
                                </FilterPill>
                                {FILTER_SECTOR_PILLS.map((sector) => (
                                    <FilterPill
                                        key={sector.id}
                                        active={filters.sectors.includes(sector.id)}
                                        onClick={() =>
                                            onFiltersChange({
                                                ...filters,
                                                sectors: toggleSpecific(
                                                    filters.sectors,
                                                    sector.id as ConsumerSectorId,
                                                ),
                                            })
                                        }
                                    >
                                        {sector.label}
                                    </FilterPill>
                                ))}
                            </PillSection>

                            <PillSection title="Company Size (Market Cap)">
                                <FilterPill
                                    active={allSizes}
                                    onClick={() => onFiltersChange({ ...filters, marketCaps: [] })}
                                >
                                    All Sizes
                                </FilterPill>
                                {MARKET_CAP_TIERS.map((tier) => (
                                    <FilterPill
                                        key={tier}
                                        active={filters.marketCaps.includes(tier)}
                                        onClick={() =>
                                            onFiltersChange({
                                                ...filters,
                                                marketCaps: toggleSpecific(filters.marketCaps, tier),
                                            })
                                        }
                                    >
                                        {SIZE_LABELS[tier]}
                                    </FilterPill>
                                ))}
                            </PillSection>

                            <div>
                                <PillSection title="Where Consumers Are Talking">
                                    <FilterPill
                                        active={allPlatforms}
                                        onClick={() =>
                                            onFiltersChange({ ...filters, platforms: [] })
                                        }
                                    >
                                        All Sources
                                    </FilterPill>
                                    {PLATFORM_FILTERS.map((platform) => (
                                        <FilterPill
                                            key={platform}
                                            active={filters.platforms.includes(platform)}
                                            onClick={() =>
                                                onFiltersChange({
                                                    ...filters,
                                                    platforms: toggleSpecific(
                                                        filters.platforms,
                                                        platform as PlatformFilterId,
                                                    ),
                                                })
                                            }
                                        >
                                            {platform}
                                        </FilterPill>
                                    ))}
                                </PillSection>

                                <div className="mt-5 border-t border-slate-200 pt-4">
                                    <label className="flex cursor-pointer items-start gap-3">
                                        <input
                                            type="checkbox"
                                            checked={filters.quietOnWsb}
                                            onChange={() =>
                                                onFiltersChange({
                                                    ...filters,
                                                    quietOnWsb: !filters.quietOnWsb,
                                                })
                                            }
                                            className="mt-0.5 size-4 shrink-0 rounded border-slate-300 text-slate-700 accent-slate-600 focus:ring-slate-400"
                                        />
                                        <span className="min-w-0">
                                            <span className="block text-sm font-semibold text-slate-800">
                                                Under the Radar Only
                                            </span>
                                            <span className="mt-0.5 block text-xs leading-relaxed text-slate-500">
                                                Hide stocks already trending on WallStreetBets or
                                                financial news.
                                            </span>
                                        </span>
                                    </label>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
