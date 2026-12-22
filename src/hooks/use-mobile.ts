import { useMediaQuery } from "~/hooks/use-media-query";
import { getCssBreakpoint } from "~/lib/utils";

// Below the `md` breakpoint, where the sidebar is a sheet.
export function useIsMobile() {
  return !useMediaQuery(getCssBreakpoint("md").query);
}
