import { useRef } from "react";
import { useTranslation } from "react-i18next";
import { Toolbar } from "@base-ui/react/toolbar";
import type { EditorView } from "@uiw/react-codemirror";
import { cn } from "cn";
import type { ParseKeysWithoutVariables } from "i18next";
import {
  BoldIcon,
  ChevronDownIcon,
  CodeIcon,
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
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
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

import {
  type Format,
  FORMATTING,
  type FormattingAction,
  HEADING_LEVELS,
} from "../lib/formatting";
import { noteImagesFacet } from "../lib/note-images";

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
    { action: "codeBlock", label: "formatCodeBlock", Icon: SquareCodeIcon },
  ],
] as const satisfies readonly (readonly (ToolbarItem & { action: Format })[])[];

const INSERTS = [
  { action: "table", label: "formatTable", Icon: TableIcon },
  { action: "horizontalRule", label: "formatRule", Icon: MinusIcon },
] as const satisfies readonly ToolbarItem[];

type EditorToolbarProps = {
  view: EditorView | null;
  activeFormats: readonly Format[];
};

export function EditorToolbar({ view, activeFormats }: EditorToolbarProps) {
  const { t } = useTranslation();

  const run = (action: FormattingAction) => {
    if (!view) return;
    FORMATTING[action].run(view);
    view.focus();
  };

  return (
    <Toolbar.Root
      aria-label={t("editorToolbar")}
      className="mx-4 flex shrink-0 scrollbar-none items-center gap-0.5 overflow-x-auto border-b py-1"
      // The text keeps the focus and its selection, and a phone its keyboard.
      onMouseDown={(event) => event.preventDefault()}
    >
      <TextStyleMenu view={view} activeFormats={activeFormats} onRun={run} />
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
      <ImageButton view={view} />
      {INSERTS.map((item) => (
        <ToolbarButton
          key={item.action}
          {...item}
          onClick={() => run(item.action)}
        />
      ))}
    </Toolbar.Root>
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
      <DropdownMenuContent className="w-56" finalFocus={() => view?.contentDOM}>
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
                {getLabel(level)}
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
