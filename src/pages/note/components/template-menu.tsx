import { useTranslation } from "react-i18next";
import { Link } from "@tanstack/react-router";
import { LayoutTemplateIcon, PlusIcon, StickyNoteIcon } from "lucide-react";

import { IconMenuTrigger } from "~/components/buttons/icon-menu-trigger";
import { ItemIcon } from "~/components/notes/item-icon";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "~/components/ui/dropdown-menu";
import { TEMPLATES_FOLDER_ID } from "~/constants/folders";
import { useTemplates } from "~/hooks/notes/use-templates";
import type { Note } from "~/schemas/notes/notes";

// Starts the new note again from a template, in the same folder.
export function TemplateMenu({ folderId }: Pick<Note, "folderId">) {
  const { t } = useTranslation();
  const { builtInTemplates, ownTemplates } = useTemplates();

  const renderTemplate = ({
    id,
    name,
    ...appearance
  }: (typeof builtInTemplates | typeof ownTemplates)[number]) => (
    <DropdownMenuItem
      key={id}
      render={<Link to="/note/new" search={{ folderId, templateId: id }} />}
    >
      <ItemIcon item={appearance} DefaultIcon={StickyNoteIcon} />
      <span className="truncate">{name}</span>
    </DropdownMenuItem>
  );

  return (
    <DropdownMenu>
      <IconMenuTrigger label={t("templatesTitle")}>
        <LayoutTemplateIcon />
      </IconMenuTrigger>
      <DropdownMenuContent align="end" className="max-w-sm min-w-56">
        <DropdownMenuGroup>
          <DropdownMenuLabel>{t("templatesStartFrom")}</DropdownMenuLabel>
          {builtInTemplates.map(renderTemplate)}
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuLabel>{t("templatesOwn")}</DropdownMenuLabel>
          {ownTemplates.map(renderTemplate)}
          <DropdownMenuItem
            render={
              <Link to="/note/new" search={{ folderId: TEMPLATES_FOLDER_ID }} />
            }
          >
            <PlusIcon />
            {t("templatesCreate")}
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
