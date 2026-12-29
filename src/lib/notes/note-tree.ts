import {
  PINNED_FOLDER_ID,
  ROOT_FOLDER_ID,
  TEMPLATES_FOLDER_ID,
} from "~/constants/folders";
import type { Folder } from "~/schemas/notes/folders";
import type { Note } from "~/schemas/notes/notes";

import { matchesSearch } from "./note-search";

export type TreeItem = { type: "note" | "folder"; id: string };

type FolderContents = { folders: Folder[]; notes: Note[] };

// What is in each folder, by the id of the folder.
export type NoteTree = ReadonlyMap<string, FolderContents>;

// An index past the end of any folder.
export const LAST_INDEX = Number.POSITIVE_INFINITY;

export function isBuiltInFolder(id: string) {
  return (
    id === ROOT_FOLDER_ID ||
    id === PINNED_FOLDER_ID ||
    id === TEMPLATES_FOLDER_ID
  );
}

// The folders from the outermost one to the one with this id. `null` when one of them is gone, or they go in a circle.
export function getFolderPath({
  folders,
  id,
}: {
  folders: readonly Folder[];
  id: string;
}) {
  const path: Folder[] = [];
  let currentId = id;
  while (!isBuiltInFolder(currentId)) {
    const folder = folders.find((other) => other.id === currentId);
    if (!folder || path.includes(folder)) return null;
    path.unshift(folder);
    currentId = folder.parentId;
  }
  return path;
}

// Keeps the order the folders and notes come in. What is in a folder that cannot be reached goes to the top level: a note
// must never be stored but not shown.
export function buildNoteTree({
  folders,
  notes,
}: {
  folders: readonly Folder[];
  notes: readonly Note[];
}): NoteTree {
  const root: FolderContents = { folders: [], notes: [] };
  const tree = new Map([
    [ROOT_FOLDER_ID, root],
    [PINNED_FOLDER_ID, { folders: [], notes: [] }],
    [TEMPLATES_FOLDER_ID, { folders: [], notes: [] }],
  ]);
  for (const { id } of folders)
    if (getFolderPath({ folders, id }))
      tree.set(id, { folders: [], notes: [] });

  const unreachable = folders.filter(({ id }) => !tree.has(id));
  for (const folder of folders)
    (tree.get(folder.parentId) ?? root).folders.push(folder);
  for (const note of notes) (tree.get(note.folderId) ?? root).notes.push(note);
  // Added last, so what they hold is already at the top level and is not listed twice.
  for (const { id } of unreachable) tree.set(id, { folders: [], notes: [] });
  return tree;
}

// The notes and folders whose name has the text, and the folders all of them are in.
export function buildFoundTree({
  folders,
  notes,
  search,
}: {
  folders: readonly Folder[];
  notes: readonly Note[];
  search: string;
}) {
  const foundNotes = notes.filter(({ title }) =>
    matchesSearch({ name: title, search }),
  );
  const shownFolders = new Set(
    folders.filter(({ name }) => matchesSearch({ name, search })),
  );
  const parentIds = new Set([
    ...[...shownFolders].map(({ parentId }) => parentId),
    ...foundNotes.map(({ folderId }) => folderId),
  ]);
  for (const id of parentIds)
    for (const folder of getFolderPath({ folders, id }) ?? [])
      shownFolders.add(folder);

  return buildNoteTree({
    folders: folders.filter((folder) => shownFolders.has(folder)),
    notes: foundNotes,
  });
}

export function isTreeEmpty(tree: NoteTree) {
  return [...tree.values()].every(
    ({ folders, notes }) => folders.length + notes.length === 0,
  );
}

// The ids of the notes in the folder and in every folder inside it.
export function listNoteIdsInFolder({
  tree,
  folderId,
}: {
  tree: NoteTree;
  folderId: string;
}): Note["id"][] {
  const { folders = [], notes = [] } = tree.get(folderId) ?? {};
  return [
    ...notes.map(({ id }) => id),
    ...folders.flatMap(({ id }) => listNoteIdsInFolder({ tree, folderId: id })),
  ];
}

const listItemIds = (
  { folders, notes }: FolderContents,
  type: TreeItem["type"],
) => (type === "note" ? notes : folders).map(({ id }) => id);

// Where the item is: its folder, and the ids of its kind there, in order.
export function findSiblings({
  tree,
  item,
}: {
  tree: NoteTree;
  item: TreeItem;
}) {
  for (const [folderId, contents] of tree) {
    const ids = listItemIds(contents, item.type);
    if (ids.includes(item.id)) return { folderId, ids };
  }
  return null;
}

// Every folder the item can move to, in the order of the tree. A folder cannot go into itself.
export function listDestinations({
  tree,
  item,
}: {
  tree: NoteTree;
  item: TreeItem;
}) {
  const destinations: (Pick<Folder, "id" | "name" | "icon" | "color"> & {
    depth: number;
  })[] = [];
  const add = ({
    id,
    name,
    icon,
    color,
    depth,
  }: (typeof destinations)[number]) => {
    if (item.type === "folder" && item.id === id) return;
    destinations.push({ id, name, icon, color, depth });
    for (const folder of tree.get(id)?.folders ?? [])
      add({ ...folder, depth: depth + 1 });
  };
  const builtIn = { name: "", icon: null, color: null, depth: 0 };
  add({ id: PINNED_FOLDER_ID, ...builtIn });
  add({ id: TEMPLATES_FOLDER_ID, ...builtIn });
  add({ id: ROOT_FOLDER_ID, ...builtIn });
  return destinations;
}

// How much of the height of a folder, at its top and at its bottom, is for a drop beside it instead of into it.
const FOLDER_EDGE = 0.25;

export type Drop = {
  folderId: string;
  index: number;
  // Where the drop is shown: on a line beside `target`, or on `target` itself, the folder it goes into.
  target: TreeItem;
  placement: "before" | "after" | "inside";
};

// Where what is dragged lands when it is let go over `target`. Folders come before notes, so the two are only sorted among
// their own kind. `pointerRatio` is how far down the target the pointer is, from 0 to 1. `null` when it cannot go there.
export function getDrop({
  tree,
  dragged,
  target,
  isTargetOpen,
  pointerRatio,
}: {
  tree: NoteTree;
  dragged: TreeItem;
  target: TreeItem;
  isTargetOpen: boolean;
  pointerRatio: number;
}): Drop | null {
  if (dragged.type === target.type && dragged.id === target.id) return null;

  const getPlacement = (): Drop["placement"] => {
    if (dragged.type !== target.type) return "inside";
    if (target.type === "note") return pointerRatio < 0.5 ? "before" : "after";
    if (isBuiltInFolder(target.id)) return "inside";
    if (pointerRatio < FOLDER_EDGE) return "before";
    // Under an open folder comes what is in it.
    return pointerRatio > 1 - FOLDER_EDGE && !isTargetOpen ? "after" : "inside";
  };
  const placement = getPlacement();
  const siblings = findSiblings({ tree, item: target });
  const folderId =
    placement === "inside" && target.type === "folder"
      ? target.id
      : siblings?.folderId;
  if (!folderId) return null;
  if (
    !listDestinations({ tree, item: dragged }).some(({ id }) => id === folderId)
  )
    return null;

  if (placement === "inside")
    return {
      folderId,
      index: LAST_INDEX,
      target: { type: "folder", id: folderId },
      placement,
    };

  const otherIds = (siblings?.ids ?? []).filter((id) => id !== dragged.id);
  const index = otherIds.indexOf(target.id) + (placement === "after" ? 1 : 0);
  return { folderId, index, target, placement };
}
