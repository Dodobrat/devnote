import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { EditorView } from "@uiw/react-codemirror";
import { CheckIcon, ChevronDownIcon, CopyIcon, PlayIcon } from "lucide-react";

import { IconActionButton } from "~/components/buttons/icon-action-button";
import { Button } from "~/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu";
import { toast } from "~/components/ui/toast";
import { EDITOR_KEYS } from "~/constants/keyboard";
import { getShortcutLabel } from "~/lib/keyboard";

import { isRunnable, runCodeBlock } from "../code-runner/code-results";
import {
  CODE_BLOCKS,
  getBlockCode,
  setCodeLanguage,
} from "../formatting/code-blocks";
import { ReactWidget, type WidgetProps } from "../react-widget";

// The bar on top of a code block, at the end of its first line. It stays in the line, as CodeMirror draws a cursor at the end of the line
// where this is. Only what is in it is the bar.
export class CodeLanguageWidget extends ReactWidget {
  readonly tag: string;

  constructor(tag: string) {
    super();
    this.tag = tag;
  }

  eq(other: CodeLanguageWidget) {
    return this.tag === other.tag;
  }

  render({ view, dom }: WidgetProps) {
    return (
      <span className="cm-code-bar">
        {/* In a preview the code can only be copied. */}
        <span
          className="contents"
          inert={!view.state.facet(EditorView.editable)}
        >
          <CodeLanguageMenu
            tag={this.tag}
            onChange={(tag) => {
              const pos = view.posAtDOM(dom);
              setCodeLanguage({ view, range: { from: pos, to: pos }, tag });
            }}
            finalFocus={() => view.contentDOM}
          />
          {isRunnable(this.tag) && (
            <RunCodeButton
              onRun={() => runCodeBlock(view, view.posAtDOM(dom))}
            />
          )}
        </span>
        <CopyCodeButton
          getCode={() => getBlockCode(view.state, view.posAtDOM(dom)) ?? ""}
        />
      </span>
    );
  }
}

function RunCodeButton({ onRun }: { onRun: () => void }) {
  const { t } = useTranslation();
  return (
    <IconActionButton
      label={t("codeRun")}
      shortcut={getShortcutLabel(EDITOR_KEYS.runCode)}
      variant="ghost"
      className="size-6 text-muted-foreground [&_svg]:size-3.5"
      // The text keeps the focus and its selection.
      onMouseDown={(event) => event.preventDefault()}
      onClick={onRun}
    >
      <PlayIcon />
    </IconActionButton>
  );
}

const COPIED_SHOWN_MS = 2000;

function CopyCodeButton({ getCode }: { getCode: () => string }) {
  const { t } = useTranslation();
  // Counts the copies, so one more starts the time again.
  const [copies, setCopies] = useState(0);
  const isCopied = copies > 0;

  useEffect(() => {
    if (copies === 0) return;
    const timeout = setTimeout(() => setCopies(0), COPIED_SHOWN_MS);
    return () => clearTimeout(timeout);
  }, [copies]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(getCode());
      setCopies((count) => count + 1);
    } catch {
      toast.add({ type: "error", title: t("codeCopyFailed") });
    }
  };

  return (
    <>
      <IconActionButton
        label={t("codeCopy")}
        variant="ghost"
        className="size-6 text-muted-foreground [&_svg]:size-3.5"
        // The text keeps the focus and its selection.
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => void copy()}
      >
        {isCopied ? <CheckIcon /> : <CopyIcon />}
      </IconActionButton>
      <span role="status" className="sr-only">
        {isCopied && t("codeCopied")}
      </span>
    </>
  );
}

function CodeLanguageMenu({
  tag,
  onChange,
  finalFocus,
}: {
  tag: string;
  onChange: (tag: string) => void;
  finalFocus: () => HTMLElement;
}) {
  const { t } = useTranslation();
  const options = [
    { tag: "", language: t("formatCodeBlockPlain") },
    ...CODE_BLOCKS,
  ];
  // A block can have a language that is not offered.
  const language =
    options.find((option) => option.tag === tag)?.language ?? tag;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="xs"
            className="font-sans text-muted-foreground"
            aria-label={t("codeLanguage", { language })}
          />
        }
      >
        {language}
        <ChevronDownIcon />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-40" finalFocus={finalFocus}>
        <DropdownMenuRadioGroup value={tag} onValueChange={onChange}>
          {options.map(({ tag, language }) => (
            <DropdownMenuRadioItem key={tag} value={tag} closeOnClick>
              {language}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
