import { markdown, markdownLanguage } from "@codemirror/lang-markdown";
import { languages } from "@codemirror/language-data";
import { EditorView, type Extension } from "@uiw/react-codemirror";

import { footnoteParser } from "../footnotes/footnote-syntax";
import { highlightParser } from "./highlight";
import { taskParser } from "./tasks";

const extensions = [taskParser, highlightParser, footnoteParser];

export const markdownLanguageSupport: Extension = [
  EditorView.lineWrapping,
  markdown({ base: markdownLanguage, codeLanguages: languages, extensions }),
];

// For a text that is part of a line: a `#` at its start is no heading.
export const inlineMarkdownSupport: Extension = [
  EditorView.lineWrapping,
  markdown({
    base: markdownLanguage,
    // Its keys go on with a list.
    addKeymap: false,
    extensions: [
      ...extensions,
      {
        remove: [
          "ATXHeading",
          "SetextHeading",
          "HorizontalRule",
          "Blockquote",
          "BulletList",
          "OrderedList",
          "TaskList",
          "FencedCode",
          "IndentedCode",
          "HTMLBlock",
          "LinkReference",
          "Table",
        ],
      },
    ],
  }),
];
