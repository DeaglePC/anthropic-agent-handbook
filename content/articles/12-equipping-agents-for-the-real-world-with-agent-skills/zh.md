# 用 Agent Skills 武装面向真实世界的 Agent

> **原文来源**：[Equipping agents for the real world with Agent Skills](https://www.anthropic.com/research/equipping-agents-for-the-real-world-with-agent-skills)  
> **发布日期**：2025-10-16 · **版权归属**：Anthropic, PBC  
> **译注说明**：本文依据 Anthropic 官方原文完整精译，供中英双语工程研读使用。英文原文版权归 Anthropic, PBC 所有。

---

> **官方更新**
>
> 2025 年 12 月 18 日
>
> **更新说明**
>
> 我们已将 Agent Skills 作为开放标准正式发布，以支持跨平台的可移植性。

[了解更多](https://agentskills.io/)

---

随着大模型能力持续精进，如今我们已经能够构建出与完整计算环境深度交互的通用型 Agent。例如，[Claude Code](https://claude.com/product/claude-code) 就能依托本地代码执行与文件系统，跨领域完成诸多复杂任务。但随着这些 Agent 越来越强大，我们也亟需一种更具组合性、可扩展性与可移植性的方式，为其注入特定领域的专业知识。

正是出于这一需求，我们设计了 [**Agent Skills**](https://www.anthropic.com/news/skills)：一套由指令、脚本和资源文件有序组织而成的文件夹，Agent 可以按需动态发现并加载它们，从而在特定任务上表现得更加游刃有余。Skills 将你的专业经验封装为可组合的资源模块，借此拓展 Claude 的能力边界，把通用 Agent 按需塑造成契合业务诉求的领域专家。

为 Agent 编写一个 Skill，就像为团队新成员整理一份详尽的入职手册。人们不再需要针对每一个细分场景从头打造彼此割裂的定制 Agent，而是只需沉淀并分享自己的流程性知识，就能用模块化的方式让 Agent 快速获得专精能力。本文将详细解析什么是 Skills、它们如何运转，并分享打造自定义 Skill 的最佳实践。

![展示只需编写包含自定义指导内容的 SKILL.md 文件即可激活技能的示意图。](https://assets.claude.com/d8fc1b7c5e60a82895f26bdd2ead5dc2f19fac50.jpg?w=2560&q=70&fm=webp&fit=max)

> 图注：一个 Skill 本质上是一个包含 `SKILL.md` 文件的目录，其中有序打包了指令、脚本与各类资源，用于为 Agent 赋予额外能力。

## 剖析一个 Skill 的内部结构

为了直观展示 Skills 的实战运作，不妨看一个真实案例：驱动 [Claude 近期推出的文档编辑能力](https://www.anthropic.com/news/create-files)的核心技能之一。Claude 本身已经非常擅长阅读和理解 PDF，但在直接编辑操作 PDF（例如填写交互式表单）方面仍存在局限。这套 [PDF Skill](https://github.com/anthropics/skills/tree/main/document-skills/pdf) 正是用来为 Claude 补齐这些新能力的。

在最简形态下，一个 Skill 就是一个包含 `SKILL.md` 文件的目录。该文件必须以 YAML Frontmatter 开头，声明两项必填元数据：`name`（名称）和 `description`（简介）。Agent 启动时，会预先把所有已安装 Skill 的 `name` 和 `description` 加载到系统提示词中。

这层元数据就是**渐进式披露（Progressive Disclosure）**的**第一层**：它所提供的信息刚好足够让 Claude 判断何时该调用哪个 Skill，而无需把全部内容一口气塞进上下文。`SKILL.md` 的正文则是细节的**第二层**——一旦 Claude 判断某个 Skill 与当前任务相关，便会读取完整的 `SKILL.md` 并载入上下文。

![剖析 SKILL.md 文件结构的示意图，展示 name、description 等元数据及与具体执行动作相关的正文指引。](https://assets.claude.com/10eadeae20d054c871c511c1b8529ad6d04860da.jpg?w=2560&q=70&fm=webp&fit=max)

> 图注：`SKILL.md` 文件必须以包含名称和简介的 YAML Frontmatter 开头，这部分元数据会在启动时预先载入系统提示词。

随着 Skill 日渐复杂，所涵盖的上下文可能多到难以塞进单一的 `SKILL.md`，或者其中一部分内容仅在特定子场景下才派得上用场。此时，Skill 可以在同一目录下附带更多附属文件，并在 `SKILL.md` 中按文件名加以引用。这些被链接的额外文件构成了**第三层**（乃至更深层级）的细节，Claude 可以仅在确有需要时再自行翻阅发现。

在下方所示的 PDF Skill 中，`SKILL.md` 引用了作者随核心文件一同打包的两份附加文档（`reference.md` 和 `forms.md`）。通过把表单填写指南独立拆到 `forms.md` 中，作者得以保持核心 `SKILL.md` 的精干轻量，并放心交给 Claude 只在真正需要填表时才去读取 `forms.md`。

![展示如何在 Skill 目录中打包附加内容并在 SKILL.md 中引用的示意图。](https://assets.claude.com/af7cdbe16981bba4bb0c3747df15ab1ccf0c4dab.jpg?w=2560&q=70&fm=webp&fit=max)

> 图注：你可以通过附属文件将更丰富的上下文打包进 Skill，Claude 会根据系统提示词按需触发并查阅它们。

渐进式披露正是赋予 Agent Skills 高度灵活性与可扩展性的核心设计原则。就像一本编排精良的技术手册——先有总目录，再分具体章节，最后附详细附录——Skills 让 Claude 得以严格按需加载信息：

![展示 Skills 中上下文渐进式披露层级加载机制的示意图。](https://assets.claude.com/bfd8dd295b841601ea21a352b6e7218e232f341c.jpg?w=2560&q=70&fm=webp&fit=max)

只要 Agent 配备了文件系统和代码执行工具，它在处理具体任务时就不必把一个 Skill 的全部内容都读进上下文窗口。这意味着，单个 Skill 所能承载的知识与上下文体量在理论上近乎无限。

### Skills 与上下文窗口

下图展示了当用户消息触发某个 Skill 时，上下文窗口内发生的变化过程。

![展示 Skills 如何在上下文窗口中被逐步触发与加载的时序示意图。](https://assets.claude.com/828ab412ad0e017ea440071b8f2c9324765dcd9c.jpg?w=2560&q=70&fm=webp&fit=max)

> 图注：Skills 通过系统提示词在上下文窗口中按需触发加载。

图中展示的执行顺序如下：

1. 初始状态下，上下文窗口里只包含核心系统提示词、各个已安装 Skill 的元数据，以及用户的初始消息；
2. Claude 触发 PDF Skill，通过调用 Bash 工具读取 `pdf/SKILL.md` 的内容；
3. 根据指引，Claude 进一步选择读取该 Skill 附带的 `forms.md` 文件；
4. 载入 PDF Skill 的相关操作指南后，Claude 随即正式着手完成用户交付的任务。

### Skills 与代码执行

Skills 还可以内置可执行代码，供 Claude 根据任务需要自主当作工具来运行。

大语言模型固然擅长诸多任务，但某些特定操作显然更适合交给传统代码来执行。例如，靠大模型逐个 Token 生成来给列表排序，其开销远高于直接跑一段排序算法。除了效率考量之外，许多业务场景还需要只有代码才能保障的确定性可靠性。

在我们的 PDF Skill 示例中，就内置了一段预写好的 Python 脚本，专门用于读取 PDF 并提取其中所有表单字段。Claude 可以直接运行这段脚本，既不需要把脚本源码读进上下文，也不需要把整份 PDF 塞进上下文。并且因为代码执行是完全确定性的，整个工作流稳定一致、可精准复现。

![展示 Claude 通过 Skills 直接调用内置代码脚本执行的示意图。](https://assets.claude.com/c1c869ca120319486777db6c42794243fc426c8f.jpg?w=2560&q=70&fm=webp&fit=max)

> 图注：Skills 还可以附带代码文件，Claude 可视任务性质自主将其作为工具直接执行。

## 开发与评测 Skills

如果你准备着手编写并测试自己的 Skills，以下几条实战准则将大有裨益：

- **以评测为起点**：先让 Agent 在具有代表性的真实任务上跑一遍，定位它的能力短板，观察它在哪些环节卡壳或缺乏必要上下文，再有针对性地循序渐进构建 Skill 来补齐短板。
- **为可扩展性做好结构拆分**：当 `SKILL.md` 变得冗长臃肿时，应把内容拆分为独立子文件并在主文件中加以引用。如果某些上下文分支彼此互斥或很少同时用到，将其拆分到独立路径能有效降低 Token 消耗。此外，代码既可以是可执行工具，也可以充当参考文档——务必向 Claude 写明，某个脚本是应当直接运行，还是应当读入上下文作为参考。
- **站在 Claude 的视角思考**：在真实场景中持续观察 Claude 如何使用你的 Skill，并基于观测结果迭代打磨：留意是否出现意料之外的执行轨迹，或过度依赖某段上下文的现象。尤其要字斟句酌地打磨 Skill 的 `name` 和 `description`，因为 Claude 正是凭这两项元数据决定面对当前任务时要不要触发该 Skill。
- **与 Claude 协同迭代**：在与 Claude 共同完成任务的过程中，可以直接让 Claude 把它摸索出的成功做法和踩过的常见坑沉淀为 Skill 中可复用的上下文与代码。如果它在使用某个 Skill 时跑偏了，不妨让它自我复盘究竟哪里出了岔子。这种协作方式能帮你准确发现 Claude **真正需要**什么样的上下文，而不必全靠自己提前盲猜。

### 使用 Skills 时的安全考量

Skills 通过指令和代码为 Claude 赋予了全新能力。这一机制威力强大，但同时也意味着：恶意 Skill 可能会在运行环境中引入安全漏洞，或诱导 Claude 窃取外传数据、执行非预期的危险操作。

我们建议仅从可信来源安装 Skills。若确需使用来自非完全可信渠道的 Skill，务必在启用前进行全面审计：先通读 Skill 目录内打包的所有文件以摸清其真实意图，重点排查代码依赖以及图片、脚本等附属资源；同时，务必警惕 Skill 的指令或代码中是否夹带了引导 Claude 连接潜在不可信外部网络地址的内容。

## Skills 的未来展望

目前，Agent Skills 已全面[登陆支持](https://www.anthropic.com/news/skills) [Claude.ai](http://claude.ai)、Claude Code、Claude Agent SDK 以及 Claude 开发者平台。

在接下来的几周里，我们将持续推出围绕 Skills 全生命周期的新特性，全面覆盖创建、编辑、发现、分享与使用各个环节。我们格外期待看到 Skills 帮助各类组织与个人，把宝贵的上下文和工作流沉淀下来并与 Claude 共享。我们还将深入探索 Skills 如何与 [Model Context Protocol](https://modelcontextprotocol.io/)（MCP）服务器形成互补——通过 Skills 教会 Agent 驾驭涉及外部工具与软件的更复杂端到端工作流。

放眼更长远的未来，我们希望让 Agent 具备自主创建、编辑并评测 Skills 的能力，使其能够将自身摸索出的高效行为模式自动固化为可复用的技能资产。

Skills 的核心理念简洁明快，格式规范同样清爽易懂。正是这份简约，让组织、开发者和终端用户都能轻松定制专属 Agent，为其源源不断地注入全新能力。

我们热切期待看到大家用 Skills 打造出的精彩作品。立即查阅我们的 Skills [官方文档](https://docs.claude.com/en/docs/agents-and-tools/agent-skills/overview)与[实战指南（Cookbook）](https://github.com/anthropics/claude-cookbooks/tree/main/skills)，开启你的实践之旅。
