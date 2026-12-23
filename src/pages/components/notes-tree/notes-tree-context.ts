import { createContext, use } from "react";

import type { Drop, NoteTree, TreeItem } from "~/lib/notes/note-tree";

export type NamedTreeItem = TreeItem & { name: string };
export type Move = { item: NamedTreeItem; folderId: string; index: number };

// What the folders of the sidebar share, however deep they are.
export const NotesTreeContext = createContext<{
  tree: NoteTree;
  // Where what is being dragged would land now.
  drop: Drop | null;
  onMove: (move: Move) => Promise<void>;
} | null>(null);

export function useNotesTree() {
  const context = use(NotesTreeContext);
  if (!context)
    throw new Error("useNotesTree must be used within a NotesTree.");
  return context;
}
