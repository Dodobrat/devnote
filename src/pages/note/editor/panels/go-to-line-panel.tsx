import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  type Command,
  type EditorState,
  EditorView,
  type Extension,
  Prec,
  showPanel,
  StateEffect,
  StateField,
} from "@uiw/react-codemirror";
import { XIcon } from "lucide-react";

import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupText,
} from "~/components/ui/input-group";
import { EDITOR_KEYS } from "~/constants/keyboard";
import { isKey } from "~/lib/keyboard";

import { createKeymap } from "../create-keymap";
import { createEditorPanel, EditorPanel, PanelButton } from "./editor-panel";

const setGoToLineOpen = StateEffect.define<boolean>();

const createGoToLinePanel = createEditorPanel({
  Content: GoToLinePanel,
  isUpdated: ({ docChanged }) => docChanged,
});

const goToLineOpen = StateField.define<boolean>({
  create: () => false,
  update: (isOpen, { effects }) =>
    effects.reduce(
      (current, effect) =>
        effect.is(setGoToLineOpen) ? effect.value : current,
      isOpen,
    ),
  provide: (field) =>
    showPanel.from(field, (isOpen) => (isOpen ? createGoToLinePanel : null)),
});

const openGoToLine: Command = (view) => {
  if (view.state.field(goToLineOpen))
    view.dom.querySelector<HTMLElement>("[data-go-to-line]")?.focus();
  else view.dispatch({ effects: setGoToLineOpen.of(true) });
  return true;
};

// Instead of the one of CodeMirror on the same keys, which can only be below the text and has no part to replace.
export const goToLinePanel: Extension = [
  goToLineOpen,
  Prec.high(
    createKeymap([
      { key: EDITOR_KEYS.goToLine, run: openGoToLine, preventDefault: true },
    ]),
  ),
];

const LINE_ADDRESS = /^([+-]?\d+)(%)?(?::(\d+))?$/;

// The position of what CodeMirror's own panel takes too: a line (`42`), lines from the cursor (`+5`, `-5`) or a part of the
// text (`50%`), and after each a column (`42:10`). A line past the end is the last one.
const findLinePosition = (state: EditorState, address: string) => {
  const match = LINE_ADDRESS.exec(address.trim());
  if (!match) return undefined;
  const [, amount = "", percent, column] = match;
  const { doc, selection } = state;

  const lines = percent
    ? Math.round((doc.lines * Number(amount)) / 100)
    : Number(amount);
  const isRelative = /^[+-]/.test(amount);
  const start = isRelative ? doc.lineAt(selection.main.head).number : 0;
  const line = doc.line(Math.min(Math.max(start + lines, 1), doc.lines));
  const offset = Math.max(Number(column ?? 1) - 1, 0);
  return line.from + Math.min(offset, line.length);
};

function GoToLinePanel({ view }: { view: EditorView }) {
  "use no memo"; // The compiler would keep the first result: `view` is one mutable object.

  const { t } = useTranslation();
  const [address, setAddress] = useState(() => {
    const { doc, selection } = view.state;
    return String(doc.lineAt(selection.main.head).number);
  });
  const [isInvalid, setIsInvalid] = useState(false);

  const close = () => {
    view.dispatch({ effects: setGoToLineOpen.of(false) });
    view.focus();
  };

  const goToLine = () => {
    const position = findLinePosition(view.state, address);
    if (position === undefined) {
      setIsInvalid(true);
      return;
    }
    view.dispatch({
      selection: { anchor: position },
      effects: EditorView.scrollIntoView(position, { y: "center" }),
    });
    close();
  };

  return (
    <EditorPanel
      className="flex items-center gap-1"
      onKeyDown={(event) => {
        if (!isKey(event, "Escape")) return;
        event.preventDefault();
        close();
      }}
    >
      <InputGroup className="h-8">
        <InputGroupAddon>
          <InputGroupText>{t("editorGoToLine")}</InputGroupText>
        </InputGroupAddon>
        <InputGroupInput
          data-go-to-line
          autoFocus
          autoComplete="off"
          aria-label={t("editorGoToLine")}
          aria-invalid={isInvalid}
          value={address}
          onFocus={(event) => event.target.select()}
          onChange={(event) => {
            setAddress(event.target.value);
            setIsInvalid(false);
          }}
          onKeyDown={(event) => {
            if (!isKey(event, "Enter")) return;
            event.preventDefault();
            goToLine();
          }}
        />
        <InputGroupAddon align="inline-end">
          <InputGroupText role="status">
            {isInvalid
              ? t("editorGoToLineInvalid")
              : t("editorGoToLineCount", { total: view.state.doc.lines })}
          </InputGroupText>
          <InputGroupButton onClick={goToLine}>
            {t("editorGoToLineSubmit")}
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
      <PanelButton label={t("editorGoToLineClose")} onClick={close}>
        <XIcon />
      </PanelButton>
    </EditorPanel>
  );
}
