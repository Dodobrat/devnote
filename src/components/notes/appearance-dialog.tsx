import { useTranslation } from "react-i18next";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CircleIcon, FolderIcon, StickyNoteIcon } from "lucide-react";

import { foldersApi } from "~/api/notes/folders";
import { notesApi } from "~/api/notes/notes";
import { IconActionButton } from "~/components/buttons/icon-action-button";
import { DialogBody } from "~/components/dialogs/dialog-body";
import { MutationError } from "~/components/feedback/mutation-error";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog";
import type { TreeItem } from "~/lib/notes/note-tree";
import { folderQueryKeys } from "~/queries/notes/folders";
import { noteQueryKeys } from "~/queries/notes/notes";
import {
  type Appearance,
  itemColorSchema,
  itemIconSchema,
} from "~/schemas/notes/appearance";

import { ITEM_COLORS, ITEM_ICONS, ItemIcon } from "./item-icon";

type AppearanceDialogProps = {
  item: TreeItem & Appearance;
  name: string;
  open: boolean;
  onClose: () => void;
};

export function AppearanceDialog({
  item,
  name,
  open,
  onClose,
}: AppearanceDialogProps) {
  const { t } = useTranslation();

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="wrap-anywhere">
            {t("appearanceTitle", { name })}
          </DialogTitle>
          <DialogDescription>{t("appearanceDescription")}</DialogDescription>
        </DialogHeader>
        <AppearanceOptions item={item} />
      </DialogContent>
    </Dialog>
  );
}

// What is picked is saved at once, and the dialog stays open to try another.
function AppearanceOptions({ item }: Pick<AppearanceDialogProps, "item">) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { type, id, icon, color } = item;

  const saveMutation = useMutation({
    mutationFn: async (change: Partial<Appearance>) => {
      if (type === "note") await notesApi.update({ id, ...change });
      else await foldersApi.update({ id, ...change });
    },
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: type === "note" ? noteQueryKeys.all() : folderQueryKeys.all(),
      }),
  });

  return (
    <DialogBody className="flex flex-col gap-4">
      <OptionGroup label={t("appearanceIcon")}>
        {[null, ...itemIconSchema.options].map((option) => (
          <IconActionButton
            key={option}
            label={t(option ? ITEM_ICONS[option].label : "appearanceDefault")}
            variant={option === icon ? "default" : "outline"}
            aria-pressed={option === icon}
            onClick={() => saveMutation.mutate({ icon: option })}
          >
            <ItemIcon
              item={{ icon: option, color }}
              DefaultIcon={type === "note" ? StickyNoteIcon : FolderIcon}
            />
          </IconActionButton>
        ))}
      </OptionGroup>
      <OptionGroup label={t("appearanceColor")}>
        {[null, ...itemColorSchema.options].map((option) => (
          <IconActionButton
            key={option}
            label={t(option ? ITEM_COLORS[option].label : "appearanceDefault")}
            variant={option === color ? "default" : "outline"}
            aria-pressed={option === color}
            onClick={() => saveMutation.mutate({ color: option })}
          >
            {/* The color is what is picked here, so it also stays in forced colors mode. */}
            <span className="contents forced-color-adjust-none [&_svg]:fill-current">
              <ItemIcon
                item={{ icon: null, color: option }}
                DefaultIcon={CircleIcon}
              />
            </span>
          </IconActionButton>
        ))}
      </OptionGroup>
      <MutationError error={saveMutation.error} />
    </DialogBody>
  );
}

function OptionGroup({
  label,
  children,
}: React.PropsWithChildren<{ label: string }>) {
  return (
    <div role="group" aria-label={label} className="grid gap-2">
      <p aria-hidden className="text-sm font-medium">
        {label}
      </p>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}
