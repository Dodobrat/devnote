import { LanguageDescription } from "@codemirror/language";
import { languages } from "@codemirror/language-data";
import { Text } from "@uiw/react-codemirror";
import { t } from "i18next";

import type { SyntaxNode } from "../syntax-tree";
import codeWorker from "./code-worker.js?raw";

// The lines are counted from the first one of the code, which is 0.
export type CodeOutput = {
  line: number;
  kind: "result" | "log" | "error";
  text: string;
};

type WorkerMessage = { type: "output"; output: CodeOutput } | { type: "done" };

const RUN_LIMIT_MS = 10_000;

const STATEMENT = /(?:Statement|Declaration|Block)$/;
const EXPRESSION_STATEMENT = "ExpressionStatement";
const VARIABLE_NAME = "VariableName";
const CONSOLE = "console";

// Without `allow-same-origin` the frame has an origin of its own, and so has a worker started in it: the code cannot get to the
// notes in the database. It is in a worker for an endless loop not to block the app: a frame can share its thread.
const SANDBOX = "allow-scripts";
const SANDBOX_HTML = `<script>
  onmessage = ({ data, ports }) => {
    const source = new Blob([data.worker], { type: "text/javascript" });
    new Worker(URL.createObjectURL(source)).postMessage(data, ports);
  };
</script>`;

// Writes in the code what tells the worker which line it is at: every statement says where it starts, an expression gives its value, and
// `console` becomes the one of its line.
async function markLines(code: string) {
  const javascript = await LanguageDescription.matchLanguageName(
    languages,
    "javascript",
  )?.load();
  const text = Text.of(code.split("\n"));
  const lineAt = (pos: number) => text.lineAt(pos).number - 1;
  const lastLine = text.lines - 1;
  if (!javascript) return { script: code, errorLine: lastLine };

  const tree = javascript.language.parser.parse(code);
  const inserts: { at: number; remove?: number; insert: string }[] = [];
  let invalidAt: number | undefined;

  const markStatement = ({ name, from, firstChild }: SyntaxNode) => {
    if (!STATEMENT.test(name)) return;
    inserts.push({ at: from, insert: `__at(${lineAt(from)});` });
    if (name !== EXPRESSION_STATEMENT || !firstChild) return;
    const { to } = firstChild;
    inserts.push(
      { at: from, insert: `__result(${lineAt(to)},(` },
      { at: to, insert: "))" },
    );
  };

  tree.iterate({
    enter: ({ type, name, from, to, node }) => {
      if (type.isError) invalidAt ??= from;
      if (node.parent && !node.parent.parent) markStatement(node);
      if (name !== VARIABLE_NAME || code.slice(from, to) !== CONSOLE) return;
      // At the end of the call, where its value would be too.
      const call = node.parent?.parent;
      const end = call?.type.is("CallExpression") ? call.to : to;
      inserts.push({
        at: from,
        remove: to - from,
        insert: `__console(${lineAt(end)})`,
      });
    },
  });
  // As it is written, for the browser to say what is wrong with it.
  if (invalidAt !== undefined)
    return { script: code, errorLine: lineAt(invalidAt) };

  let script = "";
  let copiedTo = 0;
  for (const { at, remove = 0, insert } of inserts.sort(
    (one, other) => one.at - other.at,
  )) {
    script += code.slice(copiedTo, at) + insert;
    copiedTo = at + remove;
  }
  return { script: script + code.slice(copiedTo), errorLine: lastLine };
}

// Runs JavaScript away from the app. What it returns stops the code, and after that nothing is reported. Code that is done can still
// have timers, so it is only stopped when its time is over.
export function runCode({
  code,
  onOutput,
  onDone,
}: {
  code: string;
  onOutput: (output: CodeOutput) => void;
  onDone: () => void;
}) {
  const { port1: port, port2: workerPort } = new MessageChannel();
  const frame = document.createElement("iframe");
  const lastLine = code.split("\n").length - 1;
  let isDone = false;
  let isStopped = false;

  const stop = () => {
    isStopped = true;
    clearTimeout(timeout);
    port.close();
    // Ends its worker too.
    frame.remove();
  };
  const finish = () => {
    isDone = true;
    onDone();
  };
  const fail = (text: string) => {
    if (isStopped) return;
    stop();
    onOutput({ line: lastLine, kind: "error", text });
    finish();
  };
  const timeout = setTimeout(() => {
    if (isDone) stop();
    else fail(t("codeRunTimeout", { seconds: RUN_LIMIT_MS / 1000 }));
  }, RUN_LIMIT_MS);

  // Only the worker has the other end, and the code in it cannot reach that.
  port.onmessage = ({ data }: MessageEvent<WorkerMessage>) => {
    if (data.type === "output") onOutput(data.output);
    else finish();
  };

  const loaded = new Promise((resolve) => {
    frame.onload = resolve;
  });
  frame.setAttribute("sandbox", SANDBOX);
  frame.hidden = true;
  frame.srcdoc = SANDBOX_HTML;
  document.body.append(frame);

  Promise.all([markLines(code), loaded])
    .then(([marked]) =>
      // The origin of a sandbox has no name to send to.
      frame.contentWindow?.postMessage({ ...marked, worker: codeWorker }, "*", [
        workerPort,
      ]),
    )
    .catch((error: unknown) => fail(String(error)));

  return stop;
}
