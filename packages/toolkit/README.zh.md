# @chenbao/toolkit

[English](README.md) | 中文

[架构说明](../../docs/architecture.zh.md) · [开发指南](../../docs/development.zh.md)

这个工作区提供两款游戏共用的构建、离线安装、预览服务和浏览器测试工具。各游戏自行管理规则。

## 构建约定

在应用目录调用 `buildGame`。静态图片和第三方许可的配置见[象棋](../../apps/xiangqi/build.mjs)，动态精灵图的配置见[环岛](../../apps/island/build.mjs)。

| 输入                | 用途                                                                                                |
| ------------------- | --------------------------------------------------------------------------------------------------- |
| `src/index.html`    | 引用 `manifest.webmanifest`、`game.css` 和 `game.js`。生成单文件时会替换这些标签。                  |
| `src/game.mjs`      | 浏览器入口。从 `@chenbao/toolkit/offline` 导入 `watchOffline` 即可显示安装进度。                    |
| `styles`            | `src/` 下按加载顺序排列的样式文件名，不含扩展名。图片路径相对于输出的 CSS，例如 `assets/sea.webp`。 |
| `images`、`sprites` | `assets/` 下的文件名。单文件版的动态精灵图也可以用 `INLINE_SPRITES` 读取。                          |
| 主屏幕图标          | 自动包含 `assets/icon-180.png`、`assets/icon-192.png` 和 `assets/icon-512.png`。                    |

每次构建会替换 `dist/web/`，并写入 `dist/<游戏名>.html`。请把源码放在 `dist/` 之外。

## 预览和测试

`@chenbao/toolkit/testing` 导出 `launchBrowser()` 和 `startPreview()`。后者在本机临时端口启动服务，返回地址和异步的 `close()` 函数。测试结束时，在 `finally` 中关闭浏览器和服务。

[预览服务](preview.mjs)只将指定的构建文件读入内存。命令行默认仅监听本机。[局域网命令](../../docs/cookbook/offline.zh.md)会选择私有网络接口，检查请求主机和客户端网段，并在终端打印临时二维码。
