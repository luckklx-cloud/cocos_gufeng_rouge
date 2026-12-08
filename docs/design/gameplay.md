# 玩法设计

> 标记见 [../README.md](../README.md)。技能见 [characters.md](characters.md)。细则见各 `draft-*.md`。

## 首版范围 · MVP【已确认】

**做：** 三角色选一；半自动；5 关迷雾地牢；武器+背包；圣物（最多装 4）；升级三选一；商人（关2+）；精英/Boss 掉魂+金；局外四向天赋；图鉴（怪/武器/圣物）；失败/放弃保留魂；暂停/教程/音量。

**不做：** 事件房→[backlog.md](backlog.md)；天赋重置；复活药；皇帝线；多结局；徒手。

**横屏+摇杆（MVP，暂时采纳）：** UI 见 [draft-controls-layout.md](draft-controls-layout.md)；**小地图不做**。圣物仅 Boss 掉。

## 一局流程【已确认】

选角（**随机发 1 把凡品武器**）→ 迷雾地牢 → 战斗/商人 → 击杀升级三选一（可刷新）→ Boss → 通关道具 → 下关；血量 0 失败（魂保留）。

## 迷雾地牢【已确认】

全随机连通；可回访；斜 45°；房间/精英区间与权重 A 见 [draft-difficulty-rooms.md](draft-difficulty-rooms.md)。  
**关1 无商人；关2 起每关固定 1 商人**（随机 **雾中货郎** / **灰色牙行**）。

## 房间类型

普通 / 精英 / 商人（关2+）/ Boss。事件房代办。

## 战斗【已确认】

- 武器环绕主动出击 + 手动技能（**无徒手**）。  
- 攻击：续气蓄满；防御：只 CD。  
- 雷阵：持续跳字百分比合计。  
- 武器命中计入续气。

## 武器【已确认框架】

见 [draft-weapons.md](draft-weapons.md)：选角随机 1 把凡品；最多装备 5；环绕飞击；独立 CD；拖拽合成 **凡→良→奇**；无徒手。

## 成长与经济【已确认框架】

| 系统 | 文档 |
| --- | --- |
| 升级三选一（专精 40%；伤害卡最多 3 层后不进池） | [draft-upgrade-cards.md](draft-upgrade-cards.md) |
| 背包 | [draft-backpack.md](draft-backpack.md) |
| 怪物 / 经验 / 魂 | [draft-monsters.md](draft-monsters.md) |
| 圣物 + 图鉴 | [draft-relics-codex.md](draft-relics-codex.md) |
| 竖屏布局建议 | [draft-controls-layout.md](draft-controls-layout.md) |
| 刷新价 / 商人 | [draft-economy.md](draft-economy.md) |
| 四向天赋 | [draft-talent-tree.md](draft-talent-tree.md) |
| 数值 / 血量 | [draft-numbers.md](draft-numbers.md) / [draft-hero-stats.md](draft-hero-stats.md) |
| 暂停教程音量 | [draft-systems-ui.md](draft-systems-ui.md) |

## 通关与失败【已确认】

血量 0 → 失败（魂保留）；放弃本局亦魂保留；Boss/精英等可掉圣物进图鉴；第 5 关 → 主结局胜利。
