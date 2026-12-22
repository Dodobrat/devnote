import { useMediaQuery } from "~/hooks/use-media-query";

// Below Tailwind's `md`, where the sidebar is a sheet.
export function useIsMobile() {
  return !useMediaQuery("(min-width: 48rem)");
}
