import type { Note } from "~/schemas/notes/notes";

// Whether the title of a note or the name of a folder has the text.
export function matchesSearch({
  name,
  search,
}: {
  name: string;
  search: string;
}) {
  return name.toLowerCase().includes(search.toLowerCase());
}

export function escapeRegExp(text: string) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// The same line breaks as in CodeMirror, so a match has the line number it has in the editor.
const LINE_BREAK = /\r\n?|\n/;

// A paragraph is one long line: only the text around a match is shown. Few letters before it, so it fits on a phone.
const MAX_LENGTH_BEFORE = 20;
const MAX_LENGTH_AFTER = 200;

export type TextMatch = {
  // From 1, as the editor counts them.
  line: number;
  column: number;
  text: string;
  before: string;
  after: string;
};

const findInText = ({
  text,
  pattern,
}: {
  text: string;
  pattern: RegExp;
}): TextMatch[] =>
  text.split(LINE_BREAK).flatMap((line, index) =>
    Array.from(line.matchAll(pattern), (match) => {
      const start = Math.max(0, match.index - MAX_LENGTH_BEFORE);
      const end = match.index + match[0].length;
      const before = line.slice(start, match.index);
      return {
        line: index + 1,
        column: match.index,
        text: match[0],
        before: start > 0 ? `…${before}` : before.trimStart(),
        after: line.slice(end, end + MAX_LENGTH_AFTER),
      };
    }),
  );

// Every place in the texts of the notes that has `search`, in any case. Not in locked notes: the matches show their text. `limit` is how many of them there are at most, in all
// notes together; `count` is how many a note really has.
export function findInNotes({
  notes,
  search,
  limit,
}: {
  notes: readonly Note[];
  search: string;
  limit: number;
}) {
  const foundNotes: { note: Note; matches: TextMatch[]; count: number }[] = [];
  if (!search) return { foundNotes, hasMore: false };

  const pattern = new RegExp(escapeRegExp(search), "gi");
  let remaining = limit;
  for (const note of notes) {
    if (note.isLocked) continue;
    const matches = findInText({ text: note.note, pattern });
    if (matches.length === 0) continue;
    if (remaining === 0) return { foundNotes, hasMore: true };
    foundNotes.push({
      note,
      matches: matches.slice(0, remaining),
      count: matches.length,
    });
    if (matches.length > remaining) return { foundNotes, hasMore: true };
    remaining -= matches.length;
  }
  return { foundNotes, hasMore: false };
}
