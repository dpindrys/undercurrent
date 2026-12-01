"use client";

import { useEffect, useState } from "react";
import { Moon01, Sun } from "@untitledui/icons";
import { useTheme } from "next-themes";
import { Button } from "@/components/base/buttons/button";

/** Persists via next-themes (localStorage) and syncs `light-mode` / `dark-mode` on `<html>`. */
export function ThemeToggle() {
    const { resolvedTheme, setTheme } = useTheme();
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    const isLight = !mounted || resolvedTheme !== "dark";

    return (
        <Button
            aria-label={isLight ? "Switch to dark mode" : "Switch to light mode"}
            color="tertiary"
            size="sm"
            iconLeading={isLight ? Moon01 : Sun}
            onClick={() => setTheme(isLight ? "dark" : "light")}
        />
    );
}
