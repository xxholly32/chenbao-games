# 象棋小侠 · Chinese chess

English | [中文](README.zh.md)

[Back to Chenbao Games](../../README.md) · [Development](../../docs/development.md)

Run `npm run dev:xiangqi` at the repository root after installing dependencies. Open the printed URL, choose the first island and tap **跟着学**. The red rook is selected. Tap the black pawn at the end of the green line to capture it.

## Lessons and matches

| Lessons | Focus                                                                                            |
| ------- | ------------------------------------------------------------------------------------------------ |
| 1–14    | Learn each piece, then try another position without the guide line. Only the marked piece moves. |
| 15–22   | Compare captures, watch for defenders and escape threats.                                        |
| 23–30   | Give check, get out of check and recognize mating patterns.                                      |
| 31–38   | Find forks, pins and forcing sequences up to mate in three.                                      |

Tap **提示** for the next move or **回看上一步** to replay a tactical exchange. Advanced lessons give one star for completion, one for playing without hints and one for avoiding mistakes. The best rating is kept. The speaker button uses the device's Chinese voice.

In **双人对弈**, Red starts and two people alternate turns. The game checks exposed generals, checkmate and stalemate. It does not adjudicate repeated positions or perpetual checks and chases. Computer replies are limited to lessons. A two-player match ends when the page closes.

## Profiles and code

The name picker creates local profiles without passwords. A new profile can take over guest progress. [Export a profile](../../docs/cookbook/offline.md) before moving a game file.

- [Rules and introductory lessons](src/rules.mjs) encode positions as piece, column and row. In `车37 卒33`, the rook starts at (3, 7) and targets the pawn at (3, 3). Coordinates start at zero in the top left.
- [Challenges](src/challenges.mjs) and [search](src/search.mjs) handle tactical answers. [Training](src/training.mjs) handles replies, scoring and replay.
- [Board rendering](src/board.mjs) uses Three.js with a Canvas fallback. [Profiles](src/profiles.mjs) handles progress and JSON transfers.

Run `npm test -w @chenbao/xiangqi` after changing a position. The tests follow every introductory route and check the winning lines of the advanced lessons.
