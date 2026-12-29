import { useEffect, useRef, useState } from "react";
import { type EditorView, ExternalChange } from "@uiw/react-codemirror";

// Only the part that differs, so the cursor and the scroll position stay where they are in the rest.
const getChange = ({
  from: oldText,
  to: newText,
}: Record<"from" | "to", string>) => {
  const maxLength = Math.min(oldText.length, newText.length);
  let start = 0;
  while (start < maxLength && oldText[start] === newText[start]) start++;
  let end = 0;
  while (
    end < maxLength - start &&
    oldText.at(-1 - end) === newText.at(-1 - end)
  )
    end++;
  return {
    from: start,
    to: oldText.length - end,
    insert: newText.slice(start, newText.length - end),
  };
};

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
    const text = view.state.doc.toString();
    if (typedIndex !== -1 || value === text) return;
    // From elsewhere: the note was saved in another window.
    view.dispatch({
      changes: getChange({ from: text, to: value }),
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
