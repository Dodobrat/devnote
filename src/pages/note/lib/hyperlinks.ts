import { syntaxTree } from "@codemirror/language";
import {
  type Command,
  Decoration,
  type DecorationSet,
  type EditorState,
  EditorView,
  type Extension,
  keymap,
  MatchDecorator,
  ViewPlugin,
  type ViewUpdate,
} from "@uiw/react-codemirror";

import { getNoteId } from "~/lib/notes/note-links";

import { noteLinksFacet } from "./note-links";

type SyntaxNode = ReturnType<ReturnType<typeof syntaxTree>["resolve"]>;

// Web addresses, and paths of the app itself. Not the address of a markdown link, which `markdownPreview` hides, and not the
// punctuation after an address: it belongs to the sentence.
const BARE_LINK =
  /(?<!\]\()(?:https?:\/\/[^\s<>\]]*[^\s<>\].,;!?)'"*~`]|\/(?:note\/(?:new|[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})|app\/(?:changelog|settings)))/gi;

// Addresses that are safe to open: a text can come from an imported file.
const OPENABLE_ADDRESS = /^(?:https?:\/\/|mailto:|\/(?:note|app)\/)/i;

const LINK_CLASS = "cm-link-text";
const PLAIN_LINK_TEXT = Decoration.mark({ class: LINK_CLASS });

export function createLinkDecoration(address: string) {
  if (!OPENABLE_ADDRESS.test(address)) return PLAIN_LINK_TEXT;
  return Decoration.mark({
    tagName: "a",
    class: LINK_CLASS,
    // Not draggable: a drag that starts on a link selects text.
    attributes: { href: address, draggable: "false" },
  });
}

// The parts of a markdown link. `null` for one without an address.
export function getLinkParts(link: SyntaxNode) {
  const [open, close] = link.getChildren("LinkMark");
  // The last one: the text of a link can be an address too.
  const url = link.getChildren("URL").at(-1);
  return open && close && url && close.to <= url.from
    ? { open, close, url }
    : null;
}

type Side = 1 | -1;
type FoundLink = { from: number; to: number; address: string };

const findMarkdownLink = (
  state: EditorState,
  pos: number,
  side: Side,
): FoundLink | null => {
  let node: SyntaxNode | null = syntaxTree(state).resolveInner(pos, side);
  while (node && !node.type.is("Link")) node = node.parent;
  const url = node && getLinkParts(node)?.url;
  if (!node || !url) return null;
  return {
    from: node.from,
    to: node.to,
    address: state.sliceDoc(url.from, url.to),
  };
};

const findBareLink = (
  state: EditorState,
  pos: number,
  side: Side,
): FoundLink | null => {
  const line = state.doc.lineAt(pos);
  for (const { 0: address, index } of line.text.matchAll(BARE_LINK)) {
    const from = line.from + index;
    const to = from + address.length;
    if (side === 1 ? from <= pos && pos < to : from < pos && pos <= to)
      return { from, to, address };
  }
  return null;
};

// The link on this side of a position, if it can be opened: its address is safe, and is not of a deleted note.
export function findLink({
  state,
  pos,
  side,
}: {
  state: EditorState;
  pos: number;
  side: Side;
}) {
  const link =
    findMarkdownLink(state, pos, side) ?? findBareLink(state, pos, side);
  if (!link || !OPENABLE_ADDRESS.test(link.address)) return null;
  const noteId = getNoteId(link.address);
  const notes = state.facet(noteLinksFacet)?.notes;
  const isDeleted = noteId && notes && !notes.some(({ id }) => id === noteId);
  return isDeleted ? null : link;
}

// What is in the app opens in its place, everything else in a new tab.
const openLink = ({
  state,
  address,
  isNewTab = false,
}: {
  state: EditorState;
  address: string;
  isNewTab?: boolean;
}) => {
  const noteLinks = state.facet(noteLinksFacet);
  if (address.startsWith("/") && noteLinks && !isNewTab) {
    noteLinks.openPath(address);
    return;
  }
  const link = document.createElement("a");
  link.href = address;
  link.target = "_blank";
  link.rel = "noreferrer";
  link.click();
};

const openLinkAtCursor: Command = ({ state }) => {
  const pos = state.selection.main.head;
  const link =
    findLink({ state, pos, side: 1 }) ?? findLink({ state, pos, side: -1 });
  if (!link) return false;
  openLink({ state, address: link.address });
  return true;
};

const linkClicks = EditorView.domEventHandlers({
  // The browser does not follow a link in a text that can be edited.
  click: (event, view) => {
    const { target } = event;
    const element =
      target instanceof Element && target.closest(`a.${LINK_CLASS}`);
    if (!element) return false;
    event.preventDefault();
    const { state } = view;
    // The end of a drag that selected text.
    if (!state.selection.main.empty) return true;
    const link = findLink({ state, pos: view.posAtDOM(element), side: 1 });
    if (link)
      openLink({
        state,
        address: link.address,
        isNewTab: event.metaKey || event.ctrlKey,
      });
    return true;
  },
});

const bareLinkDecorator = new MatchDecorator({
  regexp: BARE_LINK,
  decoration: ([address]) => createLinkDecoration(address),
});

const bareLinks = ViewPlugin.fromClass(
  class {
    decorations: DecorationSet;

    constructor(view: EditorView) {
      this.decorations = bareLinkDecorator.createDeco(view);
    }

    update(update: ViewUpdate) {
      this.decorations = bareLinkDecorator.updateDeco(update, this.decorations);
    }
  },
  { decorations: ({ decorations }) => decorations },
);

export const hyperlinks: Extension = [
  bareLinks,
  linkClicks,
  keymap.of([{ key: "Alt-Enter", run: openLinkAtCursor }]),
];
