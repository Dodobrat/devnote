import { createRoot, type Root } from "react-dom/client";
import { useTranslation } from "react-i18next";
import { type EditorView, WidgetType } from "@uiw/react-codemirror";
import { ChevronDownIcon } from "lucide-react";

import { Button } from "~/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu";

import { CODE_BLOCKS, setCodeLanguage } from "../lib/formatting";

const roots = new WeakMap<HTMLElement, Root>();

// At the end of the first line of a code block. A React root of its own, as the search panel is.
export class CodeLanguageWidget extends WidgetType {
  readonly tag: string;

  constructor(tag: string) {
    super();
    this.tag = tag;
  }

  eq(other: CodeLanguageWidget) {
    return this.tag === other.tag;
  }

  toDOM(view: EditorView) {
    const dom = document.createElement("span");
    dom.className = "cm-code-language";
    roots.set(dom, createRoot(dom));
    this.updateDOM(dom, view);
    return dom;
  }

  updateDOM(dom: HTMLElement, view: EditorView) {
    roots.get(dom)?.render(
      <CodeLanguageMenu
        tag={this.tag}
        onChange={(tag) => {
          const pos = view.posAtDOM(dom);
          setCodeLanguage({ view, range: { from: pos, to: pos }, tag });
        }}
        finalFocus={() => view.contentDOM}
      />,
    );
    return true;
  }

  destroy(dom: HTMLElement) {
    // Not during the render of React's that may have removed it.
    queueMicrotask(() => roots.get(dom)?.unmount());
  }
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
            className="h-5 font-sans text-muted-foreground"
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
