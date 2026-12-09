# AGENTS.md — 本仓库说明

给 Agent / 协作者看的简短约定。未知项标「待补充」，勿编造。

## 项目是什么

微信小程序端 **Cocos** 古风玄幻肉鸽「大昭·寻主」。设计文档见 `docs/`。

## 路径与远程

| 项 | 值 |
| --- | --- |
| 本机路径 | `/Users/huangjingting/workspace/ai/cocos_gufeng_rouge` |
| 远程 | Gitee：`https://gitee.com/wednesday/cocos_gufeng_rouge.git` |
| 默认分支 | `master` |
| 推送方式 | **HTTPS** |

## Git 作者约定

- **name**：`景艇 黄`
- **email**：`luckklx1@163.com`

勿改全局 git config；沿用本仓库 local author。

## 技术栈【已确认】

| 项 | 值 |
| --- | --- |
| 引擎 | **Cocos Creator 3.8.8** |
| 发布 | 微信小程序 |
| 存档 | **微信本地存储** |
| 网络 | **纯单机**（无服务端对局校验） |
| 语言 | TypeScript |

## 工程搭建原则【已确认】

1. **预制体优先**：少用纯代码拼节点；场景以装配 Prefab 为主。  
2. **数值不写死**：JSON 配置与逻辑、视觉表现分离（见 `docs/engineering/`）。  
3. **结构完整**：`assets/prefabs|scripts|resources|scenes` 分层。  
4. **中文注释** + 代码规范见 `docs/engineering/coding-standards.md`。

玩法以 `docs/design/` 为准；工程约定以 `docs/engineering/` 为准。

## 工作流

1. 先本地改完再 `git push` 到 `origin`。  
2. HTTPS 推送；命令行不写明文密码。  
3. 不提交密钥、`.env`、私钥。  
4. Cocos 缓存目录见根目录 `.gitignore`。

## 完成后必须汇报【已确认】

**每一次修改完成以后，都要告知用户「修改完成」，并明确列出本次完成的内容。**

要求：

1. 用一两句先说 **修改完成**。  
2. 用条目列出 **完成了什么**（功能点 / 文件或场景变化），不要只说「已推送」。  
3. 若有需要用户在 Creator 里刷新/验证的步骤，附一句最短操作提示。  
4. 中途未完成、仅部分交付时，写清「已完成 / 未完成」，不要假装全部做完。

## 相关文件

- `docs/README.md`：设计文档索引  
- `AGENT.md` / `agent.md`：短链指向本文件  
