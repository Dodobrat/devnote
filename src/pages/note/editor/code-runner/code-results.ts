import {
  type Command,
  Decoration,
  EditorView,
  type Extension,
  Prec,
  type Range,
  StateEffect,
  StateField,
  ViewPlugin,
  type ViewUpdate,
  WidgetType,
} from "@uiw/react-codemirror";
import { t } from "i18next";

import { EDITOR_KEYS } from "~/constants/keyboard";
import { uuid } from "~/lib/utils";

import { createKeymap } from "../create-keymap";
import {
  findBlockAt,
  getBlockCode,
  getCodeTag,
  isBlockClosed,
} from "../formatting/code-blocks";
import type { TextRange } from "../syntax-tree";
import { type CodeOutput, runCode } from "./run-code";

const RUNNABLE_TAGS: readonly string[] = ["js", "javascript", "mjs"];

export const isRunnable = (tag: string) =>
  RUNNABLE_TAGS.includes(tag.toLowerCase());

type ShownOutput = Omit<CodeOutput, "kind"> & {
  kind: CodeOutput["kind"] | "status";
};

type CodeRun = {
  id: string;
  block: TextRange;
  lastLine: number;
  outputs: readonly CodeOutput[];
  isDone: boolean;
};

const startRun = StateEffect.define<CodeRun>();
const updateRun =
  StateEffect.define<Pick<CodeRun, "id" | "outputs" | "isDone">>();

// The results are only on the screen, never in the text of the note. They are gone when their block is changed.
const codeRunsField = StateField.define<readonly CodeRun[]>({
  create: () => [],
  update(current, { changes, docChanged, effects, newDoc }) {
    let runs = current;
    if (docChanged && runs.length > 0)
      runs = runs
        // Without its end: what is added below a block does not change it.
        .filter(({ block }) => !changes.touchesRange(block.from, block.to - 1))
        .map((run) => ({
          ...run,
          block: {
            from: changes.mapPos(run.block.from, 1),
            to: changes.mapPos(run.block.to, -1),
          },
        }))
        .filter(({ block }) => newDoc.lineAt(block.to).to === block.to);
    for (const effect of effects) {
      if (effect.is(startRun)) {
        const { value } = effect;
        runs = [
          ...runs.filter(({ block }) => block.from !== value.block.from),
          value,
        ];
      }
      if (effect.is(updateRun)) {
        const { value } = effect;
        runs = runs.map((run) =>
          run.id === value.id ? { ...run, ...value } : run,
        );
      }
    }
    return runs;
  },
  provide: (field) =>
    EditorView.decorations.compute([field], (state) => {
      const decorations: Range<Decoration>[] = [];
      for (const run of state.field(field)) {
        const firstLine = state.doc.lineAt(run.block.from).number + 1;
        const outputsByLine = new Map<number, ShownOutput[]>();
        for (const output of listShownOutputs(run))
          outputsByLine.set(output.line, [
            ...(outputsByLine.get(output.line) ?? []),
            output,
          ]);
        for (const [line, outputs] of outputsByLine)
          decorations.push(
            Decoration.widget({
              widget: new CodeOutputWidget(outputs),
              side: 1,
            }).range(state.doc.line(firstLine + line).to),
          );
      }
      return Decoration.set(decorations, true);
    }),
});

const listShownOutputs = ({
  outputs,
  isDone,
  lastLine,
}: CodeRun): readonly ShownOutput[] => {
  if (!isDone)
    return [
      ...outputs,
      { line: lastLine, kind: "status", text: t("codeRunning") },
    ];
  return outputs.length > 0
    ? outputs
    : [{ line: lastLine, kind: "result", text: t("codeRunEmpty") }];
};

class CodeOutputWidget extends WidgetType {
  readonly outputs: readonly ShownOutput[];

  constructor(outputs: readonly ShownOutput[]) {
    super();
    this.outputs = outputs;
  }

  eq(other: CodeOutputWidget) {
    return JSON.stringify(this.outputs) === JSON.stringify(other.outputs);
  }

  createRows() {
    return this.outputs.map(({ kind, text }) => {
      const row = document.createElement("span");
      row.dataset.kind = kind;
      row.textContent = text;
      return row;
    });
  }

  toDOM() {
    const dom = document.createElement("span");
    dom.className = "cm-code-output";
    const output = document.createElement("span");
    const line = document.createElement("span");
    const popover = document.createElement("div");
    popover.popover = "auto";
    // It scrolls, also with the keys.
    popover.tabIndex = 0;
    popover.role = "group";
    popover.ariaLabel = t("codeOutput");
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = "⋯";
    button.ariaLabel = t("codeOutputShow");
    button.title = t("codeOutputShow");
    button.popoverTargetElement = popover;
    // The text keeps the focus and its selection.
    button.onmousedown = (event) => event.preventDefault();
    output.append(line, button, popover);
    dom.append(output);
    this.updateDOM(dom);
    return dom;
  }

  // Not drawn again, as that would close its popover each time the code logs something.
  updateDOM(dom: HTMLElement) {
    const [line, , popover] = dom.firstElementChild?.children ?? [];
    if (!line || !popover) return false;
    // The spaces are for screen readers, which would read the rows as one word.
    line.replaceChildren(...this.createRows().flatMap((row) => [row, " "]));
    popover.replaceChildren(...this.createRows());
    // Observed again to be measured again: a line that is cut off keeps its size when its text changes.
    cutOffObserver.unobserve(line);
    cutOffObserver.observe(line);
    return true;
  }

  destroy(dom: HTMLElement) {
    const line = dom.firstElementChild?.firstElementChild;
    if (line) cutOffObserver.unobserve(line);
  }
}

// CSS cannot tell if a text is cut off.
const cutOffObserver = new ResizeObserver((entries) => {
  for (const { target } of entries)
    target.toggleAttribute(
      "data-cut-off",
      target.scrollWidth > target.clientWidth,
    );
});

const codeRunner = ViewPlugin.fromClass(
  class {
    view: EditorView;
    stops = new Map<string, () => void>();

    constructor(view: EditorView) {
      this.view = view;
    }

    start({ block, code }: { block: TextRange; code: string }) {
      const { view } = this;
      const id = uuid();
      const outputs: CodeOutput[] = [];
      let isDone = false;
      const createUpdate = () =>
        updateRun.of({ id, outputs: [...outputs], isDone });

      view.dispatch({
        effects: startRun.of({
          id,
          block: { from: block.from, to: block.to },
          lastLine: code.split("\n").length - 1,
          outputs: [],
          isDone,
        }),
      });
      this.stops.set(
        id,
        runCode({
          code,
          onOutput: (output) => {
            outputs.push(output);
            view.dispatch({ effects: createUpdate() });
          },
          onDone: () => {
            isDone = true;
            const texts = outputs.map(({ text }) => text);
            view.dispatch({
              effects: [
                createUpdate(),
                EditorView.announce.of(texts.join("\n") || t("codeRunEmpty")),
              ],
            });
          },
        }),
      );
    }

    // Stops the code of a block that was changed or started again.
    update({ state }: ViewUpdate) {
      const runs = state.field(codeRunsField);
      for (const [id, stop] of this.stops) {
        if (runs.some((run) => run.id === id)) continue;
        stop();
        this.stops.delete(id);
      }
    }

    destroy() {
      for (const stop of this.stops.values()) stop();
    }
  },
);

// Runs the block at a position, if its language can be run.
export function runCodeBlock(view: EditorView, pos: number) {
  const { state } = view;
  const block = findBlockAt(state, pos);
  if (!block || !isBlockClosed(block)) return false;
  if (!isRunnable(getCodeTag(state, block))) return false;
  const code = getBlockCode(state, pos);
  if (code?.trim()) view.plugin(codeRunner)?.start({ block, code });
  return true;
}

const runCodeAtCursor: Command = (view) =>
  runCodeBlock(view, view.state.selection.main.head);

export const codeResults: Extension = [
  codeRunsField,
  codeRunner,
  // Before the default one, which adds a line.
  Prec.high(createKeymap([{ key: EDITOR_KEYS.runCode, run: runCodeAtCursor }])),
];
