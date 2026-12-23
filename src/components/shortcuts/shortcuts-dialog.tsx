import { useTranslation } from "react-i18next";

import { DialogBody } from "~/components/dialogs/dialog-body";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog";

import { SHORTCUT_GROUPS } from "./shortcut-groups";
import { ShortcutKey } from "./shortcut-key";

type ShortcutsDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function ShortcutsDialog({ open, onOpenChange }: ShortcutsDialogProps) {
  const { t } = useTranslation();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle>{t("shortcutsTitle")}</DialogTitle>
          <DialogDescription>{t("shortcutsDescription")}</DialogDescription>
        </DialogHeader>
        {/* Focusable, so the keys scroll it: there is nothing in it to focus. */}
        <DialogBody
          tabIndex={0}
          role="region"
          aria-label={t("shortcutsTitle")}
          className="gap-8 outline-none @2xl:columns-2"
        >
          {SHORTCUT_GROUPS.map(({ title, shortcuts }) => (
            <section key={title} className="mb-6 break-inside-avoid">
              <h3 className="mb-1 font-medium text-muted-foreground">
                {t(title)}
              </h3>
              <dl className="divide-y">
                {shortcuts.map(({ label, keys }) => (
                  <div
                    key={label}
                    className="flex items-center justify-between gap-4 py-1.5"
                  >
                    <dt>{t(label)}</dt>
                    <dd className="flex shrink-0 gap-1">
                      {keys.map((key) => (
                        <ShortcutKey key={key} className="ml-0 tracking-normal">
                          {key}
                        </ShortcutKey>
                      ))}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}
