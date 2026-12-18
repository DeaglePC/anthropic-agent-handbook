# Claude 开发者平台高级工具调用机制

> **原文来源**：[Introducing advanced tool use on the Claude Developer Platform](https://www.anthropic.com/research/advanced-tool-use)  
> **发布日期**：2025-11-24 · **版权归属**：Anthropic, PBC  
> **译注说明**：本文依据 Anthropic 官方原文完整精译，供中英双语工程研读使用。英文原文版权归 Anthropic, PBC 所有。

---

AI Agent 的未来图景，是模型能够无缝驾驭成百上千种工具：比如集成了 Git 操作、文件处理、包管理器、测试框架与部署流水线的 IDE 助手；又如同时打通 Slack、GitHub、Google Drive、Jira、企业内部数据库以及数十个 MCP 服务器的运维协同系统。

要[构建高效的 Agent](https://www.anthropic.com/research/building-effective-agents)，就必须让它们能够使用近乎无限的工具库，同时避免在一开始就把所有工具定义一股脑塞进上下文。我们在另一篇关于[用代码执行驾驭 MCP](https://www.anthropic.com/engineering/code-execution-with-mcp) 的技术博客中已经探讨过：有时在 Agent 还没读到用户请求之前，光是工具定义和工具返回结果就可能吃掉超过 50,000 个 Token。Agent 理应能够按需发现并加载工具，只将当前任务真正相关的工具保留在上下文中。

与此同时，Agent 也需要具备「通过代码调用工具」的能力。在传统的自然语言工具调用模式下，每一次调用都需要走完一轮完整的模型推理，且所有中间结果无论有用与否都会不断堆积在上下文里。相比之下，代码天生适合表达循环、条件判断和数据转换等编排逻辑。Agent 需要能够根据手头任务的特点，在代码执行与直接推理之间灵活切换。

此外，Agent 还需要通过具体示例——而不仅仅是 Schema 定义——来学习工具的正确用法。JSON Schema 擅长界定结构上的合法性，却无法传达真实的使用惯例：何时应当传入可选参数、哪些参数组合才符合逻辑，以及你的 API 遵循哪些隐性约定。

今天，我们正式发布三项新特性，将上述能力变为现实：

- **Tool Search Tool**：允许 Claude 借助检索工具接入成千上万个工具，而无需提前占用其上下文窗口
- **Programmatic Tool Calling**：允许 Claude 在代码执行环境中编排并调用工具，大幅降低对模型上下文窗口的消耗
- **Tool Use Examples**：提供一套通用标准，用于直观示范如何正确、高效地调用指定工具

在内部测试中，我们发现这三项能力帮助我们做出了传统工具调用范式下根本无法实现的产品体验。例如，**[Claude for Excel](https://www.claude.com/claude-for-excel)** 就借助 Programmatic Tool Calling，在不撑爆模型上下文窗口的前提下，高效读取并修改包含数千行数据的电子表格。

基于我们的实战经验，我们相信这些新特性将为你用 Claude 构建的应用打开全新的想象空间。

![Sonnet 4.5 传统工具调用与启用高级工具调用机制的 Opus 4.5 对比演示视频封面](../../assets/figures/10-advanced-tool-use/fig-01-en.jpg)

> 图注：视频实机对比演示了传统工具调用（左，Sonnet 4.5，上下文占用 46%、累计计费 1,207,000 Token）与启用高级工具调用机制及编程式工具调用（右，Opus 4.5，上下文仅占 5.9%、累计计费 146,000 Token）在解谜任务中的显著效率差距。

## Tool Search Tool（工具检索工具）

### 面临的挑战

MCP 工具定义提供了关键的上下文信息，但随着接入的服务器越来越多，这些定义所消耗的 Token 会迅速滚雪球般膨胀。以一个接入五个 MCP 服务器的典型配置为例：

- GitHub：35 个工具（约 26K Token）
- Slack：11 个工具（约 21K Token）
- Sentry：5 个工具（约 3K Token）
- Grafana：5 个工具（约 3K Token）
- Splunk：2 个工具（约 2K Token）

这 58 个工具在对话尚未正式开始前，就先吃掉了大约 55K Token。如果再接上 Jira（仅这一项就要消耗约 17K Token）等更多服务器，前置开销很快就会飙升至 100K+ Token。在 Anthropic 内部，我们曾见过未经优化的工具定义一口气占掉 134K Token 的情况。

而且 Token 成本远非唯一痛点。在海量工具环境下，最频发的故障其实是选错工具和传错参数——尤其是当多个工具名称相近时，例如 `notification-send-user` 与 `notification-send-channel`。

### 我们的解决方案

Tool Search Tool 不再预先加载全部工具定义，而是按需动态检索工具。Claude 只会看到当前任务真正需要的那几个工具。

![传统预加载方案与 Tool Search Tool 上下文窗口占用对比图](../../assets/figures/10-advanced-tool-use/fig-02-zh.svg)

> 图注：与 Claude 传统预加载方案仅剩 122,800 个可用 Token 相比，Tool Search Tool 保留了高达 191,300 个上下文 Token 空间。

传统方案：

- 预先加载所有工具定义（50 多个 MCP 工具约占 72K Token）
- 对话历史与系统提示词被迫争夺所剩无几的空间
- 尚未开展任何实质工作，上下文总占用就已达约 77K Token

启用 Tool Search Tool 后：

- 初始仅加载 Tool Search Tool 本身（约 500 Token）
- 执行过程中按需检索工具（3–5 个相关工具，约 3K Token）
- 上下文总占用仅约 8.7K Token，完整保留了 95% 的上下文窗口

这意味着在依然能够访问完整工具库的前提下，Token 消耗骤降了 85%。内部测试同样表明，面对大规模工具库时，MCP 评测准确率获得了大幅跃升：启用 Tool Search Tool 后，Opus 4 的准确率从 49% 提升至 74%，Opus 4.5 则从 79.5% 提升至 88.1%。

### Tool Search Tool 的工作原理

Tool Search Tool 让 Claude 能够动态发现工具，无需一股脑提前加载所有定义。你照常把全部工具定义传给 API，只需将需要按需发现的工具标记上 `defer_loading: true`。被标记为延迟加载的工具初始不会进入 Claude 的上下文——Claude 一开始只能看到 Tool Search Tool 本身，以及所有标记为 `defer_loading: false` 的核心高频工具。

当 Claude 需要特定能力时，它会主动搜索相关工具。Tool Search Tool 返回匹配工具的引用，平台随后将这些引用自动展开为完整工具定义并注入 Claude 的上下文。

例如，当 Claude 需要操作 GitHub 时，它搜索「github」，随后上下文中只会加载 `github.createPullRequest` 和 `github.listIssues`，而不会把 Slack、Jira、Google Drive 里其余 50 多个工具一并塞进来。

如此一来，Claude 既坐拥整个工具库的能力，又只需为实际用到的工具支付 Token 成本。

**关于 Prompt Caching（提示词缓存）的说明**：Tool Search Tool 不会破坏提示词缓存，因为延迟加载的工具在初始提示词阶段完全被排除在外，直到 Claude 发起检索后才追加到上下文中，因此你的系统提示词和核心工具定义依然能够稳定命中缓存。

**实现方式：**

```
{
  "tools": [
    // Include a tool search tool (regex, BM25, or custom)
    {"type": "tool_search_tool_regex_20251119", "name": "tool_search_tool_regex"},

    // Mark tools for on-demand discovery
    {
      "name": "github.createPullRequest",
      "description": "Create a pull request",
      "input_schema": {...},
      "defer_loading": true
    }
    // ... hundreds more deferred tools with defer_loading: true
  ]
}
```

针对 MCP 服务器，你可以对整个服务器开启延迟加载，同时单独让少数高频工具保持常驻加载：

```
{
  "type": "mcp_toolset",
  "mcp_server_name": "google-drive",
  "default_config": {"defer_loading": true}, # defer loading the entire server
  "configs": {
    "search_files": {
"defer_loading": false
    }  // Keep most used tool loaded
  }
}
```

Claude 开发者平台开箱即用地提供了基于正则表达式（regex）和基于 BM25 的检索工具，你也可以结合向量嵌入（embeddings）或其他策略自行实现自定义检索工具。

### 何时使用 Tool Search Tool

与任何架构选型一样，启用 Tool Search Tool 也存在权衡。该机制会在实际调用工具前增加一步检索环节，因此当它带来的上下文节省与准确率提升足以覆盖多出来的检索延迟时，投入产出比最高。

**适用场景：**

- 工具定义总消耗超过 10K Token
- 已经出现工具选择准确率下降的问题
- 正在构建接入多个 MCP 服务器的系统
- 可用工具总数超过 10 个

**收益有限的场景：**

- 工具库规模很小（少于 10 个工具）
- 每次会话都会高频用到全部工具
- 工具定义本身非常精简

## Programmatic Tool Calling（编程式工具调用）

### 面临的挑战

随着业务工作流日趋复杂，传统的自然语言工具调用暴露出两大根本性瓶颈：

- **中间结果造成上下文污染**：当 Claude 需要分析一份 10MB 的日志文件以排查错误模式时，整份日志都会涌入上下文窗口，尽管 Claude 真正想要的只是各类错误的频次汇总。又如跨多张数据表拉取客户资料时，无论记录是否相关，每一条数据都会不断在上下文里堆积。这些中间结果不仅吞噬巨额 Token 预算，甚至可能把真正重要的历史信息挤出上下文窗口。
- **高昂的推理开销与低效的「肉眼汇总」**：每一次工具调用都需要完整跑一轮模型推理。拿到返回结果后，Claude 不得不靠自然语言「肉眼扫描」数据，提取有效信息、推演碎片之间的关联并决定下一步动作。一个包含五次工具调用的流程，意味着五轮独立推理，外加 Claude 反复解析结果、比对数值、归纳结论——既慢又容易出错。

### 我们的解决方案

Programmatic Tool Calling 让 Claude 能够通过编写代码来编排工具调用，而不必依赖一次次零散的 API 往返。Claude 不再逐个发起工具请求、把每份返回结果都灌进上下文，而是直接写一段代码来调用多个工具、在代码内处理输出，并精准控制最终究竟哪些信息才需要进入上下文窗口。

Claude 本身极其擅长写代码。让它用 Python 来显式表达编排逻辑，而不是靠自然语言隐式串接工具调用，能够换来可靠得多、精确得多的控制流——循环、条件分支、数据转换与异常处理全都清清楚楚地写在代码里，而不是含糊地藏在模型的推理过程中。

#### 示例：预算合规性核查

来看一个常见的企业业务问题：「哪些团队成员超出了第三季度（Q3）的差旅预算？」

假设你手头有三个工具：

- `get_team_members(department)` —— 返回指定部门的团队成员列表（含 ID 与职级）
- `get_expenses(user_id, quarter)` —— 返回某位员工在指定季度的报销明细
- `get_budget_by_level(level)` —— 返回对应职级的预算上限

**传统做法**：

- 获取团队成员列表 → 共 20 人
- 逐个拉取每人的 Q3 报销记录 → 20 次工具调用，每次返回 50–100 条明细（机票、酒店、餐饮、收据等）
- 按员工职级拉取对应的预算上限
- 上述所有内容全数灌入 Claude 上下文：累计 2,000+ 条报销明细（50 KB 以上）
- Claude 手动为每位员工累加报销总额、匹配职级预算、逐一比对是否超标
- 结果就是多轮模型往返与惊人的上下文开销

**采用 Programmatic Tool Calling**：

各次工具调用的结果不再直接回传给 Claude，而是由 Claude 编写一段 Python 脚本统一编排整个流程。脚本运行在 Code Execution 工具（隔离沙箱环境）中，每当需要获取业务工具结果时便暂挂等待；你通过 API 返回的工具结果会直接交由脚本代码处理，而不消耗模型上下文。脚本随即继续执行，最终只有脚本输出的精炼结论会呈现在 Claude 面前。

![编程式工具调用（Programmatic Tool Calling）完整执行时序图](../../assets/figures/10-advanced-tool-use/fig-03-zh.svg)

> 图注：Programmatic Tool Calling 让 Claude 可以通过代码编排工具（并支持并发调用），无需逐次与模型进行 API 往返。

以下是 Claude 为该预算核查任务生成的编排代码示例：

```
team = await get_team_members("engineering")

# Fetch budgets for each unique level
levels = list(set(m["level"] for m in team))
budget_results = await asyncio.gather(*[
    get_budget_by_level(level) for level in levels
])

# Create a lookup dictionary: {"junior": budget1, "senior": budget2, ...}
budgets = {level: budget for level, budget in zip(levels, budget_results)}

# Fetch all expenses in parallel
expenses = await asyncio.gather(*[
    get_expenses(m["id"], "Q3") for m in team
])

# Find employees who exceeded their travel budget
exceeded = []
for member, exp in zip(team, expenses):
    budget = budgets[member["level"]]
    total = sum(e["amount"] for e in exp)
    if total > budget["travel_limit"]:
        exceeded.append({
            "name": member["name"],
            "spent": total,
            "limit": budget["travel_limit"]
        })

print(json.dumps(exceeded))
```

Claude 的上下文最终只接收到精简的结果：超支的那两三位员工名单。2,000 多条原始报销明细、中间求和过程以及预算查表全部留在沙箱内消化，完全不占用 Claude 上下文，使进入上下文的数据量从 200KB 原始开销数据骤降至区区 1KB。

由此带来的效率提升十分可观：

- **大幅节省 Token**：将中间结果挡在 Claude 上下文之外后，PTC（Programmatic Tool Calling）显著压低了 Token 消耗。在复杂研究任务中，平均用量从 43,588 Token 降至 27,297 Token，降幅达 37%。
- **显著降低延迟**：每一次 API 往返都要消耗一轮模型推理（数百毫秒至数秒不等）。当 Claude 在单个代码块中编排 20 多次工具调用时，相当于直接省去了 19 轮以上的模型推理——API 会持续驱动工具执行，无需每次都折返模型。
- **提高任务准确率**：借助显式编写的编排代码，Claude 相比在自然语言里硬扛多份工具结果时犯错率大幅降低。在内部知识检索评测中，准确率从 25.6% 提升至 28.5%；在 [GIA 基准测试](https://arxiv.org/abs/2311.12983)中，成绩则从 46.5% 提升至 51.2%。

生产环境的真实工作流充斥着杂乱数据、条件分支和大规模批处理操作。Programmatic Tool Calling 让 Claude 以编程手段稳健驾驭这些复杂度，将注意力聚焦于真正可执行的结论，而非陷入原始数据搬运的泥潭。

### Programmatic Tool Calling 的工作原理

#### 1. 将工具标记为可由代码调用

在 `tools` 列表中加入 `code_execution`，并通过 `allowed_callers` 字段声明允许以编程方式调用的业务工具：

```
{
  "tools": [
    {
      "type": "code_execution_20250825",
      "name": "code_execution"
    },
    {
      "name": "get_team_members",
      "description": "Get all members of a department...",
      "input_schema": {...},
      "allowed_callers": ["code_execution_20250825"] # opt-in to programmatic tool calling
    },
    {
      "name": "get_expenses",
 	...
    },
    {
      "name": "get_budget_by_level",
	...
    }
  ]
}
```

API 会自动把这些工具定义转换为可供 Claude 直接调用的 Python 函数。

#### 2. Claude 编写编排代码

Claude 不再逐个发起零散的工具调用，而是直接生成一段 Python 编排代码：

```
{
  "type": "server_tool_use",
  "id": "srvtoolu_abc",
  "name": "code_execution",
  "input": {
    "code": "team = get_team_members('engineering')\n..." # the code example above
  }
}
```

#### 3. 工具执行而不触及 Claude 的上下文

当沙箱代码调用 `get_expenses()` 时，你的服务端会收到一条附带 `caller` 字段的工具调用请求：

```
{
  "type": "tool_use",
  "id": "toolu_xyz",
  "name": "get_expenses",
  "input": {"user_id": "emp_123", "quarter": "Q3"},
  "caller": {
    "type": "code_execution_20250825",
    "tool_id": "srvtoolu_abc"
  }
}
```

你返回的工具结果会直接送回 Code Execution 环境交由代码处理，不会进入 Claude 的上下文窗口。代码中的每一次工具调用都会按此「请求—响应」机制循环推进。

#### 4. 仅最终结果进入上下文

当整段代码执行完毕后，只有代码的最终标准输出会回传给 Claude：

```
{
  "type": "code_execution_tool_result",
  "tool_use_id": "srvtoolu_abc",
  "content": {
    "stdout": "[{\"name\": \"Alice\", \"spent\": 12500, \"limit\": 10000}...]"
  }
}
```

这就是 Claude 最终看到的全部内容，中间遍历处理的 2,000 多条报销明细丝毫不占上下文。

### 何时使用 Programmatic Tool Calling

Programmatic Tool Calling 会在工作流中增加一步代码执行环节。当它在 Token 节省、延迟优化和准确率提升方面带来的红利足够可观时，这一额外步骤便物超所值。

**最具价值的场景：**

- 处理大规模数据集，且最终只需要聚合指标或精简摘要
- 执行包含三个及以上相互依赖工具调用的多步骤工作流
- 需要在 Claude 看到结果之前，先对工具返回数据做过滤、排序或格式转换
- 希望避免无关的中间原始数据干扰 Claude 的后续推理
- 对大量对象执行并发操作（例如批量巡检 50 个服务端点）

**收益有限的场景：**

- 简单的单次工具调用
- 需要 Claude 完整审阅所有中间结果并据此展开深度推理的任务
- 返回数据量极小的轻量级快速查询

## Tool Use Examples（工具调用示例）

### 面临的挑战

JSON Schema 非常擅长定义数据结构——字段类型、必填项、允许的枚举值——但它无法表达真实世界的使用模式：什么时候该填可选参数、哪些字段应该成组出现，或者你的 API 遵循哪些约定俗成的格式。

以一个客服工单创建 API 为例：

```
{
  "name": "create_ticket",
  "input_schema": {
    "properties": {
      "title": {"type": "string"},
      "priority": {"enum": ["low", "medium", "high", "critical"]},
      "labels": {"type": "array", "items": {"type": "string"}},
      "reporter": {
        "type": "object",
        "properties": {
          "id": {"type": "string"},
          "name": {"type": "string"},
          "contact": {
            "type": "object",
            "properties": {
              "email": {"type": "string"},
              "phone": {"type": "string"}
            }
          }
        }
      },
      "due_date": {"type": "string"},
      "escalation": {
        "type": "object",
        "properties": {
          "level": {"type": "integer"},
          "notify_manager": {"type": "boolean"},
          "sla_hours": {"type": "integer"}
        }
      }
    },
    "required": ["title"]
  }
}
```

这份 Schema 虽然定义了合法的数据结构，却留下了好几个悬而未决的关键疑问：

- **格式歧义**：`due_date` 到底应该传 `"2024-11-06"`、`"Nov 6, 2024"`，还是 `"2024-11-06T00:00:00Z"`？
- **ID 命名规范**：`reporter.id` 是标准 UUID、`"USR-12345"`，还是纯数字 `"12345"`？
- **嵌套结构的使用时机**：Claude 什么时候应该填充 `reporter.contact`？
- **参数间的联动关系**：`escalation.level` 和 `escalation.sla_hours` 应当如何与 `priority` 对应？

正是这些悬而未决的歧义，常常导致工具调用格式不规范、参数传递五花八门。

### 我们的解决方案

Tool Use Examples 允许你直接在工具定义中嵌入具体的调用示例。不再只靠干巴巴的 Schema 约束，而是直接向 Claude 展示地道的使用范式：

```
{
    "name": "create_ticket",
    "input_schema": { /* same schema as above */ },
    "input_examples": [
      {
        "title": "Login page returns 500 error",
        "priority": "critical",
        "labels": ["bug", "authentication", "production"],
        "reporter": {
          "id": "USR-12345",
          "name": "Jane Smith",
          "contact": {
            "email": "jane@acme.com",
            "phone": "+1-555-0123"
          }
        },
        "due_date": "2024-11-06",
        "escalation": {
          "level": 2,
          "notify_manager": true,
          "sla_hours": 4
        }
      },
      {
        "title": "Add dark mode support",
        "labels": ["feature-request", "ui"],
        "reporter": {
          "id": "USR-67890",
          "name": "Alex Chen"
        }
      },
      {
        "title": "Update API documentation"
      }
    ]
  }
```

仅仅通过这三个示例，Claude 就能一眼领会：

- **格式约定**：日期采用 `YYYY-MM-DD`，用户 ID 遵循 `USR-XXXXX` 格式，标签使用短横线连接的小写形式（kebab-case）
- **嵌套对象写法**：如何构造 `reporter` 对象及其内嵌的 `contact` 子对象
- **可选参数的联动规律**：严重故障（critical bug）需要填写完整联系方式并附带严格 SLA 的升级配置；功能需求（feature request）只需填报告人，无需联系方式和升级配置；内部常规任务则只需填写标题即可

在我们自己的内部测试中，补充 Tool Use Examples 后，复杂参数处理的准确率从 72% 一举跃升至 90%。

### 何时使用 Tool Use Examples

Tool Use Examples 会增加工具定义的 Token 开销，因此最适合用在准确率提升足以覆盖这部分额外成本的场景。

**最具价值的场景：**

- 存在复杂嵌套对象结构，仅靠合法 JSON 无法保证业务语义正确
- 工具包含大量可选参数，且参数的组合取舍极具业务讲究
- API 带有无法用 JSON Schema 表达的领域专属惯例
- 存在功能相近的工具，需要通过示例界定各自适用边界（例如 `create_ticket` 与 `create_incident`）

**收益有限的场景：**

- 用法一目了然的简单单参数工具
- URL、电子邮箱等 Claude 本就熟知的通用标准格式
- 本身就可以通过 JSON Schema 约束直接解决的常规校验问题

## 最佳实践

打造能够操作真实世界的 Agent，意味着必须同时攻克规模、复杂度与精准度三大难关。上述三项特性分别瞄准了工具调用工作流中的不同瓶颈，相辅相成。以下介绍如何将它们有机结合。

### 分层渐进地启用特性

并非每个 Agent、每项任务都需要一股脑全开这三项特性。建议先对准当前最大的瓶颈下手：

- 工具定义撑爆上下文 → 启用 Tool Search Tool
- 海量中间结果污染上下文 → 启用 Programmatic Tool Calling
- 参数频频出错、调用格式畸形 → 补充 Tool Use Examples

这种有的放矢的策略能让你直击制约 Agent 性能的核心短板，避免在一开始就引入不必要的复杂度。

随后再按需逐层叠加其他能力。三者天然互补：Tool Search Tool 确保「找对工具」，Programmatic Tool Calling 确保「高效执行」，Tool Use Examples 则确保「准确传参」。

### 配置 Tool Search Tool 以提升检索效果

工具检索器会基于工具名称和描述进行匹配，因此清晰、富有信息量的定义能显著提升检索命中率。

```
// Good
{
    "name": "search_customer_orders",
    "description": "Search for customer orders by date range, status, or total amount. Returns order details including items, shipping, and payment info."
}

// Bad
{
    "name": "query_db_orders",
    "description": "Execute order query"
}
```

在系统提示词中给出整体能力概览，让 Claude 清楚自己手头都有哪些领域的工具可搜：

```
You have access to tools for Slack messaging, Google Drive file management,
Jira ticket tracking, and GitHub repository operations. Use the tool search
to find specific capabilities.
```

将最常用的 3 到 5 个核心工具保持常驻加载，其余全部设为延迟加载。这样既保证了高频操作的零延迟即刻可用，又兼顾了长尾工具的按需动态发现。

### 配置 Programmatic Tool Calling 以保障正确执行

由于 Claude 需要编写代码来解析工具输出，务必在工具描述中把返回值结构写清楚，以便 Claude 写出准确无误的解析逻辑：

```
{
    "name": "get_orders",
    "description": "Retrieve orders for a customer.
Returns:
    List of order objects, each containing:
    - id (str): Order identifier
    - total (float): Order total in USD
    - status (str): One of 'pending', 'shipped', 'delivered'
    - items (list): Array of {sku, quantity, price}
    - created_at (str): ISO 8601 timestamp"
}
```

以下两类工具特别适合开启编程式编排调用：

- 支持并行执行的工具（彼此独立的操作）
- 支持安全重试的操作（具备幂等性）

### 配置 Tool Use Examples 以提升参数准确率

编写调用示例时，应聚焦于消除行为歧义：

- 使用贴近真实业务的数据（真实的城市名、合理的价格数值，切忌用 `"string"` 或 `"value"` 这类占位符敷衍）
- 覆盖不同完备程度：同时展示极简调用、部分填充与全量参数三种范式
- 保持精炼克制：每个工具提供 1 到 5 个示例即可
- 紧扣歧义点：只针对单看 Schema 容易产生误解的用法补充示例

## 快速上手

上述三项特性目前均已开放 Beta 公测。只需在请求中添加对应的 beta 请求头并配置所需工具即可启用：

```
client.beta.messages.create(
    betas=["advanced-tool-use-2025-11-20"],
    model="claude-sonnet-4-5-20250929",
    max_tokens=4096,
    tools=[
        {"type": "tool_search_tool_regex_20251119", "name": "tool_search_tool_regex"},
        {"type": "code_execution_20250825", "name": "code_execution"},
        # Your tools with defer_loading, allowed_callers, and input_examples
    ]
)
```

完整的 API 文档与 SDK 实战示例请参阅以下链接：

- Tool Search Tool：[官方文档](https://platform.claude.com/docs/en/agents-and-tools/tool-use/tool-search-tool)与[实战指南（Cookbook）](https://github.com/anthropics/claude-cookbooks/blob/main/tool_use/tool_search_with_embeddings.ipynb)
- Programmatic Tool Calling：[官方文档](https://platform.claude.com/docs/en/agents-and-tools/tool-use/programmatic-tool-calling)与[实战指南（Cookbook）](https://github.com/anthropics/claude-cookbooks/blob/main/tool_use/programmatic_tool_calling_ptc.ipynb)
- Tool Use Examples：[官方文档](https://platform.claude.com/docs/en/agents-and-tools/tool-use/implement-tool-use#providing-tool-use-examples)

这三项特性推动工具调用从简单的函数触发迈向了智能化编排。当 Agent 开始承接横跨数十种工具与海量数据集的复杂工作流时，动态发现、高效执行与精准调用将成为不可或缺的基石。

我们热切期待看到你用它们构建出令人惊艳的应用。
