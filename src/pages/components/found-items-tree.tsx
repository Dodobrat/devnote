import { useTranslation } from "react-i18next";
import { FolderIcon, PinIcon } from "lucide-react";

import { HighlightedText } from "~/components/highlighted-text";
import { ItemIcon } from "~/components/notes/item-icon";
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "~/components/ui/sidebar";
import { PINNED_FOLDER_ID, ROOT_FOLDER_ID } from "~/constants/folders";
import type { NoteTree } from "~/lib/notes/note-tree";
import type { Folder } from "~/schemas/notes/folders";

import { NoteItem } from "./note-item";
import { FolderMenu, getIndent } from "./tree-folder";

type FoundItemsProps = {
  tree: NoteTree;
  search: string;
  onFolderPick: (folder: Pick<Folder, "id">) => void;
};

// What a search found, in its folders. Nothing moves here: the order is of all the items in a folder, and some are not shown.
export function FoundItemsTree(props: FoundItemsProps) {
  const { t } = useTranslation();
  const { folders = [], notes = [] } = props.tree.get(PINNED_FOLDER_ID) ?? {};

  return (
    <SidebarMenu>
      {folders.length + notes.length > 0 && (
        <FoundFolder
          {...props}
          folder={{
            id: PINNED_FOLDER_ID,
            name: t("notesPinned"),
            icon: null,
            color: null,
          }}
          depth={0}
        />
      )}
      <FoundContents {...props} folderId={ROOT_FOLDER_ID} depth={0} />
    </SidebarMenu>
  );
}

function FoundContents({
  folderId,
  depth,
  ...props
}: FoundItemsProps & { folderId: string; depth: number }) {
  const { folders = [], notes = [] } = props.tree.get(folderId) ?? {};

  return (
    <>
      {folders.map((folder) => (
        <FoundFolder {...props} key={folder.id} folder={folder} depth={depth} />
      ))}
      {notes.map((note) => (
        <SidebarMenuItem key={note.id}>
          <NoteItem
            note={note}
            search={props.search}
            style={getIndent(depth)}
          />
        </SidebarMenuItem>
      ))}
    </>
  );
}

function FoundFolder({
  folder,
  depth,
  ...props
}: FoundItemsProps & {
  folder: Pick<Folder, "id" | "name" | "icon" | "color">;
  depth: number;
}) {
  const { id, name } = folder;

  return (
    // Not a `SidebarMenuItem`: hovering it would show the menus of all the notes in the folder.
    <li>
      <SidebarMenuButton
        className="font-medium"
        style={getIndent(depth)}
        title={name}
        onClick={() => props.onFolderPick(folder)}
      >
        <ItemIcon
          item={folder}
          DefaultIcon={id === PINNED_FOLDER_ID ? PinIcon : FolderIcon}
        />
        <span>
          <HighlightedText text={name} search={props.search} />
        </span>
      </SidebarMenuButton>
      <FolderMenu name={name} depth={depth}>
        <FoundContents {...props} folderId={id} depth={depth + 1} />
      </FolderMenu>
    </li>
  );
}
