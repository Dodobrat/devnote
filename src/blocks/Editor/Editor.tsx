import { useEffect } from "react";
import { type EditorView } from "codemirror";

import { Page } from "~/components/Page";

import { CodeMirrorEditor } from "./components/CodeMirrorEditor";
import { CodeMirrorInstanceProvider, useCodeMirrorInstance } from "./context";

type EditorProps = React.PropsWithChildren<{
  title?: string;
  saveNote: (editor: EditorView | undefined) => void;
}>;

export function Editor({ children, title, saveNote }: EditorProps) {
  return (
    <CodeMirrorInstanceProvider>
      <Page.EditorHeader title={title}>
        <div className="flex items-center">{children}</div>
      </Page.EditorHeader>

      <div className="contents md:block md:h-[calc(100svh_-_var(--spacing)*16)]">
        <CodeMirrorEditor saveNote={saveNote} />
      </div>
      <EditorFocusManager />
    </CodeMirrorInstanceProvider>
  );
}

function EditorFocusManager() {
  const { codeMirrorInstance } = useCodeMirrorInstance();

  useEffect(() => {
    if (!codeMirrorInstance) return;
    codeMirrorInstance.focus();
  }, [codeMirrorInstance]);

  return null;
}
