import { noteTitleSchema } from "~/schemas/notes/notes";

import { replaceImagesWithDescriptions } from "./note-images";
import { replaceLinksWithTitles } from "./note-links";

const HTML_TAG = /<\/?[^>]+(>|$)/g;
const FOOTNOTE_REFERENCE = /\[\^[^\s[\]]+\]/g;
const NOT_WORD_OR_SPACE = /[^\w\s]/g;

const toPlainText = (line: string) =>
  replaceLinksWithTitles(replaceImagesWithDescriptions(line))
    .replace(HTML_TAG, "")
    .replace(FOOTNOTE_REFERENCE, "")
    .replace(NOT_WORD_OR_SPACE, "")
    .trim();

// A new note is named after its first line with text; one without a usable line after the time it was created.
export function getNoteTitle({ text, now }: { text: string; now: Date }) {
  const firstText = text.split("\n").map(toPlainText).find(Boolean);
  const title = noteTitleSchema.safeParse(firstText);
  return title.success ? title.data : `New note - ${now.toUTCString()}`;
}
