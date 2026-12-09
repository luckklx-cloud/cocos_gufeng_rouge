# 布局问题审计与修复（对照 draft-controls-layout）

## 用户反馈

效果与概念差距大：摇杆应在**左下**，实际在**左上**；主场景不对。

## 根因

1. **Widget AlignFlags 映射写反**  
   生成脚本误用 `LEFT=1 TOP=2 RIGHT=4 BOTTOM=8`。  
   Cocos 3.x 实际为：`TOP=1 MID=2 BOT=4 LEFT=8 CENTER=16 RIGHT=32`。  
   因此摇杆 `flags=9`（本意左下）实际是 **TOP|LEFT（左上）**。

2. **Run 战斗层不在 Canvas 下**  
   `World` 与 `Canvas` 平级，共用 UI 相机后世界坐标与屏幕中心错位，房间/角色偏到一角，整体像「主场景坏了」。

3. **主界面标题图尺寸失控**  
   标题贴图按过大 UI 框显示，压住中部按钮区，不像文档 2.1 的分区。

## 修复

- 重写 `MainMenu.scene` / `Run.scene`（`tools/fix_scene_layouts.py`）  
- Run：`GameLayer` 置于 Canvas 下；摇杆 `BOT|LEFT`；技能 `BOT|RIGHT`；圣物 `TOP|RIGHT`；HUD 顶栏拉伸  
- MainMenu：标题顶中、设置/图鉴右上、开始/天赋中部、三角色底栏  
- 同步修正 HUD / 摇杆 / 技能 / 圣物预制体 Widget  

对照文档：`docs/design/draft-controls-layout.md`。
