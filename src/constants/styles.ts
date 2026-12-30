import type { ParseKeysWithoutVariables } from "i18next";
import {
  AppWindowIcon,
  DraftingCompassIcon,
  type LucideIcon,
  MonitorIcon,
  NotebookPenIcon,
  TerminalIcon,
} from "lucide-react";

import type { Style } from "~/schemas/preferences";

// In the order they are offered. Each but the default has a file in styles/.
export const STYLES = [
  { value: "default", label: "styleDefault", Icon: AppWindowIcon },
  { value: "terminal", label: "styleTerminal", Icon: TerminalIcon },
  { value: "blueprint", label: "styleBlueprint", Icon: DraftingCompassIcon },
  { value: "notebook", label: "styleNotebook", Icon: NotebookPenIcon },
  { value: "desktop", label: "styleDesktop", Icon: MonitorIcon },
] as const satisfies readonly {
  value: Style;
  label: ParseKeysWithoutVariables;
  Icon: LucideIcon;
}[];
