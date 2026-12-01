"use client";

import { useEffect, useId, useState } from "react";
import {
    BarChartSquare02,
    Bell01,
    Compass03,
    File06,
    HelpCircle,
    LineChartUp01,
    Menu01,
    PieChart03,
    SearchLg,
    Settings01,
    Star01,
    XClose,
    Zap,
} from "@untitledui/icons";
import { Avatar } from "@/components/base/avatar/avatar";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { ThemeToggle } from "@/components/theme-toggle";
import { cx } from "@/utils/cx";

export type AppNavId = "Explore" | "Watchlist" | "Portfolio" | "Insights" | "Screener" | "Alerts" | "Reports";

const NAV_ITEMS: { label: AppNavId; icon: typeof Compass03 }[] = [
    { label: "Explore", icon: Compass03 },
    { label: "Watchlist", icon: Star01 },
    { label: "Portfolio", icon: PieChart03 },
    { label: "Insights", icon: LineChartUp01 },
    { label: "Screener", icon: SearchLg },
    { label: "Alerts", icon: Bell01 },
    { label: "Reports", icon: File06 },
];

const SIDEBAR_STORAGE_KEY = "undercurrent-sidebar-open";

function useSidebarOpen() {
    /** Default closed so the Explore chart gets full horizontal room. */
    const [open, setOpen] = useState(false);
    const [hydrated, setHydrated] = useState(false);

    useEffect(() => {
        try {
            const stored = window.localStorage.getItem(SIDEBAR_STORAGE_KEY);
            if (stored === "true") setOpen(true);
            if (stored === "false") setOpen(false);
        } catch {
            // Ignore private-mode / blocked storage.
        }
        setHydrated(true);
    }, []);

    useEffect(() => {
        if (!hydrated) return;
        try {
            window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(open));
        } catch {
            // Ignore private-mode / blocked storage.
        }
    }, [open, hydrated]);

    return [open, setOpen] as const;
}

interface SidebarProps {
    id: string;
    open: boolean;
    activeNav: AppNavId;
    onNavigate: (nav: AppNavId) => void;
    onClose: () => void;
}

export function Sidebar({ id, open, activeNav, onNavigate, onClose }: SidebarProps) {
    return (
        <aside
            id={id}
            className={cx(
                "fixed inset-y-0 left-0 z-40 flex w-60 flex-col border-r border-secondary bg-primary shadow-xl",
                "transition-transform duration-200 ease-out",
                open ? "translate-x-0" : "pointer-events-none -translate-x-full",
            )}
            aria-hidden={!open}
            inert={!open ? true : undefined}
        >
            <div className="flex items-center justify-between gap-2 border-b border-secondary px-4 py-3">
                <div className="flex min-w-0 items-center gap-2">
                    <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand-solid text-white">
                        <Zap className="size-4" />
                    </div>
                    <span className="truncate text-md font-semibold text-primary">undercurrent</span>
                </div>
                <button
                    type="button"
                    aria-label="Close navigation"
                    onClick={onClose}
                    className="rounded-lg p-2 text-fg-secondary hover:bg-primary_hover hover:text-fg-secondary_hover"
                >
                    <XClose className="size-5" aria-hidden="true" />
                </button>
            </div>

            <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-3" aria-label="Primary">
                {NAV_ITEMS.map((item) => {
                    const { label, icon: Icon } = item;
                    const active = label === activeNav;
                    const enabled = label === "Explore" || label === "Watchlist";

                    return (
                        <button
                            key={label}
                            type="button"
                            disabled={!enabled}
                            onClick={() => {
                                if (!enabled) return;
                                onNavigate(label);
                                onClose();
                            }}
                            className={cx(
                                "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-semibold transition-colors",
                                active
                                    ? "bg-brand-primary text-brand-secondary"
                                    : enabled
                                      ? "text-secondary hover:bg-primary_hover hover:text-primary"
                                      : "cursor-not-allowed text-quaternary opacity-60",
                            )}
                        >
                            <Icon className="size-5 stroke-[2px]" aria-hidden="true" />
                            {label}
                        </button>
                    );
                })}
            </nav>

            <div className="space-y-2 border-t border-secondary px-3 py-4">
                <div className="rounded-xl bg-secondary p-4 ring-1 ring-secondary">
                    <div className="mb-2 flex size-8 items-center justify-center rounded-lg bg-brand-secondary text-brand-secondary">
                        <BarChartSquare02 className="size-4" />
                    </div>
                    <p className="text-sm font-semibold text-primary">Unlock Undercurrent</p>
                    <p className="mt-1 text-xs text-secondary">Get advanced signals and deeper insights.</p>
                    <Button color="primary" size="sm" className="mt-3 w-full">
                        Upgrade
                    </Button>
                </div>

                <button
                    type="button"
                    className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-semibold text-secondary hover:bg-primary_hover hover:text-primary"
                >
                    <Settings01 className="size-5" aria-hidden="true" />
                    Settings
                </button>
                <button
                    type="button"
                    className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-semibold text-secondary hover:bg-primary_hover hover:text-primary"
                >
                    <HelpCircle className="size-5" aria-hidden="true" />
                    Help Center
                </button>
            </div>
        </aside>
    );
}

interface TopBarProps {
    sidebarId: string;
    sidebarOpen: boolean;
    onToggleSidebar: () => void;
}

export function TopBar({ sidebarId, sidebarOpen, onToggleSidebar }: TopBarProps) {
    return (
        <header className="flex items-center justify-between gap-4 border-b border-secondary bg-primary px-4 py-3 sm:px-6">
            <div className="flex min-w-0 flex-1 items-center gap-3">
                <button
                    type="button"
                    aria-label={sidebarOpen ? "Close navigation" : "Open navigation"}
                    aria-expanded={sidebarOpen}
                    aria-controls={sidebarId}
                    onClick={onToggleSidebar}
                    className="shrink-0 rounded-lg p-2 text-fg-secondary hover:bg-primary_hover hover:text-fg-secondary_hover"
                >
                    <Menu01 className="size-5" aria-hidden="true" />
                </button>

                <div className="flex shrink-0 items-center gap-2">
                    <div className="flex size-8 items-center justify-center rounded-lg bg-brand-solid text-white">
                        <Zap className="size-4" />
                    </div>
                    <span className="hidden text-md font-semibold text-primary sm:inline">undercurrent</span>
                </div>

                <div className="min-w-0 max-w-xl flex-1">
                    <Input
                        placeholder="Search tickers, sectors, or social signals..."
                        icon={SearchLg}
                        aria-label="Search"
                    />
                </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
                <ThemeToggle />
                <button
                    type="button"
                    className="relative rounded-lg p-2 text-fg-secondary hover:bg-primary_hover hover:text-fg-secondary_hover"
                    aria-label="Notifications"
                >
                    <Bell01 className="size-5" aria-hidden="true" />
                    <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-brand-solid ring-2 ring-primary" />
                </button>
                <Avatar size="md" initials="AW" alt="User avatar" />
            </div>
        </header>
    );
}

interface AppShellProps {
    children: React.ReactNode;
    activeNav?: AppNavId;
    onNavigate?: (nav: AppNavId) => void;
}

export function AppShell({ children, activeNav = "Explore", onNavigate }: AppShellProps) {
    const sidebarId = useId();
    const [sidebarOpen, setSidebarOpen] = useSidebarOpen();

    useEffect(() => {
        if (!sidebarOpen) return;
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") setSidebarOpen(false);
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [sidebarOpen, setSidebarOpen]);

    const handleNavigate = onNavigate ?? (() => undefined);

    return (
        <div className="flex h-screen overflow-hidden bg-secondary">
            {/* Full-width main canvas when sidebar is closed */}
            <div className="flex min-w-0 flex-1 flex-col bg-secondary">
                <TopBar
                    sidebarId={sidebarId}
                    sidebarOpen={sidebarOpen}
                    onToggleSidebar={() => setSidebarOpen((open) => !open)}
                />
                <div className="flex min-h-0 flex-1">{children}</div>
            </div>

            {/* Backdrop — closes on click; dims content while drawer overlays */}
            <div
                className={cx(
                    "fixed inset-0 z-30 bg-overlay/40 transition-opacity duration-200",
                    sidebarOpen ? "opacity-100" : "pointer-events-none opacity-0",
                )}
                aria-hidden="true"
                onClick={() => setSidebarOpen(false)}
            />

            <Sidebar
                id={sidebarId}
                open={sidebarOpen}
                activeNav={activeNav}
                onNavigate={handleNavigate}
                onClose={() => setSidebarOpen(false)}
            />
        </div>
    );
}
