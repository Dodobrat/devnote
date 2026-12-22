# DevNote

A notes app for developers: markdown notes in a [CodeMirror](https://codemirror.net) editor, made for the keyboard. It is an
installable PWA that works offline. Notes stay in your browser (IndexedDB); there is no server and no account.

## Development

```sh
npm install
npm run dev # http://localhost:3000
```

| Command                     | What it does                                                            |
| --------------------------- | ----------------------------------------------------------------------- |
| `npm run types`             | Type check                                                              |
| `npm run rules:fix`         | ESLint and Prettier, with fixes                                         |
| `npm run lint:tw-canonical` | Lists Tailwind classes not in canonical form (`-- --fix` rewrites them) |
| `npm test`                  | Unit and browser tests (once: `npx playwright install chromium`)        |
| `npm run build`             | Type check and production build                                         |
| `npm run preview`           | Serves the build                                                        |

The folders, names and conventions are in [CLAUDE.md](./CLAUDE.md) and `.claude/rules/`.
