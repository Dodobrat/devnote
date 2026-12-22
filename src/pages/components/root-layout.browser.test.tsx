import { describe, expect, it } from "vitest";
import { page, userEvent } from "vitest/browser";

import { notesApi } from "~/api/notes/notes";
import { tagsApi } from "~/api/notes/tags";
import { MODIFIER_KEY } from "~/testing/keys";
import { renderApp } from "~/testing/render-app";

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
