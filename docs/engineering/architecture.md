# 工程架构约定（MVP）

>【已确认】搭建原则来自制作方要求。

## 1. 预制体优先

- **场景只做装配**：场景中放置根节点与 Canvas，具体角色/UI/房间/特效尽量用 **Prefab**。  
- **少用纯代码 `new Node` 拼界面**；动态生成也应 `instantiate(预制体)`。  
- 预制体目录见 `assets/prefabs/`（actors / ui / combat / rooms / vfx）。  
- 首次用 **Cocos Creator 3.8.8** 打开本仓库后，在编辑器内创建场景与预制体，并挂载 `assets/scripts/view/**` 组件。

## 2. 数值 · 逻辑 · 表现 分离

| 层 | 目录 | 职责 |
| --- | --- | --- |
| 数据/数值 | `assets/resources/configs/*.json` + `scripts/data` | 只放配置与读取；**禁止**在逻辑里写死伤害、HP、CD 等 |
| 逻辑 | `scripts/logic` | 纯规则计算（战斗结算、掉落、升级）；不直接改节点显示 |
| 表现 | `scripts/view` + Prefab | 读逻辑结果，驱动动画、UI、特效 |
| 编排 | `scripts/game` + `scripts/core` | 流程薄封装、事件、资源加载 |

数据流：`JSON 配置 → data 读取 → logic 计算 → view 表现`。

## 3. 完整结构（当前）

```
assets/
  arts/           美术源文件
  configs/        编辑期参考配置（可选）
  prefabs/        预制体
  resources/configs/  运行时加载的 JSON 数值
  scenes/         场景
  scripts/
    core/         框架
    data/         配置访问
    logic/        玩法逻辑
    view/         表现组件
    game/         局内流程
docs/             策划与工程文档
settings/         Creator 工程设置（横屏 1334×750）
```

## 4. 代码规范

见 [coding-standards.md](coding-standards.md)。

## 5. 打开工程

1. 使用本机 **Cocos Creator 3.8.8** 打开仓库根目录。  
2. 等待 `library/` / `temp/` 生成（已 gitignore）。  
3. 新建 `assets/scenes/Main.scene`，按 `docs/design/draft-controls-layout.md` 摆 UI 预制体。  
4. 微信小程序构建：编辑器构建面板 → 微信小游戏；存档用微信本地存储。
