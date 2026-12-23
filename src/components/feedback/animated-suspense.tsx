import { Suspense, useId, ViewTransition } from "react";

// `Suspense` that crossfades from its fallback to its content. The shared `name` makes the two one element, so only that
// swap animates (`share`): a route change is left to the router's transition, and later updates of the content neither
// fade nor make React hold the next update back until a fade ends. What paints above it: `styles/view-transitions.css`.
export function AnimatedSuspense({
  fallback,
  children,
  ...props
}: React.SuspenseProps) {
  const name = useId();

  return (
    <Suspense
      fallback={
        <ViewTransition name={name} share="auto" default="none">
          {fallback}
        </ViewTransition>
      }
      {...props}
    >
      <ViewTransition name={name} share="auto" default="none">
        {children}
      </ViewTransition>
    </Suspense>
  );
}
