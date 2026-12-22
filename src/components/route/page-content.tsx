import { cn } from "cn";
import { useAtomValue } from "jotai";

import { containedWidthAtom } from "~/store/atoms";

export function PageContent({ children }: React.PropsWithChildren) {
  const isContainedWidth = useAtomValue(containedWidthAtom);

  return (
    <div
      className={cn(
        "@container mx-auto w-full max-w-full p-4 transition-[max-width]",
        isContainedWidth && "max-w-[80ch]",
      )}
    >
      {children}
    </div>
  );
}
