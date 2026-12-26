# 晨宝小游戏 · Chenbao Games

[English](README.md) | 中文

> 我给 6 岁的晨晨做了这两款游戏。

一款让小熊猫果果陪他走出第一步象棋，另一款让全家人围坐一桌，轮流掷骰子，建起一座海岛小镇。把它们分享出来，希望你也能和家里的小朋友一起玩上一局。

两款游戏都是中文界面，一台设备就能玩。打开浏览器就能开始，进度保存在本机。

| [象棋小侠](apps/xiangqi/README.zh.md)              | [环岛小富翁](apps/island/README.zh.md)                |
| -------------------------------------------------- | ----------------------------------------------------- |
| ![第一关，红车沿直线吃卒](docs/images/xiangqi.jpg) | ![四位玩家从海岛起点出发](docs/images/island.jpg)     |
| 38 关象棋课，支持提示、回看和双人对弈              | 2～4 人轮流掷骰，走过 28 格棋盘，买地、盖楼、玩小游戏 |

## 在电脑上玩

准备好 Node.js 22 或更高版本和 npm，在仓库根目录运行以下命令。

```sh
npm ci
npm run build
```

双击 **`apps/xiangqi/dist/象棋小侠.html`** 或 **`apps/island/dist/环岛小富翁.html`**。每个文件都包含完整游戏，断网也能打开。

想用网址试玩，运行 `npm run dev:xiangqi` 或 `npm run dev:island`，打开终端显示的地址。在平板上玩请看[局域网扫码与离线安装](docs/cookbook/offline.zh.md)。

## 参与开发

- [开发指南](docs/development.zh.md)介绍工作区命令、测试和贡献流程。
- [架构说明](docs/architecture.zh.md)解释构建过程、游戏状态和存档。
- [共享工具包](packages/toolkit/README.zh.md)说明构建需要哪些文件，以及如何启动预览服务。

## 许可证

项目自有代码、文档、美术素材和截图均按 [MIT 许可证](LICENSE) 发布。象棋小侠随包保留 Three.js 的 MIT 声明。详见[素材与依赖](docs/credits.zh.md)。
