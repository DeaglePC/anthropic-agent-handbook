# 面向长时应用开发的 Harness 架构演进

> **原文来源**：[Harness design for long-running application development](https://www.anthropic.com/research/harness-design-long-running-apps)  
> **发布日期**：2026-03-24 · **版权所有**：Anthropic, PBC  
> **译注说明**：本文依据 Anthropic 官方公开发表文章全文精译，供中英双语工程研习使用。英文原文的一切版权均归 Anthropic, PBC 所有。

---

过去几个月里，我一直在攻关两个彼此关联的难题：一是如何让 Claude 产出高质量的前端设计，二是如何让它在无需人工干预的情况下构建出完整的应用。这项工作源于我们早期在[前端设计 Skill](https://github.com/anthropics/claude-code/blob/main/plugins/frontend-design/skills/frontend-design/SKILL.md)和[长时运行编码 Agent Harness](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents) 上的积累——当时我和同事们通过提示词工程与 Harness 设计，让 Claude 的表现远超基线，但两条路线最终都撞上了天花板。

为了突破瓶颈，我开始探索能够横跨两个截然不同领域的新型 AI 工程方法：一个领域由主观审美决定，另一个领域则取决于可验证的正确性与可用性。受[生成对抗网络](https://en.wikipedia.org/wiki/Generative_adversarial_network)（GAN）启发，我设计了一套包含 **Generator（生成器）** 与 **Evaluator（评估器）** 的多 Agent 结构。要打造一个既能稳定打分、又具备审美眼光的 Evaluator，首先必须建立一套评分标准，将「这个设计好不好看？」这类主观判断转化为具体、可量化的评判维度。

随后，我将这套方法论应用到长时自主编程中，并沿用了早期 Harness 工作的两条核心经验：将构建过程拆解为易于驾驭的阶段性任务，以及用结构化产物在会话之间传递上下文。最终成形的是一套由 **Planner（规划器）**、**Generator（生成器）** 和 **Evaluator（评估器）** 组成的三 Agent 架构，能够在持续数小时的自主编码会话中，构建出功能丰富的全栈应用。

## 为何朴素实现难以走远

我们此前已经证明，Harness 设计对长时 Agentic 编程的成败有着举足轻重的影响。在早先的一项[实验](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents)中，我们用一个初始化 Agent 将产品规格拆解成任务清单，再由编码 Agent 每次实现一个功能，并通过交接产物把上下文带入下一轮会话。更广泛的开发者社区也殊途同归地得出了类似洞察，例如「[Ralph Wiggum](https://ghuntley.com/ralph/)」等方法就是利用 Hook 或脚本让 Agent 保持在持续迭代循环中。

但某些顽疾依然挥之不去。面对更复杂的任务时，Agent 随着时间推移仍然容易脱轨。在拆解这一现象的过程中，我们观察到 Agent 执行这类任务时存在两种常见的失败模式。

首先是随着 Context Window 不断填满，模型在冗长任务中往往会丧失连贯性（参见我们关于[上下文工程](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents)的文章）。部分模型还会表现出「上下文焦虑（context anxiety）」——当它们觉得自己即将触及上下文上限时，就开始草草收尾。解决这两个问题的办法是**上下文重置（Context reset）**：彻底清空 Context Window 并启动一个全新的 Agent，同时辅以一份结构化交接产物，把前一个 Agent 的当前状态与下一步计划完整传递过去。

这与上下文压缩（Compaction）有所不同：压缩是在原地对早期对话进行摘要，让同一个 Agent 带着缩短后的历史继续运行。压缩固然保留了连续性，但并未给 Agent 一张干净的白纸，因此上下文焦虑仍可能持续作祟。上下文重置则提供了全新起点，代价是交接产物必须携带足够完备的状态信息，好让下一个 Agent 顺畅接棒。在我们早期测试中，Claude Sonnet 4.5 表现出的上下文焦虑非常强烈，单靠压缩不足以支撑出色的长时任务表现，因此上下文重置一度成为 Harness 设计中不可或缺的一环。这固然解决了核心问题，但也为每次 Harness 运行增加了编排复杂度、Token 开销以及延迟。

第二个问题则是我们此前未曾正面处理过的：**自我评估（Self-evaluation）**。当被要求评价自己刚产出的作品时，Agent 往往会自信满满地大加赞赏——哪怕在人类观察者看来，这份成果明显平庸粗糙。在设计这类主观任务中，这一问题尤为突出，因为不存在类似自动化软件测试那样的非黑即白校验标准。一个页面布局究竟是精致考究还是流于平庸，本质上是审美判断，而 Agent 在给自己打分时几乎总是偏向宽容。

然而，即便在存在客观可验证结果的任务中，Agent 在推进工作时也时常出现判断失误，进而拖累整体表现。将「干活的 Agent」与「评判的 Agent」拆分开来，被证明是扭转这一局面的强力杠杆。拆分本身并不会立刻消除宽容倾向——毕竟 Evaluator 同样是一个 LLM，天生容易对 LLM 生成的产物手下留情。但实践表明，把一个独立的 Evaluator 调教得严苛挑剔，远比让 Generator 自我批判容易得多；而一旦有了这种外部反馈，Generator 便拥有了明确的迭代靶点。

## 前端设计：让主观审美变得可评分

我首先从前端设计切入实验，因为自我评估失灵的问题在这里最为直观。如果不加干预，Claude 通常会滑向四平八稳、一眼望穿的常规布局——技术上能用，视觉上却平淡无奇。

两项核心洞察塑造了我为前端设计打造的 Harness。第一，尽管美学无法被完全简化成一个分数，且每个人的品味天然存在差异，但我们可以借助编码了设计原则与审美偏好的评分准则来大幅提升产出。「这个设计美不美？」很难得到稳定一致的回答，但「它是否遵循了我们对好设计的原则？」却能给 Claude 提供具体可依的打分标尺。第二，将前端生成与前端评分拆分开来，就能构建一条反馈闭环，持续推动 Generator 产出更高水准的作品。

基于这一思路，我编写了四条评分准则，并同时写入 Generator 和 Evaluator 两个 Agent 的提示词中：

- **设计质感（Design quality）**：整体设计是否呈现出浑然一体的协调感，而非零散部件的拼凑？优秀的作品意味着配色、排版、布局、图像与各类细节融为一体，营造出鲜明的氛围与独特气质。
- **原创性（Originality）**：是否能看出量身定制的设计决策，还是照搬模板布局、组件库默认样式与千篇一律的 AI 生成套路？人类设计师应当能从中辨认出刻意为之的创意取舍。未经修改的现成组件，或白色卡片配紫色渐变这类一眼看穿的 AI 特征，在这一项上都算不及格。
- **工艺水准（Craft）**：技术执行层面的基本功——字体层级、间距一致性、色彩和谐度、对比度比例。这是一项合格线检查而非创意检查。大多数靠谱的实现默认就能过关，失分意味着基础功底出了纰漏。
- **功能可用性（Functionality）**：剥离美学之外的易用性。用户能否直观理解界面用途、迅速找到核心操作，并在无需猜测的情况下顺利完成任务？

在这四项中，我刻意将「设计质感」和「原创性」的权重置于「工艺水准」和「功能可用性」之上。Claude 默认就能在工艺与功能上拿到不错的分数，因为所需的技术功底对模型来说几乎是信手拈来；但在设计感与原创性上，Claude 产出的结果充其量也就是乏善可陈。评分准则明确惩罚高度套路化的「AI 廉价模板感（AI slop）」，并通过提高设计质感与原创性的权重，促使模型在美学上敢于冒险突破。

我用附带详尽分项解析的少样本示例（Few-shot examples）校准了 Evaluator。这不仅让 Evaluator 的评判标准与我的个人品味对齐，也有效减少了多轮迭代中的评分漂移。

我将这套循环构建在 [Claude Agent SDK](https://platform.claude.com/docs/en/agent-sdk/overview) 之上，使得编排逻辑非常清爽。Generator Agent 先依据用户提示词创建出一套 HTML/CSS/JS 前端页面；我为 Evaluator 接入了 Playwright MCP，让它能够直接与运行中的实时页面交互，然后再逐项打分并撰写详尽的批评意见。在实际运行中，Evaluator 会自行浏览页面、截取屏幕快照并仔细审视每一处实现，随后输出评估报告。这些反馈会回流给 Generator，作为下一轮迭代的输入。每次生成任务我运行 5 到 15 轮迭代，Generator 在回应 Evaluator 批评的过程中，通常每一轮都会朝着更具辨识度的方向推进。由于 Evaluator 是在真实操作页面而非只看一张静态截图，每轮循环都要耗费实打实的挂钟时间，完整跑完一次甚至长达四个小时。我还指示 Generator 在每轮评估后做出战略抉择：如果分数稳步走高，就沿着当前方向精雕细琢；如果当前路子行不通，就果断推倒重来、转向截然不同的美学风格。

从多次运行结果来看，Evaluator 的评分随着迭代轮次稳步提升，随后趋于平台期，不过依然留有进一步上升的空间。有些生成任务是一步一个脚印地增量打磨，另一些则在轮次之间出现了极具戏剧性的审美转向。

评分准则的措辞本身，也以我未曾完全预料的方式塑造了 Generator 的输出。诸如「最顶尖的设计应当达到博物馆级水准」这样的表述，会将最终成品拉向某种特定的视觉收敛，这说明与评分标准配套的提示词语言，正在直接左右作品的整体气质。

虽然分数总体上随迭代提升，但变化曲线并非总是严格线性。靠后的版本整体上往往更出色，但我也时常遇到更偏爱中间某一轮而非最后一轮的情况。随着轮次推进，实现复杂度也会水涨船高，Generator 为了回应 Evaluator 的挑剔，常常会尝试更具野心的方案。甚至在第一轮产出中，结果就已经明显优于没有任何提示词约束的基线，这说明评分标准及其措辞本身，在 Evaluator 尚未介入反馈之前，就已经把模型拉离了平庸的默认套路。

在一个令人印象深刻的案例里，我让模型为一座荷兰艺术博物馆制作官网。到第九轮迭代时，它已经交出了一份干净利落的深色主题虚构博物馆首页——视觉精致，但大体仍在我的意料之中。结果到了第十轮循环，它干脆把之前的方案全盘推翻，将整个网站重构为一种空间沉浸体验：用 CSS 透视渲染出带棋盘格地板的 3D 展厅，画作自由错落地悬挂在墙面上，观者不再靠滚动条或普通按钮切页，而是通过展厅之间的门廊穿行浏览。这种创意跃迁，是我在单轮生成中从未见过的。

## 扩展到全栈应用开发

手握这些实验结论，我将这一源自 GAN 的模式推广到了全栈应用开发领域。Generator—Evaluator 循环天然契合软件开发生命周期——代码评审（Code Review）与质量保证（QA）在结构上扮演的正是设计 Evaluator 的角色。

### 整体架构

在我们早期的[长时运行 Harness](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents) 中，我们依靠初始化 Agent、一次只做一个功能的编码 Agent，以及会话间的上下文重置，解决了跨会话连贯编码的问题。上下文重置当时是一把关键钥匙：那套 Harness 运行在 Sonnet 4.5 上，而该模型存在前文提到的「上下文焦虑」。打造一套能平稳跨越上下文重置的 Harness，曾是让模型不跑偏的命门。而 Opus 4.5 靠自身能力基本消除了这种行为，因此我在新 Harness 中彻底移除了上下文重置。整个构建过程都在单个连续会话中完成，上下文增长全权交给 [Claude Agent SDK](https://platform.claude.com/docs/en/agent-sdk/overview) 的自动压缩机制来处理。

在这项工作中，我基于初版 Harness 的地基搭建了一套三 Agent 系统，每个 Agent 都精准对应我在先前运行中观察到的某处短板。系统包含以下三个 Agent 角色：

**Planner（规划器）**：我们此前的长时运行 Harness 要求用户一开始就提供详尽的产品规格说明书。我希望把这一步自动化，于是设计了一个 Planner Agent，能够将区区 1 到 4 句话的简短提示词，扩写成一份完整的产品规格文档。我在提示词中鼓励它在功能范围上大胆构想，同时聚焦于产品语境与高层技术设计，而非过早陷入细枝末节的技术实现。这么做是出于一种顾虑：如果 Planner 一开始就把颗粒度极细的技术细节全定死了，一旦某处判断失误，规格里的错误就会像多米诺骨牌一样传导到下游实现中。更明智的做法是先框定要交付的产品形态，把具体实现路径留给执行阶段的 Agent 在实践中摸索。我同时还要求 Planner 主动寻找机会，把 AI 能力自然地编织进产品规格里（示例见文末附录）。

**Generator（生成器）**：早期 Harness「一次只做一个功能」的节奏在范围控制上行之有效。我在这里沿用了类似模式，指示 Generator 以 **Sprint** 为单位推进，每次从规格书中挑出一个功能模块落地。每个 Sprint 基于 React、Vite、FastAPI 与 SQLite（后期切换为 PostgreSQL）技术栈构建应用，同时要求 Generator 在每个 Sprint 结束、移交 QA 之前先做一轮自检，并全程配备 Git 用于版本控制。

**Evaluator（评估器）**：早期 Harness 生成的应用常常乍一看光鲜亮丽，真上手一用却 Bug 频出。为了把这些隐患揪出来，Evaluator 通过 Playwright MCP 像真实用户一样点测运行中的应用，全面检验 UI 交互、API 端点以及数据库状态。随后，它会结合发现的 Bug 以及一套脱胎于前端实验的评分准则（此处调整为涵盖产品深度、功能完整性、视觉设计与代码质量）对每个 Sprint 进行评分。每条准则都设有硬性及格线，只要有任何一项跌破阈值，该 Sprint 即判定失败，Generator 会收到详尽的问题反馈并着手返工。

在每个 Sprint 动工之前，Generator 和 Evaluator 会先协商拟定一份 **Sprint 合约（Sprint contract）**：在写下第一行代码前，先就这一阶段工作「怎样才算完成」达成共识。之所以引入这一环节，是因为产品规格书刻意保持在高层次，我需要一座桥梁把用户故事衔接成可测试的具体实现。Generator 先提出本轮打算构建的内容以及验证成功的方式，Evaluator 则审阅这份提案，确认 Generator 走在正确的轨道上；双方反复拉锯，直到达成一致。

Agent 之间的通信全部通过文件完成：一方写好文件，另一方读取后在原文件中回复或另起新文件回应，供前一方读取。随后 Generator 严格按照商定好的合约进行开发，完成后移交 QA。这样既保证了实现始终忠于产品规格，又避免了过早把技术细节写死。

### 运行 Harness

在第一版 Harness 中，我选用了 Claude Opus 4.5，将同样的用户提示词分别交给完整 Harness 和单 Agent 系统（Solo）跑对比实验。选择 Opus 4.5 是因为在我启动这批实验时，它是我们最强的编程模型。

我输入了下面这条提示词，要求生成一个复古电子游戏制作工具：

「创建一个 2D 复古游戏制作工具，需包含关卡编辑器、精灵（Sprite）编辑器、实体行为系统以及可实际游玩的测试模式。」

下表列出了两种 Harness 形态的运行时长与总成本对比。

| **Harness** | **耗时** | **成本** |
| --- | --- | --- |
| Solo（单 Agent） | 20 分钟 | $9 |
| 完整 Harness | 6 小时 | $200 |

完整 Harness 的开销高出了 20 倍有余，但交付质量的差距一眼便知。

我原本期待的是这样一个界面：我可以亲手搭建关卡及其组成元素（精灵、实体、瓦片布局），然后点击运行就能立刻上手试玩。我先打开了 Solo 模式的产物，初看之下，应用的初始界面似乎还挺符合预期。

然而一旦开始逐项点击体验，问题便接踵而至。页面布局严重浪费空间，固定高度的面板让大半个视口都空荡荡的；工作流僵硬晦涩——我想往关卡里摆放内容时，系统提示我得先创建精灵和实体，界面上却毫无引导说明先后顺序。更致命的是，游戏本体压根跑不起来：实体确实显示在屏幕上了，但对任何按键输入毫无反应。翻看源码才发现，实体定义与游戏运行时之间的连接完全是断的，而界面上却没有任何报错提示。

![单 Agent（Solo）模式构建的 2D 复古游戏制作工具 RETRO GAME MAKER 初始界面](../../assets/figures/14-harness-design-long-running-apps/fig-01-en.png)

> 图注：打开单 Agent（Solo）模式所构建应用时的初始界面。

![单 Agent（Solo）模式应用的精灵（Sprite）编辑器界面与大面积空白浪费](../../assets/figures/14-harness-design-long-running-apps/fig-02-en.png)

> 图注：单 Agent（Solo）模式的精灵编辑器（SPRITES）实机截屏。界面包含基础的 16× 像素画布、左侧精灵列表（Sprite A/B）、底部单帧条（Frame 1/1）及右侧 16 色调色板；但受限于固定高度面板设计，下方近三分之一的视口被大片无意义黑底空白浪费，整体工具与取色体验也较为简陋。

![单 Agent（Solo）模式应用中无法响应操作的损坏游玩测试模式界面](../../assets/figures/14-harness-design-long-running-apps/fig-03-en.png)

> 图注：单 Agent（Solo）模式的游玩测试界面（PLAY，level 1）实机截屏。顶部虽展示 PAUSE、RESET、SCORE 与三颗红心生命值，但中央黑色游戏区仅在空荡画面中渲染出 2 个青色与 4 个红色方块实体——实体定义与游戏运行时的事件绑定实际处于断开状态，按键完全无响应且界面没有任何报错提示。

评完 Solo 版本后，我将目光转向完整 Harness 的产出。这次运行同样始于那一句话提示词，但 Planner 将其扩展成了一份包含 16 项功能、横跨 10 个 Sprint 的完整规格书，野心远超 Solo 版本的尝试。除了核心编辑器和游玩模式外，规格书还规划了精灵动画系统、行为模板库、音效与背景音乐、AI 辅助精灵生成器和关卡设计师，以及支持生成分享链接的游戏导出功能。我还让 Planner 读取了我们的[前端设计 Skill](https://github.com/anthropics/claude-code/blob/main/plugins/frontend-design/skills/frontend-design/SKILL.md)，它在规划阶段就据此为应用建立了一套完整的视觉设计语言。在每个 Sprint 里，Generator 和 Evaluator 都会提前敲定合约，明确本轮的具体实现细节以及用于验收的可测试行为。

一打开应用，其精致度与流畅感便立刻甩开了 Solo 版本。画布充分利用了整个视口，各面板比例恰当，界面拥有高度统一的视觉风格，与规格书中的设计方向严丝合缝。当然，Solo 版里的一些别扭之处依然留有影子——工作流还是没把「先做精灵和实体、再填关卡」的顺序讲明白，我得自己东点西戳才摸清门道。这更像是基础模型本身在产品直觉上的短板，而非这套 Harness 专门要解决的问题，不过也指明了一个后续可以通过针对性迭代来进一步提质的方向。

深入使用各个编辑器后，新方案相较 Solo 版的优势愈发凸显。精灵编辑器功能更丰富完备，工具栏面板整洁清晰，取色器更好用，缩放控制也顺手得多。

由于我要求 Planner 把 AI 能力融入规格书，应用还内置了 Claude 集成，允许我直接用自然语言提示词生成游戏的各个部件，极大加快了创作效率。

![完整 Harness 构建的 RETROFORGE 应用新建项目配置弹窗界面](../../assets/figures/14-harness-design-long-running-apps/fig-04-en.png)

> 图注：完整 Harness 所构建应用的初始界面——创建新游戏。

![完整 Harness 应用 RETROFORGE 的全视口精灵编辑器与 AI 生成工具栏](../../assets/figures/14-harness-design-long-running-apps/fig-05-en.png)

> 图注：完整 Harness 应用「RETROFORGE」的精灵编辑器实机截屏（对比 Solo 版图 2）。工作区充分利用整个视口且面板比例协调：左侧双列导航与绘图工具栏井然有序，底部配备完整 54 色 8-Bit 调色板与左右键双色槽，右侧提供 1x/2x/4x 多倍率实时预览，顶部还内置了调用 Claude 的「AI Generate」精灵生成入口。

![完整 Harness 应用 RETROFORGE 内置的 Claude AI 关卡助手生成弹窗](../../assets/figures/14-harness-design-long-running-apps/fig-06-en.png)

> 图注：完整 Harness 应用「RETROFORGE」的内置「AI LEVEL ASSISTANT」（AI 关卡助手）实机截屏。用户可直接输入自然语言提示词「create a castle with sprites guarding it」，选择整关（Full Level）或局部区域（Section）生成布局，即时预览包含 9 个实体站位的缩略方案，并支持一键重新生成（Try Another）或采纳应用（Accept & Apply）至后台五层关卡画布。

![AI 关卡助手生成的城堡地图应用到 RETROFORGE 多层关卡编辑器后的界面](../../assets/figures/14-harness-design-long-running-apps/fig-07-en.png)

> 图注：AI 生成的城堡关卡应用至「RETROFORGE」20×15 关卡编辑器后的实机截屏。画布完整呈现蓝色砖块城堡结构与多处红色「?」实体出生点占位标记，右侧配备五层图层管理（Background、Playfield、Collision、Foreground、Entity）及右下角实时联动缩略小地图（Minimap）；尚未预先创建瓦片与精灵时的「?」占位符也印证了文中所提的工作流引导改进空间。

![完整 Harness 应用 RETROFORGE 可实际操控的游玩测试模式与实时调试信息界面](../../assets/figures/14-harness-design-long-running-apps/fig-08-en.png)

> 图注：完整 Harness 应用「RETROFORGE」实机游玩测试模式截屏（对比 Solo 版图 3）。核心玩法链路已跑通，玩家可实时操控青色方块角色移动并查看左上角调试 HUD（位置 Pos、速度 Vel、状态 State、着地 Ground）及底部快捷键栏（暂停、重开、调试、变速）；画面同时真实保留了文中指出的待打磨细节——角色与地面存在轻微碰撞重叠，且 AI 生成的城堡高墙超出了跳跃高度。

最大的分水岭出现在游玩测试模式中。这一次我真的可以操控角色移动并畅玩关卡。物理碰撞确实还略显粗糙——角色跳上平台后与平台发生了一点重叠，手感上不太自然——但最核心的玩法链路是通的，这是 Solo 版根本没能做到的。玩了一会儿之后，我也碰上了 AI 设计关卡的局限：前面出现了一堵高得跳不过去的墙，把我彻底卡死了。这说明还有一些常识性的细节与边界情况，后续可以通过 Harness 进一步打磨优化。

翻阅运行日志可以清楚地看到，正是 Evaluator 牢牢守住了实现与规格的一致性。每个 Sprint，它都会逐条对照 Sprint 合约里的测试准则，借助 Playwright 实操运行中的应用，只要发现任何偏离预期的地方就提单报错。这些合约非常细粒度——单是第 3 个 Sprint 就针对关卡编辑器列出了 27 条验收标准——而 Evaluator 给出的问题定位精准到无需额外排查就能直接动手修复。下表展示了 Evaluator 捕获到的几个典型问题：

| **合约验收准则** | **Evaluator 实测发现** |
| --- | --- |
| 矩形填充工具支持按住拖拽，将选中瓦片填满矩形区域 | **不通过（FAIL）** — 该工具仅在拖拽起点和终点放置了瓦片，并未填充整个区域。代码中已存在 `fillRectangle` 函数，但在 `mouseUp` 事件上未被正确触发。 |
| 用户可以选中并删除已放置的实体出生点 | **不通过（FAIL）** — `LevelEditor.tsx:892` 处的删除键处理逻辑同时要求 `selection` 和 `selectedEntityId` 均有值，但点击实体时仅设置了 `selectedEntityId`。判断条件应改为 `selection \|\| (selectedEntityId && activeLayer === 'entity')`。 |
| 用户可通过 API 重新排序动画帧 | **不通过（FAIL）** — `PUT /frames/reorder` 路由定义在 `/{frame_id}` 路由之后。FastAPI 将 `reorder` 误匹配为整数类型的 `frame_id`，返回 422 报错："unable to parse string as an integer." |

把 Evaluator 调教到这个水准绝非一蹴而就。开箱即用时，Claude 其实是个很糟糕的 QA Agent。在早期跑测中，我眼睁睁看着它明明查出了货真价实的 Bug，转头却开始自我说服「这不算什么大问题」，然后大笔一挥放行通过。它还习惯浮于表面地走马观花，不愿深挖边界场景，导致许多隐蔽 Bug 成了漏网之鱼。我的调优闭环非常朴素：通读 Evaluator 日志，找出它判断标准与我背离的案例，然后改写 QA 提示词逐一纠偏。经过好几轮这样的打磨，Evaluator 的评判尺度才终于达到我认可的合理水平。即便如此，最终产物依然暴露出模型 QA 能力的边界：局部微小的布局瑕疵、个别不够直觉的交互，以及藏在更深层嵌套功能里没被 Evaluator 充分触达的隐蔽 Bug。显然，进一步调优还能压榨出更多验证红利。但相比连核心玩法都跑不起来的 Solo 版本，这套架构带来的跃升已经毋庸置疑。

### 迭代精简 Harness

首轮 Harness 的实测结果令人振奋，但它也确实显得笨重、耗时且昂贵。顺理成章的下一步，就是在不牺牲产出品质量的前提下，想办法给 Harness 瘦身。这既出于工程常识，也契合一条更普适的原则：**Harness 中的每一个组件，都隐含着一条关于「模型自身做不到什么」的假设**；而这些假设都值得反复压测——一来它们最初就未必成立，二来随着底层模型进步，它们很快就会过时。我们在博客文章[《构建高效 Agent》](https://www.anthropic.com/research/building-effective-agents)中将这一底层理念总结为「寻找尽可能简单的方案，仅在确有必要时才增加复杂度」，对任何维护 Agent Harness 的工程师而言，这都是反复印证的规律。

在我第一次尝试精简时，我大刀阔斧地砍掉了大量结构，并塞进了一些颇具创意的新点子，结果没能复现原版的表现，而且由于改动太猛，反而看不清究竟哪些组件才是真正承重的关键、又是以何种方式发挥作用的。吸取这次教训后，我转向更严谨的渐进式消融实验：每次只移除一个组件，然后仔细观察它对最终结果的实际影响。

就在我推进这些迭代周期的同时，我们发布了 Opus 4.6，这为削减 Harness 复杂度带来了更强动力。我们完全有理由期待 4.6 比 4.5 需要更少的外部脚手架。正如我们在[发布博客](https://www.anthropic.com/news/claude-opus-4-6)中所写：「Opus 4.6 规划更周密，能够更持久地维持 Agentic 任务，在大型代码库中运行更可靠，并具备更强的代码审查与调试能力以自行发现错误。」它在长上下文检索方面也实现了大幅跃升。而这些，恰恰都是旧版 Harness 费尽心思去补齐的能力短板。

### 移除 Sprint 结构

我首先彻底移除了 Sprint 结构。此前引入 Sprint，是为了帮模型把庞大任务切分成易于保持连贯性的小块；但鉴于 Opus 4.6 的能力跃迁，完全有理由相信模型原生就能扛起全局，不再需要这种强制切分。

我保留了 Planner 和 Evaluator，因为两者依然带来了肉眼可见的价值。如果拿掉 Planner，Generator 就会在功能范围上严重缩水：直接给它原始提示词，它会不经规划就埋头写代码，最终交出的应用功能远不如有 Planner 扩写规格时丰富。

移除 Sprint 结构后，我将 Evaluator 从「每个 Sprint 评审一次」改为「在整轮构建末尾统一做一次验收」。由于模型本身变得强悍得多，Evaluator 在不同任务中的承重角色也发生了微妙变化——它到底值不值得投入，取决于任务落在「模型单打独斗就能稳拿」的边界之内还是之外。在 4.5 时代，这条边界离得很近：我们的应用构建任务就悬在 Generator 单干的极限边缘，Evaluator 在整个构建过程中抓出了大量关键问题。到了 4.6，模型原生实力大涨，这条能力边界大幅向外扩张。过去必须靠 Evaluator 兜底才能写顺的功能，如今 Generator 自己就能轻松搞定；对于落在这个舒适区内的任务，Evaluator 就成了多余开销。但在那些依然处于 Generator 能力前沿的棘手部分，Evaluator 依旧能带来实打实的品质拉升。

由此得出的实践启示是：要不要上 Evaluator 并不是一个非黑即白的固定开关。只要任务超出了当前模型单干能稳定交付的边界，Evaluator 的成本就花得物有所值。

在进行结构瘦身的同时，我还补充了专门的提示词来改进 Harness 在应用中嵌入 AI 功能的方式——具体来说，是教会 Generator 为应用构建一个真正能通过工具操控应用自身功能的 Agent。这部分花了不少功夫迭代，因为相关实践知识足够新，在 Claude 训练数据中的覆盖相对薄弱。但经过充分调优后，Generator 终于能够把内置 Agent 搭建得像模像样。

### 新版 Harness 的实测结果

为了检验新版 Harness 的实战表现，我使用了下面这条提示词，要求构建一款数字音频工作站（DAW）——也就是用于编曲、录音与混音的音乐制作软件：

「使用 Web Audio API 在浏览器中构建一款功能完整的数字音频工作站（DAW）。」

这次运行依然耗时且成本不菲，历时近 4 小时，Token 费用约为 124 美元。

绝大部分时间都花在了构建器（Generator）上——在去掉 Opus 4.5 曾经依赖的 Sprint 拆解之后，它一口气连贯运行了超过两个小时没有跑偏。

| **Agent 与阶段** | **耗时** | **成本** |
| --- | --- | --- |
| Planner | 4.7 分钟 | $0.46 |
| Build（第 1 轮） | 2 小时 7 分钟 | $71.08 |
| QA（第 1 轮） | 8.8 分钟 | $3.24 |
| Build（第 2 轮） | 1 小时 2 分钟 | $36.89 |
| QA（第 2 轮） | 6.8 分钟 | $3.09 |
| Build（第 3 轮） | 10.9 分钟 | $5.88 |
| QA（第 3 轮） | 9.6 分钟 | $4.06 |
| **V2 Harness 合计** | **3 小时 50 分钟** | **$124.70** |

与上一版 Harness 一样，Planner 将一句话提示词扩写成了一份详尽规格。从日志里可以看到，Generator 模型在规划应用与内置 Agent 架构、打通 Agent 工具链路以及移交 QA 前的自测方面都表现得相当扎实。

话虽如此，QA Agent 依然抓出了实实在在的缺口。在第一轮反馈中，它指出：

「这是一款功底扎实的应用，设计还原度极高、AI Agent 表现稳健、后端实现良好。主要的失分点在于功能完整性——尽管应用外观令人惊艳且 AI 集成工作正常，但若干核心 DAW 功能目前仍停留在纯展示层面，缺乏交互深度：音频片段无法在时间轴上拖拽移动，缺少乐器控制面板（如合成器旋钮、鼓垫），也没有可视化效果器编辑界面（如 EQ 曲线、压缩器电平表）。这些并非边缘细节，而是决定一款 DAW 是否可用的核心交互，并且规格书中对此有明确要求。」

在第二轮反馈中，它再次揪出了几处功能缺口：

遗留缺口：
> - 音频录制仍只是空壳占位（按钮可切换状态，但并未实际采集麦克风输入）
> - 尚未实现通过拖拽边缘缩放片段时长以及片段切分功能
> - 效果器可视化仅用数值滑块代替，缺少图形化呈现（没有 EQ 曲线）

可见，放任 Generator 自行发挥时，它依然容易遗漏细节或用空壳敷衍复杂功能；QA Agent 在捕捉这些「最后一公里」缺陷、推动 Generator 补齐短板方面仍然价值显著。

基于这条提示词，我期待的是一个能让我创作旋律、和声与鼓点节奏、将它们编排成完整曲目，并在过程中随时向内置 Agent 求助的软件。下方视频展示了最终效果。

这款应用距离专业级音乐制作软件还有很长的路要走，内置 Agent 的编曲造诣显然也大有提升空间。此外，Claude 实际上「听不见」声音，这也使得 QA 反馈闭环在音乐听感审美方面受限于视觉检查而难以完全发挥威力。

但最终交付的应用已经囊括了一款可用音乐制作软件的所有核心部件：在浏览器中流畅运行的编曲时间轴视图、混音台以及走带控制面板。更令人惊喜的是，我完全仅靠自然语言提示词就拼出了一小段音乐片段：Agent 自行设定了速度与调性，谱写出一段旋律、编排了鼓轨、调节了混音电平并加上了混响效果。编曲所需的核心原语一应俱全，而且 Agent 能够自主驾驭这些工具，端到端地完成一段简易音乐制作。你大可以说它离「音准完美」还有距离——但它已经在路上了。

## 接下来会走向何方

随着底层模型不断进化，我们大致可以预期它们将能够持续工作更长时间，并驾驭愈发复杂的任务。在某些场景下，这意味着包裹在模型外围的脚手架会随时间推移变得不再那么重要，开发者只需等待下一代模型发布，某些棘手问题便会迎刃而解。但从另一面来看，模型越强大，我们就越有空间去设计新的 Harness，去挑战远远超出模型单干基线的复杂高难任务。

带着这一视角，这项研究中有几条经验值得铭记。针对你正在使用的模型持续做实验、在真实难题上细读它的执行轨迹，并据此调优以贴合目标效果，永远是行之有效的工程实践。面对高度复杂的任务时，拆解问题并为不同侧面配置专职 Agent，往往能释放出可观的额外性能空间。而每当新一代模型问世，重新审视现有的 Harness 通常都是明智之举——果断拆掉那些不再承重的旧脚手架，同时添置新组件，去解锁过去根本无从想象的更高能力。

经过这番探索，我愈发确信：**随着模型不断变强，值得探索的 Harness 设计空间并不会萎缩；它只是在不断向前迁移**——而 AI 工程师最迷人的工作，正是不断去发现下一个精妙的新组合。

## 附录

由 Planner Agent 生成的规划示例：

```
RetroForge - 2D Retro Game Maker

Overview
RetroForge is a web-based creative studio for designing and building 2D retro-style video games. It combines the nostalgic charm of classic 8-bit and 16-bit game aesthetics with modern, intuitive editing tools—enabling anyone from hobbyist creators to indie developers to bring their game ideas to life without writing traditional code.

The platform provides four integrated creative modules: a tile-based Level Editor for designing game worlds, a pixel-art Sprite Editor for crafting visual assets, a visual Entity Behavior system for defining game logic, and an instant Playable Test Mode for real-time gameplay testing. By weaving AI assistance throughout (powered by Claude), RetroForge accelerates the creative process—helping users generate sprites, design levels, and configure behaviors through natural language interaction.

RetroForge targets creators who love retro gaming aesthetics but want modern conveniences. Whether recreating the platformers, RPGs, or action games of their childhood, or inventing entirely new experiences within retro constraints, users can prototype rapidly, iterate visually, and share their creations with others.

Features
1. Project Dashboard & Management
The Project Dashboard is the home base for all creative work in RetroForge. Users need a clear, organized way to manage their game projects—creating new ones, returning to works-in-progress, and understanding what each project contains at a glance.

User Stories: As a user, I want to:

- Create a new game project with a name and description, so that I can begin designing my game
- See all my existing projects displayed as visual cards showing the project name, last modified date, and a thumbnail preview, so that I can quickly find and continue my work
- Open any project to enter the full game editor workspace, so that I can work on my game
- Delete projects I no longer need, with a confirmation dialog to prevent accidents, so that I can keep my workspace organized
- Duplicate an existing project as a starting point for a new game, so that I can reuse my previous work

Project Data Model: Each project contains:

Project metadata (name, description, created/modified timestamps)
Canvas settings (resolution: e.g., 256x224, 320x240, or 160x144)
Tile size configuration (8x8, 16x16, or 32x32 pixels)
Color palette selection
All associated sprites, tilesets, levels, and entity definitions

...
```
