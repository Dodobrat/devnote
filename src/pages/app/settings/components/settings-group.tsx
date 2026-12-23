import { FieldGroup } from "~/components/ui/field";

export function SettingsGroup({
  title,
  children,
}: React.PropsWithChildren<{ title: string }>) {
  return (
    <section className="grid gap-2">
      <h2 className="px-4 text-sm font-medium text-muted-foreground">
        {title}
      </h2>
      <FieldGroup className="gap-0 divide-y overflow-hidden rounded-xl border bg-card text-card-foreground">
        {children}
      </FieldGroup>
    </section>
  );
}
