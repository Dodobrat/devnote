import type { VitePWAOptions } from "vite-plugin-pwa";

export const pwaOptions: Partial<VitePWAOptions> = {
  // The manifest in development too, so the app can be installed from the dev server. The plugin turns on the service worker with
  // it, as an ES module: the dev server does not bundle `sw.ts`. Nothing is precached there.
  devOptions: { enabled: true, type: "module" },
  strategies: "injectManifest",
  srcDir: "src",
  filename: "sw.ts",
  injectManifest: {
    // The plugin builds "es" with `inlineDynamicImports`, which Rolldown deprecates. Both make one classic script.
    rollupFormat: "iife",
    globIgnores: [
      // Only the install dialog shows the screenshots, no need to have them offline
      "{desktop,mobile}-*.png",
      // The translations of Excalidraw, as the app is in English, and its font for Chinese and Japanese: 12 MB. Without a
      // connection, such text in a drawing has a font of the system.
      "assets/excalidraw-locales/*",
      "excalidraw/fonts/Xiaolai/*",
    ],
    globPatterns: ["**/*.{css,html,ico,png,svg,woff2}", "**/*.{wasm,js}"],
    maximumFileSizeToCacheInBytes: 10 * 1024 * 1024,
  },
  includeAssets: [
    "favicon.ico",
    "favicon.svg",
    "apple-touch-icon-180x180.png",
    "pwa-64x64.png",
    "maskable-icon-512x512.png",
  ],
  manifest: {
    name: "DevNote",
    short_name: "DevNote",
    description:
      "DevNote is a powerful and intuitive note-taking app designed for developers to organize code snippets, ideas, and project notes efficiently.",
    id: "/",
    start_url: "/",
    orientation: "portrait",
    theme_color: "#000000",
    background_color: "#000000",
    display: "standalone",
    display_override: ["standalone"],
    icons: [
      {
        src: "/pwa-192x192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/pwa-512x512.png",
        sizes: "512x512",
        type: "image/png",
      },
      {
        src: "/maskable-icon-512x512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    screenshots: [
      {
        src: "/desktop-welcome.png",
        sizes: "1280x720",
        type: "image/png",
        form_factor: "wide",
      },
      {
        src: "/desktop-note.png",
        sizes: "1280x720",
        type: "image/png",
        form_factor: "wide",
      },
      { src: "/mobile-welcome.png", sizes: "640x1136", type: "image/png" },
      { src: "/mobile-note.png", sizes: "640x1136", type: "image/png" },
    ],
  },
};
