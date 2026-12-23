import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  keepPreviousData,
  useQuery,
  useSuspenseQuery,
} from "@tanstack/react-query";
import { useAtom } from "jotai";
import { FolderPlusIcon, SearchIcon } from "lucide-react";

import { IconActionButton } from "~/components/buttons/icon-action-button";
import { QueryError } from "~/components/feedback/query-error";
import { ShortcutKey } from "~/components/shortcuts/shortcut-key";
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarInput,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuSkeleton,
} from "~/components/ui/sidebar";
import { ROOT_FOLDER_ID } from "~/constants/folders";
import { SHORTCUT_LABELS } from "~/lib/keyboard";
import { buildFoundTree, isTreeEmpty } from "~/lib/notes/note-tree";
import { foldersQueryOptions } from "~/queries/notes/folders";
import { noteSearchQueryOptions } from "~/queries/notes/notes";
import { notesSearchAtom } from "~/store/atoms";

import { NewFolderDialog } from "../folder-name-dialog";
import { FoundItemsTree } from "../notes-tree/found-items-tree";
import { NotesTree } from "../notes-tree/notes-tree";
import { useShowFolder } from "../notes-tree/use-show-folder";
import { NewNoteLink } from "./new-note-link";
import { NotesBulkMenu } from "./notes-bulk-menu";
import { NOTES_SEARCH_ID } from "./use-focus-notes-search";

const SKELETON_COUNT = 5;

export function SidebarNotes() {
  const { t } = useTranslation();
  const [search, setSearch] = useAtom(notesSearchAtom);
  const [isNewFolderOpen, setIsNewFolderOpen] = useState(false);

  return (
    <>
      <SidebarGroup className="-mb-1 gap-1 pb-0">
        <div className="relative">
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
        <div className="flex items-center">
          <SidebarGroupLabel render={<h2 />} className="grow">
            {t("notesTitle")}
          </SidebarGroupLabel>
          <NewNoteLink />
          <IconActionButton
            label={t("foldersNew")}
            variant="ghost"
            className="size-7 text-muted-foreground"
            onClick={() => setIsNewFolderOpen(true)}
          >
            <FolderPlusIcon />
          </IconActionButton>
          <NotesBulkMenu />
          <NewFolderDialog
            parentId={ROOT_FOLDER_ID}
            open={isNewFolderOpen}
            onClose={() => setIsNewFolderOpen(false)}
          />
        </div>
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

  if (error) return <QueryError error={error} />;
  if (!notes) return null;
  const tree = buildFoundTree({ folders, foundNotes: notes, search });
  if (isTreeEmpty(tree))
    return <NotesMessage>{t("notesNothingFound")}</NotesMessage>;
  return (
    <SidebarGroup>
      <SidebarGroupLabel render={<h3 />}>
        {t("notesSearchResults")}
      </SidebarGroupLabel>
      <SidebarGroupContent>
        <FoundItemsTree
          tree={tree}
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
