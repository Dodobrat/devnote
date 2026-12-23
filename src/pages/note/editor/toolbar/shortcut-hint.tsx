// What is left to press for a button of the toolbar, below it. It waits as the room for it does (`editor-toolbar.tsx`), so a
// shortcut pressed at once does not flash it.
export function ShortcutHint({ children }: React.PropsWithChildren) {
  return (
    <kbd
      aria-hidden
      className="pointer-events-none absolute inset-x-0 top-full animate-in text-center font-sans text-[0.6875rem] leading-5 font-medium whitespace-nowrap text-foreground delay-300 fade-in-0 fill-mode-backwards"
    >
      {children}
    </kbd>
  );
}
