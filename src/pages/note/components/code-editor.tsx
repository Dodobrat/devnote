import { useTranslation } from "react-i18next";
import CodeMirror, { EditorView } from "@uiw/react-codemirror";
import { cn } from "cn";
import { useAtomValue } from "jotai";

import { useDocumentKeyDown } from "~/hooks/use-document-keydown";
import { useTheme } from "~/hooks/use-theme";
import { isSaveKey } from "~/lib/keyboard";
import { containedWidthAtom } from "~/store/atoms";

import { useNoteLinks } from "../hooks/use-note-links";
import { EDITOR_THEMES } from "../lib/editor-themes";
import { hyperlinks } from "../lib/hyperlinks";
import { editorKeyBindings } from "../lib/key-bindings";
import { markdownCompletions } from "../lib/markdown-completions";
import { markdownLanguageSupport } from "../lib/markdown-language";
import { noteLinks } from "../lib/note-links";
import { searchPanel } from "./search-panel";

import "~/styles/code-editor.css";

const BASIC_SETUP = {
  lineNumbers: false,
  foldKeymap: false,
  foldGutter: false,
  lintKeymap: false,
} as const;

type CodeEditorProps = {
  value: string;
  onChange: (value: string) => void;
  onSave: () => void;
  // The folder of the note: its links to other notes are paths from there.
  folderId: string;
  // The editor starts focused, with its cursor here.
  initialCursor?: number;
  viewRef?: React.RefObject<EditorView | null>;
};

export function CodeEditor({
  value,
  onChange,
  onSave,
  folderId,
  initialCursor = 0,
  viewRef,
}: CodeEditorProps) {
  const { t } = useTranslation();
  const { resolvedTheme } = useTheme();
  const isContainedWidth = useAtomValue(containedWidthAtom);
  const linkedNotes = useNoteLinks(folderId);

  // On the document: saving also works with the focus outside the editor.
  useDocumentKeyDown((event) => {
    if (!isSaveKey(event)) return;
    event.preventDefault();
    onSave();
  });

  return (
    <CodeMirror
      className={cn("code-editor", isContainedWidth && "code-editor-contained")}
      value={value}
      onChange={onChange}
      theme={EDITOR_THEMES[resolvedTheme]}
      basicSetup={BASIC_SETUP}
      placeholder={t("editorPlaceholder")}
      extensions={[
        markdownLanguageSupport,
        hyperlinks,
        noteLinks,
        linkedNotes,
        searchPanel,
        editorKeyBindings,
        markdownCompletions(t),
        // On the text field itself: a prop would name the element around it.
        EditorView.contentAttributes.of({ "aria-label": t("editorLabel") }),
      ]}
      onCreateEditor={(view) => {
        if (viewRef) viewRef.current = view;
        view.dispatch({
          selection: { anchor: Math.min(initialCursor, view.state.doc.length) },
          scrollIntoView: true,
        });
        view.focus();
      }}
    />
  );
}
