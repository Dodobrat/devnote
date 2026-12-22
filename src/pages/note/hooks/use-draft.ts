import { useState } from "react";

// The text being edited, over the one that is saved. A text saved elsewhere (another tab, a reset) comes in unless the
// user has changes of their own, which stay.
export function useDraft(savedText: string) {
  const [draft, setDraft] = useState(savedText);
  const [baseText, setBaseText] = useState(savedText);

  if (savedText !== baseText) {
    setBaseText(savedText);
    if (draft === baseText) setDraft(savedText);
  }

  return { draft, setDraft, isDirty: draft !== savedText };
}
