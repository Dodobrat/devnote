// Writes text with formats as markdown, with the marks the editor uses.

import {
  INLINE_FORMATS,
  type InlineFormat,
} from "../formatting/inline-formats";

export type TextStyle = {
  // The address of the link it is in, or empty.
  href: string;
  formats: ReadonlySet<InlineFormat>;
};
// A piece of text that looks the same from its start to its end.
export type Run = TextStyle & { text: string };

const FROM_OUTSIDE_IN = [
  "bold",
  "italic",
  "strikethrough",
  "highlight",
  "inlineCode",
] as const satisfies readonly InlineFormat[];

// For text that goes on in a list or a quote, whose first line has the mark of that.
export const prefixNextLines = (text: string, prefix: string) =>
  text.replace(
    /\n(.?)/g,
    (_break, next: string) => `\n${next ? prefix : prefix.trimEnd()}${next}`,
  );

// Only what would be read as markdown: the editor shows the backslash.
export const escapeText = (text: string, { href, formats }: TextStyle) => {
  if (formats.has("inlineCode")) return text;
  const escaped = text
    .replace(/\\(?=[!-/:-@[-`{-~])/g, "\\\\")
    .replace(
      /\*|`|~~|==|(?<![\p{L}\p{N}])_|_(?![\p{L}\p{N}])/gu,
      (mark, offset: number) => {
        const isAlone =
          /(?:^|\s)$/.test(text.slice(0, offset)) &&
          /^(?:\s|$)/.test(text.slice(offset + mark.length));
        const hasPartner = text.split(mark).length > 2;
        return hasPartner && !isAlone ? `\\${mark}` : mark;
      },
    )
    .replace(/<(?=[a-z/!?][^<]*>)/gi, "\\<")
    .replace(/&(?=#?\w+;)/g, "\\&");
  return href
    ? escaped.replace(/[[\]]/g, "\\$&")
    : escaped.replace(/\[(?=\^|[^\]]*\][[(])/g, "\\[");
};

export const escapeLineStart = (line: string) =>
  line.replace(/^(?=#{1,6}\s|>|(?:-{3,}|={3,})\s*$)/, "\\");

export const encodeAddress = (address: string) =>
  address
    .trim()
    .replace(/[\s<>]/g, encodeURIComponent)
    .replaceAll("(", "%28")
    .replaceAll(")", "%29");

// Longer than any in the code.
export const createCodeMark = (code: string, minLength: number) => {
  const lengths = Array.from(code.matchAll(/`+/g), ([mark]) => mark.length + 1);
  return "`".repeat(Math.max(minLength, ...lengths));
};

const writeFormat = (text: string, format: InlineFormat) => {
  if (format !== "inlineCode") {
    const { mark } = INLINE_FORMATS[format];
    return mark + text + mark;
  }
  const mark = createCodeMark(text, 1);
  const space = /^`|`$/.test(text) ? " " : "";
  return mark + space + text + space + mark;
};

const writeLink = (text: string, href: string) => {
  const address = encodeAddress(href);
  const isBareLink = text.replace(/\\(.)/g, "$1") === href;
  return isBareLink ? address : `[${text}](${address})`;
};

// Marks go around the words, on each line: with a space or a line break inside them they would be text.
const wrapWords = (text: string, wrap: (words: string) => string) =>
  text.replace(/\S(?:.*\S)?/g, (words) => wrap(words));

// Those next to each other with the same value share their marks.
const groupRuns = <T>(runs: readonly Run[], getValue: (run: Run) => T) => {
  const groups: { value: T; runs: Run[] }[] = [];
  for (const run of runs) {
    const value = getValue(run);
    const group = groups.at(-1);
    if (group && group.value === value) group.runs.push(run);
    else groups.push({ value, runs: [run] });
  }
  return groups;
};

const writeFormats = (
  runs: readonly Run[],
  [format, ...innerFormats]: readonly InlineFormat[] = FROM_OUTSIDE_IN,
): string => {
  if (!format) return runs.map(({ text }) => text).join("");
  return groupRuns(runs, ({ formats }) => formats.has(format))
    .map(({ value: isOn, runs }) => {
      const text = writeFormats(runs, innerFormats);
      return isOn
        ? wrapWords(text, (words) => writeFormat(words, format))
        : text;
    })
    .join("");
};

export const writeRuns = (runs: readonly Run[]) =>
  groupRuns(runs, ({ href }) => href)
    .map(({ value: href, runs }) => {
      const text = writeFormats(runs);
      return href ? wrapWords(text, (words) => writeLink(words, href)) : text;
    })
    .join("");
