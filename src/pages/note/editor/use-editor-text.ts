import { useEffect, useRef, useState } from "react";
import { type EditorView, ExternalChange } from "@uiw/react-codemirror";

// Keeps the editor and `value` the same. Given `value` itself, `@uiw/react-codemirror` can lose text: when React renders later
// than the user types, it takes a text of a moment ago for a new one, and puts it back over what was typed since.
export function useEditorText({
  view,
  value,
  onChange,
}: {
  view: EditorView | null;
  value: string;
  onChange: (value: string) => void;
}) {
  const [initialText] = useState(value);
  // What the user typed that is not rendered yet.
  const typedTexts = useRef<string[]>([]);

  useEffect(() => {
    if (!view) return;
    const typedIndex = typedTexts.current.lastIndexOf(value);
    typedTexts.current.splice(0, typedIndex + 1);
    const { doc } = view.state;
    if (typedIndex !== -1 || value === doc.toString()) return;
    // From elsewhere: the note was saved in another tab.
    view.dispatch({
      changes: { from: 0, to: doc.length, insert: value },
      annotations: ExternalChange.of(true),
    });
  }, [value, view]);

  return {
    value: initialText,
    onChange: (text: string) => {
      typedTexts.current.push(text);
      onChange(text);
    },
  };
}
