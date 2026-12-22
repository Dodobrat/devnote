import { describe, expect, it } from "vitest";

import { getTagSearch, matchesNoteSearch } from "./note-search";

const note = { title: "Shopping List", tags: ["Home", "todo"] };

describe("matchesNoteSearch", () => {
  it("finds a part of the title, in any case", () => {
    expect(matchesNoteSearch({ note, text: "ping l" })).toBe(true);
    expect(matchesNoteSearch({ note, text: "work" })).toBe(false);
  });

  it("looks only at the tags after the prefix", () => {
    expect(matchesNoteSearch({ note, text: getTagSearch("home") })).toBe(true);
    expect(matchesNoteSearch({ note, text: getTagSearch("shopping") })).toBe(
      false,
    );
  });
});
