# Chenbao Games · 晨宝小游戏

English | [中文](README.zh.md)

> 我给 6 岁的晨晨做了这两款游戏。
>
> I made these two games for my six-year-old, Chenchen.

In one game, a red panda helps you make your first move in Chinese chess. In the other, the whole family takes turns rolling the dice and building an island town. I hope you enjoy playing them together, too.

Both games are in Chinese. They run in the browser on a single device and save progress locally.

| [象棋小侠 · Chinese chess](apps/xiangqi/README.md)                     | [环岛小富翁 · Island board game](apps/island/README.md)                |
| ---------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| ![A rook captures a pawn in the first lesson](docs/images/xiangqi.jpg) | ![Four players at the start of an island game](docs/images/island.jpg) |
| 38 lessons, hints, move replay and two-player matches                  | 2–4 players, 28 spaces, property upgrades and mini-games               |

## Play locally

With Node.js 22 or later and npm, run these commands at the repository root.

```sh
npm ci
npm run build
```

Open **`apps/xiangqi/dist/象棋小侠.html`** or **`apps/island/dist/环岛小富翁.html`** directly in a desktop browser. Each file contains the complete game and works offline.

To play in a browser tab over HTTP, run `npm run dev:xiangqi` or `npm run dev:island` and open the printed address. For tablets, see [LAN play and offline installation](docs/cookbook/offline.md).

## Develop

- [Development](docs/development.md) covers workspace commands, tests and contributions.
- [Architecture](docs/architecture.md) explains the build, game state and saved games.
- [Shared toolkit](packages/toolkit/README.md) documents the build inputs and preview server.

## License

The project code, documentation, game artwork and screenshots are available under the [MIT License](LICENSE). Xiangqi bundles Three.js with its own MIT notice. See [artwork and dependencies](docs/credits.md).
