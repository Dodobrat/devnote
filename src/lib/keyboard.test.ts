import { describe, expect, it } from "vitest";

import {
  isActionPaletteKey,
  isCommandPaletteKey,
  isLetterKey,
} from "./keyboard";

describe("isLetterKey", () => {
  it("goes by the label on a Latin layout", () => {
    // Dvorak types `k` with the key that is `v` on a US keyboard.
    expect(isLetterKey({ key: "k", code: "KeyV" }, "k")).toBe(true);
    expect(isLetterKey({ key: "t", code: "KeyK" }, "k")).toBe(false);
  });

  it("goes by the place of the key on another layout", () => {
    expect(isLetterKey({ key: "к", code: "KeyK" }, "k")).toBe(true);
  });
});

it("tells the two command palette shortcuts apart", () => {
  const event = {
    key: "P",
    code: "KeyP",
    ctrlKey: true,
    metaKey: false,
    shiftKey: true,
  };
  expect(isActionPaletteKey(event)).toBe(true);
  expect(isActionPaletteKey({ ...event, shiftKey: false })).toBe(false);
  expect(isCommandPaletteKey({ ...event, key: "K", code: "KeyK" })).toBe(false);
});
