"use client";

import { useEffect } from "react";
import { useGlobalTheme } from "@/lib/useGlobalTheme";

const THEME_STYLES = {
  black: {
    bg: "#080808",
    color: "#e8e8e8",
  },
  white: {
    bg: "#f5f5f5",
    color: "#111111",
  },
} as const;

export default function ThemeProvider() {
  const { theme } = useGlobalTheme();

  useEffect(() => {
    const s = THEME_STYLES[theme];
    // Apply directly to body — JS style always wins over CSS
    document.body.style.background = s.bg;
    document.body.style.color = s.color;
    document.body.style.transition = "background 0.3s ease, color 0.3s ease";
    // Also set data-theme for any CSS that wants to use it
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  return null;
}
