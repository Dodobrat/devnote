import { useState } from "react";

// The text being edited, over the one that is saved. A text saved elsewhere (in another tab) comes in unless the
// user has changes of their own, which stay. `addSentText` takes each text this page sends to be saved.
export function useDraft(savedText: string) {
  const [draft, setDraft] = useState(savedText);
  const [baseText, setBaseText] = useState(savedText);
  // Without them, a letter deleted while it was being saved came back: the draft was the old text again, as if nothing had been
  // typed, so the saved text looked like one from elsewhere.
  const [sentTexts, setSentTexts] = useState<readonly string[]>([]);

  if (savedText !== baseText) {
    const sentIndex = sentTexts.indexOf(savedText);
    setBaseText(savedText);
    setSentTexts(sentTexts.slice(sentIndex + 1));
    if (sentIndex === -1 && draft === baseText) setDraft(savedText);
  }

  return {
    draft,
    setDraft,
    isDirty: draft !== savedText,
    addSentText: (text: string) => setSentTexts((texts) => [...texts, text]),
  };
}
