import { useEffect, useEffectEvent, useState } from "react";
import { useTranslation } from "react-i18next";
import { useHotkey } from "@tanstack/react-hotkeys";
import CodeMirror, {
  basicSetup,
  EditorView,
  tooltips,
  ViewPlugin,
} from "@uiw/react-codemirror";
import { cn } from "cn";
import { useAtomValue } from "jotai";

import { APP_HOTKEYS } from "~/constants/keyboard";
import { useTheme } from "~/hooks/use-theme";
import { containedWidthAtom, styleAtom } from "~/store/atoms";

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
  inlineFormattingKeyBindings,
} from "./formatting/formatting";
import { type Outline, outlineFacet, sections } from "./headings/sections";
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
import {
  inlineMarkdownSupport,
  markdownLanguageSupport,
} from "./markdown/markdown-language";
import { markdownPreview } from "./markdown/markdown-preview";
import { startedTasks } from "./markdown/tasks";
import { goToLinePanel } from "./panels/go-to-line-panel";
import { searchPanel } from "./panels/search-panel";
import { pasteAsMarkdown } from "./paste/paste-as-markdown";
import { taskEditorFacet } from "./task-boards/task-text-editor";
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

// Of the editor of a task in a board. Undo is that of the note.
const TASK_SETUP = {
  ...BASIC_SETUP,
  history: false,
  historyKeymap: false,
  searchKeymap: false,
  highlightActiveLine: false,
  highlightSelectionMatches: false,
  highlightActiveLineGutter: false,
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

// Up to the end of the text of the note, also for a task in a board: the contents beside it would cover them.
const tooltipSpace = tooltips({
  tooltipSpace: ({ dom, contentDOM }) => {
    const noteText = dom.closest(".code-editor")?.querySelector(".cm-content");
    return {
      top: 0,
      left: 0,
      bottom: window.innerHeight,
      right: (noteText ?? contentDOM).getBoundingClientRect().right,
    };
  },
});

const hasSameItems = (one: readonly Format[], other: readonly Format[]) =>
  one.length === other.length && one.every((item) => other.includes(item));

type TaskEditor = { view: EditorView; activeFormats: Format[] };

// Tells which task is edited, for the toolbar.
const reportTaskEditor = (
  setTaskEditor: React.Dispatch<React.SetStateAction<TaskEditor | null>>,
) =>
  ViewPlugin.define((view) => {
    const report = () => {
      const activeFormats = getActiveFormats(view.state);
      setTaskEditor((current) =>
        current?.view === view &&
        hasSameItems(current.activeFormats, activeFormats)
          ? current
          : { view, activeFormats },
      );
    };
    report();
    return {
      update: report,
      // Another one can be open by now.
      destroy: () =>
        setTaskEditor((current) => (current?.view === view ? null : current)),
    };
  });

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
  // Gets the headings of the text whenever they change, and `null` when the editor is gone.
  onOutlineChange: (outline: Outline | null) => void;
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
  onOutlineChange,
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
  const style = useAtomValue(styleAtom);
  // CodeMirror draws the cursor and the selection itself, and does not see that the font of the text is another one: with another
  // style, or once the font of that style has loaded. Setting the selection it has draws them again, in the next frame.
  useEffect(() => {
    if (!view) return;
    const redrawSelection = () =>
      view.dispatch({ selection: view.state.selection });
    redrawSelection();
    const controller = new AbortController();
    document.fonts.addEventListener("loadingdone", redrawSelection, {
      signal: controller.signal,
    });
    return () => controller.abort();
  }, [view, style]);
  const [activeFormats, setActiveFormats] = useState<Format[]>([]);
  const [taskEditor, setTaskEditor] = useState<TaskEditor | null>(null);

  // What the text of a task in a board has too.
  const inlineExtensions = [
    hyperlinks,
    noteLinks,
    linkedNotes,
    linkPreviews,
    noteImages,
    storedImages,
    editorKeyBindings,
  ];

  // On the document: saving also works with the focus outside the editor.
  useHotkey(APP_HOTKEYS.saveNote, () => onSave());

  return (
    <div className="relative h-full">
      <EditorToolbar
        view={taskEditor?.view ?? view}
        activeFormats={taskEditor?.activeFormats ?? activeFormats}
        isInline={taskEditor !== null}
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
          markdownCompletions({ t }),
          markdownLanguageSupport,
          markdownPreview,
          ...inlineExtensions,
          pasteAsMarkdown,
          footnotes,
          footnotePreviews,
          startedTasks,
          codeResults,
          sections,
          outlineFacet.of(onOutlineChange),
          taskEditorFacet.of([
            markdownCompletions({ t, isInline: true }),
            inlineMarkdownSupport,
            markdownPreview,
            ...inlineExtensions,
            inlineFormattingKeyBindings,
            tooltipSpace,
            EDITOR_THEMES[resolvedTheme],
            basicSetup(TASK_SETUP),
            reportTaskEditor(setTaskEditor),
          ]),
          openBoardFacet.of(setOpenedBoard),
          imageToolbar,
          dropZone(t),
          hasLineNumbers ? lineNumbers : [],
          searchPanel,
          goToLinePanel,
          editorScrollMargins,
          tooltipSpace,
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
