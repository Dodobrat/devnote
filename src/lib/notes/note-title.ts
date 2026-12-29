import { NOTE_TITLE_MAX_LENGTH, noteTitleSchema } from "~/schemas/notes/notes";

import { replaceImagesWithDescriptions } from "./note-images";
import { replaceLinksWithTitles } from "./note-links";

const HTML_TAG = /<\/?[^>]+(>|$)/g;
const FOOTNOTE_REFERENCE = /\[\^[^\s[\]]+\]/g;
// Letters of any alphabet, with their accents.
const NOT_WORD_OR_SPACE = /[^\p{L}\p{M}\p{N}_\s]/gu;

const toPlainText = (line: string) =>
  replaceLinksWithTitles(replaceImagesWithDescriptions(line))
    .replace(HTML_TAG, "")
    .replace(FOOTNOTE_REFERENCE, "")
    .replace(NOT_WORD_OR_SPACE, "")
    .trim();

// At the end of a word, when there is one.
const shorten = (text: string) =>
  text.length > NOTE_TITLE_MAX_LENGTH
    ? text.slice(0, NOTE_TITLE_MAX_LENGTH).replace(/\s+\S*$/, "")
    : text;

// A new note is named after its first line with text; one without a usable line after the time it was created.
export function getNoteTitle({ text, now }: { text: string; now: Date }) {
  const firstText = text.split("\n").map(toPlainText).find(Boolean);
  const title = noteTitleSchema.safeParse(firstText && shorten(firstText));
  return title.success ? title.data : `New note - ${now.toUTCString()}`;
}

const addSuffix = ({ title, suffix }: { title: string; suffix: string }) =>
  title.slice(0, NOTE_TITLE_MAX_LENGTH - suffix.length) + suffix;

export function getCopyTitle(title: string) {
  return addSuffix({ title, suffix: " (copy)" });
}

export function getBackupTitle(title: string) {
  return addSuffix({ title, suffix: " (from backup)" });
}
