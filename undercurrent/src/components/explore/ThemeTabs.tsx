"use client";

import { Plus } from "@untitledui/icons";
import { cx } from "@/utils/cx";
import { themes } from "@/src/data/themes";

interface ThemeTabsProps {
    selectedThemeId: string;
    onThemeChange: (themeId: string) => void;
}

export function ThemeTabs({ selectedThemeId, onThemeChange }: ThemeTabsProps) {
    return (
        <div className="flex items-center gap-6 border-b border-secondary">
            {themes.map((theme) => {
                const isActive = theme.id === selectedThemeId;

                return (
                    <button
                        key={theme.id}
                        type="button"
                        onClick={() => onThemeChange(theme.id)}
                        className={cx(
                            "relative pb-3 text-sm font-semibold transition-colors",
                            isActive ? "text-brand-secondary" : "text-quaternary hover:text-secondary",
                        )}
                    >
                        {theme.name}
                        {isActive && <span className="absolute inset-x-0 -bottom-px h-0.5 bg-brand-solid" />}
                    </button>
                );
            })}
            <button
                type="button"
                aria-label="Add theme"
                className="mb-3 flex size-6 items-center justify-center rounded-md text-quaternary"
                disabled
            >
                <Plus className="size-4" />
            </button>
        </div>
    );
}
