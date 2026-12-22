type PageSectionProps = React.PropsWithChildren<{
  title: string;
  description: string;
}>;

export function PageSection({
  title,
  description,
  children,
}: PageSectionProps) {
  return (
    <section className="flex flex-col items-start gap-2">
      <header>
        <h2 className="text-lg font-semibold @md:text-xl">{title}</h2>
        <p className="text-muted-foreground">{description}</p>
      </header>
      {children}
    </section>
  );
}
