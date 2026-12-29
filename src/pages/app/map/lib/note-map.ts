import { ROOT_FOLDER_ID } from "~/constants/folders";
import { listLinkedIds } from "~/lib/notes/note-links";
import { buildNoteTree, listNoteIdsInFolder } from "~/lib/notes/note-tree";
import type { Folder } from "~/schemas/notes/folders";
import type { Note } from "~/schemas/notes/notes";

export type MapNode =
  | { type: "note"; id: string; note: Note; linkCount: number }
  // Without a `folder` it is one of those every user has.
  | { type: "folder"; id: string; folder: Folder | undefined };

// Between two notes that link to each other, or between a folder and what is in it.
export type MapEdge = {
  type: "link" | "folder";
  id: string;
  sourceId: string;
  targetId: string;
};

export type NoteMap = { nodes: MapNode[]; edges: MapEdge[] };

const createEdge = ({
  type,
  sourceId,
  targetId,
}: Omit<MapEdge, "id">): MapEdge => ({
  type,
  id: `${sourceId} ${targetId}`,
  sourceId,
  targetId,
});

// One line between two notes, whichever of them has the link. A locked note does not show what it links to.
const listLinks = (notes: readonly Note[]) => {
  const noteIds = new Set(notes.map(({ id }) => id));
  const links = new Map<string, MapEdge>();
  for (const { id, note, isLocked } of notes) {
    if (isLocked) continue;
    for (const linkedId of listLinkedIds(note)) {
      if (linkedId === id || !noteIds.has(linkedId)) continue;
      const [sourceId = id, targetId = linkedId] = [id, linkedId].sort();
      const link = createEdge({ type: "link", sourceId, targetId });
      links.set(link.id, link);
    }
  }
  return [...links.values()];
};

// Every note, and the folders that have one in them.
export function buildNoteMap({
  folders,
  notes,
}: {
  folders: readonly Folder[];
  notes: readonly Note[];
}): NoteMap {
  const tree = buildNoteTree({ folders, notes });
  const links = listLinks(notes);
  const linkCounts = new Map<string, number>();
  for (const id of links.flatMap((link) => [link.sourceId, link.targetId]))
    linkCounts.set(id, (linkCounts.get(id) ?? 0) + 1);

  const hasNotes = (folderId: string) =>
    listNoteIdsInFolder({ tree, folderId }).length > 0;
  const nodes: MapNode[] = [];
  const folderEdges: MapEdge[] = [];
  for (const [folderId, contents] of tree) {
    const isTopLevel = folderId === ROOT_FOLDER_ID;
    if (!isTopLevel && hasNotes(folderId))
      nodes.push({
        type: "folder",
        id: folderId,
        folder: folders.find(({ id }) => id === folderId),
      });
    for (const note of contents.notes)
      nodes.push({
        type: "note",
        id: note.id,
        note,
        linkCount: linkCounts.get(note.id) ?? 0,
      });
    if (isTopLevel) continue;
    for (const { id } of [
      ...contents.folders.filter(({ id }) => hasNotes(id)),
      ...contents.notes,
    ])
      folderEdges.push(
        createEdge({ type: "folder", sourceId: folderId, targetId: id }),
      );
  }
  return { nodes, edges: [...folderEdges, ...links] };
}

// The node itself and those it has a line to.
export function listNearIds({
  edges,
  id,
}: Pick<NoteMap, "edges"> & { id: string }) {
  return new Set([
    id,
    ...edges.flatMap(({ sourceId, targetId }) =>
      sourceId === id || targetId === id ? [sourceId, targetId] : [],
    ),
  ]);
}
