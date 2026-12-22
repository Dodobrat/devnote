import { describe, expect, it } from "vitest";

import { PINNED_FOLDER_ID, ROOT_FOLDER_ID } from "~/constants/folders";

import { foldersApi } from "./folders";
import { notesApi } from "./notes";
import { tagsApi } from "./tags";

const listTitles = async (folderId: string) =>
  (await notesApi.list())
    .filter((note) => note.folderId === folderId)
    .map(({ title }) => title);

const createFolder = async (name: string, parentId = ROOT_FOLDER_ID) => {
  await foldersApi.create({ name, parentId });
  const folder = (await foldersApi.list()).find((other) => other.name === name);
  if (!folder) throw new Error(`${name} was not created`);
  return folder;
};

const listParents = async () =>
  Object.fromEntries(
    (await foldersApi.list()).map(({ name, parentId }) => [name, parentId]),
  );

describe("notesApi", () => {
  it("puts a new note on top, a pinned one last of the pinned", async () => {
    const first = await notesApi.create({ note: "First" });
    const second = await notesApi.create({ note: "Second" });
    await notesApi.create({ note: "Third" });
    expect(await listTitles(ROOT_FOLDER_ID)).toEqual([
      "Third",
      "Second",
      "First",
    ]);

    await notesApi.pin(first.id);
    await notesApi.pin(second.id);
    expect(await listTitles(PINNED_FOLDER_ID)).toEqual(["First", "Second"]);
    expect(await listTitles(ROOT_FOLDER_ID)).toEqual(["Third"]);

    await notesApi.unpin(first.id);
    expect(await listTitles(ROOT_FOLDER_ID)).toEqual(["First", "Third"]);
  });

  it("moves a note to its place in another folder", async () => {
    const { id: folderId } = await createFolder("Work");
    await notesApi.create({ note: "Second", folderId });
    await notesApi.create({ note: "First", folderId });
    await notesApi.create({ note: "Stays" });
    const { id } = await notesApi.create({ note: "Moved" });

    await notesApi.move({ id, folderId, index: 1 });
    expect(await listTitles(folderId)).toEqual(["First", "Moved", "Second"]);
    expect(await listTitles(ROOT_FOLDER_ID)).toEqual(["Stays"]);

    await notesApi.move({ id, folderId, index: 2 });
    expect(await listTitles(folderId)).toEqual(["First", "Second", "Moved"]);
  });

  it("saves a new note whose folder is gone, but does not move one there", async () => {
    const folder = await createFolder("Gone");
    await foldersApi.delete(folder.id);
    const { id } = await notesApi.create({ note: "Kept", folderId: folder.id });
    await expect(
      notesApi.move({ id, folderId: folder.id, index: 0 }),
    ).rejects.toThrow("errorStorageFolderNotFound");
    expect(await listTitles(ROOT_FOLDER_ID)).toEqual(["Kept"]);
  });

  it("deletes all of the notes or none", async () => {
    const { id } = await notesApi.create({ note: "Kept" });
    await expect(
      notesApi.delete([id, "00000000-0000-4000-8000-000000000000"]),
    ).rejects.toThrow("errorStorageNoteNotFound");
    expect(await listTitles(ROOT_FOLDER_ID)).toEqual(["Kept"]);
  });
});

describe("foldersApi", () => {
  it("keeps what is in a deleted folder, one level up", async () => {
    const work = await createFolder("Work");
    const project = await createFolder("Project", work.id);
    await createFolder("Nested", project.id);
    await notesApi.create({ note: "In work", folderId: work.id });
    await notesApi.create({ note: "In project", folderId: project.id });

    await foldersApi.delete(project.id);
    expect(await listTitles(work.id)).toEqual(["In work", "In project"]);
    expect(await listParents()).toEqual({
      Work: ROOT_FOLDER_ID,
      Nested: work.id,
    });
  });

  it("does not move a folder into one inside it", async () => {
    const outer = await createFolder("Outer");
    const inner = await createFolder("Inner", outer.id);
    await expect(
      foldersApi.move({ id: outer.id, parentId: inner.id, index: 0 }),
    ).rejects.toThrow("errorStorageFolderInItself");
    expect(await listParents()).toEqual({
      Outer: ROOT_FOLDER_ID,
      Inner: outer.id,
    });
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
