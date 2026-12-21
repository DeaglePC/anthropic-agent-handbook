# Anthropic AI Agent 工程全书（中文开源学习站）

系统收录 Anthropic 工程与安全团队公开发表的 **27 篇 AI Agent 核心实战长文**：完整英文原文归档、无删减中文精译、中英双栏对照、一线工程实战避坑笔记、暖白纸本手绘原理图解，以及面向官网目录的自动巡检同步脚本。

- 在线阅读站（GitHub Pages）：<https://deaglepc.github.io/anthropic-agent-handbook/>
- 源码与双语语料仓库：<https://github.com/DeaglePC/anthropic-agent-handbook>

---

## 核心特性

- **27 篇官方全文 100% 核验收录**：覆盖 2024 年 9 月至 2026 年 12 月全部核心 Agent 工程与安全长文（全部 HTTP 200 官方免费原文，特别补齐 7 篇高价值官方实战文，包括 `Claude Code Best Practices`、`Claude Agent SDK`、`Agent Memory`、`Think Tool (含 2025.12.15 Extended Thinking 更新)`、`Honeytokens`、`Safety Evaluations` 与 `SWE-bench Verified with Claude 3.5 Sonnet`）。
- **无删减双语精译 + 章节精准对齐**：每篇提供「中文精译 / 中英双栏对照 / 英文原文」三模式无缝切换，支持吸顶目录大纲、阅读进度条、代码块一键复制与 `localStorage` 已读进度追踪。
- **8 张 16:9 手绘编辑风原理图解**：涵盖六阶段总览图、各阶段核心架构图及第 27 篇 SWE-bench 专属原理图，点击支持全屏灯箱放大查看。
- **零依赖官网定期同步脚本**：`scripts/sync_anthropic.py` 仅使用 Python 3 标准库，自动巡检 `https://www.anthropic.com/engineering` 新增文章并支持 `--apply` 一键归档初始化。

---

## 六阶段学习目录（27 篇全收录）

### 阶段 01：基础架构与上手（01–04）
| 编号 | 中文标题 | 英文原题 | 发布日期 | 目录 |
| :---: | :--- | :--- | :---: | :--- |
| 01 | 构建高效的 AI Agent | Building effective agents | 2024-12-19 | `content/articles/01-building-effective-agents/` |
| 02 | 我们如何构建多 Agent 研究系统 | How we built our multi-agent research system | 2025-06-13 | `content/articles/02-multi-agent-research-system/` |
| 03 | Claude Code 代理式编程最佳实践（补齐） | Claude Code: Best practices for agentic coding | 2025-04-18 | `content/articles/03-claude-code-best-practices/` |
| 04 | 使用 Claude Agent SDK 构建生产级 Agent（补齐） | Building agents with the Claude Agent SDK | 2025-09-29 | `content/articles/04-building-agents-with-the-claude-agent-sdk/` |

### 阶段 02：上下文、检索与记忆（05–07）
| 编号 | 中文标题 | 英文原题 | 发布日期 | 目录 |
| :---: | :--- | :--- | :---: | :--- |
| 05 | AI Agent 的高效上下文工程 | Effective context engineering for AI agents | 2025-09-29 | `content/articles/05-effective-context-engineering-for-ai-agents/` |
| 06 | Agent 记忆的核心组件（补齐） | The components of agent memory | 2026-11-06 | `content/articles/06-components-of-agent-memory/` |
| 07 | 语境增强检索（Contextual Retrieval）实践 | Introducing Contextual Retrieval | 2024-09-19 | `content/articles/07-contextual-retrieval/` |

### 阶段 03：工具、MCP 与 Skills（08–12）
| 编号 | 中文标题 | 英文原题 | 发布日期 | 目录 |
| :---: | :--- | :--- | :---: | :--- |
| 08 | 为 Agent 编写高效工具——并用 Agent 迭代优化工具 | Writing effective tools for agents — with agents | 2025-09-11 | `content/articles/08-writing-tools-for-agents/` |
| 09 | Think 工具：让 Claude 在复杂工具调用中停下来思考（补齐） | The "think" tool: Enabling Claude to stop and think in complex tool use situations | 2025-03-20 | `content/articles/09-claude-think-tool/` |
| 10 | Claude 开发者平台高级工具调用机制 | Introducing advanced tool use on the Claude Developer Platform | 2025-11-24 | `content/articles/10-advanced-tool-use/` |
| 11 | 用代码执行驾驭 MCP：构建更高效的 Agent | Code execution with MCP: Building more efficient agents | 2025-11-04 | `content/articles/11-code-execution-with-mcp/` |
| 12 | 用 Agent Skills 武装面向真实世界的 Agent | Equipping agents for the real world with Agent Skills | 2025-10-16 | `content/articles/12-equipping-agents-for-the-real-world-with-agent-skills/` |

### 阶段 04：长跑运行框架 Harness（13–15）
| 编号 | 中文标题 | 英文原题 | 发布日期 | 目录 |
| :---: | :--- | :--- | :---: | :--- |
| 13 | 长时运行 Agent 的高效 Harness 设计 | Effective harnesses for long-running agents | 2025-11-26 | `content/articles/13-effective-harnesses-for-long-running-agents/` |
| 14 | 面向长时应用开发的 Harness 架构演进 | Harness design for long-running application development | 2026-03-24 | `content/articles/14-harness-design-long-running-apps/` |
| 15 | 扩展 Managed Agents：用稳定接口解耦「大脑」与「手」 | Scaling Managed Agents: Decoupling the brain from the hands | 2026-04-08 | `content/articles/15-managed-agents/` |

### 阶段 05：安全隔离与防失控（16–20）
| 编号 | 中文标题 | 英文原题 | 发布日期 | 目录 |
| :---: | :--- | :--- | :---: | :--- |
| 16 | 超越权限弹窗：用沙箱让 Claude Code 更安全也更自主 | Beyond permission prompts: making Claude Code more secure and autonomous | 2025-10-20 | `content/articles/16-claude-code-sandboxing/` |
| 17 | 我们如何构建 Claude Code 自动模式（Auto Mode） | Claude Code auto mode: a safer way to skip permissions | 2026-03-25 | `content/articles/17-claude-code-auto-mode/` |
| 18 | 我们如何在全线产品中约束 Claude 的影响边界 | How we contain Claude across products | 2026-05-25 | `content/articles/18-how-we-contain-claude/` |
| 19 | 用蜜罐诱饵（Honeytokens）遏制越权 AI Agent（最新补齐） | Containing AI agents with honeytokens | 2026-12-03 | `content/articles/19-honeytokens/` |
| 20 | 基于可信虚拟机的机密推理（Confidential Inference） | Confidential Inference via trusted VMs | 2025-06-18 | `content/articles/20-confidential-inference-trusted-vms/` |

### 阶段 06：评测与超大规模工程实战（21–27）
| 编号 | 中文标题 | 英文原题 | 发布日期 | 目录 |
| :---: | :--- | :--- | :---: | :--- |
| 21 | 揭秘 AI Agent 评测体系设计 | Demystifying evals for AI agents | 2026-01-09 | `content/articles/21-demystifying-evals-for-ai-agents/` |
| 22 | 构建真正有效的 AI 安全评测（补齐） | Building strong safety evaluations | 2026-11-13 | `content/articles/22-building-strong-safety-evaluations/` |
| 23 | 量化代理式编程评测中的基础设施噪声 | Quantifying infrastructure noise in agentic coding evals | 2026-02-05 | `content/articles/23-infrastructure-noise/` |
| 24 | 用 16 个并行 Claude 从零写出 C 编译器 | Building a C compiler with a team of parallel Claudes | 2026-02-05 | `content/articles/24-building-c-compiler/` |
| 25 | 用 Agent 团队将 Messages API 迁移至 Rust | Migrating our Messages API to Rust | 2026-11-25 | `content/articles/25-migrating-api-to-rust/` |
| 26 | 在 Anthropic 重构源代码版本控制 | Redesigning source control at Anthropic | 2026-10-13 | `content/articles/26-redesigning-source-control/` |
| 27 | 用 Claude 3.5 Sonnet 刷新 SWE-bench Verified 纪录：极简 Agent 脚手架与工具防错设计（最新补齐） | Raising the bar on SWE-bench Verified with Claude 3.5 Sonnet | 2025-01-06 | `content/articles/27-swe-bench-sonnet/` |

---

## 本地构建与预览

环境要求：Node.js 18+、Python 3.10+（仅同步脚本使用，零第三方依赖）。

```bash
# 安装构建依赖（仅 marked）
npm ci

# 构建静态站点到 dist/
npm run build

# 本地启动预览（http://localhost:4173）
npm run preview
```

---

## 定期同步官网新文章（`scripts/sync_anthropic.py`）

`scripts/sync_anthropic.py` 完全基于 Python 标准库实现，可直接接入本地 Cron 或 GitHub Actions 定期巡检：

```bash
# 巡检 https://www.anthropic.com/engineering 并输出 Markdown 差异报告
python3 scripts/sync_anthropic.py

# 输出结构化 JSON 差异报告（适合 CI / 自动化任务消费）
python3 scripts/sync_anthropic.py --format json

# 自动抓取新发现的工程长文，生成 original.md、meta.json 与 zh.md 模板并更新 content/manifest.json
python3 scripts/sync_anthropic.py --apply

# 重新抓取刷新 manifest 中全部已收录文章的 original.md 与字数统计
python3 scripts/sync_anthropic.py --fetch-all
```

---

## 仓库目录结构

```text
.
├── content/
│   ├── manifest.json                  # 全书阶段配置、快速路线与 27 篇文章总索引
│   └── articles/
│       └── 01..27-<slug>/
│           ├── meta.json              # 元信息、中文要点、一线实战避坑与配图路径
│           ├── original.md            # 官方英文完整正文归档
│           └── zh.md                  # 与原文结构 1:1 对齐的完整中文精译
├── scripts/
│   └── sync_anthropic.py              # 零依赖官网索引巡检与正文提取脚本
├── site/
│   ├── build.mjs                      # 静态站点构建器（输出至 dist/）
│   ├── public/assets/diagrams/        # 8 张 16:9 暖白纸本钢笔淡彩高清原理图
│   └── src/
│       ├── styles.css                 # 双主题编辑纸本 / 石墨深色样式系统
│       ├── app.js                     # 搜索、筛选、进度追踪、三模式切换与灯箱交互
│       └── diagrams.mjs               # 7 张架构图内联 SVG 兜底回退
└── .github/workflows/pages.yml        # push main 自动构建部署 GitHub Pages
```

---

## 版权与开源共建说明

- **版权声明**：本仓库收录的所有英文原文及原始配图版权均归 **Anthropic, PBC** 所有，仅用于中文技术社区非商业学习、双语翻译整理与工程导读；每篇文章文首与页面顶部均提供官方直链。
- **欢迎共建**：如果你发现某段技术译文有更准确地道的表达，或希望补充新的 Anthropic Agent 工程长文精译，欢迎提交 Issue 或 Pull Request（修改对应目录下的 `zh.md` / `meta.json` 后运行 `npm run build` 本地验证即可）。
