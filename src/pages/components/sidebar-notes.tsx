import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  keepPreviousData,
  useQuery,
  useSuspenseInfiniteQuery,
} from "@tanstack/react-query";
import { SearchIcon } from "lucide-react";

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
import { SHORTCUT_LABELS } from "~/lib/keyboard";
import {
  noteSearchQueryOptions,
  notesQueryOptions,
} from "~/queries/notes/notes";
import type { Note } from "~/schemas/notes/notes";

import { LoadMoreNotes } from "./load-more-notes";
import { NoteTagsFilter } from "./note-tags-filter";
import { NotesBulkMenu } from "./notes-bulk-menu";
import { NotesList } from "./notes-list";

const SKELETON_COUNT = 5;

export function SidebarNotes() {
  const { t } = useTranslation();
  const [search, setSearch] = useState("");

  return (
    <>
      <SidebarGroup className="pb-0">
        <SidebarGroupLabel render={<h2 />}>{t("notesTitle")}</SidebarGroupLabel>
        <SidebarGroupContent className="flex items-center gap-2">
          <div className="relative grow">
            <SidebarInput
              aria-label={t("notesSearch")}
              placeholder={t("notesSearch")}
              className="pr-15 pl-8"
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
              {SHORTCUT_LABELS.commandPalette}
            </ShortcutKey>
          </div>
          <NoteTagsFilter search={search} onSearchChange={setSearch} />
          <NotesBulkMenu />
        </SidebarGroupContent>
      </SidebarGroup>

      {search ? <FoundNotes search={search} /> : <AllNotes />}
    </>
  );
}

function AllNotes() {
  const { t } = useTranslation();
  const pinnedNotes = useSuspenseInfiniteQuery(
    notesQueryOptions({ isPinned: 1 }),
  );
  const unpinnedNotes = useSuspenseInfiniteQuery(
    notesQueryOptions({ isPinned: 0 }),
  );

  if (pinnedNotes.data.length + unpinnedNotes.data.length === 0)
    return <NotesMessage>{t("notesEmpty")}</NotesMessage>;

  return (
    <>
      <NotesSection title={t("notesPinned")} notes={pinnedNotes.data}>
        <LoadMoreNotes query={pinnedNotes} />
      </NotesSection>
      <NotesSection title={t("notesUnpinned")} notes={unpinnedNotes.data}>
        <LoadMoreNotes query={unpinnedNotes} />
      </NotesSection>
    </>
  );
}

function FoundNotes({ search }: { search: string }) {
  const { t } = useTranslation();
  // Not suspense: the notes found so far stay while the next letter is searched for.
  const { data: notes, error } = useQuery({
    ...noteSearchQueryOptions(search),
    placeholderData: keepPreviousData,
  });

  if (error) return <QueryError error={error} />;
  if (!notes) return null;
  if (notes.length === 0)
    return <NotesMessage>{t("notesNothingFound")}</NotesMessage>;
  return <NotesSection title={t("notesSearchResults")} notes={notes} />;
}

function NotesSection({
  title,
  notes,
  children,
}: React.PropsWithChildren<{ title: string; notes: readonly Note[] }>) {
  if (notes.length === 0) return null;

  return (
    <SidebarGroup>
      <SidebarGroupLabel render={<h3 />}>{title}</SidebarGroupLabel>
      <SidebarGroupContent>
        <NotesList notes={notes} />
        {children}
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
