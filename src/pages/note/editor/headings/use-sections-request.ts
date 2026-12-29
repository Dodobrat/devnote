import { useEffect } from "react";
import type { EditorView } from "@uiw/react-codemirror";
import { useAtom } from "jotai";

import { sectionsRequestAtom } from "~/store/atoms";

import { collapseAll, expandAll } from "./sections";

// Does what the command palette asks of the sections. Nothing without an editor, as in a locked note.
export function useSectionsRequest(view: EditorView | null) {
  const [request, setRequest] = useAtom(sectionsRequestAtom);

  useEffect(() => {
    if (!request) return;
    setRequest(null);
    if (view) (request === "collapse" ? collapseAll : expandAll)(view);
  }, [request, setRequest, view]);
}
