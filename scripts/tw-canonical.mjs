// Lists Tailwind classes that have a canonical form (same hint as the Tailwind language server's
// "suggestCanonicalClasses"); `--fix` rewrites them. Uses Tailwind's unstable design-system API.
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

import { __unstable__loadDesignSystem } from "@tailwindcss/node";
import { Scanner } from "@tailwindcss/oxide";

const src = path.resolve(import.meta.dirname, "../src");
const cssPath = path.join(src, "styles/index.css");
const designSystem = await __unstable__loadDesignSystem(
  readFileSync(cssPath, "utf8"),
  {
    base: path.dirname(cssPath),
  },
);

const fix = process.argv.includes("--fix");
// Pixel radii stay as shadcn ships them (checkbox, tooltip arrow): the theme scales the named radii from `--radius`,
// so the suggested name is not the same size (`rounded-[4px]` -> `rounded-lg` is 14px here).
const keepAsIs = /^rounded(-[a-z]+)?-\[\d+px\]$/;
// The scanner reads every word of a file, so JS negation (`if (!grid)`) looks like Tailwind's legacy leading `!` important.
// Classes here put it at the end (`grid!`), so a leading one is code, not a class.
const isNegation = (candidate) => candidate.startsWith("!");

const scanner = new Scanner({
  sources: [{ base: src, pattern: "**/*.{ts,tsx}", negated: false }],
});
scanner.scan();

let count = 0;
for (const file of scanner.files.sort()) {
  const content = readFileSync(file, "utf8");
  const extension = path.extname(file).slice(1);
  const replacements = [];
  for (const { candidate, position } of scanner.getCandidatesWithPositions({
    content,
    extension,
  })) {
    if (designSystem.parseCandidate(candidate).length === 0) continue;
    const [canonical] = designSystem.canonicalizeCandidates([candidate], {
      rem: 16,
    });
    if (
      !canonical ||
      canonical === candidate ||
      keepAsIs.test(candidate) ||
      isNegation(candidate)
    )
      continue;
    replacements.push({ position, candidate, canonical });
    const line = content.slice(0, position).split("\n").length;
    console.log(
      `${path.relative(process.cwd(), file)}:${line}  ${candidate}  ->  ${canonical}`,
    );
    count++;
  }
  if (fix && replacements.length) {
    let next = content;
    for (const { position, candidate, canonical } of replacements.reverse())
      next =
        next.slice(0, position) +
        canonical +
        next.slice(position + candidate.length);
    writeFileSync(file, next);
  }
}
console.log(`${count} ${fix ? "fixed" : "suggestions"}`);
