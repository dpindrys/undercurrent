"use client";

import { useEffect, useState } from "react";
import { HelpCircle } from "@untitledui/icons";

export function DiscoveryTopBar() {
    const [open, setOpen] = useState(false);

    useEffect(() => {
        if (!open) return;
        const onKey = (event: KeyboardEvent) => {
            if (event.key === "Escape") setOpen(false);
        };
        const onPointer = (event: MouseEvent) => {
            const target = event.target as HTMLElement | null;
            if (target?.closest("[data-how-it-works]")) return;
            setOpen(false);
        };
        window.addEventListener("keydown", onKey);
        window.addEventListener("mousedown", onPointer);
        return () => {
            window.removeEventListener("keydown", onKey);
            window.removeEventListener("mousedown", onPointer);
        };
    }, [open]);

    return (
        <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur">
            <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
                <a href="/" className="text-sm font-bold tracking-[0.14em] text-slate-900 uppercase">
                    undercurrent
                </a>

                <div className="relative" data-how-it-works>
                    <button
                        type="button"
                        aria-expanded={open}
                        aria-haspopup="dialog"
                        onClick={() => setOpen((v) => !v)}
                        className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold text-slate-800 ring-1 ring-slate-300 hover:bg-slate-50"
                    >
                        How it works
                        <HelpCircle className="size-4 text-slate-400" aria-hidden="true" />
                    </button>

                    {open && (
                        <div
                            role="dialog"
                            aria-label="How it works"
                            className="absolute right-0 mt-2 w-[320px] rounded-xl bg-white p-4 shadow-lg ring-1 ring-slate-200"
                        >
                            <p className="text-sm font-semibold text-slate-900">Is it priced in yet?</p>
                            <p className="mt-2 text-sm leading-relaxed text-slate-600">
                                We compare real-world consumer buzz — Reddit purchase-intent chatter and search
                                velocity — against each brand’s 30-day stock move. When buzz is hot and price is
                                still quiet, the signal shows up as{" "}
                                <span className="font-semibold text-emerald-700">Unpriced Buzz</span>,{" "}
                                <span className="font-semibold text-amber-700">Catching On</span>, or{" "}
                                <span className="font-semibold text-rose-700">Priced In</span>.
                            </p>
                            <button
                                type="button"
                                className="mt-3 text-xs font-semibold text-emerald-700"
                                onClick={() => setOpen(false)}
                            >
                                Got it
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </header>
    );
}
