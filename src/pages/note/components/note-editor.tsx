import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useHotkey } from "@tanstack/react-hotkeys";
import { cn } from "cn";
import { useAtom, useAtomValue } from "jotai";
import {
  Maximize2Icon,
  PencilIcon,
  StickyNoteIcon,
  TableOfContentsIcon,
} from "lucide-react";

import { IconActionButton } from "~/components/buttons/icon-action-button";
import { MutationError } from "~/components/feedback/mutation-error";
import { FolderPath } from "~/components/notes/folder-path";
import { ItemIcon } from "~/components/notes/item-icon";
import { PageHeaderBar } from "~/components/route/page-header";
import { APP_HOTKEYS } from "~/constants/keyboard";
import { useDocumentTitle } from "~/hooks/use-document-title";
import { SHORTCUT_LABELS } from "~/lib/keyboard";
import type { Appearance } from "~/schemas/notes/appearance";
import { containedWidthAtom, contentsAtom, zenModeAtom } from "~/store/atoms";

import { CodeEditor } from "../editor/code-editor";
import { ContentsMenu, ContentsPanel } from "../editor/headings/contents";
import type { Outline } from "../editor/headings/sections";
import { useSectionsRequest } from "../editor/headings/use-sections-request";
import { canFocusText } from "../lib/can-focus-text";
import { ZenBar } from "./zen-bar";

const NO_APPEARANCE = { icon: null, color: null } as const satisfies Appearance;

type NoteEditorProps = {
  title: string;
  // Of the icon before the title. A new note has none yet.
  appearance?: Appearance;
  // Makes the title a button. Without it the title cannot be edited: a new note gets one when it is saved.
  onEditTitle?: () => void;
  actions: React.ReactNode;
  // The few of them that stay in zen mode.
  zenActions: React.ReactNode;
  saveError: unknown;
  // Below the bar, as the error.
  notice?: React.ReactNode;
  // Takes the place of the editor while the text is hidden.
  lockedNote?: React.ReactNode;
  // Of this note only. Counts where the contents can be beside the text.
  isContentsHidden: boolean;
  onContentsHiddenChange: (isHidden: boolean) => void;
} & Omit<
  React.ComponentProps<typeof CodeEditor>,
  "onOutlineChange" | "toolbarSlot"
>;

// The page of a note: its bar, then the editor over the rest of the screen.
export function NoteEditor({
  title,
  appearance = NO_APPEARANCE,
  onEditTitle,
  folderId,
  actions,
  zenActions,
  saveError,
  notice,
  lockedNote,
  isContentsHidden,
  onContentsHiddenChange,
  ...editorProps
}: NoteEditorProps) {
  const { t } = useTranslation();
  useDocumentTitle(title);
  const isContainedWidth = useAtomValue(containedWidthAtom);
  const canHavePanel = useAtomValue(contentsAtom);
  const [outline, setOutline] = useState<Outline | null>(null);
  useSectionsRequest(outline?.view ?? null);
  // One heading is only the title of the note.
  const hasContents = !lockedNote && outline && outline.headings.length > 1;
  const [isZenMode, setIsZenMode] = useAtom(zenModeAtom);
  const [toolbarSlot, setToolbarSlot] = useState<HTMLElement | null>(null);
  const hasPanel =
    hasContents && canHavePanel && !isContentsHidden && !isZenMode;

  const toggleZenMode = () => {
    setIsZenMode(!isZenMode);
    // The button that had the focus is gone. The text and a dialog over it keep theirs.
    const isFocusKept = document.activeElement?.closest(
      '.code-editor, [role$="dialog"]',
    );
    if (!isFocusKept && canFocusText()) outline?.view.focus();
  };
  useHotkey(APP_HOTKEYS.zenMode, toggleZenMode);

  return (
    <div className="@container flex h-[calc(var(--screen-height)-var(--twsa-inset-top)-var(--twsa-inset-bottom))] flex-col">
      {isZenMode ? (
        <ZenBar
          title={title}
          actions={zenActions}
          toolbarRef={setToolbarSlot}
          onLeave={toggleZenMode}
        />
      ) : (
        <PageHeaderBar>
          <div className="flex size-9 shrink-0 items-center justify-center rounded-md bg-muted [&>svg]:size-5">
            <ItemIcon item={appearance} DefaultIcon={StickyNoteIcon} />
          </div>
          <div className="grid grow gap-0.5 overflow-hidden">
            <FolderPath folderId={folderId} />
            <h1 className="flex min-w-0 text-base leading-tight font-semibold">
              {onEditTitle ? (
                <button
                  type="button"
                  className="group flex min-w-0 cursor-pointer items-center gap-1.5 rounded-sm outline-hidden hover:underline focus-visible:underline"
                  title={t("noteEditTitle")}
                  onClick={onEditTitle}
                >
                  <span className="truncate">{title}</span>
                  {/* Always there on a touch screen, which has no hover. */}
                  <PencilIcon className="size-4 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 pointer-coarse:opacity-100" />
                </button>
              ) : (
                <span className="truncate">{title}</span>
              )}
            </h1>
          </div>
          <div className="flex items-center gap-2">
            {hasContents && (
              <ContentsMenu
                outline={outline}
                className={cn(canHavePanel && "@min-[68rem]:hidden")}
              />
            )}
            {/* Takes the place of the menu where there is room beside the text. */}
            {hasContents && canHavePanel && (
              <IconActionButton
                label={t("contentsTitle")}
                aria-pressed={!isContentsHidden}
                className="hidden aria-pressed:bg-muted @min-[68rem]:inline-flex"
                onClick={() => onContentsHiddenChange(!isContentsHidden)}
              >
                <TableOfContentsIcon />
              </IconActionButton>
            )}
            {/* On a narrow screen the title needs its room. The command palette has it too. */}
            <IconActionButton
              label={t("editorZenMode")}
              shortcut={SHORTCUT_LABELS.zenMode}
              className="hidden @xl:inline-flex"
              onClick={toggleZenMode}
            >
              <Maximize2Icon />
            </IconActionButton>
            {actions}
          </div>
        </PageHeaderBar>
      )}
      <div className="grid gap-2 px-4 not-empty:pb-2">
        {!lockedNote && notice}
        <MutationError error={saveError} title={t("editorSaveFailed")} />
      </div>
      <div
        className={cn(
          "relative min-h-0 grow [--text-padding-end:1rem] [--text-padding-start:1rem]",
          hasPanel && "@min-[68rem]:[--text-padding-end:17rem]",
          // As much on the other side, so the text stays in the middle. With less room this is what gets smaller.
          hasPanel &&
            isContainedWidth &&
            "@min-[68rem]:[--text-padding-start:clamp(1rem,100cqw-66.5rem,17rem)]",
        )}
      >
        {lockedNote ?? (
          <CodeEditor
            folderId={folderId}
            {...editorProps}
            toolbarSlot={toolbarSlot}
            onOutlineChange={setOutline}
          />
        )}
        {hasPanel && (
          <ContentsPanel
            outline={outline}
            className="hidden @min-[68rem]:block"
          />
        )}
      </div>
    </div>
  );
}
