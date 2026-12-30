---
paths:
  - "src/components/**"
  - "src/pages/**"
  - "src/hooks/**"
  - "src/locales/**"
  - "src/**/*.css"
---

# React: UI

## Components

- `components/ui/` is generated: stock shadcn (`base-vega`, neutral) with the fewest changes. Compose it, do not hand-patch it.
  Its files stay complete: do not delete the parts nothing uses. The only edits are `t()` for its built-in text, `sidebarOpenAtom` as the state of the sidebar, `useHotkey` for its shortcut, safe areas, dialogs that scroll, and container queries instead of `sm:`/`md:` (see Styling). Add one
  with `npx shadcn@latest add <name>`, then `npm run ui:theme src/components/ui/<name>.tsx` (drops `dark:` classes),
  `npm run lint:tw-canonical -- --fix` and `npm run rules:fix`, and review the diff. It is built on Base UI, not Radix: `render`
  instead of `asChild`.
- UI of one route stays in `pages/<route-path>/components/`. It moves to `components/` when a second route needs it, not before;
  what belongs to a domain goes in `components/<domain>/` (`notes/`), anything else in the folder of its kind (`buttons/`,
  `dialogs/`, `feedback/`, `shortcuts/`).
- A component never defines another one inside itself: it would remount on every render.
- Props extend the underlying element (`React.ComponentProps<typeof Input>`), spread `...rest`, and merge classes with `cn()`
  from `cn`. `ref` is a normal prop in React 19; no `forwardRef`. Read context with `use()`.
- Composition over boolean props: past two or three flags, split into parts or explicit variants.
- A link that looks like a button is a `ButtonLink`. Never `Button` with `render={<Link />}`: Base UI then gives the link
  `role="button"`, and screen readers announce a button.
- An icon button is an `IconActionButton` (tooltip and accessible name in one), one that opens a menu an `IconMenuTrigger`, one
  that sends a request a `PendingButton`. Any other icon with a tooltip, such as a link, goes in a `ButtonTooltip`.
- Conditional rendering with a number uses a comparison (`count > 0 && ...`): `0` is rendered.

## Dialogs

- A `TitledDialog` on every screen size; no drawers. A question before something is lost is a `ConfirmDialog`, and a
  `ConfirmMutationDialog` when the answer sends a request.
- Long content goes in `DialogBody`, which scrolls between the header and the footer.
- A dialog opened from a menu is rendered next to the menu, not in it: the menu unmounts when it closes.

## Effects

- `useEffect` only syncs with something outside React (timers, subscriptions, DOM APIs) and always cleans up. Derived values are
  computed in render, reactions to a user's action belong in its handler, state that follows the route is set by the route, and
  resetting state is a `key`.
- Read the latest props or state in an effect without re-running it with `useEffectEvent`.
- Subscribe to external values with `useSyncExternalStore` (`hooks/use-media-query.ts`), not an effect that copies them to state.

## Styling

- Tailwind utilities and the theme tokens (`bg-muted`, `text-muted-foreground`). No CSS modules, no inline `style` for static
  values, no raw hex or rgb.
- No `dark:` classes; ESLint fails on them. Light and dark differ only in the values of the tokens in `styles/index.css`.
- `styles/index.css` keeps the shape the shadcn CLI writes: every variable in both `:root` and `.dark`, stock values. App tokens
  are only what shadcn lacks. No token that is another one at some opacity (`bg-primary/10`).
- The palettes the user picks from are in `styles/palettes.css`, which sets the same tokens again. A new one is a hue there, an
  entry in `paletteSchema` and one in `constants/palettes.ts`.
- A style of the user is the look apart from light, dark and palette: a file in `styles/`, as `terminal.css` and
  `notebook.css`, an entry in `styleSchema` and one in `constants/styles.ts`. It changes tokens, not components, so shadows are `shadow-xs` to `shadow-lg` and never written out in a class.
- `styles/typeset.css` is shadcn's typeset, for rendered markdown (`className="typeset"`): do not edit it, except that its text
  size follows the container. App-wide `@utility`
  go in `utilities.css`, the CSS of a feature in `<feature>.css`.
- Conditional classes go through `cn()`, never a template literal. Tailwind only sees complete class names: no `bg-${color}-500`.
- No `sm:`/`md:` or other width media queries: narrow first, then `@xs:`/`@md:` of the nearest `@container` (`PageContent` and
  the dialog popups are one). An element cannot query itself, and without a container above it the variant never applies. What is
  fixed to the screen has no container: size it with `max-w-*` or `clamp()`. Only `useIsMobile`, which picks the sidebar or its
  sheet, reads the screen's width. Media queries stay for what is not a size (`pointer`, `prefers-*`, `print`).
- Fixed edges respect the safe area (`pt-safe`): the app is installed on phones. In a `calc()` it is `var(--twsa-inset-top)`, not
  `env()`, and the height of the screen is `var(--screen-height)`, not `100svh`: iOS needs corrections of both (`styles/index.css`).

## Loading, empty, error

- `<AnimatedSuspense>` with a skeleton for loading, inside a `SectionErrorBoundary` when the rest of the page should stay up. A
  skeleton mirrors its UI; a layout change updates it in the same change.
- Route-level failures are handled by `RouteError` and `RouteNotFound` (defaults in `main.tsx`): do not wrap pages again.
- An error a user can act on is shown in place, and in a dialog always inside it. Toasts report what happened elsewhere, or what
  has no place left (the menu it came from is closed).

## i18n

- The app is in English only, but no user-visible string is hardcoded, including `aria-label`, `placeholder`, `title` and toasts.
  Keys go in `locales/resources/en.ts`, under their feature's comment. Not in there: the changelog and the markdown the
  completions insert.
- A second language is a file in `locales/resources/` typed `satisfies Record<keyof typeof en, string>`, an entry in
  `locales/i18n.ts`, a persisted setting to pick it, `<html lang>`, and the `locale` of every `date-fns` `format`.
- Interpolate (`t("key", { name })`), never concatenate translated fragments. Plurals use `_one` / `_other`.
- Dates: `date-fns` `format`.

## Animation

- Follow the `vercel-react-view-transitions` skill: React's `<ViewTransition>`, which only runs inside `startTransition`,
  `<Suspense>` or `useDeferredValue`. Subtle, and no animation libraries.
- What can sit over animated content takes its layer from `styles/view-transitions.css`: the page's `z-index` does not count during
  a transition.
- Small motion inside one component is a CSS `transition`.
- The splash is in `index.html` and leaves with `lib/splash.ts`: its logo flies to the one in the sidebar, so both are drawn the
  same (`components/brand/logo.tsx`).

## Accessibility and performance

- A setting that is on or off is a `Switch`. A choice of a few is a `ToggleGroup`, not tabs: tabs switch panels. One of more than
  fit beside each other on a phone is a `Select`.
- Everything works with the keyboard alone: this is an app for people who avoid the mouse.
- Interactive elements are real `button`/`a`, with visible focus. Icon-only buttons have an accessible name; decorative icons
  need nothing.
- Icons come from `lucide-react`, by their `FooIcon` names.
- What is heavy and rarely used is loaded when it is needed (`await import("jszip")`). Long lists paginate.
