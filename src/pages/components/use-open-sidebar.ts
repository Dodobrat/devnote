import { useSidebar } from "~/components/ui/sidebar";

export function useOpenSidebar() {
  const { isMobile, setOpen, setOpenMobile } = useSidebar();

  return () => {
    if (isMobile) setOpenMobile(true);
    else setOpen(true);
  };
}
