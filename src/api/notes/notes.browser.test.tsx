import { describe, expect, it } from "vitest";

import type { Note } from "~/schemas/notes/notes";

import { notesApi } from "./notes";
import { tagsApi } from "./tags";

const listTitles = async (isPinned: Note["isPinned"]) => {
  const { notes } = await notesApi.search({ isPinned, cursor: 0 });
  return notes.map(({ title }) => title);
};

describe("notesApi", () => {
  it("puts a new note on top, a pinned one last of the pinned", async () => {
    const first = await notesApi.create({ note: "First" });
    const second = await notesApi.create({ note: "Second" });
    await notesApi.create({ note: "Third" });
    expect(await listTitles(0)).toEqual(["Third", "Second", "First"]);

    await notesApi.pin(first.id);
    await notesApi.pin(second.id);
    expect(await listTitles(1)).toEqual(["First", "Second"]);
    expect(await listTitles(0)).toEqual(["Third"]);

    await notesApi.unpin(first.id);
    expect(await listTitles(0)).toEqual(["First", "Third"]);
  });

  it("deletes all of the notes or none", async () => {
    const { id } = await notesApi.create({ note: "Kept" });
    await expect(
      notesApi.delete([id, "00000000-0000-4000-8000-000000000000"]),
    ).rejects.toThrow("errorStorageNoteNotFound");
    expect(await listTitles(0)).toEqual(["Kept"]);
  });
});

describe("tagsApi", () => {
  it("takes a deleted tag off its notes", async () => {
    const { id } = await notesApi.create({ note: "Tagged" });
    await tagsApi.create("work");
    await tagsApi.assign({ noteId: id, tag: "work" });
    expect((await notesApi.get(id))?.tags).toEqual(["work"]);

    await tagsApi.delete("work");
    expect((await notesApi.get(id))?.tags).toEqual([]);
    expect(await tagsApi.list()).toEqual([]);
  });
});
