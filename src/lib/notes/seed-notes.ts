import { foldersApi } from "~/api/notes/folders";
import { notesApi } from "~/api/notes/notes";
import { tagsApi } from "~/api/notes/tags";
import { PINNED_FOLDER_ID, ROOT_FOLDER_ID } from "~/constants/folders";
import type { Appearance } from "~/schemas/notes/appearance";
import type { Folder } from "~/schemas/notes/folders";

type SeedNote = { text: string; tags?: string[] } & Partial<Appearance>;
type SeedFolder = Pick<Folder, "name"> &
  Partial<Appearance> & { folders?: SeedFolder[]; notes?: SeedNote[] };

const TAGS = ["idea", "javascript", "reference", "urgent"];

const PINNED_NOTES: SeedNote[] = [
  {
    text: "# Today\n\n- [x] Review the open pull request\n- [ ] Reply to the design feedback\n- [ ] Write the release notes\n",
    tags: ["urgent"],
    icon: "list",
    color: "red",
  },
];

const FOLDERS: SeedFolder[] = [
  {
    name: "Work",
    icon: "briefcase",
    color: "blue",
    folders: [
      {
        name: "API",
        icon: "server",
        color: "violet",
        notes: [
          {
            text: "# Status codes\n\n| Code | Meaning |\n| --- | --- |\n| 201 | Created |\n| 409 | Conflict |\n| 422 | Not valid |\n",
            tags: ["reference"],
          },
          {
            text: "# Slow orders query\n\n```sql\nSELECT id, total\nFROM orders\nWHERE customer_id = $1\nORDER BY created_at DESC\nLIMIT 20;\n```\n\nNeeds an index on `(customer_id, created_at)`.\n",
            icon: "database",
            color: "orange",
          },
        ],
      },
      { name: "Archive", icon: "archive" },
    ],
    notes: [
      {
        text: "# Weekly meeting\n\n## Decisions\n\n1. Ship on Thursday\n2. Keep the old endpoint for a month\n\n> Next one: Monday, 10:00\n",
        icon: "users",
      },
      {
        text: "# Login fails after the session expires\n\n**Steps**\n\n1. Sign in\n2. Wait for the session to end\n3. Save a form\n\nExpected the sign in page, got an empty one.\n",
        tags: ["urgent", "javascript"],
        icon: "bug",
        color: "red",
      },
    ],
  },
  {
    name: "Snippets",
    icon: "code",
    color: "green",
    notes: [
      {
        text: "# Debounce\n\n```javascript\nconst debounce = (run, delay) => {\n  let timeout;\n  return (...args) => {\n    clearTimeout(timeout);\n    timeout = setTimeout(() => run(...args), delay);\n  };\n};\n```\n",
        tags: ["javascript", "reference"],
      },
      {
        text: "# Git commands I keep forgetting\n\n```bash\ngit log -S 'text' --oneline\ngit restore --source=HEAD~1 path/to/file\n```\n",
        tags: ["reference"],
        icon: "terminal",
      },
    ],
  },
  // No icon and no color, as a user makes them.
  { name: "Reading list", notes: [{ text: "# Books\n\n- One\n- Two\n" }] },
];

const NOTES: SeedNote[] = [
  {
    text: "# App ideas\n\n- Links between notes\n- A calendar of daily notes\n",
    tags: ["idea"],
    icon: "lightbulb",
    color: "orange",
  },
  { text: "# A note with a title far too long for the sidebar to show\n" },
  { text: "Only a line of text, without a heading" },
];

const seedFolderContents = async ({
  folderId,
  folders = [],
  notes = [],
}: Pick<SeedFolder, "folders" | "notes"> & { folderId: string }) => {
  for (const { name, icon = null, color = null, ...contents } of folders) {
    const id = await foldersApi.create({ name, parentId: folderId });
    await foldersApi.update({ id, icon, color });
    await seedFolderContents({ folderId: id, ...contents });
  }
  // From the last one, as a new note goes on top.
  for (const { text, ...changes } of notes.toReversed()) {
    const { id } = await notesApi.create({ note: text, folderId });
    await notesApi.update({ id, ...changes });
  }
};

const SEED_CHECKED_KEY = "devnote.dev.seedChecked";

// Example notes for the dev server. Checked once per address, so real notes are left alone, and notes that were all deleted
// do not come back.
export async function seedNotes() {
  if (localStorage.getItem(SEED_CHECKED_KEY)) return;
  const stored = await Promise.all([
    notesApi.list(),
    foldersApi.list(),
    tagsApi.list(),
  ]);
  localStorage.setItem(SEED_CHECKED_KEY, "true");
  if (stored.some((items) => items.length > 0)) return;

  for (const tag of TAGS) await tagsApi.create(tag);
  await seedFolderContents({ folderId: PINNED_FOLDER_ID, notes: PINNED_NOTES });
  await seedFolderContents({
    folderId: ROOT_FOLDER_ID,
    folders: FOLDERS,
    notes: NOTES,
  });
}
