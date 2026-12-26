# Architecture

English | [中文](architecture.zh.md)

The repository has two browser apps and one shared toolkit. Each app owns its rules, UI, saves, images and tests. Neither app imports the other. See the individual guides for [Xiangqi](../apps/xiangqi/README.md), [Island](../apps/island/README.md) and [the toolkit](../packages/toolkit/README.md).

## From source to a playable game

1. The app's `build.mjs` lists styles in cascade order, images and launch settings. The toolkit bundles `src/game.mjs` with esbuild.
2. The web build writes `dist/web/` with a manifest and a service worker. A change to the worker, launch URL or any cached file changes the cache version.
3. The desktop build embeds CSS, JavaScript and images into one HTML file. The manifest is removed. Island's dynamically selected icons are embedded as a lookup table.

Only the web build registers a service worker. The worker caches the declared files under its registration scope. On activation it removes older caches for that scope. The two games can live under different paths on the same host.

## What survives a reload

| Game    | localStorage key  | Saved state                                                           |
| ------- | ----------------- | --------------------------------------------------------------------- |
| Xiangqi | `xia-players-1`   | Player profiles, completed lessons, best scores and unfinished drills |
| Island  | `island-table-v1` | Seats, layout, finances, turn and pending decisions                   |

Xiangqi restores an advanced drill by replaying the saved red moves and computing the replies. Island commits the die result before showing the animation. Reloading during a walk returns to the decision for that roll.

Game data lives in the browser, separately from the offline cache. Changing host or port can make earlier saves unavailable. Keep the same file path for desktop saves and the same origin for web saves. See [moving to a new device](cookbook/offline.md).
