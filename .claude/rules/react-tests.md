---
paths:
  - "src/**"
  - "vitest*.ts"
---

# React: tests

A test protects behaviour: it fails when what a caller or user gets changes, never because code was moved, split or renamed.

## What gets tested

- Unit tests (`*.test.ts`, next to the code, in jsdom): non-trivial pure logic in `lib/`, `schemas/` and a page's `lib/`: a
  branch, a loop, a parser, a merge. Skip constants, one-line mappers and simple filters.
- Browser tests (`*.browser.test.tsx`, Vitest Browser Mode in Chromium): what the user does, through the whole app, and `api/`
  against a real IndexedDB.
- The bar for each: it would fail on a real bug a user could hit. No coverage filler, no snapshots, no test that restates the
  markup or re-tests a library. Whatever could lose a note comes first.

## Browser tests

- `renderApp(path)` (`~/testing/render-app`) renders the app as `main.tsx` does and returns the `router`. The setup empties the
  database and resets the settings before each test (`~/testing/stored-data`); a new atom that a test changes is reset there.
- Arrange notes, folders and tags with `notesApi`, `foldersApi` and `tagsApi`, act as a user, then assert what is on the
  screen, and what is stored where that is the point.
- Find elements as users do: by role and accessible name, then by label. No CSS classes, no `nth()`.
- Assertions retry (`expect.element`, `expect.poll`); never a fixed wait.
- A `console.error` or `console.warn` fails the test that logged it. Fix the cause; `allowConsole(/pattern/)` only for what a test
  makes a library log on purpose.

## How

- Test through the function the app calls. Never `export` a helper only so a test can reach it.
- No mocks. Time is an argument (`now`), never the system clock or fake timers.
- Assert what callers read: returned values, zod issue paths (not message text). Not how it was computed.
- Names say the behaviour in domain words ("is saved before the next one opens"), not code paths. Cover the odd input too: empty,
  malformed, stale, out of order.
- Every test stands alone: no shared state, no order.
- For new non-trivial logic, break it once on purpose and check that a test fails.
