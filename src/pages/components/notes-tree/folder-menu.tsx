import { SidebarMenu } from "~/components/ui/sidebar";

// In rem, as every `depth` here. Padding instead of a margin: the item stays as wide as the sidebar, so there is no gap beside it to drop on.
export const getIndent = (depth: number) => ({
  paddingInlineStart: `${0.5 + depth}rem`,
});

// The room of a folder's chevron. What is in the folder is as much further in, so the icons of its notes and the chevrons of its
// folders are in one line, under the folder's own icon.
export const CHEVRON_WIDTH = 1.25;

// What is in the folder with this name and depth, along a line.
export function FolderMenu({
  name,
  depth,
  children,
}: React.PropsWithChildren<{ name: string; depth: number }>) {
  return (
    <SidebarMenu
      aria-label={name}
      // The line goes down from the middle of the folder's first icon, over the background of the items.
      className="relative pt-1 before:pointer-events-none before:absolute before:inset-y-0 before:left-(--folder-line) before:z-10 before:w-px before:bg-sidebar-border"
      style={{ "--folder-line": `${1 + depth}rem` } as React.CSSProperties}
    >
      {children}
    </SidebarMenu>
  );
}
