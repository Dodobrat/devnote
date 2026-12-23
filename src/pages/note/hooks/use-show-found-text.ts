import { useEffect } from "react";
import { EditorView } from "@uiw/react-codemirror";
import { useAtom } from "jotai";

import type { Note } from "~/schemas/notes/notes";
import { foundTextAtom } from "~/store/atoms";

// Selects the match that was picked in the command palette, also when its note is the one that is already open.
export function useShowFoundText({
  noteId,
  view,
}: {
  noteId: Note["id"];
  view: EditorView | null;
}) {
  const [foundText, setFoundText] = useAtom(foundTextAtom);

  useEffect(() => {
    if (!view || foundText?.noteId !== noteId) return;
    setFoundText(null);
    // It was found in the saved text: the one in the editor can be shorter by now.
    const { doc } = view.state;
    const line = doc.line(Math.min(foundText.line, doc.lines));
    const anchor = Math.min(line.from + foundText.column, line.to);
    const head = Math.min(anchor + foundText.length, line.to);
    view.dispatch({
      selection: { anchor, head },
      effects: EditorView.scrollIntoView(anchor, { y: "center" }),
    });
    view.focus();
  }, [foundText, noteId, setFoundText, view]);
}
