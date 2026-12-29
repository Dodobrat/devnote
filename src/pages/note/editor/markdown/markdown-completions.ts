import {
  autocompletion,
  closeCompletion,
  type Completion,
  type CompletionContext,
  type CompletionResult,
  selectedCompletion,
  snippet,
} from "@codemirror/autocomplete";
import {
  type Command,
  type EditorView,
  type Extension,
  Prec,
} from "@uiw/react-codemirror";
import type { TFunction } from "i18next";

import { createKeymap } from "../create-keymap";
import { insertFootnote } from "../footnotes/footnotes";
import { CODE_BLOCKS } from "../formatting/code-blocks";
import { HEADING_LEVELS } from "../formatting/line-formats";
import {
  completeNoteLink,
  createOptionIcon,
  FOLDER_COMPLETION,
  MESSAGE_COMPLETION,
} from "../links/note-links";
import { findCodeBlock, isNode } from "../syntax-tree";
import { insertTaskBoard } from "../task-boards/task-boards";

const TYPED_WORD = /\S*$/;

// Not a number: most of them are not the start of a list.
const STARTS_WITH_MARK = /^[^\s\w]/;

type ApplyCompletion = Exclude<Completion["apply"], string | undefined>;
type Snippet = {
  label: string;
  // The template of a snippet, or what to do instead.
  apply: string | ApplyCompletion;
  detail: string;
  boost?: number;
};

// The editor closes a bracket when it is typed, and what is inserted brings its own.
const replaceClosedBracket =
  (apply: ApplyCompletion): ApplyCompletion =>
  (view, completion, from, to) => {
    const isInBrackets = /\[[^\]]*\]$/.test(view.state.sliceDoc(from, to + 1));
    apply(view, completion, from, isInBrackets ? to + 1 : to);
  };

const replaceWith =
  (insert: (view: EditorView) => void): ApplyCompletion =>
  (view, _completion, from, to) => {
    view.dispatch({ changes: { from, to } });
    insert(view);
  };

const createSnippets = (t: TFunction) => {
  const table = (separator: string) =>
    `| #{Header 1} | #{Header 2} |\n|${separator}|${separator}|\n| #{Cell 1} | #{Cell 2} |`;

  return [
    {
      name: t("completionHeadings"),
      snippets: HEADING_LEVELS.map((level) => ({
        label: `${"#".repeat(level)} Heading ${level}`,
        apply: `${"#".repeat(level)} #{heading}`,
        detail: t("completionHeading", { level }),
      })),
    },
    {
      name: t("completionLists"),
      snippets: [
        {
          label: "- Unordered list",
          apply: "- #{item}",
          detail: t("completionBulletItem"),
        },
        {
          label: "* Unordered list",
          apply: "* #{item}",
          detail: t("completionBulletItem"),
        },
        {
          label: "1. Ordered list",
          apply: "1. #{item}",
          detail: t("completionNumberedItem"),
        },
        {
          label: "- [ ] Task list",
          apply: "- [ ] #{task}",
          detail: t("completionTask"),
        },
        {
          label: "- [x] Task list checked",
          apply: "- [x] #{task}",
          detail: t("completionTaskDone"),
        },
        {
          label: "- [-] Task list in progress",
          apply: "- [-] #{task}",
          detail: t("completionTaskStarted"),
        },
        {
          label: "- [ ] Task board",
          apply: replaceWith(insertTaskBoard),
          detail: t("completionTaskBoard"),
          // Below the list, which is what a typed `-` most often starts.
          boost: -1,
        },
      ],
    },
    {
      name: t("completionFormatting"),
      isInline: true,
      snippets: [
        {
          label: "*Italic text*",
          apply: "*#{italic}*",
          detail: t("completionItalic"),
        },
        {
          label: "**Bold text**",
          apply: "**#{bold}**",
          detail: t("completionBold"),
        },
        {
          label: "~~Strikethrough~~",
          apply: "~~#{strikethrough}~~",
          detail: t("completionStrikethrough"),
        },
        {
          label: "`Inline code`",
          apply: "`#{code}`",
          detail: t("completionInlineCode"),
        },
        {
          label: "==Highlighted text==",
          apply: "==#{highlighted}==",
          detail: t("completionHighlight"),
        },
      ],
    },
    {
      name: t("completionCode"),
      snippets: [
        {
          label: "```",
          apply: "```\n#{code}\n```",
          detail: t("completionCodeBlock"),
        },
        ...CODE_BLOCKS.map(({ tag, language }) => ({
          label: `\`\`\`${tag}`,
          apply: `\`\`\`${tag}\n#{code}\n\`\`\``,
          detail: t("completionCodeBlockOf", { language }),
        })),
      ],
    },
    {
      name: t("completionLinks"),
      isInline: true,
      snippets: [
        {
          label: "[Link](url)",
          apply: "[#{link text}](#{url})",
          detail: t("completionLink"),
        },
        {
          label: "![Image](url)",
          apply: "![#{alt text}](#{url})",
          detail: t("completionImage"),
        },
      ],
    },
    {
      name: t("completionOther"),
      snippets: [
        {
          label: "> Blockquote",
          apply: "> #{text}",
          detail: t("completionBlockquote"),
        },
        {
          label: "--- Horizontal rule",
          apply: "---",
          detail: t("completionRule"),
        },
        {
          label: "[^1] Footnote",
          apply: replaceWith(insertFootnote),
          detail: t("completionFootnote"),
        },
        {
          label: "<!-- Comment -->",
          apply: "<!-- #{comment} -->",
          detail: t("completionComment"),
        },
        { label: "| Table", apply: table("-"), detail: t("completionTable") },
        {
          label: "|:- Left Aligned Table",
          apply: table(":-"),
          detail: t("completionTableLeft"),
        },
        {
          label: "|-: Right Aligned Table",
          apply: table("-:"),
          detail: t("completionTableRight"),
        },
        {
          label: "|:-: Center Aligned Table",
          apply: table(":-:"),
          detail: t("completionTableCenter"),
        },
      ],
    },
  ] satisfies { name: string; isInline?: true; snippets: Snippet[] }[];
};

// Code is not markdown. The first line of a fenced block is no code yet: its language is still being typed there.
const isInCode = ({ state, pos }: CompletionContext) => {
  const block = findCodeBlock({ state, range: { from: pos, to: pos } });
  if (!block) return false;
  return isNode(block, "CodeBlock") || state.doc.lineAt(block.from).to < pos;
};

// What is typed in a card of a task board is a change of the note too, but not where its cursor is.
const isTypedElsewhere = ({ view }: CompletionContext) =>
  view !== undefined && !view.hasFocus;

// A message is not there to be picked, so the key goes on to do what it does in the text.
const closeMessage: Command = (view) => {
  if (selectedCompletion(view.state)?.type === MESSAGE_COMPLETION)
    closeCompletion(view);
  return false;
};

// Links to other notes, and snippets for the elements of markdown. They open by themselves only after a typed mark, and with
// the shortcut anywhere. All of them are offered each time: CodeMirror filters by the typed word.
export function markdownCompletions({
  t,
  isInline = false,
}: {
  t: TFunction;
  // Only what can be a part of a line.
  isInline?: boolean;
}): Extension {
  const groups = createSnippets(t).filter(
    (group) => !isInline || group.isInline,
  );
  const options = groups.flatMap(({ name, snippets }, rank) =>
    snippets.map(({ apply, ...completion }): Completion => ({
      ...completion,
      apply: replaceClosedBracket(
        typeof apply === "string" ? snippet(apply) : apply,
      ),
      section: { name, rank },
    })),
  );

  const complete = ({
    state,
    pos,
    explicit,
  }: CompletionContext): CompletionResult | null => {
    const line = state.doc.lineAt(pos);
    const word =
      TYPED_WORD.exec(line.text.slice(0, pos - line.from))?.[0] ?? "";
    if (!explicit && !STARTS_WITH_MARK.test(word)) return null;
    return { from: pos - word.length, options };
  };

  return [
    // Before the keys of the completions, which have the same precedence.
    Prec.highest(
      createKeymap([
        { key: "Enter", run: closeMessage },
        { key: "ArrowUp", run: closeMessage },
        { key: "ArrowDown", run: closeMessage },
      ]),
    ),
    autocompletion({
      override: [completeNoteLink(t), complete].map(
        (source) => (context) =>
          isInCode(context) || isTypedElsewhere(context)
            ? null
            : source(context),
      ),
      activateOnTyping: true,
      activateOnCompletion: ({ type }) => type === FOLDER_COMPLETION,
      filterStrict: true,
      icons: false,
      // Before the label.
      addToOptions: [{ render: createOptionIcon, position: 20 }],
      tooltipClass: () => "shadow-md",
      optionClass: ({ type }) =>
        type === MESSAGE_COMPLETION ? "cm-completion-message" : "",
    }),
  ];
}
