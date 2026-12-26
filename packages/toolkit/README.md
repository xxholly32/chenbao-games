# @chenbao/toolkit

English | [中文](README.zh.md)

[Architecture](../../docs/architecture.md) · [Development](../../docs/development.md)

This workspace provides the build, offline installation, preview server and browser test helpers for both games. It contains no game rules.

## Build contract

Call `buildGame` from the app directory. See [Xiangqi](../../apps/xiangqi/build.mjs) for static images and third-party notices or [Island](../../apps/island/build.mjs) for dynamic sprites.

| Input               | Purpose                                                                                                      |
| ------------------- | ------------------------------------------------------------------------------------------------------------ |
| `src/index.html`    | Links to `manifest.webmanifest`, `game.css` and `game.js`. The standalone build replaces these tags.         |
| `src/game.mjs`      | Browser entry. Import `watchOffline` from `@chenbao/toolkit/offline` to display installation progress.       |
| `styles`            | Ordered CSS basenames in `src/`. Use paths relative to the output CSS, such as `assets/sea.webp`.            |
| `images`, `sprites` | Filenames in `assets/`. Dynamic sprites are also available through `INLINE_SPRITES` in the standalone build. |
| Home screen icons   | `assets/icon-180.png`, `assets/icon-192.png` and `assets/icon-512.png` are included automatically.           |

The build replaces `dist/web/` and writes `dist/<name>.html`. Keep source files outside `dist/`.

## Preview and tests

`@chenbao/toolkit/testing` exports `launchBrowser()` and `startPreview()`. The latter returns a loopback URL on a temporary port and an asynchronous `close()` function. Close both resources in a `finally` block.

The [preview server](preview.mjs) loads only known output files into memory. The CLI binds to loopback by default. The optional [LAN command](../../docs/cookbook/offline.md) uses a private network interface, checks the host and client subnet, and prints a temporary QR code.
