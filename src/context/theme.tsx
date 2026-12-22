import { createContext, use, useEffect, useSyncExternalStore } from "react";
import { useAtom } from "jotai/react";

import { type ResolvedTheme, type Theme } from "~/schemas/preferences";
import { themeAtom } from "~/store/atoms";

type ThemeProviderState = {
  theme: Theme;
  resolvedTheme: ResolvedTheme;
  setTheme: (theme: Theme) => void;
};

const ThemeContext = createContext<ThemeProviderState | undefined>(undefined);

const darkMq = "(prefers-color-scheme: dark)";

function subscribeToSystemTheme(callback: () => void) {
  const mq = window.matchMedia(darkMq);
  const controller = new AbortController();
  mq.addEventListener("change", callback, { signal: controller.signal });
  return () => controller.abort();
}

function getSystemThemeSnapshot(): ResolvedTheme {
  return window.matchMedia(darkMq).matches ? "dark" : "light";
}

function cssColorToHex(color: string): string {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1;
  const ctx = canvas.getContext("2d");
  if (!ctx) return color;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}

function applyTheme(resolved: ResolvedTheme) {
  const root = document.documentElement;
  root.classList.remove("light", "dark");
  root.classList.add(resolved);

  const bg = getComputedStyle(root).getPropertyValue("--background").trim();
  const hex = cssColorToHex(bg);
  document
    .querySelector<HTMLMetaElement>('meta[name="theme-color"]')
    ?.setAttribute("content", hex);
}

export function ThemeProvider({ children }: React.PropsWithChildren) {
  const [storedTheme, setStoredTheme] = useAtom<Theme>(themeAtom);

  const systemTheme = useSyncExternalStore(
    subscribeToSystemTheme,
    getSystemThemeSnapshot,
  );

  const resolvedTheme = storedTheme === "system" ? systemTheme : storedTheme;

  useEffect(() => {
    applyTheme(resolvedTheme);
  }, [resolvedTheme]);

  const value = {
    theme: storedTheme,
    resolvedTheme,
    setTheme: setStoredTheme,
  } satisfies ThemeProviderState;

  return <ThemeContext value={value}>{children}</ThemeContext>;
}

export function useTheme() {
  const context = use(ThemeContext);
  if (!context) throw new Error("useTheme must be used within ThemeProvider");
  return context;
}
