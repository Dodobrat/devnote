import type { ParseKeysWithoutVariables } from "i18next";
import {
  AppWindowIcon,
  BookOpenIcon,
  CloudIcon,
  DraftingCompassIcon,
  type LucideIcon,
  NotebookPenIcon,
  TerminalIcon,
} from "lucide-react";

import type { Style } from "~/schemas/preferences";

// In the order they are offered. Each but the default has a file in styles/.
export const STYLES = [
  { value: "default", label: "styleDefault", Icon: AppWindowIcon },
  { value: "terminal", label: "styleTerminal", Icon: TerminalIcon },
  { value: "paper", label: "stylePaper", Icon: BookOpenIcon },
  { value: "soft", label: "styleSoft", Icon: CloudIcon },
  { value: "blueprint", label: "styleBlueprint", Icon: DraftingCompassIcon },
  { value: "notebook", label: "styleNotebook", Icon: NotebookPenIcon },
] as const satisfies readonly {
  value: Style;
  label: ParseKeysWithoutVariables;
  Icon: LucideIcon;
}[];
