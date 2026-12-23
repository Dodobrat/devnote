import { markdown, markdownLanguage } from "@codemirror/lang-markdown";
import { languages } from "@codemirror/language-data";
import { EditorView, type Extension } from "@uiw/react-codemirror";

import { taskParser } from "./tasks";

export const markdownLanguageSupport: Extension = [
  EditorView.lineWrapping,
  markdown({
    base: markdownLanguage,
    codeLanguages: languages,
    extensions: taskParser,
  }),
];
