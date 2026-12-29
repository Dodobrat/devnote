import { useEffect, useEffectEvent, useState } from "react";
import { useTranslation } from "react-i18next";
import { useHotkey } from "@tanstack/react-hotkeys";
import CodeMirror, { EditorView } from "@uiw/react-codemirror";
import { cn } from "cn";
import { useAtomValue } from "jotai";

import { APP_HOTKEYS } from "~/constants/keyboard";
import { useTheme } from "~/hooks/use-theme";
import { containedWidthAtom } from "~/store/atoms";

import { BoardDialog } from "./boards/board-dialog";
import { openBoardFacet, type OpenedBoard } from "./boards/note-boards";
import { codeResults } from "./code-runner/code-results";
import { dropZone } from "./drop-zone";
import { EDITOR_THEMES } from "./editor-themes";
import { footnotePreviews } from "./footnotes/footnote-previews";
import { footnotes } from "./footnotes/footnotes";
import {
  type Format,
  formattingKeyBindings,
  getActiveFormats,
} from "./formatting/formatting";
import { imageToolbar } from "./images/image-toolbar";
import { noteImages } from "./images/note-images";
import { useNoteImages } from "./images/use-note-images";
import { editorKeyBindings } from "./key-bindings";
import { lineNumbers } from "./line-numbers";
import { hyperlinks } from "./links/hyperlinks";
import { linkPreviews } from "./links/link-previews";
import { noteLinks } from "./links/note-links";
import { useNoteLinks } from "./links/use-note-links";
import { markdownCompletions } from "./markdown/markdown-completions";
import { markdownLanguageSupport } from "./markdown/markdown-language";
import { markdownPreview } from "./markdown/markdown-preview";
import { startedTasks } from "./markdown/tasks";
import { goToLinePanel } from "./panels/go-to-line-panel";
import { searchPanel } from "./panels/search-panel";
import { EditorToolbar } from "./toolbar/editor-toolbar";
import { useEditorText } from "./use-editor-text";

import "~/styles/code-editor.css";

const BASIC_SETUP = {
  lineNumbers: false,
  foldKeymap: false,
  foldGutter: false,
  lintKeymap: false,
  dropCursor: false,
  // `markdownCompletions` has it, and its keys have to come before those of this one.
  autocompletion: false,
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
  // Can have several lines.
  placeholder?: string;
  // The editor is focused by then, with its cursor at the start.
  onReady?: (view: EditorView) => void;
};

export function CodeEditor({
  value,
  onChange,
  onSave,
  folderId,
  hasLineNumbers,
  onLineNumbersChange,
  placeholder,
  onReady,
}: CodeEditorProps) {
  const { t } = useTranslation();
  const { resolvedTheme } = useTheme();
  const isContainedWidth = useAtomValue(containedWidthAtom);
  const linkedNotes = useNoteLinks(folderId);
  const storedImages = useNoteImages();
  const [openedBoard, setOpenedBoard] = useState<OpenedBoard | null>(null);
  const [view, setView] = useState<EditorView | null>(null);
  const editorText = useEditorText({ view, value, onChange });
  const reportReady = useEffectEvent((readyView: EditorView) =>
    onReady?.(readyView),
  );
  // Not in `onCreateEditor`: `@uiw/react-codemirror` puts its `value` back over a text that is changed there.
  useEffect(() => {
    if (view) reportReady(view);
  }, [view]);
  const [activeFormats, setActiveFormats] = useState<Format[]>([]);

  // On the document: saving also works with the focus outside the editor.
  useHotkey(APP_HOTKEYS.saveNote, () => onSave());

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
        placeholder={placeholder ?? t("editorPlaceholder")}
        extensions={[
          // First, so that Enter picks a completion before it continues a task.
          markdownCompletions(t),
          markdownLanguageSupport,
          markdownPreview,
          hyperlinks,
          noteLinks,
          linkedNotes,
          linkPreviews,
          footnotes,
          footnotePreviews,
          startedTasks,
          codeResults,
          noteImages,
          storedImages,
          openBoardFacet.of(setOpenedBoard),
          imageToolbar,
          dropZone(t),
          hasLineNumbers ? lineNumbers : [],
          searchPanel,
          goToLinePanel,
          editorScrollMargins,
          editorKeyBindings,
          formattingKeyBindings,
          // On the text field itself: a prop would name the element around it.
          EditorView.contentAttributes.of({ "aria-label": t("editorLabel") }),
        ]}
        onCreateEditor={(view) => {
          setView(view);
          view.focus();
        }}
      />
      {openedBoard && (
        <BoardDialog {...openedBoard} onClose={() => setOpenedBoard(null)} />
      )}
    </div>
  );
}
