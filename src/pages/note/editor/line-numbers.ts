import {
  Decoration,
  type DecorationSet,
  EditorView,
  type Extension,
  type Range,
  ViewPlugin,
  type ViewUpdate,
} from "@uiw/react-codemirror";

const createLineNumbers = ({ state: { doc }, visibleRanges }: EditorView) => {
  const decorations: Range<Decoration>[] = [];
  for (const { from, to } of visibleRanges) {
    const last = doc.lineAt(to).number;
    for (let number = doc.lineAt(from).number; number <= last; number++)
      decorations.push(
        Decoration.line({ attributes: { "data-line": String(number) } }).range(
          doc.line(number).from,
        ),
      );
  }
  return Decoration.set(decorations);
};

// Numbers that hang in the margin (`styles/code-editor.css`). CodeMirror's own are in a column that moves the text,
// and do not know of the room above the code in a block.
const numberDecorations = ViewPlugin.fromClass(
  class {
    decorations: DecorationSet;

    constructor(view: EditorView) {
      this.decorations = createLineNumbers(view);
    }

    update({ view, docChanged, viewportChanged }: ViewUpdate) {
      if (docChanged || viewportChanged)
        this.decorations = createLineNumbers(view);
    }
  },
  { decorations: ({ decorations }) => decorations },
);

export const lineNumbers: Extension = [
  numberDecorations,
  // Room for the numbers where the margin has too little.
  EditorView.contentAttributes.of({ class: "cm-numbered" }),
];
