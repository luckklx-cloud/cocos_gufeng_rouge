# 设计文档索引

「大昭 · 寻主」古风玄幻肉鸽（微信小程序方向）。工程说明见根目录 `AGENTS.md`。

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

## 快速锁定（摘要）

- MVP；大昭；覆灭谢沉渊（邪术延国祚）；皇帝不出场；主结局 only  
- 可选：**郑夯** / **苏墨** / **顾无妄**  
- 血量：**120 / 85 / 95**；斜 45°；迷雾全随机连通；权重 A  
- 关1 无商人，关2+ 每关 1；购后刷新且更贵（+15%/次）；卖武器；无复活药；商人名随机 **雾中货郎/灰色牙行**  
- 武器：最多装备 5（可相同）、环绕飞击、独立 CD、命中计续气；拖拽同 ID 同品质合成；品质 **凡→良→奇**  
- 天赋：厚土/锋芒/吐纳/外物、全角色共享、MVP 节点初值；暂不重置  
- 雷阵持续跳字；数值 MVP 初值；伤害类升级卡最多 3 层；武器距离/CD 初值已锁定  
- MVP 含暂停/教程/音量；顾无妄徒手形态 → 代办 BL-002  
