import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { FunnelIcon } from "lucide-react";

import { IconMenuTrigger } from "~/components/icon-menu-trigger";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
} from "~/components/ui/dropdown-menu";
import { getTagSearch, isTagSearch } from "~/lib/notes/note-search";
import { tagsQueryOptions } from "~/queries/notes/tags";

type NoteTagsFilterProps = {
  search: string;
  onSearchChange: (search: string) => void;
};

export function NoteTagsFilter({
  search,
  onSearchChange,
}: NoteTagsFilterProps) {
  const { t } = useTranslation();
  // Not suspense: the notes do not wait for a menu that is closed.
  const { data: tags = [] } = useQuery(tagsQueryOptions());

  return (
    <DropdownMenu>
      <IconMenuTrigger
        label={t("notesFilter")}
        variant={isTagSearch(search) ? "default" : "outline"}
      >
        <FunnelIcon />
      </IconMenuTrigger>
      <DropdownMenuContent align="start" className="min-w-56">
        <DropdownMenuGroup>
          <DropdownMenuLabel>{t("notesFilterByTags")}</DropdownMenuLabel>
          {tags.length === 0 && (
            <DropdownMenuItem disabled>{t("tagsEmpty")}</DropdownMenuItem>
          )}
          {tags.map((tag) => (
            <DropdownMenuCheckboxItem
              key={tag}
              checked={search === getTagSearch(tag)}
              onCheckedChange={(isChecked) =>
                onSearchChange(isChecked ? getTagSearch(tag) : "")
              }
            >
              {tag}
            </DropdownMenuCheckboxItem>
          ))}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
