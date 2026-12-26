# Development

English | [中文](development.zh.md)

Run commands from the repository root with Node.js 22+ and npm. `npm ci` installs all three workspaces from one lockfile. Only the browser tests require a browser.

## Commands

| Task                                 | Command                                   |
| ------------------------------------ | ----------------------------------------- |
| Build both games                     | `npm run build`                           |
| Build and serve Xiangqi on port 5188 | `npm run dev:xiangqi`                     |
| Build and serve Island on port 5198  | `npm run dev:island`                      |
| Test rules and the preview server    | `npm test`                                |
| Build and run the browser suites     | `npm run test:e2e`                        |
| Check or apply formatting            | `npm run format:check` · `npm run format` |

Preview serves a snapshot. After changing the source, stop the server with Ctrl+C and rerun the dev command. If an earlier version is still visible, close all tabs for the game and reopen it to activate the new offline cache.

To work on one game, select its workspace. Substitute `@chenbao/island` to run the same commands for Island.

```sh
npm run build -w @chenbao/xiangqi
npm test -w @chenbao/xiangqi
npm run test:e2e -w @chenbao/xiangqi
```

## Browser tests

Playwright uses its installed Chromium first, then system Edge on Windows or Chrome elsewhere. Set `GAME_BROWSER` to `chromium`, `msedge` or `chrome` to choose explicitly. To install Chromium and run both suites, use the local Playwright CLI.

```sh
npm exec -- playwright-core install chromium
npm run test:e2e
```

The tests open the single-file builds and start temporary loopback servers for the web builds. They exercise touch, offline reloads and saved games. A simulated tablet cannot verify Safari installation or a real Wi-Fi connection. See the [device checklist](cookbook/offline.md).

## Contributing

Keep game rules in the relevant app and common build logic in [the toolkit](../packages/toolkit/README.md). Run formatting checks, `npm test` and the affected browser suite. Describe what changed and how to reproduce it. For UI changes, include a screenshot with sample names. Keep generated files, QR codes and real saves out of the patch. Update the matching English and Chinese pages together.
