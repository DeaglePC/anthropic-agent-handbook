# Claude Code 代理式编程最佳实践

> **原文来源**：[Claude Code: Best practices for agentic coding](https://www.anthropic.com/research/claude-code-best-practices)  
> **发布日期**：2025-04-18 · **版权归属**：Anthropic, PBC  
> **收录说明**：本译文基于 Anthropic 官方公开文章完整精译，供中英双语工程研习使用。英文原文版权归 Anthropic, PBC 所有。

---

> **官方更新提示**
>
> 2026 年 1 月 26 日
>
> **Claude Code 最佳实践已迁移至官方文档**
>
> 本篇博客已不再持续维护。如需获取最新的 Claude Code 最佳实践，请参阅随 Claude Code 演进而持续更新的 [官方最佳实践文档](https://code.claude.com/docs/en/best-practices)。

---

我们近期 [发布了 Claude Code](https://www.anthropic.com/news/claude-3-7-sonnet)，这是一款面向代理式编程（Agentic Coding）的命令行工具。Claude Code 最初源自一项内部研究项目，旨在为 Anthropic 的工程师和研究员提供一种更原生的方式，将 Claude 深度融入日常编码工作流。

Claude Code 有意保持底层化、非侵入式的设计哲学，不强加固定流程，而是尽可能贴近原始模型能力。这种理念造就了一款灵活、高度可定制、可脚本化且安全可靠的工程利器。但硬币的另一面是，这种高度灵活性对初次接触代理式编程工具的工程师而言存在一定学习曲线——至少在摸索出适合自己的最佳实践之前如此。

本文系统梳理了在 Anthropic 内部团队以及跨不同代码库、编程语言和环境的外部工程师中已被反复验证行之有效的通用模式。这份清单既非金科玉律，也不存在放之四海而皆准的套路；请将其视作起点，大胆实验，找到最契合你工作习惯的用法！

**想了解更详尽的信息？** 我们位于 [claude.ai/code](https://claude.ai/code) 的完整文档涵盖了本文提及的全部功能，并提供更多实战示例、实现细节与进阶技巧。

## 1. 定制你的开发环境

Claude Code 是一款会自动将上下文拉入提示词的代理式编程助手。上下文收集本身会消耗时间和 Token，但你可以通过环境调优显著提升它的效率。

### a. 创建 `CLAUDE.md` 文件

`CLAUDE.md` 是一个特殊文件，Claude 在启动会话时会自动将其载入上下文。因此，它是记录以下项目信息的理想载体：

- 常用 Bash 命令
- 核心文件与公共工具函数
- 代码风格规范
- 测试运行说明
- 仓库协作礼仪（例如分支命名规范、使用 Merge 还是 Rebase 等）
- 开发环境配置（例如 `pyenv` 的使用方式、兼容的编译器版本等）
- 项目特有的意外行为或避坑警告
- 其他你希望 Claude 牢记的事项

`CLAUDE.md` 没有强制格式要求，但我们建议保持简洁清晰、便于人类阅读。例如：

```
# Bash commands
- npm run build: Build the project
- npm run typecheck: Run the typechecker

# Code style
- Use ES modules (import/export) syntax, not CommonJS (require)
- Destructure imports when possible (eg. import { foo } from 'bar')

# Workflow
- Be sure to typecheck when you’re done making a series of code changes
- Prefer running single tests, and not the whole test suite, for performance
```

你可以在多个位置放置 `CLAUDE.md` 文件：

- **代码库根目录**，或你运行 `claude` 命令所在的目录（最常见用法）。命名为 `CLAUDE.md` 并提交到 Git，以便跨会话复用并与团队共享（推荐）；或者命名为 `CLAUDE.local.md` 并将其加入 `.gitignore`。
- **运行 `claude` 所在目录的任意父目录**。这在 Monorepo 中尤为实用：假设你在 `root/foo` 下启动 `claude`，而 `root/CLAUDE.md` 和 `root/foo/CLAUDE.md` 同时存在，两者都会被自动拉入上下文。
- **运行 `claude` 所在目录的任意子目录**。与父目录相反，当你实际处理某个子目录下的文件时，Claude 会按需加载对应的 `CLAUDE.md`。
- **用户主目录**（`~/.claude/CLAUDE.md`），其中的配置将应用于你所有的 `claude` 会话。

只需运行 `/init` 命令，Claude 就会自动为你生成一份初始的 `CLAUDE.md`。

### b. 调优你的 `CLAUDE.md` 文件

`CLAUDE.md` 的内容最终会成为 Claude 提示词的一部分，因此应当像打磨高频使用的提示词一样反复迭代。一个常见误区是往里堆砌大量内容却从不验证实际效果。花些时间做实验，观察怎样的表述最能让模型严格遵循指令。

你可以手动编辑 `CLAUDE.md`，也可以在交互中直接按下 `#` 键向 Claude 下达一条指令，它会自动将该规则合并到对应的 `CLAUDE.md` 中。许多工程师习惯在写代码时频繁按 `#` 记录常用命令、关键文件与风格约定，再把 `CLAUDE.md` 的改动一并提交，让整个团队都能受益。

在 Anthropic 内部，我们偶尔会把 `CLAUDE.md` 放进 [提示词优化器（Prompt Improver）](https://docs.anthropic.com/en/docs/build-with-claude/prompt-engineering/prompt-improver) 里润色，并常常微调措辞（例如加上「IMPORTANT」或「YOU MUST」来强调关键约束），以提高模型的指令遵循率。

![Claude Code 终端内 /permissions 工具权限白名单配置界面](../../assets/figures/03-claude-code-best-practices/fig-01-en.png)

> 图注：Claude Code 终端实机截屏，展示 /permissions 权限规则面板（Permission rules），支持通过「Add a new rule...」动态新增白名单；示例中已预先放行 Bash(npm run lint)、Bash(npm run test:*)、Bash(npm run typecheck:*)、Bash(tsc --noEmit) 及 WebFetchTool(domain:docs.anthropic.com)，调用这些工具时不再逐次弹出确认提示。

### c. 精心配置 Claude 的允许工具白名单

默认情况下，Claude Code 在执行任何可能修改系统的操作（写入文件、执行多数 Bash 命令、调用 MCP 工具等）前都会请求你的确认。我们刻意采取这种偏保守的默认策略，以将安全放在首位。你可以按需自定义白名单，放行那些你确信安全的操作，或允许虽然有改动但易于撤回的工具（例如文件编辑、`git commit`）。

管理允许工具白名单有四种方式：

- 在会话弹出的权限提示中，**选择「Always allow（始终允许）」**。
- 启动 Claude Code 后，**使用 `/permissions` 命令**动态增删白名单中的工具。例如，添加 `Edit` 即可始终放行文件编辑，添加 `Bash(git commit:*)` 可放行 Git 提交，添加 `mcp__puppeteer__puppeteer_navigate` 可放行 Puppeteer MCP Server 的页面导航操作。
- **手动编辑** `.claude/settings.json` 或 `~/.claude.json`（推荐将前者提交至版本控制，以便团队共享）。
- 使用 **`--allowedTools` 命令行参数**，为单次会话指定临时权限。

### d. 如果使用 GitHub，请安装 gh CLI

Claude 非常熟悉如何使用 `gh` CLI 与 GitHub 交互，能够轻松完成创建 Issue、发起 Pull Request、读取评论等任务。即便没有安装 `gh`，Claude 依然可以通过 GitHub API 或 MCP Server（若你已配置）进行操作。

## 2. 为 Claude 配备更多工具

Claude 能够访问你的 Shell 环境，你可以像为自己写快捷脚本一样，为它准备一整套趁手的便利脚本与函数；同时，它也能通过 MCP 和 REST API 调用更复杂的外部工具。

### a. 让 Claude 结合 Bash 工具工作

Claude Code 继承了你的 Bash 环境，天然拥有调用你本地全部命令行工具的能力。虽然 Claude 熟知常见 Unix 工具与 `gh`，但如果不加引导，它并不知道你团队自研的自定义脚本工具。你可以这样做：

1. 告诉 Claude 工具名称并附上使用示例
2. 让 Claude 运行 `--help` 查看工具自带的帮助文档
3. 将高频使用的自定义工具记录到 `CLAUDE.md` 中

### b. 让 Claude 结合 MCP 工作

Claude Code 既可以作为 MCP Server，也可以作为 MCP Client 运行。作为客户端，它可以通过三种方式接入任意数量的 MCP Server 并使用其工具：

- **项目级配置**（在该目录下运行 Claude Code 时生效）
- **全局配置**（在所有项目中均生效）
- **提交至仓库的 `.mcp.json` 文件**（对所有参与该代码库开发的成员开箱即用）。例如，你可以在 `.mcp.json` 中配置 Puppeteer 和 Sentry Server，让仓库里的每位工程师立刻共享这些能力。

排查 MCP 配置问题时，使用 `--mcp-debug` 参数启动 Claude 会非常有帮助。

### c. 使用自定义斜杠命令

对于反复执行的固定流程——如排查循环、日志分析等——你可以将提示词模板保存为 Markdown 文件，放在 `.claude/commands` 目录中。此后输入 `/` 即可在斜杠命令菜单中直接唤起它们。将这些文件提交到 Git 后，团队里的所有成员也都能直接使用。

自定义斜杠命令支持特殊占位符 `$ARGUMENTS`，用于在调用命令时动态传入参数。

例如，下面这条斜杠命令可用于自动拉取并修复一个 GitHub Issue：

```
Please analyze and fix the GitHub issue: $ARGUMENTS.

Follow these steps:

1. Use `gh issue view` to get the issue details
2. Understand the problem described in the issue
3. Search the codebase for relevant files
4. Implement the necessary changes to fix the issue
5. Write and run tests to verify the fix
6. Ensure code passes linting and type checking
7. Create a descriptive commit message
8. Push and create a PR

Remember to use the GitHub CLI (`gh`) for all GitHub-related tasks.
```

将上述内容保存为 `.claude/commands/fix-github-issue.md` 后，它在 Claude Code 中就会注册为 `/project:fix-github-issue` 命令。接着，你只需输入 `/project:fix-github-issue 1234`，就能让 Claude 自动修复编号为 #1234 的 Issue。同理，你也可以把个人专属命令放进 `~/.claude/commands` 目录，使其在所有会话中全局可用。

## 3. 尝试常见的高效工作流

Claude Code 不会强迫你遵循某种固定范式，你可以按照最顺手的方式自由发挥。在这片灵活的试验田里，用户社区已经沉淀出若干行之有效的经典模式：

### a. 探索、规划、编码、提交

这套通用工作流几乎适用于绝大多数工程问题：

1. **让 Claude 先阅读相关文件、图片或 URL**，既可以给模糊指引（「去读负责日志记录的文件」），也可以指明具体文件名（「阅读 `logging.py`」），但务必明确告知它**暂时不要写任何代码**。
  1. 这一阶段非常适合重度使用 Subagent，尤其是在面对复杂问题时。在会话或任务早期让 Claude 派发 Subagent 去核查细节或调研特定疑问，既能有效节省主会话的 Context Window，又几乎不会带来明显的效率损失。
2. **让 Claude 针对具体问题制定实现方案**。我们建议在指令中使用「think」一词来触发扩展思考模式（Extended Thinking），为 Claude 争取更多推理预算以充分权衡备选方案。系统内部将以下特定短语依次映射为递增的思考预算级别：「think」 < 「think hard」 < 「think harder」 < 「ultrathink」，级别越高，分配给 Claude 的思考预算越充裕。
  1. 如果这一步产出的方案合理，可以让 Claude 把计划整理成文档或 GitHub Issue；这样一旦后续代码实现（第 3 步）跑偏，你随时可以退回到这个锚点重新出发。
3. **让 Claude 按计划编写代码实现方案**。在这个过程中，也可以要求它在每完成一个模块后，显式核查自身实现的合理性。
4. **让 Claude 提交代码并创建 Pull Request**。如果合适，这也是顺手让 Claude 更新 README 或 Changelog、写清本次改动说明的绝佳时机。

第 1 步和第 2 步至关重要——如果跳过它们，Claude 往往会直接闷头开始写代码。虽然有时这正是你想要的，但对于需要前置深度思考的问题，先调研、再规划，再动手编码，能大幅提升最终表现。

### b. 写测试、提交；写代码、迭代、提交

这是 Anthropic 内部最推崇的工作流，特别适用于能用单元测试、集成测试或端到端测试轻松验证的改动。测试驱动开发（TDD）在代理式编程时代威力倍增：

1. **让 Claude 根据预期的输入/输出对编写测试用例**。务必明确说明你正在做 TDD，防止它为尚未实现的功能顺手编造 Mock 实现。
2. **让 Claude 运行测试并确认测试失败**。在此阶段显式要求它先不要写任何业务实现代码，通常非常管用。
3. 当你对测试用例满意后，**让 Claude 先提交测试代码**。
4. **让 Claude 编写能够通过全部测试的实现代码**，同时明令禁止它修改测试本身，并让它持续迭代直至所有测试变绿。通常 Claude 会经历几轮「写代码 → 跑测试 → 改代码 → 再跑测试」的闭环。
  1. 在这一步，让它调用独立的 Subagent 核查当前实现是否存在「针对测试用例过拟合」的投机写法，往往大有裨益。
5. 当你对最终改动满意时，**让 Claude 提交实现代码**。

当 Claude 拥有清晰可验证的迭代靶点——无论是视觉设计稿、测试用例还是其他确定性输出标准——它的发挥最为出色。通过先锁定测试等预期输出，Claude 就能自主修改、校验结果并步步逼近目标，直至完美交付。

### c. 写代码、截图验证、持续迭代

与测试驱动的思路类似，你也可以为 Claude 提供视觉参照物：

1. **赋予 Claude 截取浏览器画面的能力**（例如接入 [Puppeteer MCP Server](https://github.com/modelcontextprotocol/servers/tree/c19925b8f0f2815ad72b08d2368f0007c86eb8e6/src/puppeteer)、[iOS 模拟器 MCP Server](https://github.com/joshuayoes/ios-simulator-mcp)，或者你手动复制粘贴截图给它）。
2. **把视觉设计稿交给 Claude**：可以直接复制粘贴、拖拽图片进入输入框，或直接给出图片文件路径。
3. **让 Claude 用代码实现该设计**，随后自行截图对比并反复打磨，直到渲染效果与设计稿高度吻合。
4. 满意后，**让 Claude 提交代码**。

与人类工程师一样，Claude 的输出在多轮迭代后会显著精进。第一版或许已经不错，但经过 2-3 轮视觉比对与修正后，成品质感往往会上一个台阶。想要最佳效果，就请把「看见自己输出」的眼睛交给 Claude。

![Claude Code 开启 Bypassing Permissions（跳过权限确认）模式的终端界面](../../assets/figures/03-claude-code-best-practices/fig-02-en.png)

> 图注：Claude Code 终端实机截屏，使用 --dangerously-skip-permissions 启动进入无审批模式（YOLO 模式）后，输入框右下角会以醒目橙黄色显示「Bypassing Permissions」，提示当前会话将跳过所有工具权限确认直接执行操作。

### d. 安全的 YOLO 模式

如果不想守在终端前逐条审批权限，你可以使用 `claude --dangerously-skip-permissions` 跳过所有权限确认，让 Claude 无人值守一路执行直至完工。这对批量修复 Lint 报错或生成样板代码等机械性任务非常顺手。

但放任 Claude 执行任意命令潜藏风险，可能导致数据丢失、系统损坏，甚至因提示词注入攻击引发数据泄露。为了将风险降至最低，请务必在**断网容器**中使用 `--dangerously-skip-permissions`。你可以直接参考我们基于 Docker Dev Containers 打造的 [官方参考实现](https://github.com/anthropics/claude-code/tree/main/.devcontainer)。

### e. 代码库问答

初入一个陌生代码库时，可以把 Claude Code 当作学习与探索利器。你可以像结对编程时请教资深同事那样向它提问，Claude 会以代理式搜索自主翻阅代码库，解答诸如以下各类问题：

- 日志系统是怎么运作的？
- 如何新增一个 API 接口？
- `foo.rs` 第 134 行的 `async move { ... }` 起什么作用？
- `CustomerOnboardingFlowImpl` 处理了哪些边界情况？
- 为什么第 333 行调用的是 `foo()` 而不是 `bar()`？
- `baz.py` 第 334 行的逻辑在 Java 中等价写法是什么？

在 Anthropic 内部，这种用法已成为新人熟悉代码库的核心上手流程，不仅显著缩短了融入周期，也大大减轻了老员工答疑的负担。它不需要任何特殊提示技巧——直接开口问，Claude 就会自己钻进代码里找答案。

![Claude Code 自动执行 Git 状态检查与提交任务的终端界面](../../assets/figures/03-claude-code-best-practices/fig-03-en.png)

> 图注：Claude Code 终端实机截屏，用户输入简短指令 commit 后，Claude 自动调用 Bash 工具依次执行 git status、git diff README.md 与 git log -n 3 检查文件改动与历史提交风格（3 次工具调用共耗时 7.4s），随后进入「Mulling...」思考状态准备生成规范的提交信息（支持随时按 esc 中断）。

### f. 用 Claude 操作 Git

Claude 能够高效胜任各类 Git 操作。Anthropic 内部许多工程师 90% 以上的 Git 交互都直接交给了 Claude：

- **检索 Git 历史**：回答诸如「v1.2.3 版本合入了哪些改动？」、「这个模块是谁负责维护的？」或「当初为什么把 API 设计成这样？」等问题。明确提示 Claude 去翻查 Git 提交历史，对这类问题尤为有效。
- **撰写提交信息**：Claude 会自动通览你的代码改动与近期提交记录，结合上下文写出精准贴切的 Commit Message。
- **处理复杂 Git 操作**：如回滚指定文件、解决 Rebase 冲突，以及比对和移植补丁（Patch）等。

### g. 用 Claude 操作 GitHub

Claude Code 同样能包揽大量 GitHub 日常操作：

- **创建 Pull Request**：Claude 听得懂「pr」这种简写，能自动根据 Diff 与上下文生成规范的提交信息与 PR 描述。
- **一步到位响应评审意见**：对于简单的 Code Review 评论，直接让它「修复我 PR 上的评审意见」（也可附加具体要求），改完后自动推回 PR 分支。
- **修复构建失败**或 Linter 警告。
- **批量分类与分拣 Open Issue**：让 Claude 遍历仓库中未关闭的 GitHub Issue 并自动打标归类。

这让你彻底摆脱死记硬背 `gh` 命令行语法的烦恼，同时把繁琐例行公事全部自动化。

### h. 用 Claude 处理 Jupyter Notebook

Anthropic 的研究员和数据科学家经常用 Claude Code 读写 Jupyter Notebook。Claude 能够直接解读单元格输出（包括图表图像），成为快速探索与交互分析数据的得力助手。这套用法没有固定提示词或死板流程，不过我们推荐在 VS Code 中将 Claude Code 与 `.ipynb` 文件并排打开使用。

在把 Notebook 展示给同事前，你还可以让 Claude 帮忙清理结构或美化排版。明确要求它把 Notebook 或其中的数据可视化做得「美观耐看（aesthetically pleasing）」，往往能有效提醒它站在人类阅读体验的角度做优化。

## 4. 优化你的工作流

以下建议适用于所有 Claude Code 工作流：

### a. 给出明确具体的指令

指令越具体，Claude Code 的成功率越高，首次尝试的一次通过率提升尤为明显。一开始就把要求说透，能大幅减少后续反复返工纠偏的成本。

来看几组对比示例：

| 较差指令 | 优秀指令 |
| --- | --- |
| 给 `foo.py` 加上测试 | 为 `foo.py` 编写一条新测试用例，覆盖用户未登录时的边界场景，不要使用 Mock |
| 为什么 `ExecutionFactory` 的 API 设计得这么奇怪？ | 查阅 `ExecutionFactory` 的 Git 历史，总结它的 API 是如何一步步演变成现在这样的 |
| 添加一个日历组件 | 先参考首页现有组件的实现方式，理解项目模式以及代码与接口的拆分方式（可以先看 `HotDogWidget.php`）。然后沿用相同模式实现一个新的日历组件，支持用户选择月份以及前后翻页选择年份。基于仓库已引入的依赖从零手写，不要引入额外第三方库。 |

Claude 能够推断意图，但它并不会读心术。指令越明确，产出就越贴合你的预期。

![在 Claude Code 输入框中粘贴图片并发出图表修改指令的终端界面](../../assets/figures/03-claude-code-best-practices/fig-04-en.png)

> 图注：Claude Code 终端实机截屏，演示直接将图片粘贴进提示词输入框的交互方式——输入框内呈现 [Image pasted] 占位标识，并紧接自然语言指令「update the chart to make the bars green」（更新图表并将柱状图改为绿色）。

### b. 给 Claude 提供图片

Claude 非常擅长理解图片和图表，你可以通过多种方式把视觉信息喂给它：

- **粘贴截图**（进阶技巧：在 macOS 上按 `cmd+ctrl+shift+4` 截图到剪贴板，再用 `ctrl+v` 粘贴。注意这里不是 Mac 常用的 `cmd+v`，且该快捷键在远程会话中不可用）。
- **直接拖拽**图片到提示词输入框中。
- **直接提供图片的文件路径**。

在以设计稿为基准做 UI 开发，或借助可视化图表定位 Bug、分析数据时，这一技巧尤其好用。即便你没有上传视觉素材，在提示词中向 Claude 明确强调视觉美观度的重要性，依然能起到明显作用。

![Claude Code 终端内使用 Tab 键补全引用仓库文件路径的界面](../../assets/figures/03-claude-code-best-practices/fig-05-en.png)

> 图注：Claude Code 终端实机截屏，在提示词输入框键入 docker 后触发文件路径补全列表，实时列出并支持上下选中仓库中的匹配文件（如高亮的 Dockerfile-distros.dockerignore，以及 docs/src/languages/docker.md、script/build-docker 等），帮助精准指定目标文件。

### c. 明确提及希望 Claude 查看或修改的文件

善用 Tab 补全功能，快速精准地引用仓库中任意位置的特定文件或文件夹，帮助 Claude 直奔目标资源，少走弯路。

![向 Claude Code 提供 GitHub Issue URL 并自动抓取内容与检索代码的终端界面](../../assets/figures/03-claude-code-best-practices/fig-06-en.png)

> 图注：Claude Code 终端实机截屏，用户在提示词中直接提供 GitHub Issue 链接（anthropics/claude-code/issues/427）请求构思修复方案后，Claude 自动调用 Fetch 工具抓取 286.3KB 网页内容（200 OK），总结出需实现的功能要点并随即执行 Search(pattern: "**/utils/permissions/**") 定位相关源码。

### d. 给 Claude 提供 URL

可以直接在提示词里贴上特定 URL，让 Claude 自动抓取并阅读网页内容。若不想对同一域名（例如 `docs.foo.com`）反复点击权限确认，可以用 `/permissions` 将该域名加入白名单。

### e. 尽早纠偏，频繁纠偏

虽然自动接受模式（按 `shift+tab` 切换）能让 Claude 全速自主推进，但通常作为一名积极参与的协作者随时把关，最终质量会高得多。开局就把任务讲透固然能拿到最佳起点，但执行途中你也可以随时出手纠偏。

以下四个工具能帮你高效纠偏：

- **动笔写代码前先让 Claude 出方案**。明确告诉它：在你点头确认方案之前，先不要写代码。
- **按 `Escape` 键随时打断** Claude 的任意阶段（思考、工具调用、文件编辑），完整保留现有上下文，以便你即时调整方向或补充要求。
- **连按两次 `Escape` 键回溯历史**，编辑先前的提示词，换一条思路重新探索。你可以反复微调提示词，直到得到满意结果。
- **让 Claude 撤回改动**，常与第 2 招配合使用，干净利落地切换实现方案。

尽管 Claude Code 时常一次就能完美搞定问题，但善用这些纠偏手段，总体上能帮你更快拿到更高质量的方案。

### f. 用 `/clear` 保持上下文聚焦

在漫长的会话中，Claude 的 Context Window 很容易塞满早已无关的对话历史、旧文件内容和命令输出。这会拉低模型表现，有时还会分散它的注意力。在切换不同任务间隙，请养成勤用 `/clear` 命令清空重置上下文的习惯。

### g. 复杂流程善用清单与草稿本

面对步骤繁多、要求穷尽处理的大型任务——例如大规模代码迁移、清理成百上千条 Lint 报错或运行复杂构建脚本——让 Claude 把一个 Markdown 文件（甚至是一个 GitHub Issue！）当作任务清单和工作草稿本，能显著提升完成质量。

以清理大批 Lint 报错为例，你可以这样操作：

1. **让 Claude 运行 Lint 命令**，把所有报错信息（附带文件名与行号）整理写入一份 Markdown 待办清单。
2. **指示 Claude 逐条攻克**，每修好一项并验证通过后就在清单上打勾，然后再推进下一项。

### h. 向 Claude 传入数据

给 Claude 喂数据有多种灵活途径：

- **直接复制粘贴**到提示词中（最常见）。
- **通过管道传给 Claude Code**（例如 `cat foo.txt | claude`），处理日志、CSV 与大块文本数据时格外顺手。
- **让 Claude 自己拉取数据**，通过 Bash 命令、MCP 工具或自定义斜杠命令按需获取。
- **让 Claude 读取本地文件**或抓取指定 URL（同样支持图片）。

实际会话中往往是多种手段混搭：比如先用管道把日志文件喂进去，再让 Claude 调用工具拉取补充上下文来排查日志中的异常。

## 5. 用无头模式（Headless Mode）自动化基础设施

Claude Code 内置了 [无头模式（Headless Mode）](https://docs.anthropic.com/en/docs/agents-and-tools/claude-code/overview#automate-ci-and-infra-workflows)，专为 CI 流水线、Pre-commit Hook、构建脚本及各类自动化场景打造。使用 `-p` 参数传入提示词即可启用无头模式，配合 `--output-format stream-json` 可获得流式 JSON 输出。

需要注意，无头模式不会在会话之间保留状态，每次运行都需要单独触发。

### a. 用 Claude 自动分拣 Issue

无头模式可以驱动由 GitHub 事件触发的自动化流程，例如在仓库收到新 Issue 时自动介入。公开的 [Claude Code 官方仓库](https://github.com/anthropics/claude-code/blob/main/.github/actions/claude-issue-triage-action/action.yml) 就利用 Claude 自动检视每一条新提交的 Issue，并为其打上恰当标签。

### b. 将 Claude 用作智能 Linter

Claude Code 能够提供超越传统静态检查工具能力的 [主观代码审查](https://github.com/anthropics/claude-code-action/blob/main/action.yml)，精准揪出拼写错误、过时注释、容易引起误解的函数或变量命名等语义层面问题。

## 6. 进阶：多 Claude 并行工作流

除了单实例交互外，最具威力的一些高阶用法，在于同时并行运转多个 Claude 实例：

### a. 让一个 Claude 写代码，另一个 Claude 做验证

一个简单却极其有效的策略，是让一个 Claude 写代码，再由另一个拥有干净上下文的 Claude 负责审查或测试。就像团队里多位工程师交叉评审一样，上下文隔离往往能带来意想不到的收益：

1. 用第一个 Claude 编写代码
2. 运行 `/clear` 或在另一个终端窗口启动第二个 Claude
3. 让第二个 Claude 审查第一个 Claude 的改动
4. 再启一个 Claude（或再次 `/clear`），同时阅读代码与评审意见
5. 由这个 Claude 根据反馈意见修改完善代码

测试场景下也能如法炮制：一个 Claude 专心写测试，另一个 Claude 专心写实现代码来跑通测试。你甚至可以给不同 Claude 实例分配各自的工作草稿本，指定谁写哪份、谁读哪份，让多个 Claude 彼此协作沟通。

这种职责分离带来的产出质量，往往明显优于让单个 Claude 一肩挑起所有活。

### b. 维护多个代码库检出副本

与其干等着单个 Claude 跑完每一步，Anthropic 内部许多工程师的做法是：

1. 在不同文件夹中 **创建 3-4 个独立的 Git 检出副本**
2. 在不同的终端标签页中 **分别打开各个文件夹**
3. 在每个目录里 **启动一个 Claude**，分派不同任务
4. 在标签页间 **轮询巡检进度**，按需批准或拒绝权限请求

### c. 使用 Git Worktree

当你需要并行处理多个互不干扰的任务时，Git Worktree 是比多份完整克隆更轻量的优雅方案。Git Worktree 允许你把同一个仓库的不同分支检出到相互独立的目录中——每个 Worktree 拥有独立隔离的工作区文件，同时共享底层同一份 Git 历史与 Reflog。

借助 Git Worktree，你可以在项目的不同模块上同时开启多个 Claude 会话，彼此专注各自任务。比如让一个 Claude 重构认证体系，同时让另一个 Claude 开发完全独立的数据可视化组件。由于任务互不重叠，两个 Claude 都能全速推进，无需互相等待改动，也不会撞出合并冲突：

1. **创建 Worktree**：`git worktree add ../project-feature-a feature-a`
2. **在各个 Worktree 中启动 Claude**：`cd ../project-feature-a && claude`
3. 按需 **继续创建更多 Worktree**（在新的终端标签页中重复步骤 1-2）

几条实用小贴士：

- 保持一致的命名规范
- 每个 Worktree 对应一个独立终端标签页
- 如果在 Mac 上使用 iTerm2，建议 [配置桌面通知](https://docs.anthropic.com/en/docs/agents-and-tools/claude-code/overview#notification-setup)，当 Claude 需要你介入时第一时间提醒
- 为不同 Worktree 打开独立的 IDE 窗口
- 完工后及时清理：`git worktree remove ../project-feature-a`

### d. 将无头模式接入自定义编排脚本

`claude -p`（无头模式）允许你以编程方式将 Claude Code 嵌入更宏大的自动化流水线，同时完整复用其内置工具与系统提示词。无头模式主要有两大经典编排范式：

1. **扇出（Fanning Out）**，适合超大规模代码迁移或批量分析（例如分析数百份日志的情绪倾向，或批量处理数千个 CSV 文件）：

   1. 先让 Claude 写一段脚本生成任务清单——例如扫出需要从框架 A 迁移到框架 B 的 2,000 个文件列表。
   2. 用循环遍历清单，为每项任务以编程方式调用 Claude，并明确指定任务说明与允许使用的工具集。例如：`claude -p “migrate foo.py from React to Vue. When you are done, you MUST return the string OK if you succeeded, or FAIL if the task failed.” --allowedTools Edit Bash(git commit:*)`
   3. 试跑几轮脚本并持续打磨提示词，直到输出稳定符合预期。

2. **管道串联（Pipelining）**，将 Claude 无缝嵌入现有数据处理流水线：

   1. 执行 `claude -p “<your prompt>” --json | your_command`，其中 `your_command` 即流水线的下游处理步骤。
   2. 就这么简单！启用可选的 JSON 输出，能让结构化结果更易于自动化解析。

在这两种场景下，调试 Claude 调用时开启 `--verbose` 参数会非常顺手；而在正式生产环境中，我们通常建议关闭 Verbose 模式以保持输出清爽。

你在使用 Claude Code 时有哪些独门技巧与最佳实践？欢迎 @AnthropicAI，让我们看看你正在打造什么酷东西！
