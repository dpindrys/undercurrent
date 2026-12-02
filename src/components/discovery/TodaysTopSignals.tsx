"use client";

import Link from "next/link";
import { CompanyLogo } from "@/src/components/discovery/CompanyLogo";
import {
    formatConsumerBuzzMetric,
    formatStockMovePct,
    stockLagToneClass,
    type SpotlightSignal,
} from "@/src/lib/signalCards";
import { cx } from "@/utils/cx";

interface TodaysTopSignalsProps {
    signals: SpotlightSignal[];
}

const KIND_ACCENT: Record<SpotlightSignal["kind"], string> = {
    "buzz-surge": "border-t-emerald-500",
    "small-cap-radar": "border-t-sky-500",
    "fading-brand": "border-t-rose-500",
};

export function TodaysTopSignals({ signals }: TodaysTopSignalsProps) {
    if (signals.length === 0) return null;

    return (
        <section aria-labelledby="todays-top-signals-heading" className="mb-8">
            <div className="flex flex-wrap items-end justify-between gap-2">
                <div>
                    <p className="text-xs font-semibold tracking-[0.14em] text-slate-500 uppercase">
                        Today&apos;s Top 3 Consumer Shifts
                    </p>
                    <h2
                        id="todays-top-signals-heading"
                        className="mt-1 font-serif text-2xl font-semibold tracking-tight text-slate-950"
                    >
                        Today&apos;s Top 3 Signals
                    </h2>
                </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
                {signals.map((signal) => {
                    const move = formatStockMovePct(signal.card.priceChange30d);
                    const buzz = formatConsumerBuzzMetric(signal.card.socialSources);
                    return (
                        <Link
                            key={signal.kind}
                            href={signal.card.sharePath}
                            className={cx(
                                "block rounded-2xl border border-slate-200 border-t-4 bg-white p-4 shadow-sm transition hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2",
                                KIND_ACCENT[signal.kind],
                            )}
                        >
                            <p className="text-[11px] font-semibold tracking-[0.12em] text-slate-500 uppercase">
                                {signal.title}
                            </p>
                            <div className="mt-3 flex items-center gap-3">
                                <CompanyLogo
                                    ticker={signal.card.ticker}
                                    company={signal.card.company}
                                    domain={signal.card.domain}
                                    size={36}
                                />
                                <div className="min-w-0">
                                    <p className="truncate text-base font-bold tracking-tight text-slate-900">
                                        {signal.card.ticker}
                                        <span className="ml-1.5 font-medium text-slate-600">
                                            {signal.card.company}
                                        </span>
                                    </p>
                                    <p className="mt-0.5 text-xs leading-snug text-slate-600">
                                        {signal.blurb}
                                    </p>
                                </div>
                            </div>
                            <div className="mt-3 flex items-baseline justify-between gap-3 border-t border-slate-100 pt-3">
                                <p className="text-sm font-semibold text-slate-900">{buzz}</p>
                                <p
                                    className={cx(
                                        "text-sm font-semibold",
                                        stockLagToneClass(signal.card.priceChange30d),
                                    )}
                                >
                                    {move}
                                </p>
                            </div>
                        </Link>
                    );
                })}
            </div>
        </section>
    );
}
