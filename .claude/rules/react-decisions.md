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

## Backup

- A backup (`lib/notes/backup.ts`) is a zip with everything in the database, to get it back as it was, with the same ids. An export is
  for other apps, and loses folders, looks and links. A new store, or a new field, goes in `schemas/notes/backup.ts` too.
  The settings are not in it.
- Restoring only adds (`backupApi.restore`). A note whose text is another one by now stays, and the text of the backup comes beside it as a
  copy. A note that is in the trash comes back, and stays in the trash too when its text there is another one.
- The reminder shows once every `BACKUP_REMINDER_DAYS`, and only with a change since the last backup.

## Other windows

- `writeInTransaction` tells the other tabs and windows which stores it wrote, and `useOtherWindows` reads those again there. So a
  write needs nothing of its own for it.
- A note open in two windows never loses text without a question: the draft is saved when its window loses the focus, and with changes in
  both, autosave stops until the user picks a text (`hasConflict` of `useDraft`).

## Activity

- The `activity` store has one entry per day, by the local date: the ids of the notes worked on and the seconds the app was used. It is
  what the activity page shows, and leaves the browser only in a backup the user makes.
- What was done with a note is not stored: the timeline works it out from these days, the date a note was created, and the trash. So a
  note deleted for good is only a number in it.
- The requests of the notes record a note in their own transaction. Only a new note, text or title counts, and a note counts once a
  day: autosave would make a count of saves meaningless.
- Time is counted by `lib/record-time.ts`, started in `main.tsx`, and only while the window has the focus and gets some input.

## Map of notes

- `pages/app/map/`. React renders the nodes and lines once per change of the notes. `lib/map-view.ts` places and moves them on the page itself:
  with state, each frame would render the whole map.
- The layout is ours (`lib/map-layout.ts`), without a library. A step compares every two notes: with 300 notes it takes 0.4 ms, and with 1000
  some 2 ms. It starts from the same places each time, so the same notes give the same map, and no place is stored. The opening is worked out before the
  first paint, and the browser animates it.
- The links in the text of a locked note are left out, as in the list of the notes that link to one.

## Locked notes

`lib/notes/note-lock.ts`. The lock keeps a note from being shown by accident, as while the screen is shared. It is no protection from
someone who looks in the database: the text is not encrypted, on purpose, and a dialog says so before every lock.

- What shows the text of a note leaves out one with `isLocked`, or asks `confirmUser` first: the page, the previews of links, the search in
  texts, templates and exports. New code that shows or copies the text does the same.
- The lock never costs a note. A passkey that is gone is replaced by a new one, and a device that can no longer unlock opens the note
  on a click.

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
