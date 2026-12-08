# AGENTS.md — 本仓库说明

给 Agent / 协作者看的简短约定。未知项标「待补充」，勿编造。

## 项目是什么

本地工程，面向 **Cocos 古风 rouge** 相关开发。具体玩法、引擎版本、目录结构等：**待补充**（当前仓库几乎为空，工程内容尚未放入）。

## 路径与远程

| 项 | 值 |
| --- | --- |
| 本机路径 | `/Users/huangjingting/workspace/ai/cocos_gufeng_rouge` |
| 远程 | Gitee：`https://gitee.com/wednesday/cocos_gufeng_rouge.git` |
| 默认分支 | `master` |
| 推送方式 | **HTTPS**（`origin` 已配置为上述 URL） |

## Git 作者约定

本仓库本地提交请使用（勿改全局 git config）：

- **name**：`景艇 黄`
- **email**：`luckklx1@163.com`

仓库已有 local author 配置时可直接沿用。

## 工作流

1. 目录目前几乎为空，后续再放入 Cocos / 游戏工程文件。
2. **先在本地改完并自测**，再 `git push` 到 `origin`。
3. 推送用 HTTPS；不要在命令行写明文密码；凭据交给本机已有的凭证助手处理。
4. **不要提交**密钥、令牌、`.env`、私钥等敏感文件。
5. Cocos Creator 常见缓存/构建目录等已在根目录 `.gitignore` 中忽略（如 `library/`、`temp/`、`local/`、`build/` 等），勿强行加入版本库。

## 技术栈

待补充（引擎版本、语言、第三方插件等以实际工程为准）。

## 相关文件

- `.gitignore`：已含 macOS/Windows、编辑器、Node、Cocos 构建缓存、密钥类忽略规则。
- 若看到 `agent.md`：仅为指向本文件的短链说明，以 **AGENTS.md** 为准。
