# 场景与预制体创建清单（编辑器内操作）

> 工程已用 **Cocos Creator 3.8.8** 打开。请按下列顺序在编辑器中创建（少写代码拼节点）。  
> UI 分区参考：`docs/design/draft-controls-layout.md`（横屏 1334×750）。

## 1. 场景

| 场景路径 | 用途 | 挂载脚本 |
| --- | --- | --- |
| `assets/scenes/Boot.scene` | 启动：加载配置 | 根节点挂 `BootLoader`，`nextSceneName` = `MainMenu` |
| `assets/scenes/MainMenu.scene` | 主界面 | 后续 `MainMenuView`（待做） |
| `assets/scenes/Run.scene` | 局内探索+战斗 | 后续 `RunDirector`（待做） |

项目设置：已设设计分辨率 **1334×750** 横屏。

## 2. UI 预制体（`assets/prefabs/ui/`）

| 预制体 | 说明 | 组件 |
| --- | --- | --- |
| `HUD.prefab` | 顶栏血量/续气/金币/暂停 | `HudView`（拖好 Label、ProgressBar） |
| `VirtualJoystick.prefab` | 左下虚拟摇杆 | 后续摇杆脚本 |
| `SkillButtons.prefab` | 右下攻防技能键 | 后续技能按钮脚本 |
| `BackpackPanel.prefab` | 背包弹层 | 后续 |
| `UpgradePickPanel.prefab` | 升级三选一 | 后续 |
| `PauseMenu.prefab` | 暂停 | 后续 |
| `MerchantPanel.prefab` | 商人 | 后续 |
| `RelicSlots.prefab` | 右上圣物×4 | 后续 |

## 3. 角色 / 战斗（`assets/prefabs/actors|combat/`）

| 预制体 | 说明 |
| --- | --- |
| `Hero_ZhengHang.prefab` 等 | 三角色占位（可用临时 Sprite） |
| `WeaponOrbitSlot.prefab` | 环绕武器槽 |
| `Enemy_Basic.prefab` | 小怪通用（换皮+读配置） |
| `BossBase.prefab` | Boss 基类占位 |

## 4. 房间（`assets/prefabs/rooms/`）

| 预制体 | 说明 |
| --- | --- |
| `Room_Combat.prefab` | 战斗房模板（横长） |
| `Room_Merchant.prefab` | 商人房 |
| `Room_Boss.prefab` | Boss 房（含杂兵刷点） |

## 5. 建议操作顺序

1. 新建 `Boot.scene` → 挂 `BootLoader` → 预览是否能加载 `resources/configs`。  
2. 新建空 `MainMenu.scene`，先能从 Boot 跳转。  
3. 做 `HUD.prefab` + 挂 `HudView`，拖进 Run 或 MainMenu 验证绑定。  
4. 其余预制体按玩法迭代补齐。

数值继续只改 `assets/resources/configs/*.json`，不要写进组件字段默认值里（除非编辑器引用）。
