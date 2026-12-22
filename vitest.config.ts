import { env } from "node:process";
import babel from "@rolldown/plugin-babel";
import tailwindcss from "@tailwindcss/vite";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import { playwright } from "@vitest/browser-playwright";
import { defaultExclude, defineConfig } from "vitest/config";

import { HungTestReporter } from "./vitest.hung-test-reporter.ts";

const BROWSER_TESTS = "src/**/*.browser.test.tsx";

// The machine's own time zone must not change what the tests see. The browser project sets it on the browser.
const TIME_ZONE = "Europe/Sofia";
env.TZ = TIME_ZONE;

// Not merged with vite.config.ts: its router codegen and PWA plugins have no place in a test run.
// The React Compiler stays on so tests exercise the components as they ship.
export default defineConfig({
  resolve: { tsconfigPaths: true },
  plugins: [react(), babel({ presets: [reactCompilerPreset()] })],
  test: {
    reporters: ["default", new HungTestReporter()],
    projects: [
      {
        extends: true,
        test: {
          name: "unit",
          sequence: { groupOrder: 0 },
          include: ["src/**/*.test.ts"],
          exclude: [...defaultExclude, BROWSER_TESTS],
          environment: "jsdom",
        },
      },
      {
        extends: true,
        // The app's styles, so what is hidden or shown is what users see.
        plugins: [tailwindcss()],
        resolve: {
          alias: {
            "virtual:pwa-register/react": "/src/testing/pwa-register.ts",
          },
        },
        // Every dependency the app loads is optimized up front: one found mid-run reloads the page and the test with it.
        optimizeDeps: { entries: ["src/main.tsx", BROWSER_TESTS] },
        test: {
          name: "browser",
          sequence: { groupOrder: 1 },
          include: [BROWSER_TESTS],
          setupFiles: ["./vitest.browser.setup.ts"],
          // A file's first test also waits for the app to load, which takes seconds on a busy machine.
          testTimeout: 30_000,
          browser: {
            enabled: true,
            headless: true,
            provider: playwright({
              contextOptions: {
                reducedMotion: "reduce",
                locale: "en-US",
                timezoneId: TIME_ZONE,
              },
            }),
            instances: [
              { browser: "chromium", viewport: { width: 1280, height: 720 } },
            ],
          },
        },
      },
    ],
  },
});
