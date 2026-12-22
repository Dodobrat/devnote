import { describe, expect, it } from "vitest";
import { page, userEvent } from "vitest/browser";

import { notesApi } from "~/api/notes/notes";
import { autosaveAtom, jotaiStore, lastOpenedNoteAtom } from "~/store/atoms";
import { MODIFIER_KEY } from "~/testing/keys";
import { renderApp } from "~/testing/render-app";

const editor = page.getByRole("textbox", { name: "Note text" });

const readNote = async (id: string) => (await notesApi.get(id))?.note;

describe("a note", () => {
  it("is created from the text of the new note page, once", async () => {
    const { router } = await renderApp("/note/new");
    await editor.click();
    await userEvent.keyboard(`{${MODIFIER_KEY}>}{End}{/${MODIFIER_KEY}} home`);
    await userEvent.keyboard(`{${MODIFIER_KEY}>}ss{/${MODIFIER_KEY}}`);

    await expect
      .element(page.getByRole("heading", { level: 1, name: "Welcome home" }))
      .toBeVisible();
    expect(router.state.location.pathname).toMatch(/^\/note\/.{36}$/);
    const { notes } = await notesApi.search({ isPinned: 0, cursor: 0 });
    expect(notes.map(({ note }) => note)).toEqual(["# Welcome home"]);

    // The cursor is where it was.
    await userEvent.keyboard("!");
    await expect.element(editor).toHaveTextContent("# Welcome home!");
  });

  it("is saved by itself", async () => {
    const { id } = await notesApi.create({ note: "Text" });
    await renderApp(`/note/${id}`);
    await editor.click();
    await userEvent.keyboard(`{${MODIFIER_KEY}>}{End}{/${MODIFIER_KEY}} more`);
    await expect.poll(() => readNote(id)).toBe("Text more");
  });

  it("is saved before the next one opens", async () => {
    const { id } = await notesApi.create({ note: "First" });
    const next = await notesApi.create({ note: "Second" });
    const { router } = await renderApp(`/note/${id}`);
    await editor.click();
    await userEvent.keyboard(`{${MODIFIER_KEY}>}{End}{/${MODIFIER_KEY}}!`);
    await page.getByRole("link", { name: "Second" }).click();

    await expect.element(editor).toHaveTextContent("Second");
    expect(router.state.location.pathname).toBe(`/note/${next.id}`);
    expect(await readNote(id)).toBe("First!");
    expect(await readNote(next.id)).toBe("Second");
  });

  it("asks before unsaved text is lost, without autosave", async () => {
    jotaiStore.set(autosaveAtom, false);
    const { id } = await notesApi.create({ note: "Text" });
    const { router } = await renderApp(`/note/${id}`);
    await editor.click();
    await userEvent.keyboard("!");
    await page.getByRole("link", { name: "Settings" }).click();
    await page.getByRole("button", { name: "Keep editing" }).click();
    expect(router.state.location.pathname).toBe(`/note/${id}`);

    await page.getByRole("link", { name: "Settings" }).click();
    await page.getByRole("button", { name: "Discard changes" }).click();
    await expect
      .element(page.getByRole("heading", { level: 1, name: "Settings" }))
      .toBeVisible();
    expect(await readNote(id)).toBe("Text");
  });

  it("is what the app opens on, until it is deleted", async () => {
    const { id } = await notesApi.create({ note: "Last" });
    jotaiStore.set(lastOpenedNoteAtom, id);
    const { router } = await renderApp("/");
    expect(router.state.location.pathname).toBe(`/note/${id}`);

    await page
      .getByRole("main")
      .getByRole("button", { name: "Note actions" })
      .click();
    await page.getByRole("menuitem", { name: "Delete" }).click();
    await page.getByRole("button", { name: "Delete" }).click();
    await expect
      .element(page.getByRole("heading", { level: 1, name: "Untitled Note" }))
      .toBeVisible();
    expect(await notesApi.get(id)).toBeNull();
    expect(jotaiStore.get(lastOpenedNoteAtom)).toBe("");
  });

  it("that does not exist shows so, beside the sidebar", async () => {
    await renderApp("/note/00000000-0000-4000-8000-000000000000");
    await expect
      .element(page.getByRole("heading", { level: 1, name: "Not found" }))
      .toBeVisible();
    await expect
      .element(page.getByRole("textbox", { name: "Search notes" }))
      .toBeVisible();
  });
});
