# LAN play and offline installation

English | [中文](offline.zh.md)

## Open a game on another device

Connect the computer and tablet to the same trusted network. After `npm ci`, run one command at the repository root.

| Game    | Command                           |
| ------- | --------------------------------- |
| Xiangqi | `npm run lan -w @chenbao/xiangqi` |
| Island  | `npm run lan -w @chenbao/island`  |

Scan the terminal QR code with the tablet or enter the full address. Keep the computer awake and the terminal open. Ctrl+C stops sharing. Each launch creates a fresh link. Keep the code private and scan again after a restart.

The LAN link uses HTTP. Reloading needs the computer. Players take turns on one device. Opening the link on two devices starts separate games.

## Install on iPad for offline use

1. Run `npm run build`. Publish each game's **`dist/web/` contents** to its own HTTPS directory. Preserve relative paths, including `assets/`. Serve JavaScript and images with their correct content types and return 404 for missing files.
2. Open the directory URL ending in `/` in Safari. Use Share → Add to Home Screen. Launch the new icon while connected.
3. Wait for **可离线游玩** on the Xiangqi map or in Island's help dialog. Turn off the network, reopen the game and make a move. Reconnect for updates, then close every game window and reopen it.

If setup fails, check that `sw.js`, `manifest.webmanifest` and the images are reachable under the same directory. Upload the complete build together. A partial upload can leave the previous version active.

## Move a save

In Xiangqi, open the old game, select the player and choose **导出当前存档**. In the new game, choose **导入存档** and select the JSON file. Each import creates a new profile. Repeat for each player.

Island resumes from the same browser storage and has no export feature. Finish the current game before changing devices or moving the HTML file. Private browsing and clearing site data can discard progress.
