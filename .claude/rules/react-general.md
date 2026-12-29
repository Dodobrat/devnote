---
paths:
  - "src/**"
  - "*.config.ts"
  - "*.config.js"
---

# React: general

## Safety

- Never edit or format `src/routeTree.gen.ts`: the TanStack Router plugin writes it when Vite runs.
- Never commit `dist/`, `dev-dist/`, `.tanstack/` or `*.tsbuildinfo`.
- The browser of the developer has their real notes, at the address of the dev server. Never create, change or delete notes
  there while checking a change: use `npm run build` and `npx vite preview --port <another>`, which has a
  database of its own.
- Do not add a dependency for what the platform, an installed package or a few lines cover. Pin exact versions (no `^` or
  `~`), as every entry in `package.json` is.

## Verify

- After a change run, in this order: `npm run types`, `npm run rules:fix`. Fix what they report; do not disable
  rules or add `@ts-ignore` / `eslint-disable` to get green. A narrow `as` cast needs a comment saying why.
- A UI change is not done until it was seen working in the browser: the golden path and the error path, in light and dark
  theme, on a phone-sized and a desktop viewport.
- The developer often has a dev server running already. Check first and use it; stop only a process you started.
- `npm run build` before calling a change to `vite.config.ts`, `pwa.config.ts`, `src/sw.ts` or the bundle done.

## TypeScript

- `strict`, `noUncheckedIndexedAccess`, `verbatimModuleSyntax`, `noUnusedLocals/Parameters`. Type-only imports are marked `type`; ESLint enforces it.
- No `any`, also not one that comes from a library (`no-unsafe-*`); use `unknown` and narrow. No `!`. Derive types (`z.infer`, `React.ComponentProps<typeof Input>`, `Pick`) instead of
  writing the same shape twice.
- React types come from the global namespace (`React.ComponentProps`, `React.ReactNode`); import only runtime values (hooks,
  `Suspense`) from `"react"`.
- A string literal is compared only with a value typed as a union of literals, so a typo or a renamed value fails the type
  check. ESLint enforces it (`devnote/no-untyped-string-comparison`, `eslint-rules/`). Strings that the platform or
  a library types as `string` go through a typed helper: `isKey` for `event.key` (`lib/keyboard.ts`), and those of the editor in
  `react-editor.md`. ESLint fails on the untyped calls.
- Constant lookup tables and lists end in `as const satisfies <type>`: the literal types stay and every entry is checked. Maps
  over a union are `Record<Union, ...>`. Not a widening annotation (`: Foo[]`).
- Translation keys passed around as values are typed `ParseKeysWithoutVariables` / `ParseKeys` (from `i18next`), not `string`.

## Style

- Named exports only, except where a tool wants a default (config files). `routes/` files export `Route`. One component per
  concern. Names: the table in `CLAUDE.md`.
- `export function` for what a module exports; a helper inside a module or function is an arrow.
- Prefer long, descriptive names (`updateSavedNoteInCache`, not `sync`) so the code needs no comment to explain what it does.
- Two or more arguments go in one object.
- `~/` for anything outside the current feature folder, relative inside it. Import order is enforced by `simple-import-sort`,
  formatting and Tailwind class order by Prettier: run `npm run rules:fix`, do not hand-order.
- Event listeners are removed with an `AbortController` (`addEventListener(type, fn, { signal })`, then `abort()`), never
  `removeEventListener`.
- An app shortcut is an entry in `APP_HOTKEYS` (`constants/keyboard.ts`), registered with `useHotkey` of TanStack Hotkeys, never a
  `keydown` listener on the document: it also matches on a Cyrillic layout, and shows in the devtools. The keys of one widget (the arrows
  in the tree, Enter in a field) stay in its `onKeyDown`. Every shortcut, also one of the editor, is listed in
  `components/shortcuts/shortcut-groups.ts`.
- Random ids come from `uuid()` in `lib/utils.ts`, never `crypto.randomUUID()` directly: browsers only expose it in a secure
  context, so it is missing when the dev server is opened over a LAN address.

## React Compiler

It memoizes components and hooks. Do not add `useMemo`, `useCallback` or `React.memo` by default; add one only for a measured
problem, with a comment saying what was measured. The compiler silently skips a component that breaks the Rules of React:
render stays pure, props and state are never mutated, refs are not read during render.

## Comments

Only for a non-obvious why (a browser workaround, a library quirk, a decision that looks wrong). No narration, no commented-out
code. A comment must stay true when other code changes, so it does not repeat values kept in code, list the callers or members
of something, or restate a type. When code changes, fix or delete the comments it makes wrong in the same change.

## Done checklist

1. No hardcoded user-facing strings; they are in `locales/resources/en.ts`.
2. Loading, empty and error states exist for every read, and a failed write says so.
3. Keyboard and screen reader basics hold: labels, focus order, `aria-*` on custom controls.
4. It works without a network connection.
5. `npm run types` and `npm run rules:fix` are clean.
