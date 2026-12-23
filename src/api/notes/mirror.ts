import { getDatabase, writeInTransaction } from "~/api/database";
import { type Mirror, mirrorSchema } from "~/schemas/notes/mirror";

// There is only one.
const MIRROR_KEY = "mirror";

// What reads and then writes holds the lock of `lib/notes/mirror-notes.ts`.
export const mirrorApi = {
  get: async (): Promise<Mirror | null> => {
    const mirror = await (await getDatabase()).get("mirror", MIRROR_KEY);
    return mirror ? mirrorSchema.parse(mirror) : null;
  },

  // `null` when the notes are not copied to a folder. The browser can take its permission back at any time.
  getStatus: async () => {
    const mirror = await mirrorApi.get();
    if (!mirror?.isOn) return null;
    return {
      name: mirror.folder.name,
      hasAccess: await hasFolderAccess(mirror.folder),
    };
  },

  save: (mirror: Mirror) =>
    writeInTransaction(["mirror"], async (transaction) => {
      await transaction
        .objectStore("mirror")
        .put(mirrorSchema.parse(mirror), MIRROR_KEY);
    }),
};

export async function hasFolderAccess(folder: Mirror["folder"]) {
  return (await folder.queryPermission({ mode: "readwrite" })) === "granted";
}
