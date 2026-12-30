import type { ParseKeysWithoutVariables } from "i18next";

import type { Palette } from "~/schemas/preferences";

// In the order they are offered. Their colors are in styles/palettes.css.
export const PALETTES = [
  { value: "neutral", label: "paletteNeutral" },
  { value: "ocean", label: "paletteOcean" },
  { value: "forest", label: "paletteForest" },
  { value: "sepia", label: "paletteSepia" },
  { value: "lavender", label: "paletteLavender" },
  { value: "rose", label: "paletteRose" },
] as const satisfies readonly {
  value: Palette;
  label: ParseKeysWithoutVariables;
}[];
