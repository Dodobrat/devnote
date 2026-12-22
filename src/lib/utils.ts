import type z from "zod";

export function uuid(): string {
  if (typeof crypto?.randomUUID === "function") return crypto.randomUUID();

  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0"));
  return `${hex.slice(0, 4).join("")}-${hex.slice(4, 6).join("")}-${hex.slice(6, 8).join("")}-${hex.slice(8, 10).join("")}-${hex.slice(10, 16).join("")}`;
}

const getCssVar = (name: string) =>
  getComputedStyle(document.documentElement).getPropertyValue(name).trim();

type Breakpoint = "sm" | "md" | "lg" | "xl" | "2xl";

export function getCssBreakpoint(breakpoint: Breakpoint): {
  query: string;
  px: number;
} {
  const value = getCssVar(`--breakpoint-${breakpoint}`);
  const px = value.endsWith("rem")
    ? parseFloat(value) *
      parseFloat(getComputedStyle(document.documentElement).fontSize)
    : parseFloat(value);
  return { query: `(min-width: ${px}px)`, px };
}

// A stored value that is missing, cannot be read, is not JSON or does not match `schema` gives `defaultValue`.
export function getWebStorageValue<T>(
  key: string,
  schema: z.ZodType<T>,
  defaultValue: T,
  storage = localStorage,
): T {
  try {
    const value = storage.getItem(key);
    if (value === null) return defaultValue;
    const parsed = schema.safeParse(JSON.parse(value));
    return parsed.success ? parsed.data : defaultValue;
  } catch {
    return defaultValue;
  }
}

export const isApple = /Mac|iPhone|iPad/.test(navigator.userAgent);
