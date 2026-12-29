import { useState } from "react";

import { removeLinkTitles } from "~/lib/notes/note-links";

// The text being edited, over the one that is saved. A text saved elsewhere (in another tab) comes in unless the
// user has changes of their own, which stay. Then `hasConflict` is true until the user picks one of the two: saving would
// replace the other text. `addSentText` takes each text this page sends to be saved.
export function useDraft(savedText: string) {
  const [draft, setDraft] = useState(savedText);
  const [baseText, setBaseText] = useState(savedText);
  // Without them, a letter deleted while it was being saved came back: the draft was the old text again, as if nothing had been
  // typed, so the saved text looked like one from elsewhere.
  const [sentTexts, setSentTexts] = useState<readonly string[]>([]);

  const [hasConflict, setHasConflict] = useState(false);

  if (savedText !== baseText) {
    const sentIndex = sentTexts.indexOf(savedText);
    setBaseText(savedText);
    setSentTexts(sentTexts.slice(sentIndex + 1));
    if (sentIndex !== -1) setHasConflict(false);
    else if (draft === baseText) setDraft(savedText);
    // A new title of a linked note is no change by the user.
    else if (removeLinkTitles(savedText) !== removeLinkTitles(baseText))
      setHasConflict(true);
  }
  if (hasConflict && draft === savedText) setHasConflict(false);

  return {
    draft,
    setDraft,
    isDirty: draft !== savedText,
    hasConflict,
    addSentText: (text: string) => setSentTexts((texts) => [...texts, text]),
  };
}
