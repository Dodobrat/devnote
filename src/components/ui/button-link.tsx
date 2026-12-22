import { createLink } from "@tanstack/react-router";
import { type VariantProps } from "class-variance-authority";

import { buttonVariants } from "~/components/ui/button";
import { cn } from "~/lib/utils";

// A router link that looks like a button. Not Base UI's `Button` rendering a `Link`: it gives the link button semantics,
// so screen readers would announce a button that navigates.
function ButtonAnchor({
  variant,
  size,
  className,
  ...props
}: React.ComponentProps<"a"> & VariantProps<typeof buttonVariants>) {
  return (
    <a
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export const ButtonLink = createLink(ButtonAnchor);
