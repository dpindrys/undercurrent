"use client";

import { TREND_CLUSTERS } from "@/src/data/trendClusters";
import { cx } from "@/utils/cx";

interface TrendingThemesProps {
    activeId: string | null;
    onChange: (id: string | null) => void;
}

export function TrendingThemes({ activeId, onChange }: TrendingThemesProps) {
    return (
        <div className="mt-6">
            <p className="text-sm font-semibold text-slate-800">Trending Themes</p>
            <p className="mt-1 text-sm text-slate-500">
                Cultural shifts mapped to the public companies that benefit — or face headwinds.
            </p>
            <div className="mt-3 flex flex-wrap gap-2" role="listbox" aria-label="Trending themes">
                <button
                    type="button"
                    role="option"
                    aria-selected={activeId == null}
                    onClick={() => onChange(null)}
                    className={cx(
                        "rounded-full px-3 py-1.5 text-xs font-semibold transition ring-1",
                        activeId == null
                            ? "bg-slate-900 text-white ring-slate-900"
                            : "bg-white text-slate-600 ring-slate-200 hover:text-slate-800",
                    )}
                >
                    All Themes
                </button>
                {TREND_CLUSTERS.map((cluster) => {
                    const active = activeId === cluster.id;
                    return (
                        <button
                            key={cluster.id}
                            type="button"
                            role="option"
                            aria-selected={active}
                            title={cluster.description}
                            onClick={() => onChange(active ? null : cluster.id)}
                            className={cx(
                                "rounded-full px-3 py-1.5 text-xs font-semibold transition ring-1",
                                active
                                    ? "bg-emerald-700 text-white ring-emerald-800"
                                    : "bg-white text-slate-600 ring-slate-200 hover:text-slate-800",
                            )}
                        >
                            {cluster.shortLabel}
                        </button>
                    );
                })}
            </div>
            {activeId && (
                <p className="mt-2 text-sm text-slate-600">
                    {TREND_CLUSTERS.find((c) => c.id === activeId)?.label}
                    {": "}
                    {TREND_CLUSTERS.find((c) => c.id === activeId)?.description}
                </p>
            )}
        </div>
    );
}
