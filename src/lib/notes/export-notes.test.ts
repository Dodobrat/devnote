import { expect, it } from "vitest";

import { getExportFileNames } from "./export-notes";

it("gives every note a file of its own", () => {
  expect(
    getExportFileNames([
      { title: "My Note!" },
      { title: "my note" },
      { title: "Бележка" },
      { title: "my note 2" },
    ]),
  ).toEqual(["my_note.md", "my_note_2.md", "note_3.md", "my_note_2_2.md"]);
});
