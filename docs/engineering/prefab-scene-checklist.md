# 场景与预制体清单

> UI 分区：`docs/design/draft-controls-layout.md`（横屏 1334×750）。  
> 当前均为**占位**（引擎默认白块/按钮图 + 色调），可直接在编辑器打开预览。

## 1. 场景（已生成）

| 场景 | 状态 | 说明 |
| --- | --- | --- |
| `assets/scenes/Boot.scene` | ✅ | 挂 `BootLoader`，加载配置后进 `MainMenu` |
| `assets/scenes/MainMenu.scene` | ✅ | 标题 / 开始游戏 / 天赋图鉴设置（不含选角） |
| `assets/scenes/HeroSelect.scene` | ✅ | 三角色选择 → 开始本局进 Run |
| `assets/scenes/Run.scene` | ✅ | 刷怪 / 开门换房 / 右上齿轮菜单（退出·图鉴·设置） |

启动场景 UUID 已写入 `settings/.../project.json` → Boot。若编辑器未生效：菜单 **项目 → 项目设置 → 通用 → 默认场景** 选 Boot。

## 2. UI 预制体（已生成 · `assets/prefabs/ui/`）

| 预制体 | 脚本 |
| --- | --- |
| `HUD.prefab` | `HudView` |
| `VirtualJoystick.prefab` | `VirtualJoystickView` |
| `SkillButtons.prefab` | `SkillButtonsView` |
| `RelicSlots.prefab` | `RelicSlotsView` |
| `PauseMenu.prefab` | `PauseMenuView` |
| `BackpackPanel.prefab` | `BackpackPanelView` |
| `UpgradePickPanel.prefab` | `UpgradePickPanelView` |
| `MerchantPanel.prefab` | `MerchantPanelView` |

## 3. 角色 / 战斗 / 房间（已生成）

| 路径 | 说明 |
| --- | --- |
| `prefabs/actors/Hero_ZhengHang\|SuMo\|GuWuWang.prefab` | 三角色色块占位 |
| `prefabs/actors/Enemy_Basic.prefab` / `BossBase.prefab` | 敌方占位 |
| `prefabs/combat/WeaponOrbitSlot.prefab` | 环绕武器槽 |
| `prefabs/rooms/Room_Combat\|Merchant\|Boss.prefab` | 房间模板 + 门口 + 刷怪点 |

## 4. 重新生成

```bash
node tools/generate_placeholders.mjs
```

会覆盖上述 scene/prefab（脚本 `.ts` 不会被覆盖）。

## 5. 你需要后续提供的素材

见 `docs/engineering/missing-art-assets.md`。
