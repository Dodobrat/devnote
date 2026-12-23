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
- The editor gets its text through `useEditorText`, never as the `value` of `CodeMirror`: that can put an older text back over what
  was just typed.
- An autosave does not invalidate the lists: `updateSavedNoteInCache` puts the saved note in the cache.

## Links to notes

- A link is stored as `[@Title](/note/<id>)` (`lib/notes/note-links.ts`), and the id is what counts. The editor shows it as a path
  from the folder of the note, worked out from the notes and folders there are: nothing in a text changes when something moves.
- Only a new title is written in the links to a note, so an exported file and the link to a deleted note have the last one.
- Which notes link to a note is read from their texts, not stored.

## Markdown drawn as rich text

- The text in the editor is the markdown that is stored. `lib/markdown-preview.ts` only decorates it, so no note is ever rewritten
  by opening it. A format that markdown (GFM) does not have, such as underline, is not offered. The one exception is a task in
  progress, `- [-]`: `lib/tasks.ts` teaches it to the parser and to the Enter key, and other apps show its mark as text.
- Text must not move when the cursor goes through it. A mark is always drawn as something of the same width (bullets, quotes),
  hangs in the margin (headings), or shows only while the cursor is in its own word (bold and the like). The address of a link and
  the markdown of an image show only when the selection is inside them. Nothing changes the height of a line.
- What the toolbar and the keys do is one table, `FORMATTING` (`lib/formatting.ts`), with its keys in `FORMATTING_KEYS`
  (`constants/keyboard.ts`). They stop the event: in the text Mod-b is bold and Mod-k a link, everywhere else they are the
  sidebar and the command palette. Code blocks are beside it (`setCodeBlock`), as they take a language; the toolbar and the
  completions offer the same ones (`CODE_BLOCKS`).
- The toolbar is a panel over the top of the text. The padding of `.cm-scroller` makes room for it, and is also how far from the
  top a line that is scrolled to stops.

## Links and their previews

- `findLink` (`lib/hyperlinks.ts`) says what link is at a position and whether it can be opened. The click, `Alt-Enter` and the
  preview all ask it, so an address that is not safe is never opened by one of them.
- The preview of a note (`lib/link-previews.ts`) is an editor that cannot be edited, with the same extensions, and `inert`: a
  task checked in it would not be saved. A web page has none, only its address: that would need a server.

## Images

- An image is a `Blob` in the `images` store, and the text has `![description](/image/<id>)` (`lib/notes/note-images.ts`). Never put the
  image itself in the text: every autosave writes all of it, and the list reads the text of every note.
- Deleting an image from a text, or a note, does not delete it from the store: it can come back with an undo.
  `imagesApi.deleteUnused` does that when the app starts, days later.
- An export has the images as files beside the notes, and an import reads them back under new ids.

## CodeMirror

- Extensions live in `lib/`, as module-level constants. A new array or object on each render makes CodeMirror configure itself
  again, so only what needs `t` is made in the component.
- Look in CodeMirror's own keymaps before adding a key binding: `basicSetup` has most of them. A shortcut of the editor is a
  `keymap` entry; one of the app is handled on the document (`lib/keyboard.ts`). When both have the same keys, the editor's is
  turned off in `lib/key-bindings.ts`.
- The search panel is a React root of its own inside the editor. CodeMirror owns its state: the panel reads the query from the
  view, dispatches changes to it, and renders on its updates. App providers do not reach it.
- The look is in `styles/code-editor.css`, with the theme's tokens. `lib/editor-themes.ts` only has the styles of the syntax.
