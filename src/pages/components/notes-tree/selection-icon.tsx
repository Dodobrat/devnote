import { SquareCheckBigIcon, SquareIcon, SquareMinusIcon } from "lucide-react";

import { ITEM_COLORS } from "~/components/notes/item-icon";
import type { NotesSelection } from "~/store/atoms";

const CHECKED_COLORS = {
  delete: "text-destructive",
  export: ITEM_COLORS.blue.className,
} as const satisfies Record<NotesSelection["action"], string>;

// The checkbox of a note or a folder. Once checked, its color tells what the notes are picked for.
export function SelectionIcon({
  action,
  checked,
}: Pick<NotesSelection, "action"> & { checked: boolean | "mixed" }) {
  if (!checked) return <SquareIcon />;
  const Icon = checked === "mixed" ? SquareMinusIcon : SquareCheckBigIcon;
  return <Icon className={CHECKED_COLORS[action]} />;
}
