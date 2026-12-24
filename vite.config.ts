import { fileURLToPath } from "node:url";
import babel from "@rolldown/plugin-babel";
import tailwindcss from "@tailwindcss/vite";
import { devtools } from "@tanstack/devtools-vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

import { excalidrawFonts } from "./excalidraw-fonts.ts";
import { pwaOptions } from "./pwa.config.ts";

// https://vite.dev/config/
export default defineConfig({
  resolve: {
    tsconfigPaths: true,
    alias: {
      "@excalidraw/mermaid-to-excalidraw": fileURLToPath(
        new URL("./src/lib/notes/no-mermaid.ts", import.meta.url),
      ),
    },
  },
  build: {
    // For Excalidraw: its biggest file is one module, which cannot be split. Only drawings load it.
    chunkSizeWarningLimit: 1850,
    rolldownOptions: {
      output: {
        // Packages apart from the code of the app: a change in the app would otherwise rename nearly every file, and an update
        // download all of them again (2 MB, now 0.15 MB).
        codeSplitting: {
          groups: [
            {
              name: "vendor",
              // The helper of Vite for `import()` too: the page would load CodeMirror for it otherwise.
              test: /node_modules|vite\/preload-helper/,
              tags: ["$initial"],
              priority: 1,
              maxSize: 1_500_000,
            },
            {
              name: "codemirror",
              test: /node_modules\/(@uiw\/react-codemirror|@codemirror\/(lang-markdown|language-data|search))\//,
            },
          ],
        },
        // The translations of Excalidraw, in a folder of their own for `pwa.config.ts` to leave them out. The other two files
        // there are not translations to the app: it needs them.
        chunkFileNames: ({ facadeModuleId }) =>
          facadeModuleId &&
          /\/excalidraw\/dist\/prod\/locales\/(?!en-|percentages-)/.test(
            facadeModuleId,
          )
            ? "assets/excalidraw-locales/[name]-[hash].js"
            : "assets/[name]-[hash].js",
      },
    },
  },
  plugins: [
    // First, as it asks. It also takes the devtools out of the production build.
    devtools(),
    tanstackRouter({
      target: "react",
      autoCodeSplitting: true,
      codeSplittingOptions: {
        // The plugin keeps `pendingComponent` in the route file by default. Ours comes from the page's own file
        // (`FooPagePending` beside `FooPage`), so that kept every page in the entry chunk.
        defaultBehavior: [
          ["component", "pendingComponent"],
          ["errorComponent"],
          ["notFoundComponent"],
        ],
      },
    }),
    react(),
    babel({ presets: [reactCompilerPreset()] }),
    tailwindcss(),
    excalidrawFonts(),
    VitePWA(pwaOptions),
  ],
  server: { open: true, host: "0.0.0.0" },
});
