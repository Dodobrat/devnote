import {
  type Command,
  type DecorationSet,
  type EditorState,
  type EditorView,
  type Extension,
  MatchDecorator,
  ViewPlugin,
  type ViewUpdate,
} from "@uiw/react-codemirror";

import { EDITOR_KEYS } from "~/constants/keyboard";
import { getNoteId } from "~/lib/notes/note-links";

import { createKeymap } from "../create-keymap";
import {
  BARE_LINK,
  findLink,
  getAppPath,
  type LinkSearch,
  OPENABLE_ADDRESS,
} from "./find-link";
import {
  createLinkDecoration,
  createLinkIcon,
  LINK_CLASS,
} from "./link-decorations";
import { noteLinksFacet } from "./note-links";

// The link on this side of a position, only if it can be opened: its address is safe, and is not of a deleted note.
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
  createKeymap([{ key: EDITOR_KEYS.openAtCursor, run: openLinkAtCursor }]),
];
