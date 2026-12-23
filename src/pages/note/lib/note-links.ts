import { createElement } from "react";
import { createRoot } from "react-dom/client";
import type {
  CompletionContext,
  CompletionResult,
} from "@codemirror/autocomplete";
import {
  type Command,
  Decoration,
  type DecorationSet,
  EditorView,
  type Extension,
  Facet,
  keymap,
  MatchDecorator,
  ViewPlugin,
  type ViewUpdate,
  WidgetType,
} from "@uiw/react-codemirror";
import {
  FolderIcon,
  type LucideIcon,
  PinIcon,
  StickyNoteIcon,
} from "lucide-react";

import { ItemIcon } from "~/components/notes/item-icon";
import {
  createNoteLink,
  type LinkContext,
  type LinkPart,
  listLinkOptions,
  listLinkParts,
  NOTE_LINK,
  unescapeLinkTitle,
} from "~/lib/notes/note-links";
import type { Note } from "~/schemas/notes/notes";

type NoteLinks = LinkContext & { openNote: (id: Note["id"]) => void };

// The notes there are, for the links in the text. `null` until they are read.
export const noteLinksFacet = Facet.define<NoteLinks, NoteLinks | null>({
  combine: ([noteLinks]) => noteLinks ?? null,
});

type LinkedItem = NonNullable<LinkPart["item"]>;

const DEFAULT_ICONS = {
  note: StickyNoteIcon,
  folder: FolderIcon,
  pinnedFolder: PinIcon,
} as const satisfies Record<LinkedItem["type"], LucideIcon>;

const createLinkedItem = (name: string, item: LinkedItem) => {
  const element = document.createElement("span");
  element.className = "cm-note-link-item";
  const icon = document.createElement("span");
  icon.className = "cm-note-link-icon";
  // Never unmounted: an icon has no effects to clean up, so its root goes away with the element.
  createRoot(icon).render(
    createElement(ItemIcon, { item, DefaultIcon: DEFAULT_ICONS[item.type] }),
  );
  element.append(icon, name);
  return element;
};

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
      view.state.facet(noteLinksFacet)?.openNote(this.id);
    };
    return link;
  }
}

const linkDecorator = new MatchDecorator({
  regexp: NOTE_LINK,
  decoration: ([, title, id], view) => {
    const context = view.state.facet(noteLinksFacet);
    const target = context?.notes.find((note) => note.id === id);
    return Decoration.replace({
      widget: new NoteLinkWidget({
        id,
        path:
          context && target
            ? listLinkParts({ context, target })
            : [{ name: unescapeLinkTitle(title) }],
        isDeleted: context !== null && !target,
      }),
    });
  },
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

const openLinkAtCursor: Command = ({ state }) => {
  const { head } = state.selection.main;
  const line = state.doc.lineAt(head);
  const link = [...line.text.matchAll(NOTE_LINK)].find(
    ({ 0: text, index }) =>
      line.from + index <= head && head <= line.from + index + text.length,
  );
  const noteLinks = state.facet(noteLinksFacet);
  const target = noteLinks?.notes.find(({ id }) => id === link?.[2]);
  if (!noteLinks || !target) return false;
  noteLinks.openNote(target.id);
  return true;
};

export const noteLinks: Extension = [
  linkDecorations,
  keymap.of([{ key: "Alt-Enter", run: openLinkAtCursor }]),
];

// The `@` starts a word, so not the one of an email address. Titles have spaces, so the path runs to the cursor.
const TYPED_LINK = /(?<![^\s(])@((?!\s)[^@]*)$/;

export const FOLDER_COMPLETION = "folder";

export function completeNoteLink({
  state,
  pos,
}: CompletionContext): CompletionResult | null {
  const context = state.facet(noteLinksFacet);
  const line = state.doc.lineAt(pos);
  const typed = TYPED_LINK.exec(line.text.slice(0, pos - line.from))?.[1];
  if (!context || typed === undefined) return null;

  const options = listLinkOptions({ context, typed }).map(({ path, note }) => ({
    label: `@${path}`,
    // A picked folder is only typed out, and what is in it is offered next.
    ...(note ? { apply: createNoteLink(note) } : { type: FOLDER_COMPLETION }),
  }));
  if (options.length === 0) return null;
  return { from: pos - typed.length - 1, options, filter: false };
}
