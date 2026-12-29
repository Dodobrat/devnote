import { createElement } from "react";
import { createRoot } from "react-dom/client";
import {
  closeCompletion,
  type Completion,
  type CompletionContext,
  type CompletionResult,
} from "@codemirror/autocomplete";
import {
  Decoration,
  type DecorationSet,
  type EditorState,
  EditorView,
  type Extension,
  Facet,
  MatchDecorator,
  ViewPlugin,
  type ViewUpdate,
  WidgetType,
} from "@uiw/react-codemirror";
import type { TFunction } from "i18next";
import {
  FolderIcon,
  LayoutTemplateIcon,
  type LucideIcon,
  PinIcon,
  StickyNoteIcon,
} from "lucide-react";

import { ItemIcon } from "~/components/notes/item-icon";
import {
  type LinkContext,
  type LinkedItem,
  type LinkPart,
  listLinkOptions,
  listLinkParts,
} from "~/lib/notes/note-link-paths";
import {
  createNoteLink,
  getDraggedNoteId,
  getDroppedLink,
  NOTE_LINK,
  setDraggedLink,
  unescapeLinkTitle,
} from "~/lib/notes/note-links";
import { isApple, uuid } from "~/lib/utils";
import type { Note } from "~/schemas/notes/notes";

import { DROP_PREVIEW_CLASS, dropZoneField, showDropZone } from "../drop-zone";

type NoteLinks = LinkContext & {
  // Opens a path of the app.
  openPath: (path: string) => void;
  // `null` when the note is gone.
  loadNote: (id: Note["id"]) => Promise<Note | null>;
};

// The notes there are, for the links in the text. `null` until they are read.
export const noteLinksFacet = Facet.define<NoteLinks, NoteLinks | null>({
  combine: ([noteLinks]) => noteLinks ?? null,
});

const DEFAULT_ICONS = {
  note: StickyNoteIcon,
  folder: FolderIcon,
  pinned: PinIcon,
  templates: LayoutTemplateIcon,
} as const satisfies Record<LinkedItem["type"], LucideIcon>;

const createItemIcon = (item: LinkedItem) => {
  const icon = document.createElement("span");
  // Never unmounted: an icon has no effects to clean up, so its root goes away with the element.
  createRoot(icon).render(
    createElement(ItemIcon, { item, DefaultIcon: DEFAULT_ICONS[item.type] }),
  );
  return icon;
};

const createLinkedItem = (name: string, item: LinkedItem) => {
  const element = document.createElement("span");
  element.className = "cm-note-link-item";
  const icon = createItemIcon(item);
  icon.className = "cm-note-link-icon";
  element.append(icon, name);
  return element;
};

const DRAGGED_LINK_CLASS = "cm-note-link-dragged";
// Where a link that is moved comes from. With the page, as it can be dropped in another window.
const LINK_SOURCE_DRAG_TYPE = "application/x-devnote-link-source";
const PAGE_ID = uuid();

// The link that starts at a position, as it is written.
const getLinkText = ({ doc }: EditorState, pos: number) =>
  doc.sliceString(pos, doc.lineAt(pos).to).match(NOTE_LINK)?.[0] ?? "";

class NoteLinkWidget extends WidgetType {
  readonly id: Note["id"];
  readonly path: readonly LinkPart[];
  readonly isDeleted: boolean;

  constructor({
    id,
    path,
    isDeleted,
  }: Pick<NoteLinkWidget, "id" | "path" | "isDeleted">) {
    super();
    this.id = id;
    this.path = path;
    this.isDeleted = isDeleted;
  }

  eq(other: NoteLinkWidget) {
    return (
      this.id === other.id &&
      JSON.stringify(this.path) === JSON.stringify(other.path) &&
      this.isDeleted === other.isDeleted
    );
  }

  // CodeMirror puts the cursor that is after the link behind its first box, and each name of the path is a box.
  coordsAt(dom: HTMLElement, pos: number) {
    const rects = [...dom.getClientRects()];
    const rect = pos > 0 ? rects.at(-1) : rects[0];
    if (!rect) return null;
    const { top, bottom } = rect;
    const left = pos > 0 ? rect.right : rect.left;
    return { left, right: left, top, bottom };
  }

  toDOM(view: EditorView) {
    const content = this.path.flatMap(({ name, item }, index) => [
      index === 0 ? "@" : "/",
      item ? createLinkedItem(name, item) : name,
    ]);
    if (this.isDeleted) {
      const deletedLink = document.createElement("del");
      deletedLink.className = "cm-note-link-deleted";
      deletedLink.append(...content);
      return deletedLink;
    }
    const link = document.createElement("a");
    link.className = "cm-note-link";
    link.append(...content);
    link.href = `/note/${this.id}`;
    link.onclick = (event) => {
      // The browser opens these in a new tab or window.
      if (event.metaKey || event.ctrlKey || event.shiftKey) return;
      event.preventDefault();
      view.state.facet(noteLinksFacet)?.openPath(`/note/${this.id}`);
    };
    // By itself the browser drags the address. CodeMirror does not see what happens in a widget.
    link.ondragstart = ({ dataTransfer }) => {
      if (!dataTransfer) return;
      const pos = view.posAtDOM(link);
      setDraggedLink({
        data: dataTransfer,
        id: this.id,
        link: getLinkText(view.state, pos),
      });
      dataTransfer.setData(LINK_SOURCE_DRAG_TYPE, `${PAGE_ID}:${pos}`);
      // The text shows the link itself.
      const icon = link.querySelector(".cm-note-link-item:last-child > *");
      if (icon) dataTransfer.setDragImage(icon, 0, 0);
      link.classList.add(DRAGGED_LINK_CLASS);
    };
    link.ondragend = () => {
      link.classList.remove(DRAGGED_LINK_CLASS);
      showDropZone(view, null);
    };
    return link;
  }
}

const describeLink = ({
  id,
  title = "",
  state,
}: {
  id: Note["id"];
  // For when the note is gone.
  title?: string;
  state: EditorState;
}) => {
  const context = state.facet(noteLinksFacet);
  const target = context?.notes.find((note) => note.id === id);
  return {
    id,
    path:
      context && target
        ? listLinkParts({ context, target })
        : [{ name: unescapeLinkTitle(title) }],
    isDeleted: context !== null && !target,
  };
};

const linkDecorator = new MatchDecorator({
  regexp: NOTE_LINK,
  decoration: ([, title, id = ""], { state }) =>
    Decoration.replace({
      widget: new NoteLinkWidget(describeLink({ id, title, state })),
    }),
});

const linkDecorations = ViewPlugin.fromClass(
  class {
    decorations: DecorationSet;

    constructor(view: EditorView) {
      this.decorations = linkDecorator.createDeco(view);
    }

    update(update: ViewUpdate) {
      const areNotesChanged =
        update.startState.facet(noteLinksFacet) !==
        update.state.facet(noteLinksFacet);
      this.decorations = areNotesChanged
        ? linkDecorator.createDeco(update.view)
        : linkDecorator.updateDeco(update, this.decorations);
    }
  },
  {
    decorations: ({ decorations }) => decorations,
    // The cursor goes over a link, and deleting deletes all of it.
    provide: (plugin) =>
      EditorView.atomicRanges.of(
        (view) => view.plugin(plugin)?.decorations ?? Decoration.none,
      ),
  },
);

class LinkPreviewWidget extends NoteLinkWidget {
  toDOM(view: EditorView) {
    const link = super.toDOM(view);
    link.classList.add(DROP_PREVIEW_CLASS);
    return link;
  }
}

// The link that a drop of the dragged note adds, in its place.
const linkPreview = EditorView.decorations.compute(
  [dropZoneField, noteLinksFacet],
  (state) => {
    const zone = state.field(dropZoneField);
    if (!zone?.noteId) return Decoration.none;
    const widget = new LinkPreviewWidget(
      describeLink({ id: zone.noteId, state }),
    );
    return Decoration.set(
      Decoration.widget({ widget, side: 1 }).range(zone.pos),
    );
  },
);

// A note dragged from the sidebar, or a link that is moved.
const droppedNotes = EditorView.domEventHandlers({
  // Handling it is what accepts the drop.
  dragover: ({ dataTransfer }) => getDraggedNoteId(dataTransfer) !== null,
  drop: (event, view) => {
    const link = getDroppedLink(event.dataTransfer);
    if (!link) return false;
    const pos =
      view.state.field(dropZoneField)?.pos ??
      view.posAtCoords({ x: event.clientX, y: event.clientY }, false);
    const [pageId, start] =
      event.dataTransfer?.getData(LINK_SOURCE_DRAG_TYPE).split(":") ?? [];
    const from = Number(start);
    const to = from + link.length;
    const isMove =
      pageId === PAGE_ID &&
      // The text may have changed during the drag.
      view.state.sliceDoc(from, to) === link &&
      // The key that copies, as for any dragged text.
      !(isApple ? event.altKey : event.ctrlKey);
    const changes = view.state.changes([
      isMove ? { from, to } : [],
      { from: pos, insert: link },
    ]);
    view.focus();
    // The cursor goes after the link. CodeMirror's own drop selects it, and the next letter would replace it.
    view.dispatch({
      changes,
      selection: { anchor: changes.mapPos(pos, 1) },
      userEvent: isMove ? "move.drop" : "input.drop",
    });
    return true;
  },
});

export const noteLinks: Extension = [
  linkDecorations,
  dropZoneField,
  linkPreview,
  droppedNotes,
];

// The `@` starts a word, so not the one of an email address. Titles have spaces, so the path runs to the cursor.
const TYPED_LINK = /(?<![^\s(])@((?!\s)[^@]*)$/;

export const FOLDER_COMPLETION = "folder";
// Not something to pick: it says that the typed path leads to no note.
export const MESSAGE_COMPLETION = "message";

// What the options are of, for their icons.
const optionItems = new WeakMap<Completion, LinkedItem>();

export function createOptionIcon(option: Completion) {
  const item = optionItems.get(option);
  if (!item) return null;
  const icon = createItemIcon(item);
  icon.className = "cm-completion-item-icon";
  return icon;
}

export const completeNoteLink =
  (t: TFunction) =>
  ({ state, pos }: CompletionContext): CompletionResult | null => {
    const context = state.facet(noteLinksFacet);
    const line = state.doc.lineAt(pos);
    const typed = TYPED_LINK.exec(line.text.slice(0, pos - line.from))?.[1];
    if (!context || typed === undefined) return null;

    const from = pos - typed.length - 1;
    const { options: linkOptions, isPath } = listLinkOptions({
      context,
      typed,
    });
    if (linkOptions.length === 0) {
      if (!isPath) return null;
      const message: Completion = {
        label: t("completionNoNotes"),
        type: MESSAGE_COMPLETION,
        apply: closeCompletion,
      };
      return { from, options: [message], filter: false };
    }

    const options = linkOptions.map(({ path, item, note }) => {
      const option: Completion = {
        label: `@${path}`,
        // A picked folder is only typed out, and what is in it is offered next.
        ...(note
          ? { apply: createNoteLink(note) }
          : { type: FOLDER_COMPLETION }),
      };
      optionItems.set(option, item);
      return option;
    });
    return { from, options, filter: false };
  };
