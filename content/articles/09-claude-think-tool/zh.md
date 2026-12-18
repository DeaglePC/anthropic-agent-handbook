# Think 工具：让 Claude 在复杂工具调用中停下来思考

> **原文来源**：[The "think" tool: Enabling Claude to stop and think in complex tool use situations](https://www.anthropic.com/research/claude-think-tool)  
> **发布日期**：2025-03-20 · **版权归属**：Anthropic, PBC  
> **译注说明**：本文依据 Anthropic 官方原文完整精译，供中英双语工程研读使用。英文原文版权归 Anthropic, PBC 所有。

---

> **官方更新**
>
> 2025 年 12 月 15 日
>
> **Extended Thinking 更新说明**
>
> 自首次发布以来，Extended Thinking（扩展思考）的能力已大幅提升，因此在绝大多数场景下，我们建议直接使用该功能，而非单独构建专用的 think 工具。Extended Thinking 能够带来类似收益——为 Claude 提供充分的推理空间以剖析复杂问题——同时具备更好的集成体验与性能表现。具体实现细节请参阅我们的 Extended Thinking 文档。

---

在持续提升 Claude 复杂问题求解能力的过程中，我们发现了一种格外奏效的方法：提供一个「think」工具，在复杂任务执行过程中为模型开辟一块专用于结构化思考的空间。

这项看似简单却威力十足的技术——正如我们下文将要阐明的，它不同于 Claude 新推出的「[Extended Thinking（扩展思考）](https://www.anthropic.com/research/visible-extended-thinking)」能力（实现细节请参阅 [Extended Thinking 官方文档](https://platform.claude.com/docs/en/build-with-claude/extended-thinking)）——让 Claude 的 Agent 工具调用能力实现了显著跃升，包括严格遵守业务政策、做出一致性决策以及处理多步复杂问题，而实现成本却微乎其微。

本文将结合经过验证的基准评测数据，探讨如何在不同应用场景中落地「think」工具，并为开发者提供切实可行的实践指引。

## 什么是「think」工具？

借助「think」工具，我们赋予了 Claude 在得出最终答案的过程中额外插入一个「思考步骤」的能力，且这一步拥有专属的表达空间。

虽然听起来与 Extended Thinking 很相似，但二者本质上是不同的概念。Extended Thinking 发生在 Claude **开始生成回复之前**，让 Claude 在采取行动前深入推敲并反复迭代整体计划；而「think」工具则面向 Claude **已经开始生成回复之后**的阶段，允许它中途插入一步停下来思考，审视当前是否已掌握推进下一步所需的全部信息。这在执行长链条工具调用，或与用户进行多轮复杂对话时尤为有用。

因此，「think」工具更适用于这类场景：单凭用户的初始提问，Claude 还不足以直接组织答案，必须先处理来自外部的新信息（例如工具调用的返回结果）。与 Extended Thinking 相比，Claude 通过「think」工具进行的推理篇幅更聚焦，重点围绕模型刚获取到的**新**信息展开分析。

对于较简单的工具调用场景（如非顺序依赖的工具调用或直接的指令遵循），我们建议使用 Extended Thinking；在不需要 Claude 调用工具的编程、数学和物理等任务中，Extended Thinking 同样表现出色。而「think」工具则更适合以下情形：Claude 需要调用复杂工具、在长链条工具调用中仔细剖析工具输出、在规则繁杂的强政策环境中穿梭，或者需要做出环环相扣的顺序决策（每一步都依赖前一步的结果，且一旦出错代价高昂）。

以下是基于 [τ-Bench](https://arxiv.org/abs/2406.12045) 标准工具规范格式的一个示例实现：

```
{
  "name": "think",
  "description": "Use the tool to think about something. It will not obtain new information or change the database, but just append the thought to the log. Use it when complex reasoning or some cache memory is needed.",
  "input_schema": {
    "type": "object",
    "properties": {
      "thought": {
        "type": "string",
        "description": "A thought to think about."
      }
    },
    "required": ["thought"]
  }
}
```

## 在 τ-Bench 上的表现

我们使用 τ-Bench（tau-bench）对「think」工具进行了评估。这是一套综合性基准评测，专门检验模型在真实客服场景中的工具使用能力，而「think」工具本身就是该评测标准环境的组成部分。

τ-Bench 主要评估 Claude 以下几方面的能力：

- 与模拟用户开展贴近现实的多轮对话
- 始终如一地遵守复杂的客服政策准则
- 运用多种工具访问并操作环境数据库

τ-Bench 采用的核心评测指标是 pass^k，衡量的是针对同一任务独立运行 k 次试验且**全部成功**的概率，并在所有任务上取平均值。不同于其他 LLM 评测中常见的 pass@k 指标（仅衡量 k 次试验中至少成功一次的概率），pass^k 考察的是一致性与可靠性——这正是客服等严苛业务场景的命脉所在，因为政策执行必须始终稳定无差错。

### 性能分析

我们在评测中对比了以下几种配置：

1. 基线方案（Baseline，不使用「think」工具，也不开启 Extended Thinking 模式）
2. 仅开启 Extended Thinking 模式
3. 仅启用「think」工具
4. 启用「think」工具 + 优化后的提示词（用于航空领域）

结果显示，当 Claude 3.7 有效运用「think」工具时，在基准测试的「航空（airline）」和「零售（retail）」两大客服领域均取得了大幅提升：

- **航空领域**：启用「think」工具并搭配优化提示词后，pass^1 指标达到 0.570，远高于基线的 0.370——相对提升高达 54%；
- **零售领域**：仅启用「think」工具（无需额外提示词）便取得 0.812 的成绩，高于基线的 0.783。

![展示 Claude 3.7 Sonnet 在 τ-Bench 航空领域评测中四种配置表现的折线图](https://assets.claude.com/19bd5780c165102970e07ef83f7d62ea41a4e6db.jpg?w=2560&q=70&fm=webp&fit=max)

> 图注：Claude 3.7 Sonnet 在 τ-Bench 航空领域评测中四种不同配置下的性能表现。

## Claude 3.7 Sonnet 在 τ-Bench 航空领域评测中的表现

| 配置方案 | k=1 | k=2 | k=3 | k=4 | k=5 |
| --- | --- | --- | --- | --- | --- |
| 「Think」工具 + 优化提示词 | 0.584 | 0.444 | 0.384 | 0.356 | 0.340 |
| 仅「Think」工具 | 0.404 | 0.254 | 0.186 | 0.140 | 0.100 |
| Extended Thinking | 0.412 | 0.290 | 0.232 | 0.192 | 0.160 |
| 基线方案（Baseline） | 0.332 | 0.206 | 0.148 | 0.116 | 0.100 |

> 表注：四种不同配置下的评测结果，分值为成功率比例。

航空领域的最佳成绩，来自于将「think」工具与一套经过优化的提示词相结合——该提示词通过具体示例示范了分析客户请求时应当采用的推理思路。以下是该优化提示词的示例：

```
## Using the think tool

Before taking any action or responding to the user after receiving tool results, use the think tool as a scratchpad to:
- List the specific rules that apply to the current request
- Check if all required information is collected
- Verify that the planned action complies with all policies
- Iterate over tool results for correctness

Here are some examples of what to iterate over inside the think tool:
<think_tool_example_1>
User wants to cancel flight ABC123
- Need to verify: user ID, reservation ID, reason
- Check cancellation rules:
  * Is it within 24h of booking?
  * If not, check ticket class and insurance
- Verify no segments flown or are in the past
- Plan: collect missing info, verify rules, get confirmation
</think_tool_example_1>

<think_tool_example_2>
User wants to book 3 tickets to NYC with 2 checked bags each
- Need user ID to check:
  * Membership tier for baggage allowance
  * Which payments methods exist in profile
- Baggage calculation:
  * Economy class × 3 passengers
  * If regular member: 1 free bag each → 3 extra bags = $150
  * If silver member: 2 free bags each → 0 extra bags = $0
  * If gold member: 3 free bags each → 0 extra bags = $0
- Payment rules to verify:
  * Max 1 travel certificate, 1 credit card, 3 gift cards
  * All payment methods must be in profile
  * Travel certificate remainder goes to waste
- Plan:
1. Get user ID
2. Verify membership level for bag fees
3. Check which payment methods in profile and if their combination is allowed
4. Calculate total: ticket price + any bag fees
5. Get explicit confirmation for booking
</think_tool_example_2>
```

各方案之间的对比颇具启发性：「think」工具搭配优化提示词的表现，大幅超越了 Extended Thinking 模式（后者表现与未加提示词引导的「think」工具相近）。单独使用「think」工具（不加提示词引导）虽优于基线，但仍明显逊色于优化提示词方案。

「think」工具叠加优化提示词之所以能拉开如此显著的差距，很可能是因为该基准中的[航空业务政策](https://github.com/sierra-research/tau-bench/blob/main/tau_bench/envs/airline/wiki.md)高度复杂，通过示例手把手示范该如何「思考」，让模型获益匪浅。

在零售领域，我们也同样测试了多种配置，以厘清不同方案的具体作用：

![展示 Claude 3.7 Sonnet 在 τ-Bench 零售领域评测中三种配置表现的折线图](https://assets.claude.com/ea49a39896257476b62793ac89d79373c8b8f3ef.jpg?w=2560&q=70&fm=webp&fit=max)

> 图注：Claude 3.7 Sonnet 在 τ-Bench 零售领域评测中三种不同配置下的性能表现。

## Claude 3.7 Sonnet 在 τ-Bench 零售领域评测中的表现

| 配置方案 | k=1 | k=2 | k=3 | k=4 | k=5 |
| --- | --- | --- | --- | --- | --- |
| 「Think」工具 + 无额外提示词 | 0.812 | 0.735 | 0.685 | 0.650 | 0.626 |
| Extended Thinking | 0.770 | 0.681 | 0.623 | 0.581 | 0.548 |
| 基线方案（Baseline） | 0.783 | 0.695 | 0.643 | 0.607 | 0.583 |

> 表注：三种不同配置下的评测结果，分值为成功率比例。

在零售领域，即便不附带任何额外提示词，「think」工具依然拿下了最高的 pass^1 分数（0.812）。与航空领域相比，[零售业务政策](https://github.com/sierra-research/tau-bench/blob/main/tau_bench/envs/retail/wiki.md)的规则明显更容易驾驭，只要给 Claude 留出一块思考空间，无需额外指引就能带来性能增益。

### τ-Bench 分析的关键洞见

深入剖析评测数据后，我们提炼出以下两条规律，可助你更有效地落地「think」工具：

1. **在高难度领域，提示词设计至关重要**。仅仅挂载「think」工具或许能带来一定幅度的提升，但在规则复杂的高难度场景下，必须辅以精心优化的提示词才能释放出飞跃式收益。相对地，在较简单的领域里，仅仅提供「think」工具本身就足以见效。
2. **跨多次试验的一致性显著增强**。即便在 k=5 的严苛条件下，「think」工具带来的 pass^k 增益依然稳健保持，说明它切实帮助 Claude 更从容地应对边缘案例与异常情形。

## 在 SWE-Bench 上的表现

在评测 Claude 3.7 Sonnet 的 SWE-Bench 配置中，我们也加入了类似的「think」工具，助力其取得了 0.623 的当时业界最高分。该场景下适配后的「think」工具定义如下：

```
{
  "name": "think",
  "description": "Use the tool to think about something. It will not obtain new information or make any changes to the repository, but just log the thought. Use it when complex reasoning or brainstorming is needed. For example, if you explore the repo and discover the source of a bug, call this tool to brainstorm several unique ways of fixing the bug, and assess which change(s) are likely to be simplest and most effective. Alternatively, if you receive some test results, call this tool to brainstorm ways to fix the failing tests.",
  "input_schema": {
    "type": "object",
    "properties": {
      "thought": {
        "type": "string",
        "description": "Your thoughts."
      }
    },
    "required": ["thought"]
  }
}
```

我们的对照实验（启用「think」工具的样本量 n=30，未启用的样本量 n=144）表明，仅引入这一工具的独立效应，就使平均性能提升了 1.6%（Welch t 检验：t(38.89) = 6.71，p < .001，效应量 d = 1.47）。

## 何时使用「think」工具

综合上述评测结果，我们总结出最适合 Claude 使用「think」工具的三大典型场景：

1. **剖析工具输出**：当 Claude 需要在采取下一步行动前仔细消化前序工具返回的结果，并可能需要回溯调整方案时；
2. **强政策约束环境**：当 Claude 必须严格遵循细致的业务准则并逐项核验合规性时；
3. **顺序依赖决策**：当每一步动作都建立在前序步骤之上，且一旦出错后果严重时（常见于多步骤业务领域）。

## 实现最佳实践

基于我们在 τ-Bench 上的实验经验，建议按照以下最佳实践在 Claude 中集成「think」工具，以发挥最大效用。

### 1. 结合领域示例进行策略性提示

最行之有效的做法，是像前面 τ-Bench 航空领域示例那样，明确告知模型何时以及如何使用「think」工具。提供贴合你自身业务场景的示范案例，能极大提升模型运用「think」工具的成效，具体可以涵盖：

- 推理过程应达到的详略粒度；
- 如何将复杂指令拆解为可执行的步骤；
- 处理常见分支情形的决策树；
- 如何核查所有必要信息是否均已收集齐备。

### 2. 将复杂指引放入系统提示词

我们发现，当使用指引较长或较为复杂时，把关于「think」工具的说明写进系统提示词（system prompt），效果要优于塞进工具自身的 description 字段里。系统提示词能提供更宏大的全局上下文，帮助模型将思考环节自然融入整体行为决策之中。

## 何时**不要**使用「think」工具

尽管「think」工具能带来可观的性能提升，但它并非适用于所有工具调用场景，而且会增加提示词长度与输出 Token 消耗。具体而言，在以下两类用例中，我们发现「think」工具并不能带来额外收益：

1. **非顺序依赖的工具调用**：如果 Claude 只需执行单次工具调用，或并发执行若干彼此独立的工具调用即可完成任务，那么引入「think」工具通常不会产生明显改善。
2. **简单的指令遵循**：当任务几乎没有复杂约束需要核对、Claude 的默认行为已经足够胜任时，额外的「思考」环节往往徒增开销而无助于提分。

## 快速上手

在你的 Claude 应用中接入「think」工具非常简单，只需寥寥数步即可收获实质性改进：

1. **在 Agent 工具调用场景中开展测试**：从最具挑战性的用例切入——优先挑选那些 Claude 目前在政策合规性或长链条工具推理上频频受挫的场景。
2. **添加工具定义**：实现一个贴合自身业务领域的「think」工具。它只需要极少的代码量，就能开启更有条理的结构化推理。同时，建议在系统提示词中补充关于何时及如何调用该工具的说明，并附上与你业务相关的示例。
3. **持续观测与打磨**：观察 Claude 在实际运行中如何调用该工具，据此微调提示词，引导模型形成更高效的思考模式。

最棒的是，引入这一工具几乎没有性能层面的负面风险：除非 Claude 主动决定调用它，否则不会改变任何外部行为，也不会干扰你现有的工具或工作流。

## 总结

我们的研究表明，「think」工具能够显著提升 Claude 3.7 Sonnet 在需要严格遵守政策以及长链条工具推理的复杂任务上的表现[^1]。它并非包治百病的万能药，但在契合的场景中，它能以极低的实现复杂度换来丰厚收益。

我们期待看到你借助「think」工具，基于 Claude 构建出更强大、更可靠、更透明的 AI 系统。

---

## 脚注

[^1]: 虽然我们的 τ-Bench 实验数据主要聚焦于 Claude 3.7 Sonnet 配合「think」工具后的性能提升，但实验同样表明，Claude 3.5 Sonnet（新版）在相同配置下也能获得性能增益，说明这一改进方法能够有效泛化至其他 Claude 模型。
