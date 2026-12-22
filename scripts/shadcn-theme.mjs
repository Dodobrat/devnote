// Adapts shadcn components to this theme after `npx shadcn add`: light and dark differ only in the tokens of
// styles/index.css, so `dark:` classes go. Where stock raises a control in dark (`dark:bg-input/30`), the light fill
// becomes `bg-field`, the control fill token; `dark:border-input` becomes the border in both modes. `cursor-default`
// goes too: the base layer gives everything clickable the pointer. Idempotent; run on new or re-added files only.
// Usage: node scripts/shadcn-theme.mjs src/components/ui/button.tsx [...more files]
import { readFileSync, writeFileSync } from "node:fs";

const VARIANTS = String.raw`((?:(?:[^\s:\[]|\[[^\]]*\])+:)*)`;
const DARK_FILL = new RegExp(`^dark:${VARIANTS}bg-input/30$`);
const DARK_BORDER = new RegExp(`^dark:${VARIANTS}border-input$`);

function setClass(classes, variants, pattern, next) {
  const index = classes.findIndex((name) =>
    new RegExp(
      `^${variants.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}${pattern}$`,
    ).test(name),
  );
  if (index === -1) classes.push(next);
  else classes[index] = next;
}

function adaptClasses(value) {
  if (!/\bdark:|\bcursor-default\b/.test(value)) return value;
  const classes = value.split(/\s+/).filter(Boolean);
  for (const name of classes.filter((name) => name.startsWith("dark:"))) {
    const fill = name.match(DARK_FILL);
    if (fill)
      setClass(
        classes,
        fill[1] ?? "",
        "bg-(transparent|background)",
        `${fill[1] ?? ""}bg-field`,
      );
    const border = name.match(DARK_BORDER);
    if (border)
      setClass(
        classes,
        border[1] ?? "",
        "border-(border|transparent)",
        `${border[1] ?? ""}border-input`,
      );
  }
  return classes
    .filter((name) => !name.startsWith("dark:") && name !== "cursor-default")
    .join(" ");
}

for (const path of process.argv.slice(2)) {
  const source = readFileSync(path, "utf8");
  const next = source.replace(
    /"([^"\n]*)"/g,
    (literal, value) => `"${adaptClasses(value)}"`,
  );
  if (next !== source) writeFileSync(path, next);
}
