import { createElement } from "react";
import { createRoot } from "react-dom/client";
import { syntaxTree } from "@codemirror/language";
import {
  type Command,
  Decoration,
  type DecorationSet,
  type EditorState,
  type EditorView,
  type Extension,
  keymap,
  MatchDecorator,
  ViewPlugin,
  type ViewUpdate,
  WidgetType,
} from "@uiw/react-codemirror";
import { ArrowRightIcon, ArrowUpRightIcon } from "lucide-react";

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
export const PLAIN_LINK_TEXT = Decoration.mark({ class: LINK_CLASS });

export function createLinkDecoration(address: string) {
  if (!OPENABLE_ADDRESS.test(address)) return PLAIN_LINK_TEXT;
  return Decoration.mark({
    tagName: "a",
    class: LINK_CLASS,
    // Not draggable: a drag that starts on a link selects text.
    attributes: { href: address, draggable: "false" },
  });
}

// The path of an address that is in the app, also of a copied link, which has the host too.
const getAppPath = (address: string) => {
  const { origin } = window.location;
  if (address.startsWith("/")) return address;
  return address.startsWith(`${origin}/`) ? address.slice(origin.length) : null;
};

class LinkIconWidget extends WidgetType {
  readonly isExternal: boolean;

  constructor(isExternal: boolean) {
    super();
    this.isExternal = isExternal;
  }

  eq(other: LinkIconWidget) {
    return this.isExternal === other.isExternal;
  }

  toDOM() {
    const icon = document.createElement("span");
    icon.className = "cm-link-icon";
    const svg = document.createElement("span");
    // Never unmounted, as the icons in the links to notes.
    createRoot(svg).render(
      createElement(this.isExternal ? ArrowUpRightIcon : ArrowRightIcon),
    );
    // A word joiner, so the icon is never alone on the next line.
    icon.append("\u{2060}", svg);
    return icon;
  }
}

const createIconDecoration = (isExternal: boolean) =>
  Decoration.widget({ widget: new LinkIconWidget(isExternal), side: 1 });

const LINK_ICONS = {
  external: createIconDecoration(true),
  internal: createIconDecoration(false),
} as const;

// What is after a link that can be opened: whether it goes to a page of the app or leaves it.
export function createLinkIcon(address: string) {
  if (!OPENABLE_ADDRESS.test(address)) return null;
  return getAppPath(address) ? LINK_ICONS.internal : LINK_ICONS.external;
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

type LinkSearch = { state: EditorState; pos: number; side: Side };

// The link on this side of a position, whatever its address is.
export const findLink = ({ state, pos, side }: LinkSearch) =>
  findMarkdownLink(state, pos, side) ?? findBareLink(state, pos, side);

// The same, only if it can be opened: its address is safe, and is not of a deleted note.
function findOpenableLink(search: LinkSearch) {
  const { state } = search;
  const link = findLink(search);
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
  const path = getAppPath(address);
  if (path && noteLinks && !isNewTab) {
    noteLinks.openPath(path);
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
    findOpenableLink({ state, pos, side: 1 }) ??
    findOpenableLink({ state, pos, side: -1 });
  if (!link) return false;
  openLink({ state, address: link.address });
  return true;
};

const findLinkAtTarget = (view: EditorView, target: EventTarget | null) => {
  const element =
    target instanceof Element && target.closest(`a.${LINK_CLASS}`);
  if (!element) return null;
  const pos = view.posAtDOM(element);
  return { link: findOpenableLink({ state: view.state, pos, side: 1 }) };
};

const linkClicks = ViewPlugin.fromClass(
  class {
    // Whether the mouse was pressed on a link with a part of it selected, as its edit button leaves it. That click puts the cursor
    // there. Known only before the press, which changes the selection.
    isEditing = false;
  },
  {
    eventObservers: {
      mousedown({ target }, view) {
        const link = findLinkAtTarget(view, target)?.link;
        const { from, to, empty } = view.state.selection.main;
        this.isEditing = Boolean(
          link && !empty && link.from <= from && to <= link.to,
        );
      },
    },
    eventHandlers: {
      // The browser does not follow a link in a text that can be edited.
      click(event, view) {
        const found = findLinkAtTarget(view, event.target);
        if (!found) return false;
        event.preventDefault();
        const { state } = view;
        // The end of a drag that selected text.
        if (this.isEditing || !state.selection.main.empty) return true;
        if (found.link)
          openLink({
            state,
            address: found.link.address,
            isNewTab: event.metaKey || event.ctrlKey,
          });
        return true;
      },
    },
  },
);

const bareLinkDecorator = new MatchDecorator({
  regexp: BARE_LINK,
  decorate: (add, from, to, [address], { state }) => {
    add(from, to, createLinkDecoration(address));
    // The text of a markdown link has an icon of its own, and inline code stays as it is written.
    if (/^(?:\]\(|`)/.test(state.sliceDoc(to, to + 2))) return;
    const icon = createLinkIcon(address);
    if (icon) add(to, to, icon);
  },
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
