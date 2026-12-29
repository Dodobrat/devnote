# DevNote

An offline, installable notes app for developers: markdown notes in a CodeMirror editor, driven by the keyboard. React 19 +
TypeScript strict + Vite, TanStack Router (file-based) / Query / Form / Hotkeys, zod, Jotai, Tailwind v4, shadcn on Base UI
(`base-vega`), CodeMirror 6, i18next. The alias `~/*` is `src/*`.

There is no back-end. Notes and folders live in the user's own browser (IndexedDB), and that is their only copy: a bug in
`api/` can lose them for good. Settings live in local storage.

Detailed rules load by path from `.claude/rules/`:

- `react-general.md`: safety, checks, TypeScript, style, comments
- `react-data.md`: `api/`, `queries/`, `schemas/`, `routes/`, mutations, client state
- `react-ui.md`: components, styling, loading/empty/error states, i18n, animation, accessibility
- `react-forms.md`: the form system
- `react-editor.md`: the note pages and CodeMirror
- `react-decisions.md`: standing decisions (CSS first, measure first, stored data, PWA)

# Skills

Unless the user says otherwise, invoke `caveman`, `ponytail` and `modern-web-guidance` with the Skill tool, when available,
before any task:

- `caveman`: terse replies. Code, comments, commits and docs stay in normal prose.
- `ponytail`: the smallest change that fully solves the task.
- `modern-web-guidance`: current web platform practices for HTML, CSS and client-side JS.

The others, in `.claude/skills/`, when the task calls for them:

- `vercel-react-best-practices` and `vercel-composition-patterns`: when writing or refactoring React. Skip the Next.js and
  server parts, this is a Vite client.
- `vercel-react-view-transitions`: for any animation work.
- `web-design-guidelines`: when reviewing UI or accessibility.
- `writing-guidelines`: when reviewing docs or UI text.

Look up library questions in current docs (`npx ctx7@latest`) instead of answering from memory. The versions here are newer
than most training data. Never put anything about the user or their notes in a query.

# Folders

```
api/         the only place that touches IndexedDB. database.ts opens it, <domain>/<feature>.ts has its requests
queries/     query key factories + queryOptions() builders. Mirrors api/
schemas/     zod schemas + z.infer types. No React
routes/      TanStack Router files. Thin: beforeLoad/loader + component. Folders group the routes
pages/       the UI of the routes, the path mirrors the route: pages/<route-path>/{components,hooks,lib}/
components/  UI used by two or more routes, grouped by what it is: buttons/, dialogs/, feedback/ (loading and errors), shortcuts/,
             notes/, brand/. ui/ is generated shadcn, form/ the form system, route/ the page shell
hooks/       hooks used by two or more routes. notes/ has those of the notes domain
lib/         pure logic, no components
constants/   values only, one file per concern
store/       Jotai atoms, their storage keys, and utils.ts to make a persisted one
locales/     i18n.ts and resources/en.ts, the text of the UI
styles/      global CSS, index.css is the entry
main.tsx     the entry: the router, the query client and the providers
```

A lower layer never imports a higher one: `schemas` → `api` → `queries` → `routes`/`pages`. A page folder never imports
another page folder's code; what two pages share moves to the shared folders. `pages/components/` is the root layout's own:
`sidebar/`, `notes-tree/` (the notes and folders in it) and `command-palette/`, with what they share beside these folders.
Routes in one folder that are one feature share one page folder (`pages/note/`).

A part of a page that has several files gets a folder named after it, with its components, hooks and logic together, instead of
spreading them over `components/`, `hooks/` and `lib/`: `pages/note/editor/` (`react-editor.md`), `pages/components/sidebar/`. A file
is split when it has parts that are understood on their own, not for its length, and a helper with one user stays in its file.

No `index.ts` barrels anywhere: import the file itself, so only what is used is loaded. No `utils/`, `helpers/`, `services/` or
`types/` folders.

# Names

| What              | Name                                          | Example                 |
| ----------------- | --------------------------------------------- | ----------------------- |
| Folder, file      | kebab-case, named after its main export       | `note-actions-menu.tsx` |
| Component         | PascalCase                                    | `NoteActionsMenu`       |
| Page              | `<name>-page.tsx` → `<Name>Page`              | `note-page.tsx`         |
| Its pending state | `<Name>PagePending`, in the same file         | `NotePagePending`       |
| Hook              | `use-*.ts` → `use*`                           | `use-draft.ts`          |
| Requests          | `<feature>Api`, members start with a verb     | `notesApi.list`         |
| Query options     | `<feature>QueryOptions`, `<feature>QueryKeys` | `noteQueryOptions`      |
| Schema and type   | `<name>Schema`, `<Name>`                      | `noteSchema`, `Note`    |
| Atom              | `<name>Atom`                                  | `autosaveAtom`          |
| Boolean           | `is`/`has`/`can` + what it says               | `isDirty`               |
| Constant          | SCREAMING_SNAKE_CASE                          | `AUTOSAVE_DEBOUNCE_MS`  |
| Translation key   | camelCase, prefixed by feature                | `notesImportTitle`      |

Route files are named by TanStack Router (`$noteId.tsx`, `__root.tsx`).

# Adding a feature

1. `schemas/<domain>/<feature>.ts`: zod schema and types.
2. `api/<domain>/<feature>.ts`: the requests. A new store or index needs a new database version (`react-data.md`).
3. `queries/<domain>/<feature>.ts`: key factory and `*QueryOptions()` builders.
4. `routes/<path>.tsx`: loader and the page component.
5. `pages/<path>/components/<name>-page.tsx`: the UI, with loading, empty and error states.
6. Every string in `locales/resources/en.ts`.
7. What users notice goes in `pages/app/changelog/changelog.md`, under the date of the release.

Reference feature: notes (`schemas/notes/notes.ts`, `api/notes/notes.ts`, `queries/notes/notes.ts`,
`routes/note/$noteId.tsx`, `pages/note/components/note-page.tsx`).

# Commands

- `npm run dev`: the dev server. An address without notes gets example ones (`lib/notes/seed-notes.ts`)
- `npm run types`: the type check
- `npm run rules:fix`: ESLint, then Prettier
- `npm run lint:tw-canonical -- --fix`: Tailwind classes in their canonical form
- `npm run ui:theme <files>`: fits added shadcn components to the theme
- `npm run build`: type check and production build

Run `npm run types` and `npm run rules:fix` before every commit.
