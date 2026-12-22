---
paths:
  - "src/pages/note/**"
  - "src/styles/code-editor.css"
---

# React: the editor

- The two note pages (a note, a new one) are each a `NoteEditor` with their own way to save. What differs
  between them is in the page, never a check of the route inside a shared component.
- `useDraft(savedText)` holds the text being edited, and is the only copy of stored data in state. Text saved elsewhere comes in
  only while the user has no changes of their own. A page is keyed by the note's id, so no draft reaches another note.
- Nothing may lose what was typed: a save that fails shows an error and keeps the draft, and `UnsavedChangesGuard` holds a
  navigation until the draft is saved (autosave on) or the user decides (off). Code that navigates away on purpose, after a
  create or a delete, passes `ignoreBlocker`.
- An autosave does not invalidate the lists: `updateSavedNoteInCache` puts the saved note in the cache.

## Links to notes

- A link is stored as `[@Title](/note/<id>)` (`lib/notes/note-links.ts`), and the id is what counts. The editor shows it as a path
  from the folder of the note, worked out from the notes and folders there are: nothing in a text changes when something moves.
- Only a new title is written in the links to a note, so an exported file and the link to a deleted note have the last one.
- Which notes link to a note is read from their texts, not stored.

## CodeMirror

- Extensions live in `lib/`, as module-level constants. A new array or object on each render makes CodeMirror configure itself
  again, so only what needs `t` is made in the component.
- Look in CodeMirror's own keymaps before adding a key binding: `basicSetup` has most of them. A shortcut of the editor is a
  `keymap` entry; one of the app is handled on the document (`lib/keyboard.ts`). When both have the same keys, the editor's is
  turned off in `lib/key-bindings.ts`.
- The search panel is a React root of its own inside the editor. CodeMirror owns its state: the panel reads the query from the
  view, dispatches changes to it, and renders on its updates. App providers do not reach it.
- The look is in `styles/code-editor.css`, with the theme's tokens. `lib/editor-themes.ts` only has the styles of the syntax.
