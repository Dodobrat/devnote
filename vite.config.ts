import babel from "@rolldown/plugin-babel";
import tailwindcss from "@tailwindcss/vite";
import { devtools } from "@tanstack/devtools-vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

import { pwaOptions } from "./pwa.config.ts";

// https://vite.dev/config/
export default defineConfig({
  resolve: { tsconfigPaths: true },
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
    VitePWA(pwaOptions),
  ],
  server: { open: true, host: "0.0.0.0" },
});
