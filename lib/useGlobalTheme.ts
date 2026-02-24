"use client";

import { useState, useEffect, useCallback } from "react";

/** Site-wide theme: "black" (dark minimal) or "white" (light minimal) */
export type SiteTheme = "black" | "white";
const KEY = "vcfe_site_theme";

export function useGlobalTheme() {
    const [theme, setThemeState] = useState<SiteTheme>("black");

    useEffect(() => {
        const saved = localStorage.getItem(KEY) as SiteTheme | null;
        if (saved === "black" || saved === "white") setThemeState(saved);
    }, []);

    const setTheme = useCallback((t: SiteTheme) => {
        setThemeState(t);
        localStorage.setItem(KEY, t);
    }, []);

    return { theme, setTheme };
}
