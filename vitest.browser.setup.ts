import { afterEach, beforeEach } from "vitest";
import { cleanup } from "vitest-browser-react";

import { failOnUnexpectedConsole } from "~/testing/console";
import { clearStoredData } from "~/testing/stored-data";

import "~/locales/i18n";
import "~/lib/zod-error-map";

import "~/styles/index.css";

failOnUnexpectedConsole();

// Without the API React swaps the content of a Suspense reveal (`AnimatedSuspense`) at once.
Reflect.deleteProperty(Document.prototype, "startViewTransition");

// The test browser has a database of its own, so no real notes are at stake.
beforeEach(clearStoredData);

// Before the next test clears the data this one's app still reads.
afterEach(cleanup);
