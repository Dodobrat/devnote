import { useRef } from "react";
import { useTranslation } from "react-i18next";
import { Toolbar } from "@base-ui/react/toolbar";
import type { EditorView } from "@uiw/react-codemirror";
import { cn } from "cn";
import type { ParseKeysWithoutVariables } from "i18next";
import { useAtomValue } from "jotai";
import {
  BoldIcon,
  ChevronDownIcon,
  CodeIcon,
  HashIcon,
  ImageIcon,
  ItalicIcon,
  LinkIcon,
  ListIcon,
  ListOrderedIcon,
  ListTodoIcon,
  type LucideIcon,
  MinusIcon,
  SquareCodeIcon,
  StrikethroughIcon,
  TableIcon,
  TextQuoteIcon,
} from "lucide-react";

import { Button } from "~/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "~/components/ui/tooltip";
import { getShortcutLabel } from "~/lib/keyboard";
import { imageTypeSchema } from "~/schemas/notes/images";
import { containedWidthAtom } from "~/store/atoms";

import {
  CODE_BLOCKS,
  type Format,
  FORMATTING,
  type FormattingAction,
  HEADING_LEVELS,
  type HeadingLevel,
  removeCodeBlock,
  setCodeBlock,
} from "../lib/formatting";
import { noteImagesFacet } from "../lib/note-images";
import type { CodeEditor } from "./code-editor";

type ToolbarItem = {
  action: FormattingAction;
  label: ParseKeysWithoutVariables;
  Icon: LucideIcon;
};

// The formats that are on or off at the cursor.
const TOGGLE_GROUPS = [
  [
    { action: "bold", label: "formatBold", Icon: BoldIcon },
    { action: "italic", label: "formatItalic", Icon: ItalicIcon },
    {
      action: "strikethrough",
      label: "formatStrikethrough",
      Icon: StrikethroughIcon,
    },
    { action: "inlineCode", label: "formatInlineCode", Icon: CodeIcon },
    { action: "link", label: "formatLink", Icon: LinkIcon },
  ],
  [
    { action: "taskList", label: "formatTaskList", Icon: ListTodoIcon },
    { action: "bulletList", label: "formatBulletList", Icon: ListIcon },
    {
      action: "numberedList",
      label: "formatNumberedList",
      Icon: ListOrderedIcon,
    },
    { action: "quote", label: "formatQuote", Icon: TextQuoteIcon },
  ],
] as const satisfies readonly (readonly (ToolbarItem & { action: Format })[])[];

const INSERTS = [
  { action: "table", label: "formatTable", Icon: TableIcon },
  { action: "horizontalRule", label: "formatRule", Icon: MinusIcon },
] as const satisfies readonly ToolbarItem[];

// As the headings are in the text (`styles/code-editor.css`).
const HEADING_CLASSES = {
  1: "text-4xl/tight font-bold",
  2: "text-2xl/tight font-bold",
  3: "text-xl/tight font-bold",
  4: "text-base/tight font-bold",
  5: "text-base/tight",
  6: "text-base/tight",
} as const satisfies Record<HeadingLevel, string>;

type EditorToolbarProps = {
  view: EditorView | null;
  activeFormats: readonly Format[];
};

// A panel over the top of the text, as wide as the text is.
export function EditorToolbar({
  view,
  activeFormats,
  hasLineNumbers,
  onLineNumbersChange,
}: EditorToolbarProps &
  Pick<
    React.ComponentProps<typeof CodeEditor>,
    "hasLineNumbers" | "onLineNumbersChange"
  >) {
  const { t } = useTranslation();
  const isContainedWidth = useAtomValue(containedWidthAtom);

  const run = (action: FormattingAction) => {
    if (!view) return;
    FORMATTING[action].run(view);
    view.focus();
  };

  return (
    // The same padding, scrollbar gutter and font (for `ch`) as the text has.
    <div
      className={cn(
        "pointer-events-none absolute inset-x-0 top-0 z-10 scrollbar-gutter-stable overflow-hidden px-6 pb-4 font-mono",
        hasLineNumbers && "pl-10",
      )}
    >
      <div
        className={cn(
          "mx-auto max-w-full transition-[max-width]",
          isContainedWidth && "max-w-[80ch]",
        )}
      >
        <Toolbar.Root
          aria-label={t("editorToolbar")}
          className="pointer-events-auto overflow-hidden rounded-lg border bg-popover font-sans text-popover-foreground shadow-md"
          // The text keeps the focus and its selection, and a phone its keyboard.
          onMouseDown={(event) => event.preventDefault()}
        >
          {/* What scrolls is in the box, not the box itself: the edges that fade would fade its border too. */}
          <div className="flex scroll-fade-x scroll-px-10 scrollbar-none items-center gap-0.5 overflow-x-auto p-1">
            <TextStyleMenu
              view={view}
              activeFormats={activeFormats}
              onRun={run}
            />
            {TOGGLE_GROUPS.map((items) => (
              <Toolbar.Group key={items[0].action} className="flex gap-0.5">
                <ToolbarSeparator />
                {items.map(({ action, ...item }) => (
                  <ToolbarButton
                    key={action}
                    {...item}
                    action={action}
                    aria-pressed={activeFormats.includes(action)}
                    onClick={() => run(action)}
                  />
                ))}
              </Toolbar.Group>
            ))}
            <ToolbarSeparator />
            <CodeBlockMenu view={view} activeFormats={activeFormats} />
            <ImageButton view={view} />
            {INSERTS.map((item) => (
              <ToolbarButton
                key={item.action}
                {...item}
                onClick={() => run(item.action)}
              />
            ))}
            <ToolbarSeparator />
            <ToolbarButton
              label="editorLineNumbers"
              Icon={HashIcon}
              aria-pressed={hasLineNumbers}
              onClick={() => onLineNumbersChange(!hasLineNumbers)}
            />
          </div>
        </Toolbar.Root>
      </div>
    </div>
  );
}

// Plain text or one of the headings.
function TextStyleMenu({
  view,
  activeFormats,
  onRun,
}: EditorToolbarProps & { onRun: (action: FormattingAction) => void }) {
  const { t } = useTranslation();
  const activeLevel = HEADING_LEVELS.find((level) =>
    activeFormats.includes(`heading${level}`),
  );
  const getLabel = (level: (typeof HEADING_LEVELS)[number] | undefined) =>
    level ? t("formatHeading", { level }) : t("formatText");

  return (
    <DropdownMenu>
      <Toolbar.Button
        render={
          <DropdownMenuTrigger
            render={
              <Button
                variant="ghost"
                size="sm"
                className="w-28 justify-between"
                aria-label={t("formatTextStyle", {
                  style: getLabel(activeLevel),
                })}
              />
            }
          />
        }
      >
        {getLabel(activeLevel)}
        <ChevronDownIcon />
      </Toolbar.Button>
      <DropdownMenuContent className="w-88" finalFocus={() => view?.contentDOM}>
        <DropdownMenuRadioGroup value={activeLevel ?? 0}>
          {[undefined, ...HEADING_LEVELS].map((level) => {
            const action = level ? (`heading${level}` as const) : "text";
            return (
              <DropdownMenuRadioItem
                key={action}
                value={level ?? 0}
                closeOnClick
                // Picking the heading it is would turn it off.
                onClick={() => level !== activeLevel && onRun(action)}
              >
                <span
                  className={cn(
                    "font-mono",
                    level ? HEADING_CLASSES[level] : "text-base/tight",
                  )}
                >
                  {getLabel(level)}
                </span>
                <DropdownMenuShortcut className="tracking-normal">
                  {getShortcutLabel(FORMATTING[action].key)}
                </DropdownMenuShortcut>
              </DropdownMenuRadioItem>
            );
          })}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

// A new code block in one of the languages the completions have, or another language for the block at the cursor.
function CodeBlockMenu({ view, activeFormats }: EditorToolbarProps) {
  const { t } = useTranslation();
  const isInCodeBlock = activeFormats.includes("codeBlock");

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <ToolbarButton
            label="formatCodeBlock"
            Icon={SquareCodeIcon}
            className={cn("w-auto gap-0.5 px-1.5", isInCodeBlock && "bg-muted")}
          >
            <ChevronDownIcon className="size-3" />
          </ToolbarButton>
        }
      />
      <DropdownMenuContent className="w-48" finalFocus={() => view?.contentDOM}>
        {[{ tag: "", language: t("formatCodeBlockPlain") }, ...CODE_BLOCKS].map(
          ({ tag, language }) => (
            <DropdownMenuItem
              key={tag}
              onClick={() => view && setCodeBlock(tag)(view)}
            >
              {language}
              <DropdownMenuShortcut className="font-mono tracking-normal">
                {tag}
              </DropdownMenuShortcut>
            </DropdownMenuItem>
          ),
        )}
        {isInCodeBlock && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => view && removeCodeBlock(view)}>
              {t("formatCodeBlockRemove")}
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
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

function ToolbarButton({
  action,
  label,
  Icon,
  className,
  children,
  ...props
}: Omit<ToolbarItem, "action"> &
  Partial<Pick<ToolbarItem, "action">> &
  Omit<React.ComponentProps<typeof Button>, "size">) {
  const { t } = useTranslation();
  const command = action && FORMATTING[action];

  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Toolbar.Button
            render={
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={t(label)}
                {...props}
                className={cn(
                  "aria-pressed:bg-muted aria-pressed:text-foreground",
                  className,
                )}
              />
            }
          />
        }
      >
        <Icon />
        {children}
      </TooltipTrigger>
      <TooltipContent side="bottom">
        {t(label)}
        {command && "key" in command && (
          <kbd className="font-sans opacity-70">
            {getShortcutLabel(command.key)}
          </kbd>
        )}
      </TooltipContent>
    </Tooltip>
  );
}

function ToolbarSeparator() {
  return (
    <Toolbar.Separator
      orientation="vertical"
      className="mx-1 h-5 w-px shrink-0 self-center bg-border"
    />
  );
}
