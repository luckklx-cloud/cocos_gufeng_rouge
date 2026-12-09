# 交互修复说明

## 问题

1. 角色无法选择  
2. 虚拟摇杆无法控制角色  
3. 所有按钮无法使用  

## 原因

- 按钮依赖场景里序列化的 `ClickEvent`，易失效且局内多数按钮根本没绑事件。  
- 摇杆只输出方向，**没有移动组件读取**。  
- 选角只改内存字段，无高亮反馈，也未写入跨场景会话。  

## 修复

- `MainMenuView`：`onLoad` 里 `Button.EventType.CLICK` 绑定开始/选角/系统按钮；选中高亮；写入 `RunSession`。  
- `HeroMotor` + `RunDirector`：摇杆方向驱动英雄移动；暂停/背包/技能代码绑定。  
- `SkillButtonsView.bindButtonClicks()`：攻击/防御可点。  

刷新 Creator 后预览 MainMenu → 点角色应有高亮 → 开始本局 → 拖动摇杆角色应移动。
