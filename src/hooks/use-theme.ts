import { useEffect } from "react";
import { useAtom, useAtomValue } from "jotai";

import { useMediaQuery } from "~/hooks/use-media-query";
import type { ResolvedTheme } from "~/schemas/preferences";
import { paletteAtom, styleAtom, themeAtom } from "~/store/atoms";

export function useTheme() {
  const [theme, setTheme] = useAtom(themeAtom);
  const isSystemDark = useMediaQuery("(prefers-color-scheme: dark)");
  const systemTheme: ResolvedTheme = isSystemDark ? "dark" : "light";
  return {
    theme,
    setTheme,
    resolvedTheme: theme === "system" ? systemTheme : theme,
  };
}

const cssColorToHex = (color: string) => {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1;
  const context = canvas.getContext("2d");
  if (!context) return color;
  context.fillStyle = color;
  context.fillRect(0, 0, 1, 1);
  const rgb = context.getImageData(0, 0, 1, 1).data.slice(0, 3);
  return `#${Array.from(rgb, (value) => value.toString(16).padStart(2, "0")).join("")}`;
};

// Puts the theme, the style and the palette on the page and on the browser's own bars.
export function useApplyTheme() {
  const { resolvedTheme } = useTheme();
  const style = useAtomValue(styleAtom);
  const palette = useAtomValue(paletteAtom);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", resolvedTheme === "dark");
    root.dataset.style = style;
    root.dataset.palette = palette;
    const background = getComputedStyle(root).getPropertyValue("--background");
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", cssColorToHex(background.trim()));
  }, [resolvedTheme, style, palette]);
}
