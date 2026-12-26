# 开发指南

[English](development.md) | 中文

在仓库根目录使用 Node.js 22+ 和 npm。运行 `npm ci` 会按同一份锁文件安装三个工作区的依赖。只有浏览器测试需要额外准备浏览器。

## 常用命令

| 任务                      | 命令                                      |
| ------------------------- | ----------------------------------------- |
| 构建两款游戏              | `npm run build`                           |
| 构建并预览象棋，端口 5188 | `npm run dev:xiangqi`                     |
| 构建并预览环岛，端口 5198 | `npm run dev:island`                      |
| 测试游戏规则和预览服务    | `npm test`                                |
| 构建并运行浏览器测试      | `npm run test:e2e`                        |
| 检查或统一格式            | `npm run format:check` · `npm run format` |

预览服务启动时会把文件读进内存。修改源码后，按 Ctrl+C 停止服务，再运行对应的开发命令。如果仍显示旧版，关闭该游戏的所有标签页再打开，让新版离线缓存生效。

只开发一款游戏时，可以指定工作区。把下面的 `@chenbao/xiangqi` 换成 `@chenbao/island` 即可切换到环岛。

```sh
npm run build -w @chenbao/xiangqi
npm test -w @chenbao/xiangqi
npm run test:e2e -w @chenbao/xiangqi
```

## 浏览器测试

Playwright 优先使用已安装的配套 Chromium。未安装时，Windows 默认用 Edge，其他系统默认用 Chrome。也可将环境变量 `GAME_BROWSER` 设为 `chromium`、`msedge` 或 `chrome`。用下面的命令安装配套 Chromium 并测试两款游戏。

```sh
npm exec -- playwright-core install chromium
npm run test:e2e
```

测试会打开单文件游戏，为网页版启动临时本机服务，检查触控操作、断网刷新和存档。平板模拟无法验证 Safari 实际安装过程和真实 Wi-Fi 连接，详见[设备检查步骤](cookbook/offline.zh.md)。

## 提交改动

游戏规则放在对应应用里，共用的构建逻辑放在[工具包](../packages/toolkit/README.zh.md)。提交前检查格式，运行 `npm test` 和受影响游戏的浏览器测试。说明改动和复现步骤，界面改动可以附上使用示例昵称的截图。请勿提交生成文件、访问二维码或真实存档。文档有改动时同步更新中英文两份。
