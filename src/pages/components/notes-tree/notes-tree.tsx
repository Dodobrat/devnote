import { useRef, useState } from "react";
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
import { FolderIcon, StickyNoteIcon } from "lucide-react";

import { ItemIcon } from "~/components/notes/item-icon";
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
} from "~/components/ui/sidebar";
import { toast } from "~/components/ui/toast";
import { ROOT_FOLDER_ID } from "~/constants/folders";
import { useMoveTreeItem } from "~/hooks/notes/use-move-tree-item";
import { normalizeError } from "~/lib/errors";
import {
  buildNoteTree,
  type Drop,
  getDrop,
  isTreeEmpty,
  type TreeItem,
} from "~/lib/notes/note-tree";
import { foldersQueryOptions } from "~/queries/notes/folders";
import { notesQueryOptions } from "~/queries/notes/notes";
import { openFoldersAtom } from "~/store/atoms";

import {
  dragNoteOverText,
  dropNoteInText,
  leaveText,
} from "./drag-note-to-text";
import { FolderContents } from "./folder-contents";
import {
  type Move,
  type NamedTreeItem,
  NotesTreeContext,
  useNotesTree,
} from "./notes-tree-context";
import { TREE_ITEM_SELECTOR, walkTree } from "./walk-tree";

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

// dnd-kit types what is dragged, and what it is over, as `any`.
const getDraggedItem = ({
  source,
}: {
  source: { data: { item?: NamedTreeItem } } | null;
}) => source?.data.item;
const getTargetItem = ({
  target,
}: {
  target: { data: { item?: TreeItem } } | null;
}) => target?.data.item;

export function NotesTree() {
  const { t } = useTranslation();
  const { data: folders } = useSuspenseQuery(foldersQueryOptions());
  const { data: notes } = useSuspenseQuery(notesQueryOptions());
  const openFolders = useAtomValue(openFoldersAtom);
  const [drop, setDrop] = useState<Drop | null>(null);
  // The text of the open note, while a note is dragged over it.
  const textUnderDragRef = useRef<Element | null>(null);
  const [isOverText, setIsOverText] = useState(false);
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
    // The name that is dragged can still touch the tree.
    if (textUnderDragRef.current) return null;
    const dragged = getDraggedItem(operation);
    const target = getTargetItem(operation);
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

  // Keeps the last one while it is the same: with a new one, every row of the tree renders again at each move of the pointer. With
  // 300 notes, 60 moves ran 1.6 s of scripts, and 1.1 s with this.
  const showDrop = (event: Pick<DragMoveEvent, "operation">) => {
    const found = findDrop(event);
    setDrop((shown) =>
      JSON.stringify(shown) === JSON.stringify(found) ? shown : found,
    );
  };

  const dragOverText = ({ operation, to }: DragMoveEvent) => {
    const item = getDraggedItem(operation);
    if (item?.type !== "note") return;
    textUnderDragRef.current = dragNoteOverText({
      previousText: textUnderDragRef.current,
      note: { id: item.id, title: item.name },
      // The operation still has the position before this move.
      position: to ?? operation.position.current,
    });
    setIsOverText(textUnderDragRef.current !== null);
  };

  return (
    <NotesTreeContext value={{ tree, drop, onMove }}>
      <DragDropProvider
        sensors={SENSORS}
        plugins={withoutAccessibility}
        // Not when it ends, or its name shows again for a moment.
        onDragStart={() => setIsOverText(false)}
        onDragMove={(event) => {
          dragOverText(event);
          showDrop(event);
        }}
        onDragOver={showDrop}
        onDragEnd={(event, manager) => {
          setDrop(null);
          const item = getDraggedItem(event.operation);
          const text = textUnderDragRef.current;
          textUnderDragRef.current = null;
          if (item && text) {
            const drag = {
              text,
              note: { id: item.id, title: item.name },
              position: event.operation.position.current,
            };
            // dnd-kit clears every selection until its drag is over, and the cursor of the text is one.
            const dropWhenDragIsOver = () => {
              if (manager.dragOperation.status.idle) dropNoteInText(drag);
              else requestAnimationFrame(dropWhenDragIsOver);
            };
            if (event.canceled) leaveText(drag);
            else dropWhenDragIsOver();
            return;
          }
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
          {(source) => {
            const item = getDraggedItem({ source });
            const isNote = item?.type === "note";
            const dragged = (isNote ? notes : folders).find(
              ({ id }) => id === item?.id,
            );
            return (
              <div
                className={cn(
                  "flex w-max max-w-full translate-x-8 translate-y-6 items-center gap-1.5 rounded-md bg-popover px-2 py-1 text-sm text-popover-foreground shadow-md ring-1 ring-foreground/10 [&>svg]:size-4 [&>svg]:shrink-0",
                  // The text shows the link it becomes.
                  isOverText && "invisible",
                )}
              >
                {dragged && (
                  <ItemIcon
                    item={dragged}
                    DefaultIcon={isNote ? StickyNoteIcon : FolderIcon}
                  />
                )}
                <span className="truncate">{item?.name}</span>
              </div>
            );
          }}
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
      {isTreeEmpty(tree) && (
        <SidebarGroupLabel role="status">{t("notesEmpty")}</SidebarGroupLabel>
      )}
    </SidebarGroup>
  );
}
