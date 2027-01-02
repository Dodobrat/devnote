---
paths:
  - "src/pages/note/**"
  - "src/styles/code-editor.css"
---

# React: the editor

`pages/note/components/` has the pages and what is around the editor, `pages/note/hooks/` the draft and its autosave. The editor
itself is `pages/note/editor/`, and the paths below start there unless they name a top folder of `src/`:

- `code-editor.tsx` puts it together. What has no folder of its own is beside it: themes, key bindings, line numbers,
  `drop-zone.ts`, which shows where a drag lands, and `syntax-tree.ts`, which finds nodes in the parsed text.
- `toolbar/`: the toolbar over the text and its menus.
- `panels/`: the search and go to line, between the toolbar and the text. `editor-panel.tsx` has what they share.
- `formatting/`: the commands that change the text. `formatting.ts` is the table of them, the other files have one kind each.
- `markdown/`: the language, its completions, and how it is drawn.
- `links/` and `images/`: all there is about each, with the hook that gives them the stored notes and images.
- `boards/`: the drawings, made with Excalidraw.
- `task-boards/`: draws a list of tasks as a board.
- `headings/`: folds the sections of a note, and shows its contents beside the text.
- `footnotes/`: their syntax, the commands and the preview.
- `code-runner/`: runs the JavaScript blocks and shows their results.
- `paste/`: turns pasted text with formats into markdown.

- The two note pages (a note, a new one) are each a `NoteEditor` with their own way to save. What differs
  between them is in the page, never a check of the route inside a shared component.
- `useDraft(savedText)` holds the text being edited, and is the only copy of stored data in state. Text saved elsewhere comes in
  only while the user has no changes of their own. A text the page itself sends to be saved goes to `addSentText`, so it is not
  taken for one from elsewhere when it comes back. With changes in both, `hasConflict` holds the autosave until the user decides. A page is keyed by the note's id, so no draft reaches another note.
- Nothing may lose what was typed: a save that fails shows an error and keeps the draft, and `UnsavedChangesGuard` holds a
  navigation until the draft is saved (autosave on) or the user decides (off). Code that navigates away on purpose, after a
  create or a delete, passes `ignoreBlocker`.
- The editor gets its text through `useEditorText`, never as the `value` of `CodeMirror`: that can put an older text back over what
  was just typed.
- An autosave does not invalidate the lists: `updateSavedNoteInCache` puts the saved note in the cache.

- Line numbers are per note, in local storage (`numberedNotesAtom`). They hang in the margin, drawn by `line-numbers.ts` and
  not by CodeMirror's gutter, which is a column of its own. Only where the margin is too narrow for them does the text make room.

## Zen mode

- `zenModeAtom` hides the sidebar, the bar of the note and the contents. It is not stored, goes from note to note, and ends on
  any other page or when something opens the sidebar. It never writes the settings of what it hides, so leaving it brings back
  what was there.
- What can cost text stays: the errors of a save and the conflict of two windows. Of the actions only `zenActions` do.
- The toolbar moves from over the text to the strip that takes the place of the bar (`zen-bar.tsx`), through a portal
  (`toolbarSlot`), and looks as the buttons beside it.

## Links to notes

- A link is stored as `[@Title](/note/<id>)` (`lib/notes/note-links.ts`), and the id is what counts. The editor shows it as a path
  from the folder of the note, worked out from the notes and folders there are: nothing in a text changes when something moves.
- Only a new title is written in the links to a note, so an exported file and the link to a deleted note have the last one.
- A note dragged from the sidebar is dropped in the text as a link, and a link in the text is moved the same way (`setDraggedLink`). The editor only knows the drag events of
  the browser: `drag-note-to-text.ts` of the notes tree sends them, as dnd-kit has none.
- During such a drag the link shows in the text. Where it lands is worked out as if it did not (`findLandingPosition`): the text it
  moves would run away from the pointer.
- Which notes link to a note is read from their texts, not stored.

## Markdown drawn as rich text

- The text in the editor is the markdown that is stored. `markdown/markdown-preview.ts` only decorates it, so no note is ever
  rewritten by opening it. A format that markdown (GFM) does not have, such as underline, is not offered. The exceptions are a task in
  progress, `- [-]`, which `markdown/tasks.ts` teaches to the parser and to the Enter key, and a highlight, `==text==`
  (`markdown/highlight.ts`). Other apps may show their marks as text.
- Text moves as little as possible when the cursor goes through it. A mark is always drawn as something of the same width
  (bullets, quotes), or shows only while the cursor is in its own word (bold and the like) or line (headings, the marks of a code
  block). The address of a link and the markdown of an image show only when the selection is inside them. No mark is higher than
  the text of its line.
- A code block is drawn, and can be run, only once it has its closing mark. Until then it is text, as it goes on to the end of the note.
- A table (`markdown/table-decorations.ts`) stays lines of text. Each line is a grid with the same columns, worked out from the text of the
  whole table, never measured: CodeMirror has only the rows in view in the page. Its cells are `outerDecorations`, so no other
  decoration splits one. What is added directly in such a line would be a cell of the grid.
- What the toolbar and the keys do is one table, `FORMATTING` (`formatting/formatting.ts`), with its keys in `FORMATTING_KEYS`
  (`constants/keyboard.ts`). They stop the event: in the text Mod-b is bold, everywhere else it is the sidebar. While Mod is
  held in the text, the toolbar shows what is left to press below its buttons (`toolbar/use-held-modifiers.ts`).
  Code blocks are beside it (`formatting/code-blocks.ts`), as they take a language; the toolbar and the completions offer the same ones (`CODE_BLOCKS`), and so does the menu in each block (`markdown/code-language-menu.tsx`).
- The toolbar is a panel over the top of the text. The padding of `.cm-scroller` makes room for it, and is also how far from the
  top a line that is scrolled to stops. At the bottom that is its `scroll-padding-bottom`, never
  in percent: `code-editor.tsx` reads it, and would get no number.
- A comment is an HTML one, `<!-- text -->`, which other apps leave out. It is drawn as `// text`. Its command is not CodeMirror's own, which
  only takes whole lines (`formatting/comments.ts`).

## Task boards

- A board is a list of tasks between the comments `<!-- task-board -->` and `<!-- /task-board -->` (`task-boards/`): the text stays valid markdown, and
  which lists are boards is kept, exported and undone with it. Nothing else is stored, so the order in a column is that of the lines.
- A board can have no tasks: then nothing is between the comments. As text it becomes a list with one empty task, or there would be nothing left to switch back.
- An added task is a line after all the others, so it is the last of its column too. It is in the note right away, and is deleted again when its
  editor closes without text (`discardEmptyTask`). Whatever closes that editor on purpose has to call it. A nested one is in the middle of the text, so
  what is known by its place after it has to be mapped (`getOffset`).
- What is folded (the nested tasks of a card, the column of the done tasks) is in the `BoardMemory` of the board, not in the text: it is there while the note
  is open. Long ones start folded, and nothing folds by itself later.
- A card is a task with those nested in it, so what is dragged is what moves in the text. Its own state never follows from theirs. A task nested in an
  item without a checkbox is a card too, and changes places only with its siblings.
- A comment on the line right above the list is the title of the board. It is an ordinary comment, outside the marks, so it stays with the list when
  that is shown as text.
- A move changes the character in the brackets of the task, and puts its lines next to those of a neighbor in its new column (`move-task.ts`), only when
  they are not already in that order. The numbers and empty lines of the list stay in their places, also when a task is deleted. Where a drag lands is decided in `task-drop.ts`, not by dnd-kit.
- A click on a card focuses it, one beside the cards leaves the focus in the text. The up and down arrows go from the text into a board, and out of it
  past the first card of a column, or the button below its last one that adds a task. The keys of a focused board never reach the text: those that should work there too, as undo, are bindings
  with the scope `BOARD_KEYS`.
- The text of a task is edited in its card, in a CodeMirror of its own (`task-text-editor.tsx`). The note gets each change right away, so nothing waits
  to be saved, and the undo history is that of the note. What this editor has of the one around it comes from `code-editor.tsx` through
  `taskEditorFacet`: only what can be a part of a line, and the toolbar acts on it while it is open.
- The text of a card that is not edited is drawn by React (`task-text.tsx`), not by an editor. What its links and images need of the editor around the
  board comes through `TaskTextContext`. It does not know comments and footnotes, and raw HTML stays unparsed, so `readCardText` finds those and `<img>`
  tags in the syntax tree, and writes each as an image whose address is its place in `parts`.
- What a card does not show, as a paragraph or code below its task, has an icon on the card that goes to it in the text. The message below the board is only for text that belongs to no card.
- While its text is edited, a task is known by where it is (`markOffset`), as its id has the text. When anything else in the board changes, the editor closes.
- Each change of a board is a new widget to CodeMirror, which has to know how high it is (`estimatedHeight`): it takes what is out of view out of the
  page, also a tall board whose end is in view, with the focus and the editor in it.
- The second comment is there for markdown: without it, a line typed below the list would be a part of its last task.
- The marks stay on lines of their own (`keepMarksOnOwnLines`). A selection that ends in the board, as a match of the search, shows its text, so
  nothing hidden is typed over.
- Only lists at the top level of a note, not one in a quote.

## Sections and contents

- A section is folded by CodeMirror (`headings/sections.ts`), only in the state of the editor: the text never changes, and a note opens with all of it shown.
- Nothing is written or deleted out of sight: a change that touches hidden text, or what makes the heading one, opens the section first
  (`unfoldChanged`). This also covers undo and text from another window.
- `Collapse all` leaves the only heading of the highest level open. It is the title of the note, and would hide all of it.
- The headings come from `listHeadings`, which needs the whole text parsed. Only the lines in view are in the page, so the current heading is
  worked out from the scroll position, never with an observer on the headings.
- The editor tells what is around it about its headings through `outlineFacet`. The contents are beside the text when the note has room for them,
  a container query in `note-editor.tsx`, and a menu in the bar when not, or when the setting is off. With room, the same button shows or hides them for
  this note only (`hiddenContentsNotesAtom`, in local storage). A locked note never shows them.
- Beside the text they are a card right after it, also when the width is contained, with a scroll of its own, over the box that scrolls the text: the scrollbar of the text stays at the edge of
  the screen. The room for the card is the padding of the text, the toolbar and the panels (`--text-padding-end`), never a narrower box.

## Footnotes

- `[^1]` in the text, and `[^1]: text` at the start of a line. The next paragraphs of one are indented by four spaces. A reference
  without a footnote is drawn as text.
- Its mark is one unit for the cursor and for Backspace, and never shows: a click on it goes to the footnote, and back.
- Where the footnotes are is read from the text (`footnoteDefinitions`), as the syntax tree may not reach the end of a long note.
  What needs the tree there asks for `parseWholeText`.

## Links and their previews

- `findLink` (`links/find-link.ts`) says what link is at a position: every link has a preview with its address and the edit
  button. The click and `Alt-Enter` ask `findOpenableLink`, so an address that is not safe is never opened by one of them.
- An icon after a link says if it stays in the app or leaves it (`createLinkIcon`). An address with the app's own host stays.
- A link is edited in the text: `editLinkAddress` selects its address, which shows it. The button in the preview and the link shortcut do that,
  also for an address alone in the text. A click on a link that is partly selected puts the cursor there instead of opening it.
- The preview of a note (`links/link-previews.ts`) is an editor that cannot be edited, with the same extensions. Only its code can be copied: a
  task checked in it would not be saved. A web page has none, only its address: that would need a server.

## Images

- An image is a `Blob` in the `images` store, and the text has `![description](/image/<id>)` (`lib/notes/note-images.ts`). Never put the
  image itself in the text: every autosave writes all of it, and the list reads the text of every note.
- How an image is in its line (`IMAGE_LAYOUTS`) is the fragment of its address, `/image/<id>#full`: the text stays valid markdown, and
  other apps ignore it. Read and write addresses with `parseImageAddress` and `createImageAddress`.
- An image on the left or right is a CSS float, so the lines after it go around it. What is as wide as the text (code, tables, quotes, rules)
  starts below it, and the line before makes the room for that: CodeMirror goes wrong with a gap between two lines, so never `clear` a line.
- An `<img>` tag is drawn the same, with the same buttons: `images/find-image.ts` finds both kinds, and no other code reads the
  parts of one. Of its attributes only `src`, `alt`, `width` and `height` count. No other tag is drawn.
  While its text is edited, the image is hidden.
- The size of an image is read before it is added (`readImageSize`), so its place is there before it shows. During a drag a browser tells only
  the type of a file, so there a small box stands for it.
- Deleting an image from a text, or a note, does not delete it from the store: it can come back with an undo.
  `imagesApi.deleteUnused` does that when the app starts, days after it first found the image unused (`unusedSince`).
- An export has the images as files beside the notes, and an import reads them back under new ids.

## Drawings

- A drawing is an image of the `images` store: an SVG with the scene of Excalidraw in it (`lib/notes/boards.ts`). Nothing else marks it, so
  what works for images works for drawings, and an SVG that Excalidraw exported with its scene is one too.
- An edited drawing is stored as a new image, and the text gets its id. Never write over the old one: an undo needs it, and a
  cloned note shows it. `imagesApi.deleteUnused` removes it later.
- Every way to close a drawing saves it. Only a save that failed can be discarded.
- It is stored in the colors of the light theme, without a background. `code-editor.css` turns them dark with the filter Excalidraw uses,
  which would turn a photo into its negative: that is why the image tool is off.
- Excalidraw is loaded when a drawing is opened, and only by `loadBoard` and `board-canvas.tsx`. Its fonts come from the app
  (`excalidraw-fonts.ts`), never from its CDN. Mermaid, which it can convert, is replaced by a stub (`lib/notes/no-mermaid.ts`).
- While a drawing is open, no key reaches the shortcuts of the app (`board-dialog.tsx`).

## Pasting and copying with formats

- Pasted HTML becomes markdown (`paste/html-to-markdown.ts` reads it, `paste/write-markdown.ts` writes its text). It is pasted as plain text when it has no formats, is only code or an address, comes from
  VS Code, or lands in code or in a card of a board. The formats that Google Docs writes as styles count only there: every web page has such styles.
- Text is escaped only where it would be read as a format, as the editor shows the backslashes. An image that is all in its address is left out.
- `Copy as rich text` (`lib/notes/rich-text.ts`) is for other apps: links into the app are only their text, and images come along as data, drawings as PNG. The
  plain text beside it is the markdown, and `RICH_TEXT_MARK` tells the editor to take that one when it is pasted back.

## Running code

- The code of a note can come from anywhere, so it never runs in the app's own origin, where it could read and delete the notes: `run-code.ts`
  starts a worker in a frame with `sandbox="allow-scripts"`. Never add `allow-same-origin`. The worker is there for an endless loop not to
  block the app, and is ended after `RUN_LIMIT_MS`.
- `code-worker.js` is loaded as text, so it is plain JavaScript without imports, and nothing compiles it.
- Which line a value belongs to is written in the code before it runs (`markLines`), from its syntax tree. Code with a syntax error runs as it is
  written, for the browser to say what is wrong.
- What a line of code gives stays after it, on the same line, and is cut off where that ends. Only then a button shows all of it in a popover.
- Every run starts from nothing: blocks share no variables. The results are only in the state of the editor, and are gone when their block changes.

## CodeMirror

- Extensions are module-level constants. A new array or object on each render makes CodeMirror configure itself
  again, so only what needs `t` is made in the component.
- Look in CodeMirror's own keymaps before adding a key binding: `basicSetup` has most of them. A shortcut of the editor is an
  entry of `createKeymap` (`create-keymap.ts`), whose keys are typed (`EditorKey`), never of `keymap.of`; one of the app is a `useHotkey` on the document (`APP_HOTKEYS` in `constants/keyboard.ts`). When both have the
  same keys, the editor's is turned off in `key-bindings.ts`.
- Nodes of the parsed text are looked up with `isNode`, `getChild` and `getChildren` (`syntax-tree.ts`). Their names are the union
  `NodeName`: add a name there first.
- The panels, the toolbar of an image and the widgets of `react-widget.tsx` are React roots of their own inside the editor. CodeMirror
  owns their state: they read it from the view, dispatch changes to it, and render on its updates. App providers do not reach them.
- The look is in `styles/code-editor.css`, with the theme's tokens. `editor-themes.ts` only has the styles of the syntax.
