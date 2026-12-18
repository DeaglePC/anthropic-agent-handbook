# 使用 Claude Agent SDK 构建生产级 Agent

> **原文来源**：[Building agents with the Claude Agent SDK](https://claude.com/resources/articles/building-agents-with-the-claude-agent-sdk)  
> **发布日期**：2025-09-29 · **版权归属**：Anthropic, PBC  
> **收录说明**：本译文基于 Anthropic 官方公开文章完整精译，供中英双语工程研习使用。英文原文版权归 Anthropic, PBC 所有。

---

去年，我们结合与客户的实战经验，分享了关于 [构建高效 Agent](https://www.anthropic.com/engineering/building-effective-agents) 的核心心得。此后，我们发布了 [Claude Code](https://claude.com/product/claude-code)——一款最初为提升 Anthropic 内部研发效率而打造的代理式编程工具。

过去几个月里，Claude Code 的定位早已超越了一款单纯的编程工具。在 Anthropic 内部，我们一直在 [用它处理](https://www.anthropic.com/news/how-anthropic-teams-use-claude-code) 深度研究、视频制作、笔记整理等数不胜数的非编码工作。事实上，它如今几乎驱动了我们内部所有核心的 Agent 循环。

换言之，[支撑 Claude Code 运转的 Agent 运行时底座（Harness）](https://claude.com/resources/articles/harnessing-claudes-intelligence)——也就是原先的 Claude Code SDK——完全能够驱动各种其他类型的 Agent。为了呼应这一更宏大的愿景，我们将 Claude Code SDK 正式更名为 **Claude Agent SDK**。

在本文中，我们将阐明打造 Claude Agent SDK 的初衷、如何借助它构建你自己的 Agent，并分享我们团队在真实生产部署中总结出的最佳实践。

## 给 Claude 一台计算机

Claude Code 背后的 [核心设计原则](https://www.youtube.com/watch?v=vLIDHi-1PVU) 非常朴素：Claude 需要拥有程序员日常使用的同类工具。它必须能够在代码库中定位目标文件、编写和修改文件、执行代码静态检查（Lint）、运行程序、调试排错、再次修改，并在必要时循环往复，直到代码跑通为止。

我们发现，只要通过终端赋予 Claude 操作用户计算机的能力，它就具备了像人类程序员一样写代码所需的全部要素。

更令人惊喜的是，这同样让 Claude Code 中的 Claude 在**非编程**任务上大放异彩。一旦拥有了运行 Bash 命令、编辑文件、创建文件与检索文件的工具，Claude 就能读取 CSV、搜索网页、生成数据可视化图表、解读业务指标，胜任形形色色的数字化工作——一言以蔽之，就是打造出「配有一台计算机的通用 Agent」。Claude Agent SDK 的核心设计理念，正是**给你的 Agent 配一台计算机，让它像人类一样工作**。

## 打造全新类型的 Agent

我们相信，给 Claude 配上一台计算机，能够解锁远胜以往的高效 Agent 构建能力。依托这套 SDK，开发者可以打造诸如：

- **金融分析 Agent**：理解你的投资组合与财务目标，通过调用外部 API、持久化存储数据并编写运行计算代码，辅助你评估投资机会。
- **个人助理 Agent**：连接你的内部数据源并跨应用追踪上下文，帮你预订差旅、管理日程、安排会议、汇总简报等。
- **客户支持 Agent**：应对高模糊度的用户请求（如复杂客服工单），自主搜集并审阅客户信息、对接外部 API、回复用户消息，并在必要时无缝升级转交人工处理。
- **深度研究 Agent**：在海量文档集合中开展系统调研，遍历文件系统、跨多源分析整合情报、交叉核验不同文件中的数据，并产出详尽的研究报告。

当然，应用场景远不止于此。从本质上讲，Claude Agent SDK 为你提供了底层原语（Primitives），无论你想自动化哪种业务流程，都能据此搭建出专属 Agent。

## 构建你的 Agent 循环

在 Claude Code 中，Claude 通常运转在一个特定的反馈闭环里：**收集上下文（Gather Context） → 采取行动（Take Action） → [验证成果（Verify Work）](https://claude.com/resources/articles/building-verification-loops-in-claude-code-with-skills) → 不断重复（Repeat）**。

![Claude Agent SDK 核心循环示意图：收集上下文、采取行动、验证成果并循环迭代](../../assets/figures/04-building-agents-with-the-claude-agent-sdk/fig-01-zh.svg)

> 图注：Agent 通常运转在一个固定的反馈循环中：收集上下文 → 采取行动 → 验证成果 → 重复迭代。

这一闭环为思考其他类型的 Agent 及其所需能力提供了极佳的框架。为了具体演示，下面我们以「用 Claude Agent SDK 构建一个邮件 Agent」为例，逐步拆解每个环节。

## 收集上下文

开发一个 Agent 绝不只是写一段提示词那么简单：它必须具备自主获取与动态更新上下文的能力。以下是 SDK 中的核心特性如何为此赋能。

### 代理式搜索与文件系统

文件系统承载着所有**可能**被按需拉入模型上下文的信息。

当 Claude 遇到日志文件或用户上传的大文件时，它会自主决定通过 `grep`、`tail` 等 Bash 脚本按需截取哪部分内容载入上下文。从本质上看，为 Agent 设计的目录与文件组织结构本身，就是一种 [上下文工程（Context Engineering）](http://anthropic.com/news/context-management)。

以邮件 Agent 为例，我们可以将历史往来邮件存放在名为 `Conversations` 的文件夹中；当用户问及过往沟通记录时，Agent 就能直接检索该目录获取所需上下文。

![邮件 Agent 历史对话文件夹目录结构示意图](../../assets/figures/04-building-agents-with-the-claude-agent-sdk/fig-02-zh.svg)

### 语义搜索

[语义搜索（Semantic Search）](https://www.anthropic.com/news/contextual-retrieval) 通常比代理式搜索速度更快，但准确度偏低、维护成本更高，且过程不够透明。它的做法是将相关上下文「切块（Chunking）」、编码为向量（Embedding），再通过查询向量来匹配概念。鉴于这些局限，我们建议始终从代理式搜索起步，只有当你确实需要更快的检索响应或更丰富的语义变体召回时，再叠加引入语义搜索。

### 子 Agent（Subagents）

Claude Agent SDK 原生支持 Subagent。[Subagent](https://docs.claude.com/en/api/agent-sdk/subagents) 主要有两大核心价值：第一是**并行化**——你可以同时派生多个 Subagent 并发处理不同子任务；第二是**上下文管理**——每个 Subagent 运行在各自 [隔离的 Context Window](https://claude.com/resources/articles/building-agents-when-to-fold-subagents-into-your-main-agent-loop) 中，只把筛选出的关键信息回传给主控编排器，而非把整段冗长过程原封不动塞回去。这使它们特别适合在海量噪声数据中淘金、绝大多数内容最终都不会派上用场的检索任务。

在设计邮件 Agent 时，我们可以赋予它派生「搜索 Subagent」的能力。于是主 Agent 就能并行拉起多个搜索 Subagent，各自针对历史邮件库运行不同维度的查询，最后仅返回最相关的关键摘录，而不是把整串冗长的邮件往来全部倒回主上下文。

### 上下文压缩（Compaction）

当 Agent 需要长时间连续运转时，上下文维护变得至关重要。Claude Agent SDK 内置的压缩（Compact）机制会在上下文逼近上限时自动总结早期对话内容，确保 Agent 不会因撑爆窗口而中断。该能力正是基于 Claude Code 的 [compact 斜杠命令](https://docs.claude.com/en/docs/claude-code/sdk/sdk-slash-commands#%2Fcompact-compact-conversation-history) 构建而成。

## 采取行动

收集好上下文之后，你需要为 Agent 提供灵活多样的行动手段。

### 工具（Tools）

[工具（Tools）](https://www.anthropic.com/engineering/writing-tools-for-agents) 是 Agent 执行动作的首要构建模块。工具定义在 Claude 的 Context Window 中占据显著位置，是 Claude 决定如何完成任务时最先考量的核心动作集合。这意味着你必须有意识地精雕细琢工具设计，以最大化上下文利用效率。更多实践细节请参阅我们的专题文章 [《为 Agent 编写高效工具——借助 Agent 本身》](https://www.anthropic.com/engineering/writing-tools-for-agents)。

因此，你的工具集应当聚焦于希望 Agent 执行的核心高频动作。你可以查阅文档了解如何在 Claude Agent SDK 中构建 [自定义工具](https://docs.claude.com/en/api/agent-sdk/custom-tools)。

对于邮件 Agent，我们可以定义 `fetchInbox`、`searchEmails` 等工具作为它最核心、最高频的主力操作。

### Bash 与脚本

Bash 是极其强大的通用工具，让 Agent 能够借助计算机完成高度灵活的开放式操作。

在邮件 Agent 场景里，用户的关键信息可能藏在邮件附件中。Claude 可以直接编写并执行脚本，将 PDF 附件下载下来、转换为纯文本，再从中检索提取出关键信息，如下图所示：

![Agent 利用 Bash 命令行脚本解析并检索 PDF 附件内容的示意图](../../assets/figures/04-building-agents-with-the-claude-agent-sdk/fig-03-zh.svg)

### 代码生成

Claude Agent SDK 极其擅长代码生成——这背后有充分的工程原因：代码精确、可组合、且可无限次复用，对于需要稳定可靠地执行复杂逻辑的 Agent 而言，代码是最理想的输出形态。

构建 Agent 时不妨多问一句：哪些任务用代码来表达会事半功倍？这个问题的答案往往能释放出惊人的能力飞跃。

举个例子，我们近期在 [Claude.AI](http://claude.ai/redirect/website.v1.bdb29daa-1a07-41ec-87f6-579dc33634bd) 中推出的 [文件创建功能](https://www.anthropic.com/news/create-files) 就完全依托于代码生成。Claude 通过编写 Python 脚本生成 Excel 表格、PowerPoint 演示文稿与 Word 文档，从而实现了其他方式极难保证的格式一致性与复杂功能。

回到我们的邮件 Agent：如果希望支持用户为收件箱自定义自动化过滤规则，我们完全可以让 Agent 生成一段事件触发代码来实现：

![邮件 Agent 自动生成 JavaScript 收件箱过滤规则代码的示意图](../../assets/figures/04-building-agents-with-the-claude-agent-sdk/fig-04-zh.svg)

### MCP 集成

[Model Context Protocol（MCP）](https://modelcontextprotocol.io/) 为对接外部服务提供了标准化协议，能够自动处理鉴权与 API 调用细节。这意味着你无需从头手写定制集成代码，也不必亲自折腾繁琐的 OAuth 授权流，就能把 Agent 轻松接入 Slack、GitHub、Google Drive 或 Asana 等主流工具。

在邮件 Agent 中，我们可能希望它能 `search Slack messages` 来了解团队内部背景，或者 `check Asana tasks` 确认是否已有同事接手某项客户诉求。有了 MCP Server，这些集成全部开箱即用——Agent 只需直接调用 `search_slack_messages` 或 `get_asana_tasks` 之类的工具，其余底层细节全部由 MCP 搞定。

日益繁荣的 [MCP 生态](https://github.com/modelcontextprotocol/servers) 意味着每当有新的现成集成发布，你都能迅速为 Agent 叠加新能力，从而把精力真正聚焦在打磨 Agent 的核心行为上。

## 验证你的工作成果

Claude Agent SDK 通过对自身产出进行评估，完成整个代理式闭环。能够自我检验并持续改进输出的 Agent，在可靠性上有着本质飞跃——它们能在错误滚雪球之前及时拦截、在跑偏时自我纠偏，并随着迭代不断变好。

其中的关键，在于为 Claude 提供具体可落地的验证手段。以下是我们实践中最行之有效的三种方式：

### 定义明确规则

最高效的反馈形式，是为输出结果制定清晰明确的确定性规则，并在校验不通过时精准指出违反了哪条规则以及具体原因。

[代码静态检查（Linting）](https://stackoverflow.com/questions/8503559/what-is-linting) 就是基于规则的绝佳反馈范例，而且反馈越深入细致效果越好。例如，生成 TypeScript 并执行类型与 Lint 检查，通常远胜于直接生成纯 JavaScript，因为它能额外提供多层强约束反馈。

在起草邮件的场景里，你可以让 Claude 校验收件人邮箱格式是否合法（不合法则直接抛出错误），以及检查用户此前是否曾给该联系人发过邮件（若从未联系过则弹出警告）。

### 视觉反馈

当 Agent 处理 UI 生成、前端测试等视觉相关任务时，以截图或渲染图形式提供的视觉反馈大有裨益。例如，如果要发送一封 HTML 富文本邮件，你可以把渲染后的邮件截取成图片再喂回模型，让它做视觉核验与多轮微调，检查最终呈现是否符合要求。

具体核查维度可以包括：

- **布局（Layout）** —— 各元素位置是否端正？间距是否舒展得当？
- **样式（Styling）** —— 配色、字体和排版是否与预期一致？
- **信息层级（Content hierarchy）** —— 内容顺序是否合理、重点是否突出？
- **响应式适配（Responsiveness）** —— 画面是否存在错位或拥挤？（尽管单张截图能反映的视口信息有限）

借助 Playwright 这类 MCP Server，你可以将整套视觉反馈闭环完全自动化——在 Agent 工作流内部自动完成 HTML 渲染截图、多视口尺寸采样，乃至交互元素测试。

![Claude 对 Agent 生成的 HTML 邮件进行区域标注与视觉反馈校验的示意图](../../assets/figures/04-building-agents-with-the-claude-agent-sdk/fig-05-zh.svg)

> 图注：来自大语言模型（LLM）的视觉反馈能够为 Agent 提供极具价值的改进指引。

### 以 LLM 作为裁判（LLM as a Judge）

你还可以引入另一个语言模型，基于相对模糊的主观准则来「评判」Agent 的输出。总体而言，这种方法稳健性不如确定性规则，且会带来不小的延迟代价；但在那些「只要能换来任何效果提升都物有所值」的场景中，它依然颇具实用价值。

比如，我们的邮件 Agent 可以配备一个独立的 Subagent，专门评审草稿的语气口吻，判断它是否与用户一贯的往来邮件风格相符。

## 测试与持续改进你的 Agent

在跑通几轮 Agent 循环之后，我们建议对 Agent 进行系统测试，确保它具备胜任任务的全套「装备」。改进 Agent 最好的方法，就是仔细审视它的真实输出——尤其是失败案例——并站在它的视角换位思考：它手头是否拥有 [趁手的工具](https://www.anthropic.com/engineering/writing-tools-for-agents) 来完成这项工作？

在评估 Agent 是否装备齐全时，还可以重点追问以下几个问题：

- 如果 Agent 误解了任务，它很可能缺失了关键背景信息。你能否优化搜索 API 的数据结构，让它更容易找到所需信息？
- 如果 Agent 在某类任务上反复栽跟头，你能否在工具调用层加入一条显式校验规则，自动识别并拦截此类失误？
- 如果 Agent 遇到报错却束手无策，你能否赋予它更实用或更具灵活性的工具，让它能换条路径绕开障碍？
- 如果随着新功能不断叠加，Agent 的表现出现波动，请基于真实客户用例构建一套具代表性的测试集，建立程序化评估（Evals）防线。

## 快速开始

Claude Agent SDK 通过赋予 Claude 操作计算机的能力——让它自由读写文件、执行命令并持续迭代——大幅降低了构建自主 Agent 的门槛。

牢记这一核心 Agent 循环（收集上下文 → 采取行动 → 验证成果），你就能打造出稳定可靠、易于部署且便于持续迭代的生产级 Agent。

你今天就可以 [开始上手](https://docs.claude.com/en/api/agent-sdk/overview) 使用 Claude Agent SDK。如果你此前已经基于旧版 SDK 开发，建议按照 [官方迁移指南](https://docs.claude.com/en/docs/claude-code/sdk/migration-guide) 平滑升级至最新版本。

## 致谢

本文由 Thariq Shihipar 执笔，并承蒙 Molly Vorwerck、Suzanne Wang、Alex Isken、Cat Wu、Keir Bradwell、Alexander Bricken 与 Ashwin Bhat 提供宝贵意见与编辑审校。
