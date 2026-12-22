import { describe, expect, it } from "vitest";

import { addImportedNotes, readNoteFiles } from "./import-notes";

describe("addImportedNotes", () => {
  it("adds new files and names those already in the list", () => {
    const first = { fileName: "a.md", text: "a" };
    const second = { fileName: "b.md", text: "b" };
    expect(
      addImportedNotes({ current: [first], added: [first, second] }),
    ).toEqual({ notes: [first, second], duplicates: ["a.md"] });
  });
});

describe("readNoteFiles", () => {
  it("leaves out what is not markdown", async () => {
    const files = [new File(["# A"], "a.MD"), new File(["x"], "image.png")];
    expect(await readNoteFiles(files)).toEqual([
      { fileName: "a.MD", text: "# A" },
    ]);
  });
});
