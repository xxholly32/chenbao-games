# 环岛小富翁 · Island board game

English | [中文](README.zh.md)

[Back to Chenbao Games](../../README.md) · [Development](../../docs/development.md)

Run `npm run dev:island` at the repository root after installing dependencies. Choose two to four players, tap a player to edit their name or token and start with 1,500 coins each. **重排** shuffles the 16 properties before the game begins.

## Play a turn

1. Roll and move clockwise. Passing or landing on the start space pays 150 coins.
2. Buy an empty property or pass. Landing on another player's property costs rent. Tap a property to locate its matching color. Owning both doubles their rent.
3. Build once per turn, before rolling or when landing on your own property. Each level costs half the land price. A shop doubles base rent and a hotel quadruples it.
4. Resolve any island event and pass the device to the next player. When cash runs short the game sells properties automatically. The last player still in the game wins.

The browser saves the current game automatically. **重新设置** clears the current game. There is no save export. Finish a game before [moving to another device](../../docs/cookbook/offline.md).

## Code and tests

- [Map](src/map.mjs) places properties and calculates prices. [Model](src/model.mjs) validates saves and applies each turn. Test a rule change with `npm test -w @chenbao/island`.
- [Game](src/game.mjs) connects input to the model. [Events](src/events.mjs), [dice](src/dice.mjs) and [walking](src/walk.mjs) display the result. Run `npm run test:e2e -w @chenbao/island` to exercise touch and motion.
- The game ships with the four character sheets in [assets](assets/). To regenerate them, run the following from **this directory** with Blender and FFmpeg available. This optional step renders 240 frames and replaces `figure0.webp` through `figure3.webp`.

```sh
blender --background --python art/figures.py -- sheet all cpu
node art/atlas.mjs
```
