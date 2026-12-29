import { imagesApi } from "~/api/notes/images";
import { notesApi } from "~/api/notes/notes";
import { uuid } from "~/lib/utils";
import type { Note } from "~/schemas/notes/notes";

import { createImageMarkdown } from "./note-images";
import { createNoteLink } from "./note-links";

const IMAGE = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="120" viewBox="0 0 320 120">
<rect width="320" height="120" rx="12" fill="teal"/>
<path d="M120 40 95 60l25 20M200 40l25 20-25 20M172 34l-24 52" fill="none" stroke="white" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

const createText = ({
  imageId,
  linkedNote,
}: {
  imageId: string;
  linkedNote: Note;
}) => `# Everything the editor can do

## Headings

# Heading 1
## Heading 2
### Heading 3
#### Heading 4
##### Heading 5
###### Heading 6

## Text

**Bold**, *italic*, ~~strikethrough~~, ==highlighted== and \`inline code\`. Together: ***bold and italic***, **bold with \`code\`**, ~~*struck italic*~~, ==a highlight with **bold** and \`code\`==.

A long paragraph, to see how lines wrap. The marks of a format show only while the cursor is in its words, so the text stays where it is when the cursor goes through it, and the note is still plain markdown.

## Links

- To a note: ${createNoteLink(linkedNote)}
- To a deleted note: ${createNoteLink({ id: uuid(), title: "Old plans" })}
- With a text: [CodeMirror](https://codemirror.net/docs/)
- With a **[bold text](https://codemirror.net/examples/)**
- Only the address: https://developer.mozilla.org/en-US/docs/Web
- To an email address: [Write to us](mailto:hello@example.com)
- To a page of the app: [Settings](/app/settings), or /app/changelog

## Footnotes

A footnote[^1] is written at the end of the note. Hover its number to read it, or click it to go there: the number in front of the footnote comes back. A label can be a word[^label] too, and used twice[^1].

Without a footnote it stays text: [^missing]

## Comments

Only the editor shows a comment <!-- like this one, in a line --> and other apps leave it out.

<!-- A line of its own -->

<!--
Or several lines,
with **no** format in them
-->

## Tasks

- [ ] To do, with a [link](https://example.com)
- [-] In progress: \`Shift\` and a click on the checkbox
- [x] Done
- [ ] With tasks in it
  - [x] One is done
  - [-] One is in progress
  - [ ] One is to do

## Lists

- Bullet
  - In a bullet
    - And one more level
- Bullet with **bold**

1. First
2. Second
   1. In the second
   2. Also in the second
3. Third

## Quotes

> A quote with *italic* text
> over two lines
>
> > And a quote in it
>
> - [ ] With a task

## Code

\`\`\`
A block without a language
\`\`\`

\`\`\`js
// Run it with Shift + Enter
const greet = (name) => \`Hello, \${name}!\`;
greet("world");
[1, 2, 3].forEach((number) => console.log(number, number ** 2));
\`\`\`

\`\`\`ts
type Note = { id: string; title: string };
export const isUntitled = ({ title }: Note): boolean => title === "";
\`\`\`

\`\`\`json
{ "name": "devnote", "private": true, "stars": 42 }
\`\`\`

\`\`\`yaml
name: build
on: [push]
jobs:
  test: { runs-on: ubuntu-latest }
\`\`\`

\`\`\`sql
SELECT title, COUNT(*) FROM notes WHERE folder_id = 1 GROUP BY title;
\`\`\`

\`\`\`bash
npm run dev -- --port 3000 | grep "ready"
\`\`\`

## Table

| Left | Center | Right |
| :--- | :---: | ---: |
| One | **Two** | 3 |
| Four | \`five\` | 6 |
| ==Seven== | Eight[^1] | 9 <!-- comment --> |

## Image

Text at the bottom ${createImageMarkdown({ id: imageId, fileName: "Stored in the note.svg" })}

Text in the middle ![In the middle](/image/${imageId}#middle)

Text at the top ![At the top](/image/${imageId}#top)

![On the left](/image/${imageId}#left) Text beside an image on the left.

It can have several lines, and they go on below the image when there are more of them than fit beside it.

---

![On the right](/image/${imageId}#right) Text beside an image on the right.

It can have several lines too.

---

![Centered](/image/${imageId}#center)

![Full width](/image/${imageId}#full)

As a tag <img src="/image/${imageId}" alt="In HTML" width="160">

## Line

Above it

---

Below it

[^1]: The text of a footnote, with *italic* and a [link](https://example.com).
[^label]: One with two paragraphs.

    The second one is indented.
`;

// A note with every format there is, to see them all in one place.
export async function seedEditorNote(linkedNote: Note) {
  const [imageId = ""] = await imagesApi.create([
    new Blob([IMAGE], { type: "image/svg+xml" }),
  ]);
  const { id } = await notesApi.create({
    note: createText({ imageId, linkedNote }),
  });
  await notesApi.update({ id, icon: "star", color: "teal" });
}
