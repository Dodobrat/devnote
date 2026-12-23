import { useTranslation } from "react-i18next";
import { cn } from "cn";
import { ChevronDownIcon, SquareCodeIcon } from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu";

import {
  CODE_BLOCKS,
  removeCodeBlock,
  setCodeBlock,
} from "../formatting/code-blocks";
import type { EditorToolbar } from "./editor-toolbar";
import { ToolbarButton } from "./toolbar-button";

// A new code block in one of the languages the completions have, or another language for the block at the cursor.
export function CodeBlockMenu({
  view,
  activeFormats,
}: Pick<React.ComponentProps<typeof EditorToolbar>, "view" | "activeFormats">) {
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
