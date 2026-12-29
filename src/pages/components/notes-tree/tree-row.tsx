import { pointerIntersection } from "@dnd-kit/collision";
import { useDraggable, useDroppable } from "@dnd-kit/react";
import { cn } from "cn";
import { useAtomValue } from "jotai";

import { isKey } from "~/lib/keyboard";
import { findSiblings, isBuiltInFolder } from "~/lib/notes/note-tree";
import { notesSelectionAtom } from "~/store/atoms";

import { type NamedTreeItem, useNotesTree } from "./notes-tree-context";

// What a note and a folder have in common: they are dragged, dropped on, and moved with Alt and the arrows. Not the `li`,
// which for a folder has everything in the folder in it.
export function TreeRow({
  item,
  children,
}: React.PropsWithChildren<{ item: NamedTreeItem }>) {
  const { tree, drop, onMove } = useNotesTree();
  const isSelecting = useAtomValue(notesSelectionAtom) !== null;
  const canMove = !isSelecting && !isBuiltInFolder(item.id);

  const id = `${item.type}:${item.id}`;
  const { ref: draggableRef, isDragSource } = useDraggable({
    id,
    data: { item } satisfies { item: NamedTreeItem },
    disabled: !canMove,
  });
  const { ref: droppableRef } = useDroppable({
    id,
    data: { item },
    collisionDetector: pointerIntersection,
  });
  const isDropTarget =
    drop?.target.type === item.type && drop.target.id === item.id;

  const moveWithKeys = (event: React.KeyboardEvent<HTMLElement>) => {
    const { altKey, target, currentTarget } = event;
    const step = isKey(event, "ArrowUp")
      ? -1
      : isKey(event, "ArrowDown")
        ? 1
        : 0;
    if (!altKey || !step || !canMove) return;
    // React also sends the keys of the item's open menu and dialogs here.
    if (!(target instanceof Node && currentTarget.contains(target))) return;
    event.preventDefault();
    const siblings = findSiblings({ tree, item });
    if (!siblings) return;
    const index = siblings.ids.indexOf(item.id) + step;
    if (index >= 0 && index < siblings.ids.length)
      void onMove({ item, folderId: siblings.folderId, index });
  };

  return (
    <div
      ref={(element) => {
        draggableRef(element);
        droppableRef(element);
      }}
      onKeyDown={moveWithKeys}
      className={cn(
        "group/menu-item relative rounded-md",
        isDragSource && "opacity-50",
        isDropTarget &&
          drop.placement === "inside" &&
          "bg-sidebar-accent ring-1 ring-sidebar-ring",
      )}
    >
      {children}
      {isDropTarget && drop.placement !== "inside" && (
        <span
          className={cn(
            "pointer-events-none absolute inset-x-0 h-0.5 bg-primary",
            drop.placement === "before" ? "-top-px" : "-bottom-px",
          )}
        />
      )}
    </div>
  );
}
