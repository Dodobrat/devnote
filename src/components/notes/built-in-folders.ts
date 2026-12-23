import type { ParseKeysWithoutVariables } from "i18next";
import { LayoutTemplateIcon, type LucideIcon, PinIcon } from "lucide-react";

import { PINNED_FOLDER_ID, TEMPLATES_FOLDER_ID } from "~/constants/folders";

// How the folders every user has are shown, in their order. Not the top level, which has no name in the tree.
export const BUILT_IN_FOLDERS = [
  { id: PINNED_FOLDER_ID, label: "notesPinned", Icon: PinIcon },
  {
    id: TEMPLATES_FOLDER_ID,
    label: "templatesTitle",
    Icon: LayoutTemplateIcon,
  },
] as const satisfies readonly {
  id: string;
  label: ParseKeysWithoutVariables;
  Icon: LucideIcon;
}[];

export function findBuiltInFolder(folderId: string) {
  return BUILT_IN_FOLDERS.find(({ id }) => id === folderId);
}
