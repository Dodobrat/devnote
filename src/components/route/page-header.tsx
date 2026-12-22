import { Separator } from "~/components/ui/separator";
import { SidebarTrigger } from "~/components/ui/sidebar";
import { useDocumentTitle } from "~/hooks/use-document-title";

// The bar on top of every page: the sidebar's button, then the title given as `children`.
export function PageHeaderBar({ children }: React.PropsWithChildren) {
  return (
    <header className="sticky top-safe-offset-0 z-40 mx-4 flex h-16 shrink-0 items-center gap-2 bg-background sticky-header-mask view-transition-header">
      <SidebarTrigger variant="outline" />
      <Separator
        orientation="vertical"
        className="data-vertical:h-6 data-vertical:self-center"
      />
      {children}
    </header>
  );
}

export function PageHeader({ title }: { title: string }) {
  useDocumentTitle(title);

  return (
    <PageHeaderBar>
      <h1 className="truncate text-3xl leading-tight font-extrabold">
        {title}
      </h1>
    </PageHeaderBar>
  );
}
