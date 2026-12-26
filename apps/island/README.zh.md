# 环岛小富翁

[English](README.md) | 中文

[返回晨宝小游戏](../../README.zh.md) · [开发指南](../../docs/development.zh.md)

安装依赖后，在仓库根目录运行 `npm run dev:island`。选 2～4 人，点玩家修改昵称或更换棋子，第一局可以从每人 1,500 金币开始。开局前点「重排」能重新分布 16 处地产。

## 一回合怎么玩

1. 掷骰后顺时针前进。经过或停在起点都能领 150 金币。
2. 到空地可以买下或路过，走到别人的地产要付租金。点地产能找到同色地块，集齐一对，两处租金都翻倍。
3. 每回合可建造一次，掷骰前或走到自己的地产时都能盖楼。每层花费为地价的一半，商铺收两倍基础租金，酒店收四倍。
4. 完成海岛事件后，把设备传给下一位。现金不够时自动出售地产，最后一位未破产的玩家获胜。

浏览器自动保存当前对局。点「重新设置」会清空这局进度。游戏没有存档导出功能，建议先玩完这一局再[更换设备](../../docs/cookbook/offline.zh.md)。

## 代码和测试

- [地图](src/map.mjs)负责地块分布和定价，[对局模型](src/model.mjs)校验存档并结算回合。改动规则后运行 `npm test -w @chenbao/island`。
- [游戏入口](src/game.mjs)连接输入和模型，[事件](src/events.mjs)、[骰子](src/dice.mjs)和[行走](src/walk.mjs)负责演出。运行 `npm run test:e2e -w @chenbao/island` 检查触控和动画。
- [素材目录](assets/)已包含四张角色精灵图。需要重绘角色时，安装 Blender 和 FFmpeg 后，在**本目录**运行下面的可选步骤。脚本会渲染 240 帧，并替换 `figure0.webp` 至 `figure3.webp`。

```sh
blender --background --python art/figures.py -- sheet all cpu
node art/atlas.mjs
```
