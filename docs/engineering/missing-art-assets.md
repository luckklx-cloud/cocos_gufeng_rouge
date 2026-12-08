# 美术素材状态

国风 AI 占位图已导入 `assets/arts/`，并接到 MainMenu / Run 与核心预制体。  
打开 Creator 后若 `.meta` 被重写，**Sprite 引用可能需在编辑器里再拖一次**。

## 已生成（P0）

| 文件 | 用途 |
| --- | --- |
| `arts/textures/mainmenu_bg.jpg` | 主界面背景 |
| `arts/ui/title_dazhao.jpg` | 标题「大昭·寻主」 |
| `arts/characters/hero_*_300.jpg` | 三角色选角图 |
| `arts/characters/hero_*.jpg` | 三角色大图（局内/预制体） |
| `arts/ui/hud_plate.png` | HUD 顶栏底板 |
| `arts/ui/bar_bg.png` / `bar_hp.png` / `bar_qi.png` | 血条 / 续气条 |
| `arts/ui/joystick_base_180.png` / `joystick_stick_70.png` | 摇杆 |
| `arts/ui/skill_attack_128.png` / `skill_defend_128.png` | 技能钮 |
| `arts/textures/room_floor.jpg` | 房间地面 |

参考整屏示意（可不进包体逻辑）：`arts/ui/hud_bar_ref.jpg`、`joystick_full.jpg`。

## 仍缺 / 建议精修

| 资源 | 说明 |
| --- | --- |
| 摇杆底盘单独干净环 | 当前底盘来自整图抠图，边缘可能偏脏 |
| 技能钮透明底精修 | AI 图带光晕，建议美术重绘扁平面板 |
| 血/气条九宫格边 | 导入后设 Border 便于拉伸 |
| 开始/天赋/设置按钮九宫格 | 尚未单独出图 |
| 圣物槽、武器图标、小怪/Boss | P1 |
| 弹层面板底板 | P2 |

## 替换方式

1. 覆盖同名 PNG，或新图拖到对应节点 `SpriteFrame`。  
2. 数值仍只改 `resources/configs/*.json`。
