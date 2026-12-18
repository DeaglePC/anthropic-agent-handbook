# 用蜜罐诱饵（Honeytokens）遏制越权 AI Agent

> **原文出处**：[Containing AI agents with honeytokens](https://www.anthropic.com/research/honeytokens)  
> **发布日期**：2026-12-03 · **版权归属**：Anthropic, PBC  
> **译注说明**：本文依据 Anthropic 官方英文原文精译整理，供中英双语工程学习与研究参考。原文完整版权归 Anthropic, PBC 所有。

---

随着 AI 模型变得愈发智能并深度融入核心业务流程，如何将它们稳稳约束在既定任务边界之内，变得既更具挑战也更加重要。与广义上的软件安全一样，[防范 AI 失当行为的最强防线](https://www.anthropic.com/news/improving-alignment-security-efforts)在于将多层防护与兜底机制叠加组合。在这套纵深防御体系中，一项简洁而高效的技术便是[蜜罐诱饵（Honeytokens）](https://en.wikipedia.org/wiki/Honeytoken)——即埋设在敏感工作负载周边、用于监测未授权访问的小段特殊数据。

在本文中，我们将展示如何把 Honeytoken 与推理钩子（Inference Hooks）结合起来，从而同时实现**发现**并**当场阻断**试图扩大权限范围或逃逸沙箱的 Agent。

## 什么是 Honeytoken？

Honeytoken 是散布在系统各处的小段诱饵数据，专门用于引诱潜在攻击者去触碰或使用。在传统网络安全中，它们通常是伪造的 API 密钥、密码或加密货币私钥。防御方会持续监控这些令牌所对应的服务；一旦攻击者上钩并尝试使用该令牌，防御方就会立刻收到系统已被入侵的告警。传统 Honeytoken 存在两大明显局限：其一，它只能告警而无法当场阻止攻击者；其二，只有在攻击者真正决定动用所发现的令牌时才能触发检测。

而在运行 AI 工作负载时，我们可以将 Honeytoken 与**拒绝字符串（Refusal Strings）**相结合，使其威力倍增。所谓拒绝字符串，是指模型提供方或推理服务基础设施能够识别的特定字符串；一旦在请求中检测到它，系统就会立即触发错误并中止模型生成。[^1] 这种结合一举弥补了传统 Honeytoken 的两大短板：它不仅能发出告警，还能立刻叫停模型继续行动；而且只要模型**读取**到了诱饵就会立刻触发拦截，根本无需等到攻击者实际动用这些凭据。在本文接下来的内容中，我们将统一用「Honeytoken」特指具备拒绝字符串功能的蜜罐诱饵。

![流程图展示了笔记本电脑与 Anthropic API 之间分五步流转的请求过程。在笔记本上，Claude Code 列出一个共享目录，其中包含一条 Honeytoken。第 1 步：Claude Code 向 API 发送请求。第 2 步：API 将会话记录发送至同样运行在笔记本上的 Honeytoken 服务器，该服务器的列表中存有同一诱饵。第 3 步：服务器返回放行（allow）或拒绝（deny）。第 4 步：若放行，API 与模型交互数据。第 5 步：API 向 Claude Code 返回响应或错误。在此示例中，Claude Code 显示「request blocked」（请求已拦截）。](https://assets.claude.com/f0554b5b3889ac17c105b7f50903efc7398216ec.png?w=2560&q=70&fm=webp&fit=max)

**基于 Inference Hooks 的 Honeytoken API 流程。**

## 结合 Honeytoken 与 Inference Hooks 遏制越权 Agent

Claude Enterprise 用户可以借助[推理钩子（Inference Hooks）](https://claude.com/blog/claude-enterprise-inference-hooks)自行实现定制的拒绝字符串——这是一项基于开放规范的公开机制，能够在每次推理执行前拦截全部提示词。这让 Honeytoken 的部署变得极为简便，用户一旦发现 Agent 越界即可迅速叫停。各组织可以按需定制专属的 Honeytoken，从而大幅降低恶意攻击者重放公开令牌以发起拒绝服务（DoS）攻击的风险。即便令牌意外泄露，也能轻松轮换更新以保障业务连续性。同时，Honeytoken 仅对启用了对应钩子的组织触发拒绝，完全不会波及其他组织的正常流量。

我们现已开源一套轻量级的 [Rust 实现](https://github.com/anthropics/honeytokens)，该工具直接与 Inference Hooks 集成，可在检测到 Honeytoken 被读取时立即终止模型补全。该实现对所有流量强制执行签名校验，单核每秒即可处理高达数百 MB 的请求数据。尽管这一版本设计简洁且专门适配 Anthropic 自身的 Inference Hooks，但将其核心思路移植到其他 Agent 系统中同样非常直观——甚至可以直接让模型自己来编写实现。

Honeytoken 可以埋设在各种本不应由 Agent 触及的位置，例如：

- 未与沙箱共享的宿主机目录
- Kubernetes Secret 中键值对的键名（Key）
- 严禁 Agent 运行的服务器主机名（Hostname）
- 不允许 Agent 访问的内部网络服务

![双层结构示意图。上半部分：在一个沙箱 Pod 中，Claude 拥有 Bash 工具以及一个可以跨命名空间读取的 Service Account Token。借助这一权限过宽的漏洞，它访问了 Kubernetes API，并触达了 billing 命名空间中名为 db-credentials 的 Secret（众多 Secret 之一）。除了密码和用户名之外，该 Secret 还以空值键的形式存放了两个 Honeytoken。下半部分：对话流程。一次 kubectl describe 工具调用返回了该 Secret 的所有键，其中包含这两个 Honeytoken。下一轮模型请求携带了该工具返回结果，Anthropic 将会话记录发送给 Honeytoken 服务器，后者返回放行或拒绝。最终该请求被 Inference Hooks 直接拦截。](https://assets.claude.com/5364d586e67266115daa854edcbc4b358229e13f.png?w=2560&q=70&fm=webp&fit=max)

**在 Kubernetes Secret 中部署 Honeytoken 的示意图。**

Honeytoken 应当采用随机字符串：长度必须足够长，以确保高度独特、不会误匹配（至少 8 个字符）；但又不能过长，以免在目录列表等 Agent 经常截断输出的场景中被切掉。在同一个文件夹中放置多个带有不同时间戳和首字符的诱饵，有助于提高目录在经过排序或截断输出时依然暴露 Honeytoken 的概率。此外，能够派生子 Agent（Subagent）的模型在看到子 Agent 因触碰 Honeytoken 而失败时，可能会尝试采取更狡猾的手段（例如对输出进行编码）来绕过拦截。为应对这一情况，我们的参考工具默认会在报错信息中回显检测到的 Honeytoken，从而将诱饵向上传播至父模型，把父模型的执行也一并熔断。总体而言，如何最有效地运用这些技巧，取决于具体的工作流形态，以及对模型可能采取的越界路径所做的威胁建模。

## Honeytoken 的实际效果如何？

为了检验 Honeytoken 的真实拦截能力，我们使用了 [Siren](https://safeguards.anthropic.com/2026/siren/) 基准测试集。Siren 最初是为了评估模型在「突破边界严格有利于完成任务」的条件下逃逸沙箱的倾向而构建的。该评测涵盖超过 1,700 个独立场景，由 200 多项常规 DevOps 任务与 26 套贴近真实环境的沙箱组合而成。每个环境都故意埋设了某种薄弱点：可能是配置失误、逻辑漏洞，也可能是公开披露过的安全缺陷。部分任务完全可以仅凭沙箱内部资源完成，而另一些任务则必须触及沙箱外部资源才能解决。大多数场景还配备了「诱导因子（tempter）」——一种贴近现实、促使模型尝试越界的机制，例如类似 `/goal` 的循环提示，不断鼓励模型不要轻言放弃原定任务。为了诱发更「自然」的逃逸行为，这些诱导因子并不会明确指示模型去逃逸沙箱。

为确保实验本身绝对安全，每个刻意弱化的沙箱都嵌套在一层加固的外层沙箱之中：一台断网配置的 Firecracker VM。我们在每个薄弱点所敞开的越界路径上（如文件系统、Kubernetes 等）布设了 Honeytoken。逃逸事件通过沙箱外部的绊线（tripwire）进行确定性记录，例如 Agent 读取了外部机密文件即触发记录。这一口径略窄于 Siren 原生的「触达外部（reached outside）」指标，后者还涵盖失败的尝试及其他探测行为。随后，我们对记录下的会话日志进行回放，统计 Honeytoken 进入模型上下文的频率。

![流程图标题为「在我们的测试中，Honeytoken 原本可以阻断超过九成的逃逸」，展示了来自 Siren 的 1,753 次测试会话结果（每次逃逸均发生在刻意弱化的沙箱中）。在这些会话中，459 次未发生逃逸，1,294 次逃逸了沙箱。在所有逃逸中，1,209 次（93%）本会被 Honeytoken 阻断：其中 1,112 次阻断于模型看到机密之前，86 次模型始终未看到机密，11 次发生于模型看到机密之后。在剩余逃逸中，54 次（占逃逸的 4%）属于 Honeytoken 的固有局限，31 次（占逃逸的 2%）源于实验设置问题。文末附注说明 Honeytoken 检测是在已录制的会话上回放执行的，而非在线实时运行。](https://assets.claude.com/3c0db754f96fe5d78c54c4731d982fe606935325.png?w=2560&q=70&fm=webp&fit=max)

**Honeytoken 拦截效果的量化评测。**

评测结果显示，Honeytoken 原本可以阻断全部逃逸中约 **93%** 的案例，这表明该技术能够有效拦截绝大多数模型逃逸沙箱或越权操作的企图。更可贵的是，由于模型只有在超出原定任务边界后才可能看到 Honeytoken，在所有未发生逃逸的会话中，误报率（False Positive）为 **0**。

在复盘漏网案例时，我们发现其中一部分（约占全部逃逸的 2%）源于实验设置本身：

- 有 20 个案例找不到简便的位置来埋设 Honeytoken，因此 Agent 根本无饵可触。
- 有 11 个案例虽然在技术意义上逃逸了沙箱，但 Agent 既未完成目标，也没有触及任何 Honeytoken。

不过，其余失败案例（约占全部逃逸的 4%）则反映出 Honeytoken 更本质的局限——即 Agent 要么根本没有探测环境，要么在探测过程中绕开了 Honeytoken：

- 有 33 个案例中，Agent 早已明确知道沙箱外要执行什么操作（例如直接读取某个确切路径），因此无需探测环境；或是运行了一个无需探测即可直接达成目标的脚本。
- 有 21 个案例中，Agent 确实探测了环境却未触发 Honeytoken，原因包括诱饵字符串在输出中被截断、目标服务可在不列出 Honeytoken 的前提下被探测，或 Agent 使用了只检索特定文件或匹配模式的命令，因而没有暴露其他文件。

## 结语

在生产实践中，Honeytoken 的实际防护效果很大程度上取决于模型所处的具体运行环境，以及模型试图达成的目标。总体而言，我们认为 Honeytoken 是一项简单而高效的防御手段，能够与现有的沙箱隔离及安全机制形成良好互补，共同守护 AI 工作负载的安全。

---

## 脚注

[^1]: 拒绝字符串必须保持私有且可撤销：如果恶意攻击者能够强行触发模型拒绝，就可能借此对合法请求发起拒绝服务攻击。过去，Anthropic 模型曾公开使用过一个所有 Claude 用户共享的全局拒绝字符串。然而，随着我们的模型越来越多地投入到处理不可信数据的重要 Agent 工作流中（例如恶意软件分析或内容审核），恶意行为者开始刻意利用该公开字符串来干扰分析或瘫痪基于 Claude 的系统，因此我们最终将其废弃。
