import { describe, expect, it } from "vitest";
import { page, userEvent } from "vitest/browser";

import { foldersApi } from "~/api/notes/folders";
import { notesApi } from "~/api/notes/notes";
import { tagsApi } from "~/api/notes/tags";
import { PINNED_FOLDER_ID, ROOT_FOLDER_ID } from "~/constants/folders";
import { leaveSplashAfterFirstRoute } from "~/lib/splash";
import { autosaveAtom, jotaiStore } from "~/store/atoms";
import { MODIFIER_KEY } from "~/testing/keys";
import { renderApp } from "~/testing/render-app";

it("the splash leaves once a page is there", async () => {
  const splash = document.createElement("div");
  splash.id = "splash";
  document.body.prepend(splash);
  // `renderApp` starts on a page that is there already, so the next one is the first.
  const { router } = await renderApp("/app/settings");
  leaveSplashAfterFirstRoute(router);
  await router.navigate({ to: "/app/changelog" });
  await expect.poll(() => splash.isConnected, { timeout: 5000 }).toBe(false);
});

it("the settings are switched with the keyboard", async () => {
  await renderApp("/app/settings");
  const autosave = page.getByRole("switch", { name: "Autosave" });
  await expect.element(autosave).toBeChecked();
  (autosave.element() as HTMLElement).focus();
  await userEvent.keyboard(" ");
  await expect.element(autosave).not.toBeChecked();
  expect(jotaiStore.get(autosaveAtom)).toBe(false);
});

describe("the sidebar", () => {
  it("filters the notes by title and by tag", async () => {
    const { id } = await notesApi.create({ note: "Groceries" });
    await notesApi.create({ note: "Meeting" });
    await tagsApi.create("home");
    await tagsApi.assign({ noteId: id, tag: "home" });
    await renderApp("/app/settings");

    const search = page.getByRole("textbox", { name: "Search notes" });
    await search.fill("meet");
    await expect
      .element(page.getByRole("link", { name: "Groceries" }))
      .not.toBeInTheDocument();
    await search.fill("");

    await page.getByRole("button", { name: "Filter", exact: true }).click();
    await page.getByRole("menuitemcheckbox", { name: "home" }).click();
    await expect.element(search).toHaveValue("tag:home");
    await expect
      .element(page.getByRole("link", { name: "Groceries" }))
      .toBeInTheDocument();
    await expect
      .element(page.getByRole("link", { name: "Meeting" }))
      .not.toBeInTheDocument();
  });

  it("deletes the picked notes", async () => {
    await notesApi.create({ note: "One" });
    await notesApi.create({ note: "Two" });
    await renderApp("/app/settings");

    await page.getByRole("button", { name: "Notes actions" }).click();
    await page.getByRole("menuitem", { name: "Bulk Delete" }).click();
    await page.getByRole("button", { name: "One" }).click();
    await page.getByRole("button", { name: "Delete selected notes" }).click();
    await page.getByRole("button", { name: "Delete", exact: true }).click();

    await expect
      .element(page.getByRole("link", { name: "Two" }))
      .toBeInTheDocument();
    await expect.element(page.getByText("One")).not.toBeInTheDocument();
  });

  it("imports markdown files, named after their text", async () => {
    await renderApp("/app/settings");
    await page.getByRole("button", { name: "Notes actions" }).click();
    await page.getByRole("menuitem", { name: "Import" }).click();
    await page
      .getByLabelText("Files")
      .upload(new File(["# From a file"], "file.md"));
    await page.getByRole("button", { name: "Import", exact: true }).click();
    await expect
      .element(page.getByRole("link", { name: "From a file" }))
      .toBeInTheDocument();
  });
});

describe("the folders", () => {
  const link = (name: string) => page.getByRole("link", { name });
  const folder = (name: string) =>
    page.getByRole("button", { name, exact: true });
  // In steps, as a hand moves: a drag starts after the first few pixels.
  const DRAG = { steps: 10 };
  const getFolderOf = async (id: string) => (await notesApi.get(id))?.folderId;

  it("start with the pinned notes, open", async () => {
    const { id } = await notesApi.create({ note: "Important" });
    await notesApi.pin(id);
    await renderApp("/app/settings");
    await expect
      .element(folder("Pinned Notes"))
      .toHaveAttribute("aria-expanded", "true");
    await expect.element(link("Important")).toBeVisible();
    await folder("Pinned Notes").click();
    await expect.element(link("Important")).not.toBeInTheDocument();
  });

  it("are made in each other, and a new note in them", async () => {
    await renderApp("/app/settings");
    await page.getByRole("button", { name: "New folder" }).click();
    await page.getByRole("textbox", { name: "Name" }).fill("Work");
    await page.getByRole("button", { name: "Create", exact: true }).click();

    await page.getByRole("button", { name: "Actions of Work" }).click();
    await page.getByRole("menuitem", { name: "New folder" }).click();
    await page.getByRole("textbox", { name: "Name" }).fill("Project");
    await page.getByRole("button", { name: "Create", exact: true }).click();

    await page.getByRole("button", { name: "Actions of Project" }).click();
    await page.getByRole("menuitem", { name: "New note" }).click();
    await page.getByRole("button", { name: "Save note" }).click();
    await expect.element(link("Welcome")).toBeVisible();

    const [note] = await notesApi.list();
    const foldersById = new Map(
      (await foldersApi.list()).map((folder) => [folder.id, folder]),
    );
    const project = foldersById.get(note.folderId);
    expect(project?.name).toBe("Project");
    expect(foldersById.get(project?.parentId ?? "")?.name).toBe("Work");
  });

  it("take a dragged note, and the click after the drag does not open it", async () => {
    await foldersApi.create({ name: "Work", parentId: ROOT_FOLDER_ID });
    const { id } = await notesApi.create({ note: "Dragged" });
    const { router } = await renderApp("/app/settings");

    await link("Dragged").dropTo(folder("Work"), DRAG);
    const [{ id: workId }] = await foldersApi.list();
    await expect.poll(() => getFolderOf(id)).toBe(workId);
    expect(router.state.location.pathname).toBe("/app/settings");

    await folder("Work").click();
    await link("Dragged").dropTo(folder("Pinned Notes"), DRAG);
    await expect.poll(() => getFolderOf(id)).toBe(PINNED_FOLDER_ID);
  });

  it("are used with the keyboard alone", async () => {
    await foldersApi.create({ name: "Work", parentId: ROOT_FOLDER_ID });
    await notesApi.create({ note: "Second" });
    const { id } = await notesApi.create({ note: "First" });
    await renderApp("/app/settings");

    await expect.element(folder("Work")).toBeVisible();
    (folder("Work").element() as HTMLElement).focus();
    await userEvent.keyboard("{ArrowRight}");
    await expect
      .element(folder("Work"))
      .toHaveAttribute("aria-expanded", "true");
    await userEvent.keyboard("{ArrowDown}");
    await expect.element(link("First")).toHaveFocus();

    await userEvent.keyboard("{Alt>}{ArrowDown}{/Alt}");
    await expect
      .element(page.getByText("First moved, 2 of 2"))
      .toBeInTheDocument();
    await expect.element(link("First")).toHaveFocus();

    await page.getByRole("link", { name: "First" }).hover();
    await userEvent.keyboard("{Tab}{Enter}");
    await page.getByRole("menuitem", { name: "Move to folder" }).click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Work" })
      .click();
    const [{ id: workId }] = await foldersApi.list();
    await expect.poll(() => getFolderOf(id)).toBe(workId);
  });
});

describe("the command palette", () => {
  it("runs an action and opens a note", async () => {
    await notesApi.create({ note: "Groceries" });
    const { router } = await renderApp("/app/settings");

    await userEvent.keyboard(
      `{${MODIFIER_KEY}>}{Shift>}P{/Shift}{/${MODIFIER_KEY}}`,
    );
    await page
      .getByRole("option", { name: "Change to the dark theme" })
      .click();
    await expect.element(document.documentElement).toHaveClass("dark");

    await userEvent.keyboard(`{${MODIFIER_KEY}>}k{/${MODIFIER_KEY}}`);
    await page.getByRole("combobox").fill("groc");
    await page.getByRole("option", { name: "Groceries" }).click();
    await expect
      .poll(() => router.state.location.pathname)
      .toMatch(/^\/note\//);
  });
});
