## 2 Jan 2027

### Added

- Zen mode: the text of the note with only a slim toolbar above it, without the sidebar, the bar and the contents. `Cmd/Ctrl + .` turns it on and off, and so do the button in the bar of a note and the command palette

---

## 30 Dec 2026

### Added

- Show or hide the contents beside a note with the button in its bar. Each note remembers its own
- Text pasted from a web page or a document keeps its formats, as markdown: headings, lists, tasks, links, tables, code and more. `Cmd/Ctrl + Shift + V` pastes only the text
- Copy a note as rich text, from its menu or the command palette, to paste it with its formats and images in a mail or a document
- Palettes: `Neutral`, `Ocean`, `Forest`, `Sepia`, `Lavender` and `Rose` change the colors of the app, each in the light and the dark theme. Pick one in the settings or from the command palette
- Style `Terminal`, in the settings or from the command palette: square, monospaced, black and white, with strong borders, hard shadows and a block cursor, on an old screen with scan lines and glowing headings. The palette is its accent color
- Style `Blueprint`: a technical drawing in the color of the palette, with a grid on the page, thin lines, square corners and labels in monospace
- Style `Notebook`: notes are written on ruled paper with a red margin, and highlights look like those of a marker. The sidebar is its cover, bound with rings, in the color of the palette
- Style `Desktop`: an old computer, with gray beveled windows, title bars, a dithered desktop and scrollbars with arrows. Folders open with a plus, and switches are checkboxes. The palette colors the title bars and the desktop
- Style `Chalkboard`: a green chalkboard in the dark theme and a whiteboard in the light one, or a board in the color of the palette, in a frame with a tray. Headings are written by hand, the note that is open is circled, and the cards of a task board hang on magnets

### Changed

- Scrolling a long note is smoother, most of all on slow devices

---

## 29 Dec 2026

### Added

- Backup: one file with all your notes, folders, images, trash and activity, from the settings or the command palette. The app reminds you once a month, when something changed since the last one
- Restore a backup: what is missing comes back in its folder, with its icon, color and links. Nothing you have now is changed or deleted: a note with another text in the backup gets that one beside it, as a copy
- Contents of a note, for one with two or more headings: they stay beside the text, show the section you are in, and a click goes to a heading. On a small screen they are a button next to the save button. To always have the button instead, turn off `Contents` in the settings
- Collapse the sections of a note: click the arrow before a heading, and what is below it folds to its number of lines. `Collapse all` and `Expand all` are at the top of the contents and in the command palette. The text itself never changes, and a note always opens with all of it shown
- Shortcuts for sections: `Cmd + Alt + [` and `]` on a Mac, or `Ctrl + Shift + [` and `]` elsewhere, collapse and expand the one of the cursor. `Ctrl + Alt + [` and `]` on a Mac, or `Shift + Alt + [` and `]` elsewhere, do it with all of them
- Changes show right away in the other tabs and windows of the app. With changes to a note in two of them, the app asks which text to keep
- Task board: a list of tasks has a switch beside its first line that shows it as a board, with the columns `Open`, `In progress` and `Done`. Each list has its own, and the text around it stays as it is. Drag a task to another place or column, use its menu, or click it and press `Alt` with the arrows: it moves and is checked or marked in the text too. The tasks nested in it are in its card, where you can check them, and move with it. A comment on the line right above the list, `<!-- Sprint 12 -->`, is the title of its board. To edit a task in its card, click its text twice, or press `Enter` on it: the formats, shortcuts, completions and links of the editor work there too, and `Enter` or `Esc` ends it. `Cmd/Ctrl + Shift + B` switches the list of the cursor between text and board. The up and down arrows go from the text into a board, from card to card and out again. The note is still markdown: a board is a list between two comments
- Add tasks on a board: `Add task` below a column opens an empty card. `Enter` goes on with the next one, and `Esc` ends it. `Delete` on a card, or its menu, deletes the task with those nested in it, and undo brings it back
- Add nested tasks from the menu of a card: `Enter` goes on with the next one there too
- Fold the long parts of a board: the `Done` column to a narrow strip with its number of tasks, and a card with nested tasks to how many are done. Those with more than 10 start folded
- A card with more text below its task, such as a paragraph or code, has an icon that shows it in the note
- A new board: `Task board` in the menu of the tasks button of the toolbar, next to `Task list`, or `- [ ] Task board` in the completions. With the cursor in a list of tasks, the menu shows that list as a board
- The links in a card open with a click, or with `Alt + Enter` for the first one of the card that has the focus. Its images show in it, and its comments and footnotes look as in the text
- Map of notes: all your notes and folders, with a line for each link between two notes. Hover a note to see what it is linked to, click it to open it, and drag it to move it. Scroll to move the map, and pinch or hold `Cmd/Ctrl` to zoom. The arrow keys go from note to note. It is in the menu next to `Notes` and in the command palette
- A note that others link to has a button with the list of them, next to its save button

[Go to the map](/app/map)

### Changed

- Drag a note or an image over the text of a note, and the text is highlighted and says what a drop does. The line that shows where it lands is easier to see, also in the dark theme and below the last line
- What you drag in the sidebar shows its icon, and a note over the text shows there as the link it becomes
- Drag a link to a note to move it in the text
- An added image has its place from the start, so the text below it no longer jumps when it shows
- The notes and folders offered after `@` show their icons
- A path typed after `@` that leads to no note says so, instead of showing nothing

### Fixed

- A note open in two windows could lose what was written in one of them
- A message that stays on the screen no longer keeps a locked note from locking itself again
- The cursor after a link to a note is at the end of the link, no longer after its `@`
- The copy button of the code in the preview of a note works
- A dragged link to a note stays such a link, instead of its address
- A note or folder with damaged data no longer keeps the others from showing, or new ones from being saved. It is listed with what can be read of it
- The menu next to `Notes` shows which of its pages is open
- The path of a link typed after `@` only goes up with `../` as far as there are folders
- The boxes around inline code no longer overlap when lines right below each other have one
- When the browser closes the storage of the app, as it may do in the background, notes can be read and saved again without a reload
- The addresses of the map, the activity and the trash in a note are links, as those of the other pages

---

## 24 Dec 2026

### Fixed

- The app installed on an iPhone or iPad fills the whole screen, without an empty strip at the bottom
- The top bar and the sidebar are no longer under the blur that iOS draws below the status bar
- A long dialog no longer goes under the status bar of a phone
- With the phone on its side, the sidebar and the messages are no longer under the notch

### Changed

- The setting for the install button, and its command, only show while the browser offers to install the app, so not once it is installed

[Go to settings](/app/settings)

---

## 23 Dec 2026

### Added

- Drawings in notes, with Excalidraw: the shapes button of the toolbar opens an empty one in a large dialog. `Done` or `Cmd/Ctrl + S` puts it in the note, in the colors of your theme
- Double-click a drawing to edit it, press `Alt + Enter` next to it, or select it and use the shapes button below it. Undo in the note brings the drawing back as it was. Drawings work offline, and are exported as `.svg` images that Excalidraw can open too
- Activity: a chart of the last year with the notes you worked on, or the time you spent in the app, on each day. Below it, month by month, the notes you created, edited and deleted. It is in the menu next to `Notes` and in the command palette. Time is recorded from now on, only while you use the app. For the days before, there is only when your notes were created and last edited. All of it stays in your browser
- Right-click a note or folder in the sidebar to open its menu
- Trash: deleted notes stay in it for 30 days, with their images. Restore one and it goes back to its place in its folder. It is in the menu next to `Notes` and in the command palette
- Undo, in the message that shows after notes are deleted
- An empty new note shows what you can do in it, such as start from a template or link to another note
- Clone a note, from its menu or the command palette: the copy goes right below it, with its icon and color, and opens
- Templates: start a new note from a meeting, a bug report, a decision record or a to-do list, with the new button next to the save button, or from the command palette
- Your own templates: every note in the new `Templates` folder of the sidebar is one. Write it there, move a note to it, or pick `Save as template` in the menu of a note, which leaves the note where it is
- Lock a note, from its menu or the command palette, to not show it by accident while you share your screen: only its title shows until you use your fingerprint, face or PIN. It locks again when you leave it, after a minute without activity, or with the lock button. The browser makes one passkey for all your locked notes. The text is hidden, not encrypted, so keep important passwords in a password manager. Only on devices with such an unlock
- Run JavaScript blocks in a note: press `Shift + Enter` in one, or the play button on top of it. The value of each line and what it logs show after the line, with a button to see all of it when it does not fit, and are never saved in the note. The code cannot get to your notes, and is stopped after 10 seconds
- Several lines of text beside an image: select it and use the new buttons below it to put it on the left or the right. The lines after it go around it, up to the next horizontal rule, quote, table or code block
- Add a JavaScript block to run with `Cmd/Ctrl + Shift + Enter`, or its button in the toolbar. Selected text becomes the code
- The app asks the browser to keep your notes when the disk is almost full. Some browsers ask you first

### Changed

- The text style button of the toolbar says `H1` instead of `Heading 1`, so the whole toolbar fits on a large screen

### Removed

- The experimental copy of your notes to a folder: it only worked in some browsers. The files it wrote stay in your folder, but are not updated any more. To back up your notes, export them

[Go to settings](/app/settings)

---

## 22 Dec 2026

### Added

- The editor shows markdown as rich text: headings, bold, lists, quotes, links and more. Its marks show only around the cursor, and the note stays plain markdown
- A toolbar with every format, and shortcuts for them: `Cmd/Ctrl + B` for bold, `I` for italic, `Shift + U` for a link, `Shift + X` for strikethrough, `Shift + E` for inline code, `Shift + .` for a quote, `Alt + 1` to `6` for headings and `Shift + 7` to `9` for lists
- Hold `Cmd/Ctrl` while you write to see the rest of each shortcut below its button in the toolbar
- The toolbar floats over the text and is as wide as it, its headings look as they do in the note, and its code block button lists the languages
- Tasks have a checkbox to click, or press `Cmd/Ctrl + Alt + Enter` on their line. Hovering the checkbox shows the task as done
- Tasks in progress, written as `- [-]`: `Shift` and a click on the checkbox, or `Cmd/Ctrl + Alt + Shift + Enter`
- Images in notes: paste, drop or pick them. Click one to select it, double-click it or press `Alt + Enter` to edit its description
- A selected image has buttons for its place in the line: text at its top, middle or bottom, centered, or the full width with no text beside it. `Tab` goes to them, and each has a tooltip
- Images written as an `<img>` tag are drawn too, in the size of its `width` or `height`, with the same buttons as the others
- An export has the images of the notes, and an import of that `.zip` brings them back
- Highlighted text, written as `==text==`: `Cmd/Ctrl + Shift + H`
- Footnotes: `Cmd/Ctrl + Alt + F` puts a number after the word and the cursor in its footnote, at the end of the note. Hover the number to read the footnote. Click it, or press `Alt + Enter` next to it, to go there, and the same in the footnote to come back
- Comments, which other apps leave out: `Cmd/Ctrl + /` makes one of the selected text or of the line
- Links between notes: type `@` and pick a note, or type its path, as in `@../Work/API/`. `../` goes one folder up
- Links to notes show the icons and colors of the note and its folders
- Drag a note from the sidebar into the text to link to it there
- A link to a note follows it when it is moved or renamed, and is struck through when it is deleted
- Click a link to open it, or press `Alt + Enter` with the cursor next to it. A web page opens in a new tab
- Hover a link to a note to see the note, and any other link to see its address. Both have a button to edit the link, also when the address is all there is in the text
- An arrow after a link shows where it goes: up and out of the app, or to another page in it
- Tables are as wide as the text, with columns that line up and fit what is in them. Long text wraps in its cell, and the note keeps its pipes and dashes
- Code blocks are boxes with their language on top. Click it to pick another one, or the button next to it to copy the code
- `Ctrl + Space` shows the suggestions of the editor
- Line numbers, with the last button of the toolbar. Each note remembers if it shows them
- Go to a line with `Cmd/Ctrl + Alt + G`: type its number, `+5` or `-5` to move from the cursor, or `50%` for the middle of the note
- The search of the editor is as wide as the toolbar and looks like it
- The edges of the toolbar fade where there is more of it to scroll to
- Inline code stands out more from the text around it
- The end of a long note scrolls up from the edge of the screen, and the line you write stays above it
- Deleting notes lists the notes that link to them
- Folders in the sidebar: create, nest, rename and delete them, and drag notes and folders where you want them
- Icons and colors for notes and folders, from `Icon and color` in their menu. Those of the open note are also next to its title, which has a new design
- Pinned notes are in a folder of their own, always the first one
- The sidebar works with the arrow keys, and `Alt + Up` / `Alt + Down` moves a note or a folder
- The search of the sidebar and the command palette also finds folders, and highlights the text it found in amber, as the search of the editor does
- What the search of the sidebar finds is shown in its folders
- The command palette is bigger, has every action of the app and of the open note, and shows the folders of the notes it finds
- Find text in all notes with `Cmd/Ctrl + Shift + F`, or `%` in the command palette: every match with its line, below the note it is in. Pick one to open the note with the match selected
- A list of the keyboard shortcuts, in the settings and in the command palette
- Expand and collapse all folders, from the menu next to `Notes`
- `/` goes to the search of the sidebar
- `Cmd/Ctrl + P` opens the command palette to find a note, as `Cmd/Ctrl + K` does
- The list of notes fades where there is more of it to scroll to
- Bulk export and delete: click a folder to select every note in it
- Export: a button to select or deselect all notes
- Drag the edge of the sidebar to resize it, or focus it and use the arrow keys
- Setting to have the sidebar on the left or on the right
- Click the title of an open note to edit it, and see the folders it is in above it, with their icons and colors. A pen shows next to the title on hover
- The button that toggles the sidebar has a tooltip with its shortcut
- Setting to hide the install button
- The logo of the loading screen flashes its cursor, then moves to its place in the sidebar

[Go to settings](/app/settings)

### Refactor

- `Cmd/Ctrl + B` makes text bold while you write in the editor, and toggles the sidebar everywhere else
- `Cmd/Ctrl + Shift + P` opens the command palette with its actions
- The buttons to save a note and for its actions are joined
- New font (Inter), and roomier buttons, fields and dialogs
- Simplified the sidebar notes list to a single compact design
- More room for notes in the sidebar: the buttons for a new note and a new folder are next to each other, the search is as wide as the sidebar, and the settings are a button at the top. The changelog is in the settings
- Bulk export and delete: checked notes are blue for an export and red for a delete, and the buttons are shorter
- Contained width fits 80 characters in a line instead of 65
- Dialogs on mobile instead of drawers
- Tooltips wait half a second before they show
- The suggestions of the editor look like its toolbar, and open by themselves only after a character that starts one, such as `#` or `-`
- New design of the settings page
- The link to GitHub is on this page instead of in the sidebar
- Import takes `.md` and `.zip` files at once
- Settings use switches and button groups instead of tabs, and a click anywhere on a setting with a switch toggles it

### Fixes

- Selected text in the editor was hard to read
- The arrow of a tooltip covered the border of the shortcut in it
- A letter deleted at the moment of an autosave came back, and the cursor jumped to the start of the note
- Typing after `>` in the command palette found no actions
- The loading screen follows the chosen theme
- With autosave disabled, going back to the browser tab could overwrite unsaved changes
- A pending autosave could write into the next opened note
- Exporting notes with the same title kept only one of them
- Imported notes are named after their first line of text
- A new note, and the file of an exported one, lost the letters of its title that are not in the English alphabet
- A new note with a long first line was named after the time it was created
- Text typed while a new note was being saved was lost
- The suggestions of the editor opened in code blocks
- Reopening the app after deleting the last opened note led to an error page

### Removed

- Help page
- The autosave text under the title of a note
- The number of characters in the details of a note
- Sidebar links variants
- Editor preview, along with its shortcuts and the sync scroll setting
- Sidebar notes variants
- The welcome message: a new note starts empty
- Tags: a note with one tag is now in a folder with the name of the tag. A note with more tags is at the top level. Pinned notes stay pinned

---

## 1 Jul 2025

### Refactor

- Split sidebar variants into 2 sections ( links and notes )
  - Links variants ( `Default`, `Minimal`, `Dense` )
  - Notes variants ( `Default`, `Minimal`, `Dense` )

[Go to settings](/app/settings)

### Fixes

- Sidebar `Dense` variant could not submit edit note title form

---

## 29 Jun 2025

### Added

- New sidebar variant `Dense` giving you more space to view more notes at once.

[Go to settings](/app/settings)

---

## 15 Jun 2025

### Added

- Autocomplete snippets for most markdown elements.
- Setting section for syncing preview scroll position with editor.

### Refactor

- Restyled the search panel ( Ctrl / Cmd + F ) for better usability.

### Fixes

- Fixed the issue where when typing fast, the editor would lose the current cursor position and start typing at the start of the note.

---

## 13 Apr 2025

### Added

- Tags functionality.
- Notes can now be grouped by tag, filtered with the prefix `tag:` or select a tag from the filter menu.

### Refactor

- Restyled the minimal sidebar variant to be more similar to the default one to prevent design inconsistencies.

---

## 12 Apr 2025

### Added

- Minimal sidebar variant for better usability on small screens and more focused writing experience.

### Miscellaneous

- Improved performance by adding react-compiler.

---

## 9 Apr 2025

### Fixes

- Installed app safe area padding in drawers + sidebar bottom cropping on short pages.

### Added

- Splash screen for less layout shift on initial page load.

---

## 7 Apr 2025

### Fixes

- Dialog content wasn't scrollable and could go out of screen.
- Importing notes had a couple white spaces after the filename comment.
- While editing a note if you tried to create a new note with the Ctrl / Cmd + Enter key combo, a new line appeared triggering the dirty note navigation blocker.
- Due to excessive refetching, performance while typing and autosaving could sometimes cause the cursor to move to the beginning of the note.

### Miscellaneous

- Improved performance by implementing optimistic updates in a couple places.

---

## 6 Apr 2025

### Refactor

- **CORE**: Upgraded to React 19.
- **CORE**: Migrated to Tanstack Router.
- **CORE**: Upgraded to Tailwindcss 4 with all shadcn components.
- **CORE**: Moved all notes functionality to the sidebar.

### Added

- **CORE**: Import notes ( .md files or .zip archive ).
- **CORE**: Export notes ( .zip archive ).
- **CORE**: Download single note ( .md file ).
- **CORE**: Bulk Delete notes.
- **CORE**: Note preview side by side with resize and reset.

_Overall complete re-write of the app with backwards compatible api for the data layer_

---

## 5 Dec 2024

### Added

- **Editor**: Open the last edited note when the app is opened.

### Refactor

- **Navigation**: New note path is now `/new` instead of `/`.

### Fixes

- Derived title from the first line of the note content breaks create request when it is invalid.
- When switching between Editor and Preview modes, the editor history and focus were not preserved.

---

## 2 Dec 2024

### Refactor

- **Editor**: Migrated internal library for editor to CodeMirror 6 allowing for better styling and reduced bundle size.
- **Editor**: Removed resizable panels in favour of a 'Editor / Preview' toggle due to feedback from users.
- **Settings**: Changing the welcome message now redirects to a new page for the full experience while editing.

### Fixes

- Fixed wrong colors for toast close button.

---

## 12 Oct 2024

### Added

- **Notes**: Automatically create Note title from the first line of the note content.

### Miscellaneous

- Improved accessibility with more screen reader labels.

---

## 29 Sep 2024

### Fixed

- Fixed incorrect editor content when loading a note by id.

### Added

- **Error Handling**: Added Error boundaries on multiple levels in order to catch errors and still have a usable UI.
- **Customization**: When adding html to a note, `<style>` elements are now scoped to the markdown preview panel only.

---

## 29 Sep 2024

### Fixed

- Fixed server 404 page when hard refreshing with cleared cache.
- Fixed blank editor but populated preview when loading a note by id.

---

## 28 Sep 2024

### Fixed

- Saving dismissed mobile optimization notice for mobile devices.
- Disabled page transitions for mobile touch devices due to animation replay when swiping between pages.

### Added

- **Settings**: New setting to toggle between contained width for the editor preview for easier readability ( disabled by default ).
- **Editor**: Changing color of the resize handle while resizing.
- **Editor**: Animating the resize handle toolbar on collapsing panels.
- **Editor**: Bold headings in the editor.

---

## 24 Sep 2024

### Fixed

- Incorrect Meta key shortcut for Apple platform on mobile devices.

### Added

- **PWA**: Progressive Web App promotion install button added to the main navigation sidebar.
- **Mobile**: Show a lack of mobile optimization info toast in order to manage expectations :)
- **Selection**: Style the text selection for more unique feel and look.

---

## 23 Sep 2024

### Added

- **Monaco Editor Integration**: Enjoy a powerful and versatile editing experience.
- **Installable PWA**: Install the app on your device for quick access and offline use.
- **Light and Dark Modes**: Switch between themes to suit your preference.
- **Offline Support**: Access and edit your notes without an internet connection.
- **Note Management**:
  - Create and organize notes efficiently.
  - **Pin/Unpin Notes**: Keep important notes at the top.
  - **Drag to Reorder**: Easily rearrange your notes.
  - **Edit Note Titles**: Customize titles for better organization.
  - **Delete Notes**: Remove notes you no longer need.
- **Keyboard Shortcuts**: Boost productivity with documented shortcuts in Help page.
- **Settings**:
  - **Note Autosave**: Toggle automatic saving of your notes.
  - **Welcome Message Customization**: Personalize your greeting message.
- **Command Palette**: Access features quickly using the command palette.
