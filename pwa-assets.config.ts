import { defineConfig } from "@vite-pwa/assets-generator/config";

// The "any" icons, with rounded transparent corners. The maskable and Apple icons must fill the whole square:
// pwa-assets.maskable.config.ts.
export default defineConfig({
  headLinkOptions: { preset: "2023" },
  preset: {
    png: { compressionLevel: 9 },
    transparent: { sizes: [64, 192, 512], padding: 0 },
    maskable: { sizes: [] },
    apple: { sizes: [] },
  },
  images: ["public/pwa-icon.svg"],
});
