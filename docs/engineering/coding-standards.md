# 代码规范

## 总则

1. **预制体优先**：界面与角色用 Prefab + 组件，避免大段代码拼节点。  
2. **数值不写死**：伤害、生命、CD、价格等一律来自 `resources/configs` JSON（或后续表格管线）。  
3. **中文注释**：文件头说明职责；公开方法、复杂分支写清「做什么 / 为什么」。  
4. **命名**：类型与文件 `PascalCase`；方法/变量 `camelCase`；常量 `UPPER_SNAKE`；配置键与策划文档 ID 对齐（如 `zheng_hang`、`RA-01`）。  
5. **单一职责**：一个组件不既算伤害又画血条——算在 `logic`，画在 `view`。

## TypeScript

- 开启 `strict`（见根目录 `tsconfig.json`）。  
- 避免 `any`；配置用 interface 描述。  
- 组件类使用 `@ccclass` / `@property`，预制体引用在编辑器里拖拽赋值，不在代码里 `find` 深层路径（必要时集中在 view 初始化）。

## 禁止

- 在 `logic` 中 `import 'cc'` 的 Node/UI（尽量保持可单测；若必须，仅限轻量类型）。  
- 魔法数字：`damage = 18` 应改为配置字段。  
- 把整段玩法写进一个 God Component。

## 注释示例

```ts
/**
 * 读取英雄初始属性配置。
 * 数值来源：resources/configs/heroes.json
 */
export function getHeroBaseStats(heroId: string): HeroBaseStats { ... }
```
