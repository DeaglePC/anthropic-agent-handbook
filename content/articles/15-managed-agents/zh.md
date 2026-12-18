# 扩展 Managed Agents：用稳定接口解耦「大脑」与「手」

> **原文来源**：[Scaling Managed Agents: Decoupling the brain from the hands](https://www.anthropic.com/research/managed-agents)  
> **发布日期**：2026-04-08 · **版权所有**：Anthropic, PBC  
> **译注说明**：本文依据 Anthropic 官方公开发表文章全文精译，供中英双语工程研习使用。英文原文的一切版权均归 Anthropic, PBC 所有。

---

想要快速上手 Claude Managed Agents，请参阅我们的[官方文档](https://platform.claude.com/docs/en/managed-agents/overview)。

在 Anthropic 工程博客上，一个贯穿始终的主题是如何[构建高效 Agent](https://www.anthropic.com/engineering/building-effective-agents)，以及如何为[长时运行任务](https://www.anthropic.com/engineering/harness-design-long-running-apps)[设计 Harness](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents)。这些实践背后有一条共同主线：Harness 本质上编码了关于「Claude 独自做不到什么」的假设。然而，这些假设必须不断接受审视，因为随着底层模型持续进化，它们很快就会[过时失效](http://www.incompleteideas.net/IncIdeas/BitterLesson.html)。

仅举一例：在先前的工作中[我们发现](https://www.anthropic.com/engineering/harness-design-long-running-apps)，当 Claude Sonnet 4.5 感知到上下文上限临近时，往往会仓促草草收尾——这种现象有时被称为「上下文焦虑（context anxiety）」。为此，我们在 Harness 中加入了上下文重置机制。但当我们把同一套 Harness 搬到 Claude Opus 4.5 上时，却发现这种行为已经消失无踪，上下文重置机制转眼成了累赘负担。

我们预期 Harness 未来仍会持续演进。因此，我们构建了 **Managed Agents**：一项位于 Claude Platform 上的托管服务，通过一小组旨在超越任何特定实现——包括我们当下正在运行的实现——的稳定接口，代为运行长周期 Agent。

构建 Managed Agents 意味着要解决计算机领域的一个古老命题：如何为「[尚未构想出的程序](http://www.catb.org/esr/writings/taoup/html/ch03s01.html)」设计系统。几十年前，操作系统通过将硬件虚拟化为通用抽象——**进程（process）**、**文件（file）**——解决了这一难题，使其足够普适以承载当时还不存在的各类程序。这些抽象的生命力远超具体硬件：`read()` 调用根本不在乎底层读的是 1970 年代的磁盘组还是现代 SSD。上层抽象历久弥新，底层实现得以自由更迭。

Managed Agents 遵循了同样的设计范式。我们将 Agent 的核心组件进行了虚拟化抽象：**Session**（记录一切已发生事件的只追加日志）、**Harness**（调用 Claude 并将 Claude 的工具调用路由至对应基础设施的执行循环），以及 **Sandbox**（供 Claude 运行代码与编辑文件的执行环境）。这种设计允许我们任意替换其中任何一个组件的底层实现，而不会惊动其他部分。我们对这些接口的形态有着明确主张，而对接口背后运行什么实现则保持开放。

![Managed Agents 虚拟化架构示意：将 Session、Harness 与 Sandbox 抽象为独立接口](https://assets.claude.com/903b624ada206b10753a24c6a1367e74a869165d.png?w=2560&q=70&fm=webp&fit=max)

## 别养「宠物」服务器

最初，我们将 Agent 的所有组件塞进了同一个容器里——也就是说，Session、Agent Harness 和 Sandbox 共用同一份运行环境。这种做法固然有其便利：文件编辑就是直接的系统调用（syscall），也不必操心划分服务边界。

但把一切耦合进单一容器，让我们一头撞上了经典的基础设施顽疾：我们养了一只[**「宠物（pet）」**](https://cloudscaling.com/blog/cloud-computing/the-history-of-pets-vs-cattle/)。在「宠物 vs. 牲畜（pets vs. cattle）」的运维隐喻中，「宠物」是有名字、需要人工悉心照料、绝不能弄丢的个体；而「牲畜」则是彼此无差别、随时可替换的集群单元。在我们的初版设计中，服务器就成了那只「宠物」：一旦容器宕机，整个 Session 随之丢失；一旦容器失去响应，我们就不得不亲手把它救活。

照料容器意味着必须亲自排查卡死无响应的 Session。我们当时唯一的观测窗口就是 WebSocket 事件流，但它无法告诉我们故障**究竟出在哪个环节**——Harness 里的 Bug、事件流里的丢包、还是容器本身离线，从外部看起来一模一样。为了查清根因，工程师不得不开一个 Shell 登录到容器内部；然而容器里往往同时存放着用户数据，这实际上意味着我们几乎丧失了安全排障的能力。

第二个问题在于，Harness 暗中假设 Claude 要操作的一切对象都和自己住在同一个容器里。当客户希望把 Claude 连接到他们自己的虚拟私有云（VPC）时，他们要么得把自家网络与我们做对等互联，要么只能在自己的环境里自行托管运行我们的 Harness。当我们需要把 Harness 接入多样化基础设施时，这条被硬编码进 Harness 的隐含假设就成了绊脚石。

## 将「大脑」与「手」解耦

我们最终确立的解法，是将我们称之为「大脑」（Claude 及其 Harness）的部分，与「手」（负责执行动作的 Sandbox 和各类工具）以及「Session」（会话事件日志）彻底解耦。三者各自成为一套对彼此几乎不做假设的独立接口，每一方都可以独立失效、独立替换。

**Harness 移出容器。** 将「大脑」与「手」解耦意味着 Harness 不再驻留在容器内部，而是像调用其他任何工具一样调用容器：`execute(name, input) → string`。容器从此变成了可随时替换的「牲畜」。如果容器挂了，Harness 只需把这次故障当作普通的工具调用错误捕获并回传给 Claude；若 Claude 决定重试，只需按标准配方 `provision({resources})` 重新拉起一台新容器即可。我们再也不必像照料宠物一样抢救故障容器了。

**从 Harness 故障中恢复。** Harness 本身也变成了「牲畜」。由于 Session 日志独立存放在 Harness 外部，Harness 内部没有任何状态需要在崩溃后幸存。一旦某个 Harness 实例失效，只需用 `wake(sessionId)` 拉起一个新实例，通过 `getSession(id)` 拉回事件日志，便可从最后一条事件无缝续跑。在 Agent 循环运行期间，Harness 通过 `emitEvent(id, event)` 持续向 Session 写入事件，以留下持久化的完整记录。

![解耦后的架构：Harness 位于容器外侧，Session 日志独立持久化，Sandbox 作为工具被调用](https://assets.claude.com/7e932a72d45541a6a8a7585181f10efbf018d5c8.png?w=2560&q=70&fm=webp&fit=max)

**安全边界。** 在强耦合设计下，Claude 生成的任意不可信代码都与敏感凭据运行在同一个容器里——攻击者只要通过一次提示词注入说服 Claude 读取自己的环境变量，就能得手。一旦攻击者拿到这些 Token，他们就能拉起全新且不受限的 Session 并向其委派任意任务。收窄权限范围固然是显而易见的缓解手段，但这种思路本质上又在假设「Claude 拿有限 Token 干不了坏事」——而 Claude 正变得越来越聪明。治本的结构性方案，是确保凭据 Token 从物理架构上就绝不可能被运行 Claude 生成代码的 Sandbox 触及。

我们采用了两种模式来落实现有安全边界：鉴权既可以绑定在资源初始化环节，也可以存放在 Sandbox 外部的安全密钥库（Vault）中。对于 Git 场景，我们在 Sandbox 初始化阶段使用对应仓库的访问令牌完成克隆，并将其配置进本地 Git 远程代理中，从而让 Sandbox 内部可以正常执行 Git `push` 和 `pull`，而 Agent 从头到尾根本接触不到令牌本身。对于自定义工具，我们支持 MCP 协议并将 OAuth Token 安全存储在独立密钥库中；Claude 通过专用代理调用 MCP 工具，调用时只需传入一个与当前 Session 绑定的会话令牌，由代理去密钥库取出对应凭据并代为向外部服务发起请求。整个过程中，Harness 对任何底层凭据一无所知。

## Session 不等于 Claude 的 Context Window

长周期任务的长度往往会超出 Claude 的 Context Window 上限，而应对这一问题的常规手段，几乎都涉及对「保留什么、丢弃什么」做出不可逆的抉择。我们在先前关于上下文工程的[研究文章](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents)中探讨过这些技术：例如，上下文压缩（Compaction）允许 Claude 保存当前窗口的摘要，而记忆工具（Memory tool）则允许 Claude 将上下文写入文件，以实现跨会话学习。这些技术还可以配合上下文裁剪（Context trimming）使用，选择性地移除旧的工具返回结果或思考块等 Token。

但是，不可逆地选择性保留或丢弃上下文很容易引发故障——我们很难提前预判未来的轮次究竟会需要哪些 Token。一旦消息在压缩步骤中被转换，Harness 就会把已被压缩的原始消息从 Claude 的 Context Window 中移除；除非它们另行存盘，否则便再也无法找回。已有[前人研究](https://arxiv.org/pdf/2512.24601)探索过解决之道：将上下文作为独立对象存放在 Context Window **外部**。例如，可以把上下文存为 REPL 中的一个对象，让 LLM 通过编写代码以编程方式对其进行过滤或切片读取。

![Session 作为独立于 Context Window 之外的持久化事件日志，Harness 可按需切片检索与转换](https://assets.claude.com/62203b5b91fee236b0e2752e96ff564044bcbc2a.png?w=2560&q=70&fm=webp&fit=max)

在 Managed Agents 中，Session 提供了同样的核心优势——它正是那个驻留在 Claude Context Window 之外的上下文对象。不同的是，上下文并非临时寄存在 Sandbox 或 REPL 里，而是持久化地保存在 Session 日志中。借助 `getEvents()` 接口，「大脑」可以按位置切片灵活检索事件流：既可以从上次读到的地方接着往下读，也可以回退几条事件查看某个关键时刻的前因后果，或是在执行某项动作前重新翻阅相关上下文。

所有取出的事件在送入 Claude 的 Context Window 之前，还可以在 Harness 中进行任意转换——具体策略完全由 Harness 决定，包括为了获得更高 Prompt Cache 命中率而做的上下文编排，以及各式上下文工程技巧。我们将「Session 负责可恢复的持久化存储」与「Harness 负责灵活多变的上下文管理」这两项关注点彻底分离，因为我们无法预知未来模型究竟需要怎样的上下文工程策略。接口层把上下文管理的自由度完整下放给 Harness，自身只承诺一件事：Session 持久可靠，且随时可供查询。

## 多个「大脑」，多双「手」

**多个「大脑」。** 将「大脑」与「手」解耦，顺带解决了我们最早收到的客户痛点之一。过去，当客户团队希望 Claude 操作位于自家 VPC 内的资源时，唯一的办法是把他们的网络与我们做对等互联，因为承载 Harness 的容器默认所有资源都紧挨着自己。一旦 Harness 搬出容器，这一隐含前提便烟消云散。同样的架构改造还带来了显著的性能红利：当初把「大脑」塞进容器时，有多少个「大脑」就得配多少台容器；对每个「大脑」而言，容器没启动完毕就无法开始任何推理，每个 Session 都必须在开头硬扛整套容器冷启动开销——哪怕这个 Session 从头到尾根本用不上 Sandbox，也得先把仓库克隆下来、把进程跑起来、再从服务器拉取待处理事件。

这段白白耗费的空转时间直接反映在**首字延迟（TTFT，Time-to-First-Token）**上——它衡量的是 Session 从接收任务到吐出第一个响应 Token 之间的等待时长。TTFT 正是用户最**切身感受到的**延迟。

将「大脑」与「手」解耦后，容器只会在真正需要时才由「大脑」通过工具调用 `(execute(name, input) → string)` 按需拉起。因此，无需立刻动用容器的 Session 再也不必苦等环境就绪；只要编排层从 Session 日志中拉取到待处理事件，模型推理即可瞬间启动。采用这套架构后，我们的 **p50 TTFT 下降了约 60%，p95 TTFT 更是骤降超过 90%**。想要横向扩展到大量「大脑」，只需拉起大量无状态 Harness，按需再为它们接上「手」即可。

**多双「手」。** 我们还希望让每一个「大脑」都能同时连接多双「手」。在实践中，这意味着 Claude 必须对多个执行环境进行推理，并决定将哪项工作派发到哪里——这比在单一 Shell 里干活在认知上要棘手得多。早先我们之所以把「大脑」放进单一容器，是因为那时的模型还不具备这种驾驭能力。但随着模型智能跃升，单一容器反而沦为了瓶颈：一旦这台容器崩溃，「大脑」伸向各处的所有「手」的状态全都会跟着付诸东流。

将「大脑」与「手」解耦后，每一双「手」都抽象成了统一的工具调用接口 `execute(name, input) → string`——传入工具名称与输入参数，返回一段字符串。这套极简接口可以无缝承接任意自定义工具、任意 MCP 服务器以及我们自研的官方工具。Harness 根本无需关心底层 Sandbox 究竟是一台容器、一部手机，还是一个宝可梦模拟器。而且由于没有任何一双「手」与特定「大脑」绑死，不同的「大脑」之间甚至可以彼此传递、交接同一双「手」。

![多「大脑」与多双「手」的解耦拓扑：无状态 Harness 按需接入多样化执行环境](https://assets.claude.com/1dff25b906f1c276cfb27c2a36638b1128dc4d2a.png?w=2560&q=70&fm=webp&fit=max)

## 总结

我们面对的其实是一个经典命题：如何为「尚未构想出的程序」设计系统架构。操作系统之所以能跨越数十年长盛不衰，靠的正是将硬件虚拟化为足够通用的抽象，去包容当年根本无从想象的未来程序。打造 Managed Agents 时，我们怀揣着同样的目标：设计一套能够从容容纳未来各类 Harness、Sandbox 及其他围绕 Claude 的组件的底层系统。

秉承这一精神，Managed Agents 本质上是一套**元框架（Meta-harness）**——它不对未来 Claude 将会需要**某一个特定**的 Harness 预设成见，而是提供一组通用接口，让形形色色的 Harness 都能在其上运转。例如，Claude Code 是一款我们在各类任务中广泛使用的卓越 Harness；我们也曾展示过，面向特定任务定制的 Agent Harness 在垂直细分领域往往能发挥出惊人威力。Managed Agents 可以兼容上述所有形态，并随着 Claude 智能的不断跃迁同步演进。

Meta-harness 设计的要义，在于对环绕 Claude 的核心接口持坚定主张：我们确信 Claude 始终需要操作状态的能力（Session）与执行计算的能力（Sandbox），也确信它未来必将需要扩展至多个「大脑」与多双「手」。我们精心打磨这些接口，使其能够在漫长的时间跨度下既可靠又安全地运行；至于 Claude 究竟需要多少个「大脑」、多少双「手」，以及它们部署在何处，我们则不作任何预设限制。
