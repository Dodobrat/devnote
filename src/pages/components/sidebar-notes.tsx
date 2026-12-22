import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  keepPreviousData,
  useQuery,
  useSuspenseQuery,
} from "@tanstack/react-query";
import { useAtom, useSetAtom } from "jotai";
import {
  FolderPlusIcon,
  FoldVerticalIcon,
  SearchIcon,
  UnfoldVerticalIcon,
} from "lucide-react";

import { IconActionButton } from "~/components/icon-action-button";
import { QueryError } from "~/components/query-error";
import { ShortcutKey } from "~/components/shortcut-key";
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarInput,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuSkeleton,
} from "~/components/ui/sidebar";
import { PINNED_FOLDER_ID, ROOT_FOLDER_ID } from "~/constants/folders";
import { SHORTCUT_LABELS } from "~/lib/keyboard";
import { matchesSearch } from "~/lib/notes/note-search";
import { foldersQueryOptions } from "~/queries/notes/folders";
import { noteSearchQueryOptions } from "~/queries/notes/notes";
import { notesSearchAtom, openFoldersAtom } from "~/store/atoms";

import { NewFolderDialog } from "./folder-name-dialog";
import { NotesBulkMenu } from "./notes-bulk-menu";
import { FoundItemsList } from "./notes-list";
import { NotesTree } from "./notes-tree";
import { useShowFolder } from "./use-show-folder";

export const NOTES_SEARCH_ID = "notes-search";

const SKELETON_COUNT = 5;

export function SidebarNotes() {
  const { t } = useTranslation();
  const [search, setSearch] = useAtom(notesSearchAtom);
  const [isNewFolderOpen, setIsNewFolderOpen] = useState(false);
  const { data: folders } = useSuspenseQuery(foldersQueryOptions());
  const setOpenFolders = useSetAtom(openFoldersAtom);
  // A search shows what it found instead of the tree.
  const isTreeHidden = Boolean(search);

  return (
    <>
      <SidebarGroup className="pb-0">
        <div className="flex items-center justify-between">
          <SidebarGroupLabel render={<h2 />} className="grow">
            {t("notesTitle")}
          </SidebarGroupLabel>
          <IconActionButton
            label={t("foldersExpandAll")}
            variant="ghost"
            disabled={isTreeHidden}
            onClick={() =>
              setOpenFolders([PINNED_FOLDER_ID, ...folders.map(({ id }) => id)])
            }
          >
            <UnfoldVerticalIcon />
          </IconActionButton>
          <IconActionButton
            label={t("foldersCollapseAll")}
            variant="ghost"
            disabled={isTreeHidden}
            onClick={() => setOpenFolders([])}
          >
            <FoldVerticalIcon />
          </IconActionButton>
          <IconActionButton
            label={t("foldersNew")}
            variant="ghost"
            onClick={() => setIsNewFolderOpen(true)}
          >
            <FolderPlusIcon />
          </IconActionButton>
          <NewFolderDialog
            parentId={ROOT_FOLDER_ID}
            open={isNewFolderOpen}
            onClose={() => setIsNewFolderOpen(false)}
          />
        </div>
        <SidebarGroupContent className="flex items-center gap-2">
          <div className="relative grow">
            <SidebarInput
              id={NOTES_SEARCH_ID}
              aria-label={t("notesSearch")}
              placeholder={t("notesSearch")}
              className="h-9 pr-9 pl-8"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            <SearchIcon
              aria-hidden
              className="pointer-events-none absolute top-1/2 left-2 size-4 -translate-y-1/2 opacity-50"
            />
            <ShortcutKey
              aria-hidden
              className="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2"
            >
              {SHORTCUT_LABELS.searchNotes}
            </ShortcutKey>
          </div>
          <NotesBulkMenu />
        </SidebarGroupContent>
      </SidebarGroup>

      {search ? <FoundItems search={search} /> : <NotesTree />}
    </>
  );
}

function FoundItems({ search }: { search: string }) {
  const { t } = useTranslation();
  // Not suspense: the notes found so far stay while the next letter is searched for.
  const { data: notes, error } = useQuery({
    ...noteSearchQueryOptions(search),
    placeholderData: keepPreviousData,
  });

  const { data: folders } = useSuspenseQuery(foldersQueryOptions());
  const showFolder = useShowFolder();
  const foundFolders = folders.filter(({ name }) =>
    matchesSearch({ name, search }),
  );

  if (error) return <QueryError error={error} />;
  if (!notes) return null;
  if (foundFolders.length + notes.length === 0)
    return <NotesMessage>{t("notesNothingFound")}</NotesMessage>;
  return (
    <SidebarGroup>
      <SidebarGroupLabel render={<h3 />}>
        {t("notesSearchResults")}
      </SidebarGroupLabel>
      <SidebarGroupContent>
        <FoundItemsList
          folders={foundFolders}
          notes={notes}
          search={search}
          onFolderPick={(folder) => showFolder({ folder, folders })}
        />
      </SidebarGroupContent>
    </SidebarGroup>
  );
}

function NotesMessage({ children }: React.PropsWithChildren) {
  return (
    <SidebarGroup>
      <SidebarGroupLabel role="status">{children}</SidebarGroupLabel>
    </SidebarGroup>
  );
}

export function SidebarNotesSkeleton() {
  return (
    <SidebarGroup aria-hidden>
      <SidebarMenu>
        {Array.from({ length: SKELETON_COUNT }, (_, index) => (
          <SidebarMenuItem key={index}>
            <SidebarMenuSkeleton />
          </SidebarMenuItem>
        ))}
      </SidebarMenu>
    </SidebarGroup>
  );
}
