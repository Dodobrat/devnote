import type { LucideIcon } from "lucide-react";

import {
  CommandGroup,
  CommandItem,
  CommandShortcut,
} from "~/components/ui/command";

export const ACTIONS_PREFIX = ">";

export type Action = {
  // For one whose label another one can have too.
  id?: string;
  label: string;
  Icon: LucideIcon;
  run: () => void;
  // Set for what is on or off.
  isChecked?: boolean;
  isDisabled?: boolean;
  shortcut?: string;
};

export function ActionGroup({
  heading,
  actions,
  onDone,
}: {
  heading: string;
  actions: readonly Action[];
  onDone: () => void;
}) {
  return (
    <CommandGroup heading={heading}>
      {actions.map(
        ({
          label,
          id = label,
          Icon,
          run,
          isChecked,
          isDisabled = false,
          shortcut,
        }) => (
          <CommandItem
            key={id}
            value={id}
            // The whole prompt has to be found in one text, in order: the prefix, then what comes after it.
            keywords={[`${ACTIONS_PREFIX} ${label}`]}
            disabled={isDisabled}
            data-checked={isChecked}
            onSelect={() => {
              onDone();
              run();
            }}
          >
            <Icon />
            {label}
            {shortcut && <CommandShortcut>{shortcut}</CommandShortcut>}
          </CommandItem>
        ),
      )}
    </CommandGroup>
  );
}
