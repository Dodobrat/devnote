---
paths:
  - "src/**"
  - "pwa*.ts"
---

# React: standing decisions

Patterns that hold across features. Where code follows one in a way that looks like a gap or a bug, a comment there says so.

## CSS first

Look for a CSS-only solution before reaching for JS: `:has()`, `:focus-within`, container queries, `sticky`, `<details>`,
`popover`. No state, effects, listeners or re-renders. Use JS only for what CSS cannot do, and say why.

## Measure before optimizing

No manual memoization, lazy rendering, virtualization or caching on suspicion. Profile first (React Profiler, the browser's
Performance tab), fix only what shows up, and say in a comment what was measured.

## Smallest change that solves it

Extend what exists before adding a file, a layer or an option. No abstraction for a single caller, no setting nobody asked for.
Two similar pieces can stay; extract on the third.

## Browser bugs

A workaround is scoped to where the bug happens (a `@supports` or `@media` condition), and its comment names the bug (a tracker
link) and when it can go. Never change the app's own layout to hide one.

## Stored client data

The app is in use. Notes, folders and settings that people already have must keep working: the database and the storage keys change
only as `react-data.md` says. What is read from local storage may be old, hand-edited or missing: parse it and fall back.

## Trash

- `notesApi.delete` moves a note to the `trash` store, as it was, for `TRASH_DAYS`. It is a store of its own, not a flag on the note, so
  nothing that reads notes has to leave out the deleted ones.
- What reads the text of every note to change or keep something reads those in the trash too: the titles in links, and the images
  in use. A restored note has to be as good as one never deleted.

## The copy in a folder

`lib/notes/mirror-notes.ts` keeps a copy of the notes in a folder the user picked, after every mutation. It goes one way: what is
changed in the folder is never read back.

- The folder can be a repository with files of the user. Only what is in the `files` of the `mirror` store was written by the app,
  and only that is overwritten or deleted. A path is stored before its file is written.
- That list is in the database and never in the folder: when the browser loses its data, an app without notes must not take
  the files for its own and delete the last copy.
- After an error nothing is deleted in that run.

## Templates

- A template of the user is a note in the templates folder, so all that works for notes (images, trash, export, search) works for
  it. Those of the app are text in `constants/note-templates.ts`, and are never stored as notes.
- A new note starts from one with `templateId` in its address. The text of the template counts as the saved one, so leaving
  before a change asks nothing, and nothing is stored until the user saves.

## Drag and drop

- A note or folder is in one folder (`folderId`, `parentId`). The top level, the pinned notes and the templates are folders too, but only their
  ids exist (`constants/folders.ts`): they are not in the `folders` store. Pinned means being in that folder, there is no flag.
- In a folder, the folders come first, then the notes. Each kind keeps its own `order`, without gaps.
- `buildNoteTree` shows what is in a folder that is gone at the top level: a note is never stored but not shown. Deleting a folder
  moves what is in it one level up, and never deletes a note.
- Where a drag lands is decided in `getDrop` (`lib/notes/note-tree.ts`), not by dnd-kit, and shown as a line or a highlighted
  folder: the items do not shift. dnd-kit is for the pointer only. Whatever can be dragged also moves from its menu and with keys.

## PWA

- `src/sw.ts` serves page loads network first, so a reload always gets the newest version; the precached shell is only the offline
  fallback. Do not switch navigation to cache first. Everything a page needs is precached, fonts included, and so is Excalidraw: the first
  visit is online anyway, and drawings have to work offline after it. Only its translations and its font for Chinese and
  Japanese (12 MB) are left out (`pwa.config.ts`).
- A new service worker waits until the user accepts the update toast (`useServiceWorkerPrompt`). Nothing else reloads the page: it
  could cost unsaved text.
- Icons are generated: edit the SVGs in `public/`, then run `npm run codegen:pwa-assets`. Do not edit the PNGs.
