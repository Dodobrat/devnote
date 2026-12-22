import { describe, expect, it } from "vitest";

import { getNoteTitle } from "./note-title";

const now = new Date("2026-01-02T03:04:05Z");

describe("getNoteTitle", () => {
  it("takes the first line with text, without its markdown", () => {
    expect(getNoteTitle({ text: "\n\n# Hello, **World**\nmore", now })).toBe(
      "Hello World",
    );
  });

  it("skips the comment an import puts on top", () => {
    expect(
      getNoteTitle({ text: "<!-- notes.md -->\n\n## Groceries", now }),
    ).toBe("Groceries");
  });

  it("falls back to the date when there is no usable line", () => {
    const fallback = "New note - Fri, 02 Jan 2026 03:04:05 GMT";
    expect(getNoteTitle({ text: "", now })).toBe(fallback);
    expect(getNoteTitle({ text: "a".repeat(101), now })).toBe(fallback);
  });
});
