# 设计文档索引

本目录为「大昭 · 寻主」古风玄幻肉鸽（微信小程序方向）的策划文档。工程实现与引擎版本见仓库根目录 `AGENTS.md`（技术栈多为待补充）。

## 如何阅读标记

| 标记 | 含义 |
| --- | --- |
| **【已确认】** | 已与制作方对齐，可按此实现/叙事 |
| **【提案】** | 细化草案，可整体采用、混搭或推翻，**未定稿** |
| **【待确认】** | 缺信息或需拍板，实现前不要当定案 |
| **待补充** | 已知缺口，暂无内容 |
| **【代办】** | 首版不做，已收入代办文档 |

## 文档清单

### 定稿向（主文档）

| 文件 | 内容 |
| --- | --- |
| [design/story.md](design/story.md) | 世界观、人物、主线、五关叙事 |
| [design/gameplay.md](design/gameplay.md) | 一局流程、迷雾地牢、战斗与经济框架 |
| [design/characters.md](design/characters.md) | 三角色定位与技能（郑夯 / 苏墨 / 玄机子） |

### 草案 / 代办

| 文件 | 内容 |
| --- | --- |
| [design/backlog.md](design/backlog.md) | 代办（首版不做，后续收录） |
| [design/draft-difficulty-rooms.md](design/draft-difficulty-rooms.md) | 关卡房间数 / 精英数难度表 + 房间权重提议 |
| [design/draft-upgrade-cards.md](design/draft-upgrade-cards.md) | 升级三选一详细设计思路 |
| [design/draft-economy.md](design/draft-economy.md) | 刷新首价+递增、商人货表草案 |
| [design/draft-talent-tree.md](design/draft-talent-tree.md) | 局外天赋树草案 |
| [design/draft-numbers.md](design/draft-numbers.md) | 精细数值草案（可后续调） |
| [design/draft-hero-stats.md](design/draft-hero-stats.md) | 三角色初始血量/伤害等表 |

## 快速锁定（已确认摘要）

- MVP 首版；国号 **大昭**；主线目标：**覆灭谢沉渊阴谋**（邪术延国祚）；**皇帝不出场**
- 公主 **柳清歌**；宰相 **谢沉渊**；可选：**郑夯**（战士） / **苏墨**（飞星+影遁） / **玄机子**
- 另两名护卫可作为主线 **NPC** 出现；三人不必早有交集
- 探索：**迷雾地牢**，全随机连通，可回访；5 关；斜 **45°**；房间权重 **方案 A（战斗为主）**；血量 0 失败
- 战斗：半自动；攻击吃续气；**防御只吃 CD、手动放**
- 精英/Boss 掉魂且会掉金；失败仍**保留魂**；通关道具进图鉴
- 首版**只做主结局**；**事件房**进代办，暂不做
