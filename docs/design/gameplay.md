# 玩法设计

> 标记见 [../README.md](../README.md)。技能见 [characters.md](characters.md)。细则见各 `draft-*.md`。

## 首版范围 · MVP【已确认】

**做：** 选角；5 关；武器+背包；圣物（1～4 关 Boss）；图鉴集齐真结局 / 未齐轮回；天赋；商人；暂停/教程/音量。

**不做：** 事件房；小地图；局内教程（代办）；第 5 关掉圣物；徒手；皇帝线；联网。

**横屏 UI：** [draft-controls-layout.md](draft-controls-layout.md)。终局：[draft-endings.md](draft-endings.md)。

## 一局流程【已确认】

选角（随机凡品武器）→ 迷雾地牢 → 战斗/商人 → 升级三选一 → Boss（1～4 掉圣物）→ 下关 → 第 5 关 Boss 战后按图鉴判真结局或轮回。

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
| 横屏 UI | [draft-controls-layout.md](draft-controls-layout.md) |
| 终局 / 轮回 | [draft-endings.md](draft-endings.md) |
| 刷新价 / 商人 | [draft-economy.md](draft-economy.md) |
| 四向天赋 | [draft-talent-tree.md](draft-talent-tree.md) |
| 数值 / 血量 | [draft-numbers.md](draft-numbers.md) / [draft-hero-stats.md](draft-hero-stats.md) |
| 暂停教程音量 | [draft-systems-ui.md](draft-systems-ui.md) |

## 通关与失败【已确认】

血量 0 / 放弃 → 失败或退出（魂保留）。  
打通第 5 关：若圣物图鉴 **20/20** → 真结局；否则 → **轮回**（图鉴/魂/天赋保留，可再开局）。  
圣物仅 1～4 关 Boss 掉。
