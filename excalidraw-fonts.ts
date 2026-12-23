import { createReadStream } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import type { Plugin } from "vite";

const FONTS_FOLDER = fileURLToPath(
  new URL(
    "./node_modules/@excalidraw/excalidraw/dist/prod/fonts/",
    import.meta.url,
  ),
);
// Under the `EXCALIDRAW_ASSET_PATH` of `src/lib/notes/boards.ts`.
const FONTS_PATH = "excalidraw/fonts/";

const listFonts = async () =>
  (await readdir(FONTS_FOLDER, { recursive: true }))
    .map((path) => path.replaceAll("\\", "/"))
    .filter((path) => path.endsWith(".woff2"));

// Serves the fonts of the drawings from the app itself. Excalidraw asks for them by name, so they cannot be imported.
export function excalidrawFonts(): Plugin {
  return {
    name: "devnote:excalidraw-fonts",
    async configureServer({ middlewares }) {
      const fonts = new Set(await listFonts());
      middlewares.use(`/${FONTS_PATH}`, ({ url = "" }, response, next) => {
        const path = url.replace(/^\//, "").replace(/\?.*$/, "");
        // Only a name from the list, so no address reaches another file.
        if (!fonts.has(path)) return next();
        response.setHeader("Content-Type", "font/woff2");
        createReadStream(FONTS_FOLDER + path).pipe(response);
      });
    },
    async generateBundle() {
      for (const path of await listFonts())
        this.emitFile({
          type: "asset",
          fileName: FONTS_PATH + path,
          source: await readFile(FONTS_FOLDER + path),
        });
    },
  };
}
