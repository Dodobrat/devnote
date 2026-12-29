---
paths:
  - "src/api/**"
  - "src/queries/**"
  - "src/schemas/**"
  - "src/routes/**"
  - "src/pages/**"
  - "src/hooks/**"
  - "src/lib/**"
  - "src/store/**"
---

# React: data flow

`schemas/` (zod) and `api/` (IndexedDB) feed `queries/` (keys and `queryOptions`), which `routes/` (loaders) and `pages/`
(components) consume. A lower layer never imports a higher one.

## `api/`

- One file per feature with one exported `<feature>Api` object of arrow functions, imported directly. Nothing else in the app
  touches the database.
- Names start with the verb: `list` (everything), `search` (paged or filtered), `get`, `create`, `update`, `delete`; a domain
  action is a plain verb (`pin`, `move`).
- Arguments: none or exactly one, so a member can be a `mutationFn` as it is. One value is passed bare (`get(id)`), two or more
  go in one object (`move({ id, folderId, index })`).
- Every write goes through `writeInTransaction`: all of it is stored or none. Inside, await only requests of that transaction:
  IndexedDB commits it as soon as it waits for anything else. It also tells the other windows of the app what changed.
- What is written is parsed with its schema first, and so is what is read. Notes and folders are read with `storedNoteSchema`
  and `storedFolderSchema`, which repair what is wrong instead of throwing: a bad one must never hide the others or stop a change
  to them. So a write checks only the one it is about, not those it renumbers.
- A request the database has to refuse throws `StorageError("errorStorage...")` (`lib/errors.ts`), which carries the translation
  key. "Not there" that is a normal answer is `null` (`notesApi.get`).
- The stores are a contract with what users already have. A new store, index or field is a new `DATABASE_VERSION` with an
  `upgrade` step that keeps every note; never rename or delete a store, and never change the database's name.

## `queries/`

- Never inline `useQuery({ queryKey, queryFn })`. Every request has a `*QueryOptions()` builder, one request each, so every
  consumer shares one cache entry.
- One `*QueryKeys` factory per feature: `all → lists/details → list(filter)/detail(id)`, each an `as const` tuple that spreads
  its parent. Invalidate with the factory, never with string literals.
- Builders take no argument or exactly one (two or more values in one object).
- `select` gets a module-level function.
- `networkMode: "always"` is the default for queries and mutations (`main.tsx`): the data is local, and TanStack Query would
  otherwise pause them without a connection. Do not override it.

## `routes/`

- Thin: `beforeLoad` (redirects), `loader`, and `component: FooPage` / `pendingComponent: FooPagePending` from
  `pages/<route-path>/components/foo-page.tsx`. No markup, no data shaping. Folders group the routes (`note/new.tsx`), not dots
  in the file name.
- Pages read params with `getRouteApi("/note/$noteId")`, never by importing `Route`.
- A loader warms the cache: `void context.queryClient.query(fooQueryOptions()).catch(() => {})`, and the component's own query
  reports the error. `query()` replaces the deprecated `prefetchQuery`, `fetchQuery` and `ensureQueryData`. What a page cannot
  show anything without (the note) is awaited instead: it takes milliseconds, and a skeleton would only flash.
- State that follows the route is set by the route (`onEnter`, `onStay`), not by an effect in its page.
- An unknown address, and a note that is gone, show `RouteNotFound` inside the layout. There is no 404 route.
- Routes are code-split automatically (`autoCodeSplitting`): no `lazy()` for route components.

## Reading and writing

- Stored data only through TanStack Query: never `useState` + `useEffect` + a request, never copied into state. Derive during
  render. The one exception is the text being edited (`react-editor.md`).
- Read with `useSuspenseQuery(fooQueryOptions())` under `<AnimatedSuspense>` with a skeleton. `useQuery` only where Suspense does
  not fit (the command palette, whose field stays while the notes load), with a comment saying why.
- Mutations are inline in the component: `useMutation({ mutationFn: notesApi.update })`, and `onSuccess` invalidates what
  changed. One that several places need with the same consequences is a hook (`hooks/notes/use-delete-notes.ts`).
- A `mutationFn` is an `api/` member or one call to a `lib/` function that chains requests (`importNotes`).
- Requests go out from a query or a mutation function only, never from an effect or a bare handler.
- Show errors with `normalizeError(error, t)`, through `QueryError`, `MutationError` or `SectionErrorBoundary`.

## `schemas/`

- zod v4 (`import z from "zod"`). The schema and its `z.infer` type are exported together.
- Every schema is here, also those of the persisted atoms (`preferences.ts`) and of `validateSearch`, not where it is used.
- Messages are translation keys: from the global error map (`lib/zod-error-map.ts`), or `zodI18nKey("...")`, never literal text.

## Client state

In this order: derive it, `useState` in the component that needs it, lifted state, Jotai. An atom is for a setting that survives
a reload, or for state the sidebar shares with the page. A persisted one is an `atomWithValidatedStorage` (`store/utils.ts`) in
`store/atoms.ts` with its key in `storeKeys`. Users have their settings under those keys, so a key never changes. Never put stored
notes or form state in an atom.
