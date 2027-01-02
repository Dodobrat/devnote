import { useRef } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import { Toolbar } from "@base-ui/react/toolbar";
import type { EditorView } from "@uiw/react-codemirror";
import { cn } from "cn";
import { useAtomValue } from "jotai";
import {
  BoldIcon,
  CodeIcon,
  HashIcon,
  HighlighterIcon,
  ImageIcon,
  ItalicIcon,
  LinkIcon,
  ListIcon,
  ListOrderedIcon,
  MessageSquareTextIcon,
  MinusIcon,
  ShapesIcon,
  SquarePlayIcon,
  StrikethroughIcon,
  SuperscriptIcon,
  TableIcon,
  TextQuoteIcon,
} from "lucide-react";

import { imageTypeSchema } from "~/schemas/notes/images";
import { containedWidthAtom } from "~/store/atoms";

import { openBoardFacet } from "../boards/note-boards";
import type { CodeEditor } from "../code-editor";
import {
  type Format,
  FORMATTING,
  type FormattingAction,
} from "../formatting/formatting";
import { noteImagesFacet } from "../images/note-images";
import { CodeBlockMenu } from "./code-block-menu";
import { TaskMenu } from "./task-menu";
import { TextStyleMenu } from "./text-style-menu";
import {
  ToolbarButton,
  type ToolbarItem,
  ToolbarSeparator,
} from "./toolbar-button";
import { useHeldModifiers } from "./use-held-modifiers";

type Toggle = ToolbarItem & { action: Format };

// The formats that are on or off at the cursor. These can be a part of a line.
const INLINE_FORMATS = [
  { action: "bold", label: "formatBold", Icon: BoldIcon },
  { action: "italic", label: "formatItalic", Icon: ItalicIcon },
  {
    action: "strikethrough",
    label: "formatStrikethrough",
    Icon: StrikethroughIcon,
  },
  { action: "highlight", label: "formatHighlight", Icon: HighlighterIcon },
  { action: "inlineCode", label: "formatInlineCode", Icon: CodeIcon },
  { action: "link", label: "formatLink", Icon: LinkIcon },
  { action: "comment", label: "formatComment", Icon: MessageSquareTextIcon },
] as const satisfies readonly Toggle[];

// These are whole lines, as the tasks beside them.
const LINE_FORMATS = [
  { action: "bulletList", label: "formatBulletList", Icon: ListIcon },
  {
    action: "numberedList",
    label: "formatNumberedList",
    Icon: ListOrderedIcon,
  },
  { action: "quote", label: "formatQuote", Icon: TextQuoteIcon },
] as const satisfies readonly Toggle[];

const INSERTS = [
  { action: "footnote", label: "formatFootnote", Icon: SuperscriptIcon },
  { action: "table", label: "formatTable", Icon: TableIcon },
  { action: "horizontalRule", label: "formatRule", Icon: MinusIcon },
] as const satisfies readonly ToolbarItem[];

const GROUP_CLASS = "flex gap-0.5 inert:opacity-50";

type EditorToolbarProps = {
  view: EditorView | null;
  activeFormats: readonly Format[];
};

// A panel over the top of the text, as wide as the text is. In a `slot` only its buttons, which look as those beside it.
export function EditorToolbar({
  view,
  activeFormats,
  isInline,
  slot,
  hasLineNumbers,
  onLineNumbersChange,
}: EditorToolbarProps & {
  // The text is part of a line, as that of a task in a board.
  isInline: boolean;
  slot: HTMLElement | null;
} & Pick<
    React.ComponentProps<typeof CodeEditor>,
    "hasLineNumbers" | "onLineNumbersChange"
  >) {
  const { t } = useTranslation();
  const isContainedWidth = useAtomValue(containedWidthAtom);
  const heldModifiers = useHeldModifiers(view);

  const run = (action: FormattingAction) => {
    if (!view) return;
    FORMATTING[action].run(view);
    view.focus();
  };

  const toolbar = (
    <Toolbar.Root
      aria-label={t("editorToolbar")}
      className={cn(
        "font-sans",
        !slot &&
          "pointer-events-auto overflow-hidden rounded-lg border bg-popover text-popover-foreground shadow-md",
      )}
      // The text keeps the focus and its selection, and a phone its keyboard.
      onMouseDown={(event) => event.preventDefault()}
    >
      {/* What scrolls is in the box, not the box itself: the edges that fade would fade its border too. */}
      <div
        className={cn(
          "flex scroll-fade-x scroll-px-10 scrollbar-none items-center gap-0.5 overflow-x-auto p-1 transition-[padding,margin]",
          // Room for the hints, over the text: nothing in it moves.
          heldModifiers && "pb-5 delay-300",
          heldModifiers && slot && "-mb-4 bg-background",
        )}
      >
        <Toolbar.Group inert={isInline} className={GROUP_CLASS}>
          <TextStyleMenu
            view={view}
            activeFormats={activeFormats}
            heldModifiers={heldModifiers}
            onRun={run}
          />
        </Toolbar.Group>
        {[INLINE_FORMATS, LINE_FORMATS].map((items) => (
          <Toolbar.Group
            key={items[0].action}
            inert={isInline && items === LINE_FORMATS}
            className={GROUP_CLASS}
          >
            <ToolbarSeparator />
            {items === LINE_FORMATS && (
              <TaskMenu
                view={view}
                activeFormats={activeFormats}
                heldModifiers={heldModifiers}
                onRun={run}
              />
            )}
            {items.map(({ action, ...item }) => (
              <ToolbarButton
                key={action}
                {...item}
                action={action}
                heldModifiers={heldModifiers}
                aria-pressed={activeFormats.includes(action)}
                onClick={() => run(action)}
              />
            ))}
          </Toolbar.Group>
        ))}
        <ToolbarSeparator />
        <Toolbar.Group inert={isInline} className={GROUP_CLASS}>
          <CodeBlockMenu view={view} activeFormats={activeFormats} />
          <ToolbarButton
            action="runnableCode"
            label="formatRunnableCode"
            Icon={SquarePlayIcon}
            heldModifiers={heldModifiers}
            onClick={() => run("runnableCode")}
          />
        </Toolbar.Group>
        <ImageButton view={view} />
        <Toolbar.Group inert={isInline} className={GROUP_CLASS}>
          <ToolbarButton
            label="formatBoard"
            Icon={ShapesIcon}
            onClick={() =>
              view?.state.facet(openBoardFacet)?.({ view, imageId: null })
            }
          />
          {INSERTS.map((item) => (
            <ToolbarButton
              key={item.action}
              {...item}
              heldModifiers={heldModifiers}
              onClick={() => run(item.action)}
            />
          ))}
        </Toolbar.Group>
        <ToolbarSeparator />
        <ToolbarButton
          label="editorLineNumbers"
          Icon={HashIcon}
          aria-pressed={hasLineNumbers}
          onClick={() => onLineNumbersChange(!hasLineNumbers)}
        />
      </div>
    </Toolbar.Root>
  );
  if (slot) return createPortal(toolbar, slot);

  return (
    // The same padding, scrollbar gutter and font (for `ch`) as the text has. The padding is set in note-editor.tsx.
    <div className="pointer-events-none absolute inset-x-0 top-0 z-10 scrollbar-gutter-stable overflow-hidden ps-(--text-padding-start) pe-(--text-padding-end) pb-4 font-mono">
      <div
        className={cn(
          "mx-auto max-w-full transition-[max-width]",
          isContainedWidth && "max-w-[80ch]",
        )}
      >
        {toolbar}
      </div>
    </div>
  );
}

function ImageButton({ view }: Pick<EditorToolbarProps, "view">) {
  const { t } = useTranslation();
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <>
      <ToolbarButton
        label="formatImage"
        Icon={ImageIcon}
        onClick={() => inputRef.current?.click()}
      />
      <input
        ref={inputRef}
        type="file"
        hidden
        multiple
        accept={imageTypeSchema.options.join(",")}
        aria-label={t("formatImage")}
        onChange={(event) => {
          const files = [...(event.target.files ?? [])];
          // Lets the same file be picked again.
          event.target.value = "";
          if (!view || files.length === 0) return;
          view.state.facet(noteImagesFacet)?.addImages({ view, files });
          view.focus();
        }}
      />
    </>
  );
}
