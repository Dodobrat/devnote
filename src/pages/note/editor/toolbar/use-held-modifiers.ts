import { useEffect, useState } from "react";
import type { EditorView } from "@uiw/react-codemirror";

import { getHeldModifiers, type HeldModifiers } from "~/lib/keyboard";

// The modifier keys held down in the text, the only place where the shortcuts of the toolbar work.
export function useHeldModifiers(view: EditorView | null) {
  const [heldModifiers, setHeldModifiers] = useState<HeldModifiers>("");

  useEffect(() => {
    if (!view) return;
    const controller = new AbortController();
    const { signal } = controller;
    // A shortcut that moves the focus (Mod-f) has already done so by now, and the release of its keys never gets here.
    const update = (event: KeyboardEvent) =>
      setHeldModifiers(view.hasFocus ? getHeldModifiers(event) : "");
    view.contentDOM.addEventListener("keydown", update, { signal });
    view.contentDOM.addEventListener("keyup", update, { signal });
    // Also when the window loses the focus: the key is then released somewhere else.
    view.contentDOM.addEventListener("blur", () => setHeldModifiers(""), {
      signal,
    });
    return () => controller.abort();
  }, [view]);

  return heldModifiers;
}
