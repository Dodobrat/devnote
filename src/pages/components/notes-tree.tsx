import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Accessibility } from "@dnd-kit/dom";
import {
  DragDropProvider,
  type DragMoveEvent,
  DragOverlay,
  PointerSensor,
  useDroppable,
} from "@dnd-kit/react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { cn } from "cn";
import { useAtomValue } from "jotai";

import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
} from "~/components/ui/sidebar";
import { toast } from "~/components/ui/toast";
import { ROOT_FOLDER_ID } from "~/constants/folders";
import { KEYS } from "~/constants/keyboard";
import { useMoveTreeItem } from "~/hooks/use-move-tree-item";
import { normalizeError } from "~/lib/normalize-error";
import {
  buildNoteTree,
  type Drop,
  getDrop,
  type TreeItem,
} from "~/lib/notes/note-tree";
import { foldersQueryOptions } from "~/queries/notes/folders";
import { notesQueryOptions } from "~/queries/notes/notes";
import { openFoldersAtom } from "~/store/atoms";

import {
  type Move,
  type NamedTreeItem,
  NotesTreeContext,
  useNotesTree,
} from "./notes-tree-context";
import { FolderContents } from "./tree-folder";

// The items of the tree, to tell them from the buttons beside them.
const TREE_ITEM_SELECTOR = "[data-tree-item]";
// While notes are picked, a click on a folder picks what is in it, and a button beside it opens it.
const FOLDER_TOGGLE_SELECTOR = "[data-folder-toggle]";

// Dragging is for the pointer only, with keys an item is moved from its menu or with Alt and the arrows. So without the
// plugin that tells screen readers to drag with the keyboard, and marks every note as disabled or pressed.
const SENSORS = [
  PointerSensor.configure({
    // Without this a link or a button could not be dragged, and with it their menus could.
    preventActivation: ({ target }) =>
      !(target instanceof Element && target.closest(TREE_ITEM_SELECTOR)),
  }),
];
const withoutAccessibility = <Plugin,>(plugins: Plugin[]) =>
  plugins.filter((plugin) => plugin !== Accessibility);

// The arrows walk through the tree: up and down go to the next item, left and right close and open a folder or step out of
// it and into it. Every item is also reached with Tab.
const walkTree = (event: React.KeyboardEvent<HTMLElement>) => {
  const { key, altKey, target, currentTarget } = event;
  if (altKey || !(target instanceof HTMLElement)) return;
  // React also sends the keys of an open menu here, which is not in the tree.
  if (!currentTarget.contains(target) || !target.matches(TREE_ITEM_SELECTOR))
    return;

  const items = [
    ...currentTarget.querySelectorAll<HTMLElement>(TREE_ITEM_SELECTOR),
  ];
  const index = items.indexOf(target);
  const isOpen = target.matches('[aria-expanded="true"]');
  const isClosed = target.matches('[aria-expanded="false"]');

  const toggleFolder = () =>
    (
      target.parentElement?.querySelector<HTMLElement>(
        FOLDER_TOGGLE_SELECTOR,
      ) ?? target
    ).click();

  if (key === KEYS.arrowDown) items[index + 1]?.focus();
  else if (key === KEYS.arrowUp) items[index - 1]?.focus();
  else if (key === KEYS.arrowRight && isClosed) toggleFolder();
  else if (key === KEYS.arrowRight && isOpen) items[index + 1]?.focus();
  else if (key === KEYS.arrowLeft && isOpen) toggleFolder();
  else if (key === KEYS.arrowLeft)
    target
      .closest("ul")
      ?.closest("li")
      ?.querySelector<HTMLElement>(TREE_ITEM_SELECTOR)
      ?.focus();
  else return;
  event.preventDefault();
};

export function NotesTree() {
  const { t } = useTranslation();
  const { data: folders } = useSuspenseQuery(foldersQueryOptions());
  const { data: notes } = useSuspenseQuery(notesQueryOptions());
  const openFolders = useAtomValue(openFoldersAtom);
  const [drop, setDrop] = useState<Drop | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const moveMutation = useMoveTreeItem();

  const tree = buildNoteTree({ folders, notes });

  const onMove = async ({ item, folderId, index }: Move) => {
    const siblings =
      tree.get(folderId)?.[item.type === "note" ? "notes" : "folders"];
    const otherCount = siblings?.filter(({ id }) => id !== item.id).length ?? 0;
    try {
      await moveMutation.mutateAsync({ item, folderId, index });
      setAnnouncement(
        t("foldersMoved", {
          name: item.name,
          position: Math.min(index, otherCount) + 1,
          count: otherCount + 1,
        }),
      );
    } catch (error) {
      toast.add({
        type: "error",
        title: t("foldersMoveFailed", { name: item.name }),
        description: normalizeError(error, t),
      });
    }
  };

  const findDrop = ({ operation }: Pick<DragMoveEvent, "operation">) => {
    const dragged: TreeItem | undefined = operation.source?.data.item;
    const target: TreeItem | undefined = operation.target?.data.item;
    const box = operation.target?.element?.getBoundingClientRect();
    if (!dragged || !target || !box) return null;
    return getDrop({
      tree,
      dragged,
      target,
      isTargetOpen: openFolders.includes(target.id),
      pointerRatio: (operation.position.current.y - box.top) / box.height,
    });
  };

  return (
    <NotesTreeContext value={{ tree, drop, onMove }}>
      <DragDropProvider
        sensors={SENSORS}
        plugins={withoutAccessibility}
        onDragMove={(event) => setDrop(findDrop(event))}
        onDragOver={(event) => setDrop(findDrop(event))}
        onDragEnd={(event) => {
          setDrop(null);
          const item: NamedTreeItem | undefined =
            event.operation.source?.data.item;
          const found = event.canceled ? null : findDrop(event);
          if (item && found)
            void onMove({
              item,
              folderId: found.folderId,
              index: found.index,
            });
        }}
      >
        <RootFolder />
        <DragOverlay dropAnimation={null}>
          {({ data }) => (
            <div className="w-fit max-w-full translate-x-8 translate-y-6 truncate rounded-md bg-popover px-2 py-1 text-sm text-popover-foreground shadow-md ring-1 ring-foreground/10">
              {(data.item as NamedTreeItem).name}
            </div>
          )}
        </DragOverlay>
      </DragDropProvider>
      <p role="status" className="sr-only">
        {announcement}
      </p>
    </NotesTreeContext>
  );
}

// The top level: all the room there is, so what is dropped under the last item goes there.
function RootFolder() {
  const { t } = useTranslation();
  const { tree, drop } = useNotesTree();
  const { ref } = useDroppable({
    id: ROOT_FOLDER_ID,
    data: { item: { type: "folder", id: ROOT_FOLDER_ID } satisfies TreeItem },
    // Under every item, as they are all inside it.
    collisionPriority: 0,
  });
  const isEmpty = [...tree.values()].every(
    ({ folders, notes }) => folders.length + notes.length === 0,
  );

  return (
    <SidebarGroup ref={ref} className="grow pb-8" onKeyDown={walkTree}>
      <SidebarMenu
        aria-label={t("notesTitle")}
        className={cn(
          "rounded-md [-webkit-touch-callout:none]",
          drop?.target.id === ROOT_FOLDER_ID && "ring-1 ring-sidebar-ring",
        )}
      >
        <FolderContents folderId={ROOT_FOLDER_ID} depth={0} />
      </SidebarMenu>
      {isEmpty && (
        <SidebarGroupLabel role="status">{t("notesEmpty")}</SidebarGroupLabel>
      )}
    </SidebarGroup>
  );
}
