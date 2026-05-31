"use client";

import {
    BarChartSquare02,
    Bell01,
    Compass03,
    File06,
    HelpCircle,
    LineChartUp01,
    PieChart03,
    SearchLg,
    Settings01,
    Star01,
    Zap,
} from "@untitledui/icons";
import { Avatar } from "@/components/base/avatar/avatar";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { cx } from "@/utils/cx";

const NAV_ITEMS = [
    { label: "Explore", icon: Compass03, active: true },
    { label: "Watchlist", icon: Star01 },
    { label: "Portfolio", icon: PieChart03 },
    { label: "Insights", icon: LineChartUp01 },
    { label: "Screener", icon: SearchLg },
    { label: "Alerts", icon: Bell01 },
    { label: "Reports", icon: File06 },
] as const;

export function Sidebar() {
    return (
        <aside className="flex w-60 shrink-0 flex-col border-r border-secondary bg-primary">
            <div className="flex items-center gap-2 px-5 py-5">
                <div className="flex size-8 items-center justify-center rounded-lg bg-brand-solid text-white">
                    <Zap className="size-4" />
                </div>
                <span className="text-md font-semibold text-primary">undercurrent</span>
            </div>

            <nav className="flex-1 space-y-1 px-3">
                {NAV_ITEMS.map((item) => {
                    const { label, icon: Icon } = item;
                    const active = "active" in item && item.active;

                    return (
                    <button
                        key={label}
                        type="button"
                        className={cx(
                            "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-semibold transition-colors",
                            active
                                ? "bg-brand-primary text-brand-secondary"
                                : "text-tertiary hover:bg-primary_hover hover:text-secondary",
                        )}
                    >
                        <Icon className="size-5 stroke-[2px]" />
                        {label}
                    </button>
                    );
                })}
            </nav>

            <div className="space-y-2 px-3 pb-4">
                <div className="rounded-xl bg-secondary p-4 ring-1 ring-secondary">
                    <div className="mb-2 flex size-8 items-center justify-center rounded-lg bg-brand-secondary text-brand-secondary">
                        <BarChartSquare02 className="size-4" />
                    </div>
                    <p className="text-sm font-semibold text-primary">Unlock Undercurrent</p>
                    <p className="mt-1 text-xs text-tertiary">Get advanced signals and deeper insights.</p>
                    <Button color="primary" size="sm" className="mt-3 w-full">
                        Upgrade
                    </Button>
                </div>

                <button
                    type="button"
                    className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-semibold text-tertiary hover:bg-primary_hover hover:text-secondary"
                >
                    <Settings01 className="size-5" />
                    Settings
                </button>
                <button
                    type="button"
                    className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-semibold text-tertiary hover:bg-primary_hover hover:text-secondary"
                >
                    <HelpCircle className="size-5" />
                    Help Center
                </button>
            </div>
        </aside>
    );
}

export function TopBar() {
    return (
        <header className="flex items-center justify-between gap-4 border-b border-secondary bg-primary px-6 py-3">
            <div className="max-w-xl flex-1">
                <Input placeholder="Search stocks, themes, or metrics..." icon={SearchLg} aria-label="Search" />
            </div>
            <div className="flex items-center gap-3">
                <button
                    type="button"
                    className="relative rounded-lg p-2 text-fg-quaternary hover:bg-primary_hover hover:text-fg-quaternary_hover"
                    aria-label="Notifications"
                >
                    <Bell01 className="size-5" />
                    <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-brand-solid ring-2 ring-primary" />
                </button>
                <Avatar size="md" initials="AW" alt="User avatar" />
            </div>
        </header>
    );
}

export function AppShell({ children }: { children: React.ReactNode }) {
    return (
        <div className="flex h-screen overflow-hidden bg-primary">
            <Sidebar />
            <div className="flex min-w-0 flex-1 flex-col">
                <TopBar />
                <div className="flex min-h-0 flex-1">{children}</div>
            </div>
        </div>
    );
}
