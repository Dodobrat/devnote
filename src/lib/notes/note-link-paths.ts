import {
  type PINNED_FOLDER_ID,
  ROOT_FOLDER_ID,
  type TEMPLATES_FOLDER_ID,
} from "~/constants/folders";
import type { Appearance } from "~/schemas/notes/appearance";
import type { Folder } from "~/schemas/notes/folders";
import type { Note } from "~/schemas/notes/notes";

import { matchesSearch } from "./note-search";
import { getFolderPath } from "./note-tree";

export type LinkTarget = Pick<
  Note,
  "id" | "title" | "folderId" | "icon" | "color"
>;

type PathFolder = Pick<Folder, "id" | "name" | "icon" | "color">;
type BuiltInFolderId = typeof PINNED_FOLDER_ID | typeof TEMPLATES_FOLDER_ID;

export type LinkContext = {
  folders: readonly Folder[];
  notes: readonly LinkTarget[];
  // The folder of the note the links are in: paths start from it.
  folderId: string;
  builtInFolders: readonly (PathFolder & { id: BuiltInFolderId })[];
};

// The folders to this one, from the outermost. In a path the built-in folders are in the top level, as in the sidebar.
const listPathFolders = (
  { folders, builtInFolders }: Pick<LinkContext, "folders" | "builtInFolders">,
  folderId: string,
): PathFolder[] => {
  const path = getFolderPath({ folders, id: folderId }) ?? [];
  const outermostId = path[0]?.parentId ?? folderId;
  const builtInFolder = builtInFolders.find(({ id }) => id === outermostId);
  return builtInFolder ? [builtInFolder, ...path] : path;
};

// A name in a path, with the note or folder it is of. The `..` is of none.
export type LinkPart = {
  name: string;
  item?: Appearance & { type: "note" | "folder" | BuiltInFolderId };
};

// The path of a note from the folder of the links: `../API/Status codes`.
export function listLinkParts({
  context,
  target: { title, folderId, icon, color },
}: {
  context: LinkContext;
  target: LinkTarget;
}): LinkPart[] {
  const from = listPathFolders(context, context.folderId);
  const to = listPathFolders(context, folderId);
  const firstOther = from.findIndex(({ id }, index) => id !== to[index]?.id);
  const sharedCount = firstOther === -1 ? from.length : firstOther;
  return [
    ...from.slice(sharedCount).map(() => ({ name: ".." })),
    ...to.slice(sharedCount).map(({ id, name, icon, color }): LinkPart => ({
      name,
      item: {
        type:
          context.builtInFolders.find((folder) => folder.id === id)?.id ??
          "folder",
        icon,
        color,
      },
    })),
    { name: title, item: { type: "note", icon, color } },
  ];
}

export type LinkOption = { path: string; note?: LinkTarget };

// What a typed path can go on with, as in a file system: the folders and notes where it leads. A text that is no path yet
// also finds the notes of every other folder by title.
export function listLinkOptions({
  context,
  typed,
}: {
  context: LinkContext;
  typed: string;
}): LinkOption[] {
  const { folders, notes, builtInFolders } = context;
  const getShownFolderId = (id: string) =>
    listPathFolders(context, id).at(-1)?.id ?? ROOT_FOLDER_ID;
  const listFoldersIn = (folderId: string): PathFolder[] => [
    ...(folderId === ROOT_FOLDER_ID ? builtInFolders : []),
    ...folders.filter(
      ({ parentId }) => getShownFolderId(parentId) === folderId,
    ),
  ];

  let place = listPathFolders(context, context.folderId);
  let rest = typed;
  const getPlaceId = () => place.at(-1)?.id ?? ROOT_FOLDER_ID;
  const enterFolder = () => {
    if (rest.startsWith("../")) {
      place = place.slice(0, -1);
      rest = rest.slice("../".length);
      return true;
    }
    // By name and not by the next slash, as a name can have one. shortcut: of two folders with the same name in one folder
    // only the first can be entered; the notes of the other are found by title.
    const folder = listFoldersIn(getPlaceId()).find(({ name }) =>
      rest.toLowerCase().startsWith(`${name}/`.toLowerCase()),
    );
    if (!folder) return false;
    place = [...place, folder];
    rest = rest.slice(folder.name.length + 1);
    return true;
  };
  while (enterFolder());

  const placeId = getPlaceId();
  const enteredPath = typed.slice(0, typed.length - rest.length);
  const foundNotes = notes.filter(({ title }) =>
    matchesSearch({ name: title, search: rest }),
  );
  const isInPlace = ({ folderId }: LinkTarget) =>
    getShownFolderId(folderId) === placeId;

  return [
    ...(place.length > 0 && "..".startsWith(rest)
      ? [{ path: `${enteredPath}../` }]
      : []),
    ...listFoldersIn(placeId)
      .filter(({ name }) => matchesSearch({ name, search: rest }))
      .map(({ name }) => ({ path: `${enteredPath}${name}/` })),
    ...foundNotes
      .filter(isInPlace)
      .map((note) => ({ path: enteredPath + note.title, note })),
    ...(rest && !enteredPath
      ? foundNotes
          .filter((note) => !isInPlace(note))
          .map((note) => ({
            path: listLinkParts({ context, target: note })
              .map(({ name }) => name)
              .join("/"),
            note,
          }))
      : []),
  ];
}
