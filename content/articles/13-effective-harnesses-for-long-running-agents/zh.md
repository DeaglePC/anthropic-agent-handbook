# 长时运行 Agent 的高效 Harness 设计

> **原文来源**：[Effective harnesses for long-running agents](https://www.anthropic.com/research/effective-harnesses-for-long-running-agents)  
> **发布日期**：2025-11-26 · **版权所有**：Anthropic, PBC  
> **译注说明**：本文依据 Anthropic 官方公开发表文章全文精译，供中英双语工程研习使用。英文原文的一切版权均归 Anthropic, PBC 所有。

---

随着 AI Agent 能力日益增强，开发者越来越多地让它们承接需要持续数小时甚至数天的复杂任务。然而，如何让 Agent 跨越多个 Context Window 持续稳定地推进工作，仍然是一个尚未彻底解决的难题。

长时运行 Agent 的核心挑战在于，它们必须在离散的会话（Session）中分段工作，而每一个新会话启动时，对之前发生的一切都毫无记忆。不妨想象一个由工程师轮班推进的软件项目：每位新接班的工程师到岗时，都完全不记得上一班做过什么。由于 Context Window 长度有限，绝大多数复杂项目都无法在单个窗口内一蹴而就，因此 Agent 需要一种机制，把前后相继的编码会话衔接起来。

为了让 [Claude Agent SDK](https://platform.claude.com/docs/en/agent-sdk/overview) 能够在跨越多个 Context Window 时高效运转，我们设计了一套双阶段方案：由一个 **Initializer Agent（初始化 Agent）** 在首次运行时搭建好项目环境，再由 **Coding Agent（编码 Agent）** 在后续每个会话中增量推进开发，同时为下一轮会话留下清晰可读的工作产物。你可以在配套的 [quickstart](https://github.com/anthropics/claude-quickstarts/tree/main/autonomous-coding) 仓库中查看完整代码示例。

## 长时运行 Agent 的核心难题

Claude Agent SDK 是一套强大的通用型 Agent Harness，既擅长软件编程，也能胜任其他需要模型调用工具来收集上下文、制定规划并执行落地的任务。它内置了诸如压缩（Compaction）之类的上下文管理能力，使 Agent 在推进任务时不至于耗尽 Context Window。从理论上讲，有了这套配置，Agent 似乎应该可以无限时长地持续产出有效工作。

然而，仅有压缩机制远远不够。开箱即用时，哪怕是 Opus 4.5 这样的前沿编程模型，跑在 Claude Agent SDK 上并跨多个 Context Window 循环执行，只要给它的只是一个高层次提示词——例如「构建一个 [claude.ai](http://claude.ai) 的克隆应用」——它依然难以交付生产级的 Web 应用。

Claude 的失败主要表现为两种模式。第一种是 Agent 往往试图一口气做完太多事情——本质上是想在单次会话里把整个应用「一杆子捅到底（One-shot）」。结果常常是模型在功能写到一半时就耗尽了上下文，留给下一轮会话的是一个半成品、且没有任何文档记录的烂摊子。接手的 Agent 只能靠猜来还原之前发生了什么，并耗费大量时间把基础应用重新跑起来。哪怕开启了上下文压缩，这种问题依然存在，因为压缩并不能保证把完全清晰、无歧义的交接指令传递给下一个 Agent。

第二种失败模式通常出现在项目中后期：当部分功能已经构建完成之后，后续启动的 Agent 实例环顾项目，看到已经有了不少进展，便草率地宣布整个任务已经完工。

由此可以把问题拆解为两个部分。首先，我们需要搭建一个初始环境，为提示词所要求的**所有**功能打好地基，让 Agent 得以按部就班、逐项推进功能开发。其次，我们需要引导每个 Agent 在朝着目标增量前进的同时，务必在会话结束时让环境保持「干净状态（Clean state）」。所谓「干净状态」，指的是代码已经达到可以直接合并到主分支的水准：没有严重 Bug，代码整洁有序、文档清晰，普通开发者接手后可以立刻开始新功能开发，而无需先替前任收拾毫不相干的残局。

在内部实验中，我们通过一套两部分组成的方案解决了这些问题：

1. **Initializer Agent（初始化 Agent）**：在首个 Agent 会话中使用专门的提示词，要求模型搭建初始环境——包括一个 `init.sh` 脚本、一份用于记录历次 Agent 工作日志的 `claude-progress.txt` 文件，以及一次展示初始文件结构的 Git 首次提交。
2. **Coding Agent（编码 Agent）**：此后每一个会话都要求模型增量推进开发，并在结束时留下结构化的进度更新。[^1]

这里最核心的洞察在于：找到一种方式，让处于全新 Context Window 中的 Agent 能够迅速摸清当前工作状态——这正是通过 `claude-progress.txt` 文件配合 Git 提交历史共同实现的。这些实践的灵感，直接来源于优秀软件工程师的日常工作习惯。

## 环境管理

在更新版的 [Claude 4 提示词指南](https://docs.claude.com/en/docs/build-with-claude/prompt-engineering/claude-4-best-practices#multi-context-window-workflows)中，我们分享了多 Context Window 工作流的一些最佳实践，其中包括一种「在第一个 Context Window 使用不同提示词」的 Harness 结构。这个「不同的提示词」会指示 Initializer Agent 搭建好包含所有必要上下文的初始环境，确保未来的 Coding Agent 能够高效开展工作。下面我们深入拆解这套环境中的几个关键组件。

### 功能清单（Feature list）

为了防止 Agent 试图一次性写完整个应用，或者过早认定项目已经完工，我们在提示词中要求 Initializer Agent 根据用户的初始需求展开，编写一份详尽的功能需求清单文件。以 [claude.ai](http://claude.ai) 克隆应用为例，这份清单包含超过 200 项具体功能，例如「用户可以开启新对话、输入查询、按下回车并看到 AI 回复」。所有功能在初始状态下全部标记为「未通过（failing）」，这样后续的 Coding Agent 就能对完整功能的全貌一目了然。

```
{
    "category": "functional",
    "description": "New chat button creates a fresh conversation",
    "steps": [
      "Navigate to main interface",
      "Click the 'New Chat' button",
      "Verify a new conversation is created",
      "Check that chat area shows welcome state",
      "Verify conversation appears in sidebar"
    ],
    "passes": false
  }
```

我们在提示词中限定 Coding Agent 只能通过修改 `passes` 字段的状态来编辑这份文件，并使用措辞强硬的约束指令，例如「严禁删除或修改测试条目，因为这会导致功能缺失或引入 Bug」。经过反复实验，我们最终选定使用 JSON 格式来保存这份清单——与 Markdown 文件相比，模型更不容易误改或不当覆写 JSON 文件。

### 增量推进

有了这套初始环境脚手架之后，接下来的 Coding Agent 每次迭代都被明确要求**一次只专注实现一个功能**。实践证明，这种增量推进策略对于遏制 Agent「贪多求快、一口气全干」的倾向至关重要。

即便进入了增量开发节奏，模型在每次代码改动之后让环境回到干净状态依然必不可少。在我们的实验中，诱发这种行为最有效的做法，是要求模型用描述清晰的提交信息把进展提交到 Git，并在进度文件中写下本次工作的摘要。这样做还赋予了模型利用 Git 回滚错误代码改动、恢复代码库正常运转状态的能力。

这些做法同时也显著提升了整体效率：后续 Agent 再也不必靠猜测还原现场，也不必把宝贵时间浪费在修补基础运行环境上。

### 端到端测试

我们观察到的最后一个主要失败模式，是 Claude 常常在没有充分测试的情况下就把功能标为「已完成」。如果不做明确提示，Claude 往往写完代码、甚至跑了单元测试或对着开发服务器发了几条 `curl` 命令之后就收工了，却没发现这个功能在端到端链路里根本跑不通。

在构建 Web 应用的场景下，只要我们在提示词中明确要求 Claude 使用浏览器自动化工具，并像真实人类用户一样完成所有测试，它在端到端验证功能方面大多表现相当出色。

![Claude 通过 Puppeteer MCP 自动化测试自建 claude.ai 克隆应用的实机演示动图](../../assets/figures/13-effective-harnesses-for-long-running-agents/fig-01-en.gif)

> 图注：Claude 在测试 claude.ai 克隆应用时，通过 Puppeteer MCP 服务器截取的界面截图。

为 Claude 配备这类测试工具带来了立竿见影的效果提升——Agent 能够亲眼发现并修复那些单靠阅读代码很难察觉的 Bug。

当然，目前仍存在一些局限，例如 Claude 的视觉能力限制以及浏览器自动化工具本身的边界，导致它还无法捕捉到所有类型的故障。举例来说，Claude 无法透过 Puppeteer MCP 看到浏览器原生的 `alert` 弹窗，因此依赖原生弹窗的功能往往更容易残留 Bug。

## 快速进入工作状态

当上述一切机制就绪后，每个 Coding Agent 在启动时都会被提示按一套固定步骤迅速熟悉现状。这些步骤看起来非常基础，却极其管用：

1. 「运行 `pwd` 查看当前所在的工作目录。你只能编辑该目录下的文件。」
2. 「阅读 Git 提交日志和进度文件，快速掌握最近完成了哪些工作。」
3. 「阅读功能清单文件，挑选优先级最高且尚未完成的功能开始开发。」

这套流程在每次会话中都能帮 Claude 节省不少 Token，因为它不必重新摸索该如何测试代码。此外，让 Initializer Agent 提前写好能够启动开发服务器的 `init.sh` 脚本，并要求 Coding Agent 在开发新功能前先跑一遍基础端到端测试，同样大有裨益。

以 claude.ai 克隆应用为例，这意味着 Agent 每次启动都会先拉起本地开发服务器，然后通过 Puppeteer MCP 新建一个对话、发送一条消息并确认收到回复。这样 Claude 就能第一时间察觉应用是否处于损坏状态，并立刻修复遗留 Bug——如果它不管不顾直接开始写新功能，只会让局面雪上加霜。

综合以上设计，一次典型的会话通常以如下 Assistant 消息拉开序幕：

```
[Assistant] I'll start by getting my bearings and understanding the current state of the project.
[Tool Use] <bash - pwd>
[Tool Use] <read - claude-progress.txt>
[Tool Use] <read - feature_list.json>
[Assistant] Let me check the git log to see recent work.
[Tool Use] <bash - git log --oneline -20>
[Assistant] Now let me check if there's an init.sh script to restart the servers.
<Starts the development server>
[Assistant] Excellent! Now let me navigate to the application and verify that some fundamental features are still working.
<Tests basic functionality>
[Assistant] Based on my verification testing, I can see that the fundamental functionality is working well. The core chat features, theme switching, conversation loading, and error handling are all functioning correctly. Now let me review the tests.json file more comprehensively to understand what needs to be implemented next.
<Starts work on a new feature>
```

## Agent 常见失败模式与解法

| **问题** | **Initializer Agent 行为** | **Coding Agent 行为** |
| --- | --- | --- |
| Claude 过早宣布整个项目已经完工。 | 建立功能清单文件：依据输入规格说明书，生成一份结构化的 JSON 文件，列出所有端到端功能描述。 | 在会话开始时读取功能清单文件，仅挑选单个未完成功能着手实现。 |
| Claude 留下带 Bug 或未记录进展的混乱环境。 | 初始化 Git 仓库并创建进度记录文件。 | 会话伊始先读取进度记录与 Git 提交日志，并在开发服务器上运行基础测试以尽早捕获未记录的 Bug；会话结束时提交 Git 记录并更新进度日志。 |
| Claude 过早将单项功能标记为完成。 | 建立功能清单文件。 | 对所有功能自行验证，只有在经过审慎实测之后才将功能标记为「通过（passing）」。 |
| Claude 耗费大量时间摸索如何启动应用。 | 编写能够直接拉起开发服务器的 `init.sh` 脚本。 | 会话开始时先读取并执行 `init.sh`。 |

> 表注：长时运行 AI Agent 的四种常见失败模式与对应解法汇总。

## 未来工作

这项研究展示了一套可行方案，证明通过精心设计的长时运行 Agent Harness，模型能够跨越多个 Context Window 稳定地实现增量推进。不过，仍有若干开放问题值得进一步探索。

其中最引人注目的问题是：究竟是由单个通用型 Coding Agent 跨上下文一以贯之表现更佳，还是引入多 Agent 架构能取得更高水准？从直觉上看，在软件开发生命周期的各个子任务中引入专职 Agent——比如专门的测试 Agent、质量保证（QA）Agent 或代码清理 Agent——很有可能把局部环节做得更彻底。

此外，本文的演示案例是面向全栈 Web 应用开发优化的。未来的一个重要方向是将这些发现推广至其他领域。在科学研究或金融建模等同样需要长时 Agentic 任务的场景中，本文总结的经验很可能部分乃至全部适用。

---

## 脚注

[^1]: 我们在此语境下将它们称为两个不同的 Agent，仅仅是因为它们使用了不同的初始用户提示词。除此之外，二者的系统提示词、工具集以及整体 Agent Harness 均完全相同。
