import { defineConfig } from "@vite-pwa/assets-generator/config";

// public/pwa-icon-maskable.svg is full bleed (white background, logo inside the maskable safe zone), so no padding.
export default defineConfig({
  headLinkOptions: { preset: "2023" },
  preset: {
    png: { compressionLevel: 9 },
    transparent: { sizes: [] },
    maskable: { sizes: [512], padding: 0 },
    apple: { sizes: [180], padding: 0 },
  },
  images: ["public/pwa-icon-maskable.svg"],
});
