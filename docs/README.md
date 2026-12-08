# 设计文档索引

「大昭 · 寻主」古风玄幻肉鸽（微信小程序方向）。  
工程约定见 [engineering/README.md](engineering/README.md)；总说明见根目录 `AGENTS.md`。

## 标记

| 标记 | 含义 |
| --- | --- |
| **【已确认】** | 可按此实现 |
| **【提案】** | 草案，未定稿 |
| **【待确认】** | 需拍板 |
| **【代办】** | 首版不做，见 backlog |

## 文档清单

### 主文档

| 文件 | 内容 |
| --- | --- |
| [design/story.md](design/story.md) | 故事与五关 |
| [design/gameplay.md](design/gameplay.md) | 玩法总览 |
| [design/characters.md](design/characters.md) | 角色技能（郑夯 / 苏墨 / 顾无妄） |

### 草案 / 代办

| 文件 | 内容 |
| --- | --- |
| [design/backlog.md](design/backlog.md) | 代办（事件房等） |
| [design/draft-difficulty-rooms.md](design/draft-difficulty-rooms.md) | 房间/精英/商人/权重 A |
| [design/draft-weapons.md](design/draft-weapons.md) | **武器系统**（9 选 5、合成） |
| [design/draft-upgrade-cards.md](design/draft-upgrade-cards.md) | 升级三选一 |
| [design/draft-economy.md](design/draft-economy.md) | 刷新价与商人 |
| [design/draft-talent-tree.md](design/draft-talent-tree.md) | 四向天赋树 |
| [design/draft-numbers.md](design/draft-numbers.md) | 技能数值初值 |
| [design/draft-hero-stats.md](design/draft-hero-stats.md) | 初始血量等 |
| [design/draft-systems-ui.md](design/draft-systems-ui.md) | 暂停 / 教程 / 音量 |
| [design/draft-controls-layout.md](design/draft-controls-layout.md) | **横屏**整体 UI 布局 |
| [design/draft-relics-codex.md](design/draft-relics-codex.md) | **圣物名称/描述（20）** + 图鉴 |
| [design/draft-endings.md](design/draft-endings.md) | 真结局「鸾出雾散」伏诛 / 轮回「缺页未焚」化雾逃走 |
| [design/draft-backpack.md](design/draft-backpack.md) | 局内背包 |
| [design/draft-monsters.md](design/draft-monsters.md) | 怪物 / 经验 / 魂初稿 |

## 快速锁定（摘要）

- MVP；大昭；覆灭谢沉渊（邪术延国祚）；皇帝不出场；集齐圣物真结局 / 未齐轮回  
- 可选：**郑夯** / **苏墨** / **顾无妄**  
- 血量：**120 / 85 / 95**；斜 45°；迷雾全随机连通；权重 A  
- 关1 无商人，关2+ 每关 1；购后刷新且更贵（+15%/次）；卖武器；无复活药；商人名随机 **雾中货郎/灰色牙行**  
- 武器：选角 **随机发 1 把凡品**（无徒手）；最多装备 5、环绕飞击、独立 CD；拖拽合成 **凡→良→奇**  
- 天赋：厚土/锋芒/吐纳/外物、全角色共享、MVP 节点初值；暂不重置  
- 雷阵持续跳字；数值 MVP 初值；伤害类升级卡最多 3 层；武器距离/CD 初值已锁定  
- MVP：**横屏**+摇杆（UI 暂时采纳）；**无小地图**；背包 20 满则拒收  
- 圣物：仅 **1～4 关 Boss** 掉；第 5 关 Boss 不掉；自动装备；最多 4  
- 终局：集齐 →「鸾出雾散」伏诛；未齐 →「缺页未焚」化雾逃走并轮回  
- 怪物：小怪 **4 种**复用（暂时采纳）；精英=增强/旧 Boss；Boss 五关不重复  
- 圣物 20 件暂时采纳；Boss 掉落纯随机；关名暂定  
- 工程：**Cocos Creator 3.8.8**；微信本地存档；纯单机；教程代办 BL-003  
