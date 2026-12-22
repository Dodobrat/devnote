import { describe, expect, it } from "vitest";

import { PINNED_FOLDER_ID, ROOT_FOLDER_ID } from "~/constants/folders";
import type { Folder } from "~/schemas/notes/folders";
import type { Note } from "~/schemas/notes/notes";

import {
  buildNoteTree,
  getDrop,
  LAST_INDEX,
  listDestinations,
  type TreeItem,
} from "./note-tree";

const createFolder = (id: string, parentId = ROOT_FOLDER_ID): Folder => ({
  id,
  name: id,
  parentId,
  order: 0,
});

const createNote = (id: string, folderId = ROOT_FOLDER_ID): Note => ({
  id,
  createdAt: new Date(0),
  updatedAt: null,
  title: id,
  order: 0,
  folderId,
  isProtected: 0,
  note: id,
  tags: [],
});

const note = (id: string): TreeItem => ({ type: "note", id });
const folder = (id: string): TreeItem => ({ type: "folder", id });

describe("buildNoteTree", () => {
  it("shows every note and folder once, also those whose folder is gone or in a circle", () => {
    const tree = buildNoteTree({
      folders: [
        createFolder("work"),
        createFolder("orphan", "gone"),
        createFolder("a", "b"),
        createFolder("b", "a"),
      ],
      notes: [
        createNote("in work", "work"),
        createNote("in gone", "gone"),
        createNote("in circle", "a"),
        createNote("pinned", PINNED_FOLDER_ID),
      ],
    });
    const root = tree.get(ROOT_FOLDER_ID);
    expect(root?.folders.map(({ id }) => id)).toEqual([
      "work",
      "orphan",
      "a",
      "b",
    ]);
    expect(root?.notes.map(({ id }) => id)).toEqual(["in gone", "in circle"]);
    expect(tree.get("work")?.notes.map(({ id }) => id)).toEqual(["in work"]);
    const shown = [...tree.values()];
    expect(shown.flatMap(({ notes }) => notes)).toHaveLength(4);
    expect(shown.flatMap(({ folders }) => folders)).toHaveLength(4);
  });
});

describe("listDestinations", () => {
  it("leaves out the moved folder and what is in it", () => {
    const tree = buildNoteTree({
      folders: [
        createFolder("a"),
        createFolder("a child", "a"),
        createFolder("b"),
      ],
      notes: [],
    });
    const ids = listDestinations({ tree, item: folder("a") }).map(
      ({ id }) => id,
    );
    expect(ids).toEqual([PINNED_FOLDER_ID, ROOT_FOLDER_ID, "b"]);
  });
});

describe("getDrop", () => {
  const tree = buildNoteTree({
    folders: [
      createFolder("a"),
      createFolder("b"),
      createFolder("a child", "a"),
    ],
    notes: [
      createNote("one"),
      createNote("two"),
      createNote("three"),
      createNote("in a", "a"),
    ],
  });
  const drop = (
    dragged: TreeItem,
    target: TreeItem,
    pointerRatio = 0.5,
    isTargetOpen = false,
  ) => getDrop({ tree, dragged, target, pointerRatio, isTargetOpen });

  it("puts a note beside the one it is over, counted without itself", () => {
    expect(drop(note("one"), note("three"), 0.1)).toMatchObject({
      folderId: ROOT_FOLDER_ID,
      index: 1,
    });
    expect(drop(note("three"), note("one"), 0.9)).toMatchObject({
      folderId: ROOT_FOLDER_ID,
      index: 1,
    });
    expect(drop(note("one"), note("in a"), 0.1)).toMatchObject({
      folderId: "a",
      index: 0,
    });
  });

  it("puts a note into the folder it is over, wherever on it", () => {
    for (const ratio of [0, 0.5, 1])
      expect(drop(note("one"), folder(PINNED_FOLDER_ID), ratio)).toMatchObject({
        folderId: PINNED_FOLDER_ID,
        index: LAST_INDEX,
      });
  });

  it("puts a folder beside another at its edges, into it in the middle", () => {
    expect(drop(folder("b"), folder("a"), 0.1)).toMatchObject({
      folderId: ROOT_FOLDER_ID,
      index: 0,
    });
    expect(drop(folder("a"), folder("b"), 0.9)).toMatchObject({
      folderId: ROOT_FOLDER_ID,
      index: 1,
    });
    expect(drop(folder("a"), folder("b"))).toMatchObject({ folderId: "b" });
    expect(drop(folder("b"), folder("a"), 0.9, true)).toMatchObject({
      folderId: "a",
    });
  });

  it("never puts a folder above the pinned notes", () => {
    expect(drop(folder("a"), folder(PINNED_FOLDER_ID), 0)).toMatchObject({
      folderId: PINNED_FOLDER_ID,
    });
  });

  it("refuses a folder in itself, or anywhere under it", () => {
    expect(drop(folder("a"), folder("a"))).toBeNull();
    expect(drop(folder("a"), folder("a child"), 0.1)).toBeNull();
    expect(drop(folder("a"), folder("a child"))).toBeNull();
    expect(drop(folder("a"), note("in a"))).toBeNull();
  });
});
