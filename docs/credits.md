# Artwork and dependencies

English | [中文](credits.zh.md)

The [MIT License](../LICENSE) covers this project's code, documentation, game images and screenshots. Retain the license when redistributing them. Both builds include the license in their scripts.

| Material                                  | Origin                                                                                                                                                            |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Xiangqi assets](../apps/xiangqi/assets/) | AI-generated scenery, chapter maps, red panda and icon. The game draws the board and pieces in code.                                                              |
| [Island assets](../apps/island/assets/)   | AI-generated island, sea, property art, icons and event illustrations. The four animated characters are original [Blender models](../apps/island/art/figures.py). |
| [Screenshots](images/)                    | Local browser captures of the two games using sample player profiles.                                                                                             |

Xiangqi uses Three.js under its own MIT license. The build reads the installed package's license and includes it in both scripts and in `dist/web/three-license.txt`.

The development tools are esbuild, Playwright Core, qrcode-terminal and Prettier. Their versions are pinned in [package-lock.json](../package-lock.json). They retain their respective licenses.
