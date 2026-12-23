import { useState } from "react";
import { useTranslation } from "react-i18next";
import CodeMirror, { EditorView } from "@uiw/react-codemirror";
import { cn } from "cn";
import { useAtomValue } from "jotai";

import { useDocumentKeyDown } from "~/hooks/use-document-keydown";
import { useTheme } from "~/hooks/use-theme";
import { isSaveKey } from "~/lib/keyboard";
import { containedWidthAtom } from "~/store/atoms";

import { useEditorText } from "../hooks/use-editor-text";
import { useNoteImages } from "../hooks/use-note-images";
import { useNoteLinks } from "../hooks/use-note-links";
import { EDITOR_THEMES } from "../lib/editor-themes";
import {
  type Format,
  formattingKeyBindings,
  getActiveFormats,
} from "../lib/formatting";
import { hyperlinks } from "../lib/hyperlinks";
import { editorKeyBindings } from "../lib/key-bindings";
import { lineNumbers } from "../lib/line-numbers";
import { linkPreviews } from "../lib/link-previews";
import { markdownCompletions } from "../lib/markdown-completions";
import { markdownLanguageSupport } from "../lib/markdown-language";
import { markdownPreview } from "../lib/markdown-preview";
import { noteImages } from "../lib/note-images";
import { noteLinks } from "../lib/note-links";
import { startedTasks } from "../lib/tasks";
import { EditorToolbar } from "./editor-toolbar";
import { imageToolbar } from "./image-toolbar";
import { searchPanel } from "./search-panel";

import "~/styles/code-editor.css";

const BASIC_SETUP = {
  lineNumbers: false,
  foldKeymap: false,
  foldGutter: false,
  lintKeymap: false,
} as const;

// Where a line that is scrolled to stops. At the top below the toolbar, which is over the text and has its height as padding, and
// at the bottom before the edge of the screen. CodeMirror does not read `scroll-padding` by itself.
const editorScrollMargins = EditorView.scrollMargins.of(({ scrollDOM }) => {
  const { paddingTop, scrollPaddingBottom } = getComputedStyle(scrollDOM);
  return {
    top: parseFloat(paddingTop),
    bottom: parseFloat(scrollPaddingBottom),
  };
});

const hasSameItems = (one: readonly Format[], other: readonly Format[]) =>
  one.length === other.length && one.every((item) => other.includes(item));

type CodeEditorProps = {
  value: string;
  onChange: (value: string) => void;
  onSave: () => void;
  // The folder of the note: its links to other notes are paths from there.
  folderId: string;
  hasLineNumbers: boolean;
  onLineNumbersChange: (hasLineNumbers: boolean) => void;
  // The editor starts focused, with its cursor here.
  initialCursor?: number;
  viewRef?: React.RefObject<EditorView | null>;
};

export function CodeEditor({
  value,
  onChange,
  onSave,
  folderId,
  hasLineNumbers,
  onLineNumbersChange,
  initialCursor = 0,
  viewRef,
}: CodeEditorProps) {
  const { t } = useTranslation();
  const { resolvedTheme } = useTheme();
  const isContainedWidth = useAtomValue(containedWidthAtom);
  const linkedNotes = useNoteLinks(folderId);
  const storedImages = useNoteImages();
  const [view, setView] = useState<EditorView | null>(null);
  const editorText = useEditorText({ view, value, onChange });
  const [activeFormats, setActiveFormats] = useState<Format[]>([]);

  // On the document: saving also works with the focus outside the editor.
  useDocumentKeyDown((event) => {
    if (!isSaveKey(event)) return;
    event.preventDefault();
    onSave();
  });

  return (
    <div className="relative h-full">
      <EditorToolbar
        view={view}
        activeFormats={activeFormats}
        hasLineNumbers={hasLineNumbers}
        onLineNumbersChange={onLineNumbersChange}
      />
      <CodeMirror
        className={cn(
          "code-editor",
          isContainedWidth && "code-editor-contained",
          hasLineNumbers && "code-editor-numbered",
        )}
        {...editorText}
        onUpdate={({ state }) => {
          const formats = getActiveFormats(state);
          setActiveFormats((current) =>
            hasSameItems(current, formats) ? current : formats,
          );
        }}
        theme={EDITOR_THEMES[resolvedTheme]}
        basicSetup={BASIC_SETUP}
        placeholder={t("editorPlaceholder")}
        extensions={[
          markdownLanguageSupport,
          markdownPreview,
          hyperlinks,
          noteLinks,
          linkedNotes,
          linkPreviews,
          startedTasks,
          noteImages,
          storedImages,
          imageToolbar,
          hasLineNumbers ? lineNumbers : [],
          searchPanel,
          editorScrollMargins,
          editorKeyBindings,
          formattingKeyBindings,
          markdownCompletions(t),
          // On the text field itself: a prop would name the element around it.
          EditorView.contentAttributes.of({ "aria-label": t("editorLabel") }),
        ]}
        onCreateEditor={(view) => {
          setView(view);
          if (viewRef) viewRef.current = view;
          view.dispatch({
            selection: {
              anchor: Math.min(initialCursor, view.state.doc.length),
            },
            scrollIntoView: true,
          });
          view.focus();
        }}
      />
    </div>
  );
}
