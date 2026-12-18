# 用代码执行驾驭 MCP：构建更高效的 Agent

> **原文来源**：[Code execution with MCP: Building more efficient agents](https://www.anthropic.com/research/code-execution-with-mcp)  
> **发布日期**：2025-11-04 · **版权归属**：Anthropic, PBC  
> **译注说明**：本文依据 Anthropic 官方原文完整精译，供中英双语工程研读使用。英文原文版权归 Anthropic, PBC 所有。

---

[Model Context Protocol（MCP，模型上下文协议）](https://modelcontextprotocol.io/)是一套用于将 AI Agent 与外部系统相连的开放标准。过去，把 Agent 接入各类工具与数据源往往需要针对每一组搭配手写定制集成，由此带来的碎片化与重复造轮子，让真正互联互通的规模化系统举步维艰。MCP 提供了一套通用协议——开发者只需在 Agent 中实现一次 MCP，就能直接解锁一整片繁荣的集成生态。

自 2024 年 11 月发布以来，MCP 的普及势如破竹：社区已涌现出数千个 [MCP 服务器](https://github.com/modelcontextprotocol/servers)，各大主流编程语言均已配备完善的 [SDK](https://modelcontextprotocol.io/docs/sdk)，业界也将 MCP 奉为连接 Agent 与外部工具及数据的事实标准。

如今，开发者动辄就会为 Agent 接入横跨几十个 MCP 服务器的数百乃至数千个工具。然而，随着接入工具数量水涨船高，预先加载全部工具定义、并让所有中间结果反复穿行上下文窗口的做法，正不断拖慢 Agent 响应速度并推高运行成本。

本文将探讨如何借助代码执行（code execution），让 Agent 以远高于传统方式的效率与 MCP 服务器交互——在驾驭更多工具的同时，消耗更少的 Token。

## 工具带来的过量 Token 消耗拖慢了 Agent 效率

随着 MCP 使用规模的扩大，有两类常见模式会显著推高 Agent 的成本与延迟：

1. 工具定义撑爆上下文窗口；
2. 工具调用的中间结果消耗大量额外 Token。

### 1. 工具定义撑爆上下文窗口

绝大多数 MCP 客户端都会在一开始就把所有工具定义一股脑直接塞进上下文，以直接工具调用语法暴露给模型。这些工具定义大致如下所示：

```
gdrive.getDocument
     Description: Retrieves a document from Google Drive
     Parameters:
                documentId (required, string): The ID of the document to retrieve
                fields (optional, string): Specific fields to return
     Returns: Document object with title, body content, metadata, permissions, etc.
```

```
salesforce.updateRecord
    Description: Updates a record in Salesforce
    Parameters:
               objectType (required, string): Type of Salesforce object (Lead, Contact,      Account, etc.)
               recordId (required, string): The ID of the record to update
               data (required, object): Fields to update with their new values
     Returns: Updated record object with confirmation
```

工具描述会不断蚕食上下文窗口空间，拉长响应耗时并推升费用。当 Agent 挂载了上千个工具时，甚至还没开始读用户的第一句话，模型就得先硬吞几十万个 Token。

### 2. 工具中间结果消耗额外 Token

大多数 MCP 客户端都采用让模型直接调用 MCP 工具的模式。举个例子，你可能向 Agent 下达指令：「从 Google Drive 下载我的会议纪要，然后添加到 Salesforce 的销售线索里。」

模型随后会发出如下调用：

```
TOOL CALL: gdrive.getDocument(documentId: "abc123")
        → returns "Discussed Q4 goals...\n[full transcript text]"
           (loaded into model context)

TOOL CALL: salesforce.updateRecord(
			objectType: "SalesMeeting",
			recordId: "00Q5f000001abcXYZ",
  			data: { "Notes": "Discussed Q4 goals...\n[full transcript text written out]" }
		)
		(model needs to write entire transcript into context again)
```

每一份中间结果都必须经由模型中转。在这个例子中，整份会议逐字稿足足流经模型两遍——先读进来，再原样写出去。如果是一场长达两小时的销售会议，光这一来一回就得多耗费 50,000 个 Token；碰到更庞大的文档，甚至可能直接撑破上下文窗口上限，导致整个工作流崩溃。

此外，面对长文档或复杂数据结构时，模型在工具调用之间人工「搬运拷贝」数据，也更容易出现抄漏或改错的失误。

![展示 MCP 客户端、MCP 服务器与 LLM 之间消息循环交互方式的架构示意图。](https://assets.claude.com/9ecf165020005c09a22a9472cee6309555485619.png?w=2560&q=70&fm=webp&fit=max)

> 图注：传统 MCP 客户端会将所有工具定义装入模型上下文窗口，并维持一个消息循环，使每一次工具调用与返回结果都在各步操作之间反复经过模型。

## 用代码执行驾驭 MCP，显著提升上下文效率

如今，为 Agent 配备代码执行环境已越来越普及，这为我们提供了一条破局之道：将 MCP 服务器封装为代码 API，而非直接的工具调用，让 Agent 通过编写代码来与 MCP 服务器交互。这一思路一举化解了上述两大痛点：Agent 只需按需加载真正要用到的工具，并可在代码执行环境内直接处理数据，再将精炼后的结果交还给模型。

实现这种封装的方式有多种。其中一种直观做法，是将所有已连接 MCP 服务器的可用工具生成为一棵文件目录树。下面以 TypeScript 实现为例：

```
servers
├── google-drive
│   ├── getDocument.ts
│   ├── ... (other tools)
│   └── index.ts
├── salesforce
│   ├── updateRecord.ts
│   ├── ... (other tools)
│   └── index.ts
└── ... (other servers)
```

随后，每个工具各自对应一个独立的代码文件，形如：

```
// ./servers/google-drive/getDocument.ts
import { callMCPTool } from "../../../client.js";

interface GetDocumentInput {
  documentId: string;
}

interface GetDocumentResponse {
  content: string;
}

/* Read a document from Google Drive */
export async function getDocument(input: GetDocumentInput): Promise<GetDocumentResponse> {
  return callMCPTool<GetDocumentResponse>('google_drive__get_document', input);
}
```

前面那个「从 Google Drive 搬运会议纪要到 Salesforce」的例子，瞬间就变成了一段清爽简洁的代码：

```
// Read transcript from Google Docs and add to Salesforce prospect
import * as gdrive from './servers/google-drive';
import * as salesforce from './servers/salesforce';

const transcript = (await gdrive.getDocument({ documentId: 'abc123' })).content;
await salesforce.updateRecord({
  objectType: 'SalesMeeting',
  recordId: '00Q5f000001abcXYZ',
  data: { Notes: transcript }
});
```

Agent 通过浏览文件系统来自主发现工具：先列出 `./servers/` 目录查看当前接入了哪些服务器（如 `google-drive` 和 `salesforce`），再只打开所需工具对应的具体文件（如 `getDocument.ts` 和 `updateRecord.ts`）以了解接口签名。这样一来，Agent 只加载当前任务真正需要的工具定义，直接将上下文用量从 150,000 Token 压低至 2,000 Token——**时间和成本双双节省 98.7%**。

Cloudflare 也[发表了高度相似的研究发现](https://blog.cloudflare.com/code-mode/)，并将这种「用代码执行驱动 MCP」的模式命名为「Code Mode」。背后的核心洞见如出一辙：LLM 天生擅长写代码，开发者应当充分借力这项长板，让 Agent 以更高效的方式与 MCP 服务器协作。

## 代码执行结合 MCP 的核心优势

用代码执行驾驭 MCP，能够让 Agent 按需加载工具、在数据抵达模型前完成前置过滤，并在单步之内执行复杂逻辑，从而极大提升上下文利用率。除此之外，这种架构还在隐私安全与状态管理方面带来了显著收益。

### 渐进式披露（Progressive Disclosure）

大模型非常擅长浏览和导航文件系统。把工具以代码文件的形式组织在目录树中，模型便可以按需翻阅工具定义，而不必在开场时被迫通读全部说明书。

另一种替代或互补方案，是在服务端提供一个 `search_tools` 工具来按关键词检索相关定义。例如在操作前文提到的 Salesforce 服务器时，Agent 只需搜索「salesforce」，即可只加载当前任务所需的子集。若在 `search_tools` 中进一步增加「详略程度」参数（允许 Agent 按需选择仅返回工具名、返回名称与简介，或是返回包含完整 Schema 的全量定义），还能帮 Agent 更精细地节省上下文并快速定位工具。

### 上下文高效的工具返回结果

面对海量数据集，Agent 可以直接在代码里完成筛选与转换，再输出精简结果。不妨看看读取一张包含 10,000 行记录的电子表格的场景：

```
// Without code execution - all rows flow through context
TOOL CALL: gdrive.getSheet(sheetId: 'abc123')
        → returns 10,000 rows in context to filter manually

// With code execution - filter in the execution environment
const allRows = await gdrive.getSheet({ sheetId: 'abc123' });
const pendingOrders = allRows.filter(row =>
  row["Status"] === 'pending'
);
console.log(`Found ${pendingOrders.length} pending orders`);
console.log(pendingOrders.slice(0, 5)); // Only log first 5 for review
```

最终呈现在 Agent 眼前的只有 5 行样本，而不是 10,000 行原始数据。同样的思路也完全适用于数据聚合、跨多数据源关联（join）或抽取特定字段——一切都在沙箱内干净利落地完成，丝毫不让上下文窗口膨胀。

#### 更强大且更省上下文的控制流

循环、条件判断和错误处理都可以用成熟直观的编程语言模式来写，不再需要用 Agent 循环一步步拼接零散的工具调用。例如，当你需要轮询等待 Slack 里的部署完成通知时，Agent 可以直接写出如下代码：

```
let found = false;
while (!found) {
  const messages = await slack.getChannelHistory({ channel: 'C123456' });
  found = messages.some(m => m.text.includes('deployment complete'));
  if (!found) await new Promise(r => setTimeout(r, 5000));
}
console.log('Deployment notification received');
```

比起在 Agent 主循环里一遍遍交替调用 MCP 工具和等待休眠指令，这种写法高效得多。

不仅如此，把整棵条件判断树写进代码直接执行，还能大幅削减「首 Token 延迟（time to first token）」：Agent 无需苦等模型走一轮推理去评估一条 `if` 语句，直接交给代码执行环境瞬间裁决即可。

### 保护隐私的数据操作

当 Agent 通过代码执行调用 MCP 时，中间结果默认留在代码执行环境内部。模型只能看到你显式打印或返回的内容——这意味着你不希望暴露给模型的数据，可以顺畅流经整个业务工作流，却自始至终不会踏入模型的上下文窗口一步。

针对安全敏感度更高的业务负载，Agent 运行框架（harness）还可以自动对敏感数据进行脱敏令牌化（tokenize）。举例来说，假设你需要把一份电子表格里的客户联系方式批量导入 Salesforce，Agent 写出如下代码：

```
const sheet = await gdrive.getSheet({ sheetId: 'abc123' });
for (const row of sheet.rows) {
  await salesforce.updateRecord({
    objectType: 'Lead',
    recordId: row.salesforceId,
    data: {
      Email: row.email,
      Phone: row.phone,
      Name: row.name
    }
  });
}
console.log(`Updated ${sheet.rows.length} leads`);
```

MCP 客户端会在数据到达模型之前拦截其中的 PII（个人身份信息）并将其替换为脱敏占位符：

```
// What the agent would see, if it logged the sheet.rows:
[
  { salesforceId: '00Q...', email: '[EMAIL_1]', phone: '[PHONE_1]', name: '[NAME_1]' },
  { salesforceId: '00Q...', email: '[EMAIL_2]', phone: '[PHONE_2]', name: '[NAME_2]' },
  ...
]
```

随后，当这些数据被传入下一个 MCP 工具调用时，MCP 客户端会通过内部映射表将其自动还原（untokenize）。于是，真实的邮箱、电话号码与客户姓名直接从 Google Sheets 流向了 Salesforce，全程绕过了大模型。这不仅能防止 Agent 意外将敏感信息打印到日志中或纳入推理处理，还能让你借此建立确定性的安全边界规则，精准管控各类数据允许从哪来、流向哪去。

### 状态持久化与 Skills 复用

具备文件系统读写权限的代码执行环境，让 Agent 能够跨操作持久化维护状态。Agent 可以把中间产出落盘到文件中，从而支持断点续跑与进度追踪：

```
const leads = await salesforce.query({
  query: 'SELECT Id, Email FROM Lead LIMIT 1000'
});
const csvData = leads.map(l => `${l.Id},${l.Email}`).join('\n');
await fs.writeFile('./workspace/leads.csv', csvData);

// Later execution picks up where it left off
const saved = await fs.readFile('./workspace/leads.csv', 'utf-8');
```

更进一步，Agent 还能将自己写好的有效代码沉淀为可复用的函数。一旦针对某类任务跑通了一套实现，就可以直接保存下来供日后反复调用：

```
// In ./skills/save-sheet-as-csv.ts
import * as gdrive from './servers/google-drive';
export async function saveSheetAsCsv(sheetId: string) {
  const data = await gdrive.getSheet({ sheetId });
  const csv = data.map(row => row.join(',')).join('\n');
  await fs.writeFile(`./workspace/sheet-${sheetId}.csv`, csv);
  return `./workspace/sheet-${sheetId}.csv`;
}

// Later, in any agent execution:
import { saveSheetAsCsv } from './skills/save-sheet-as-csv';
const csvPath = await saveSheetAsCsv('abc123');
```

这与 [Skills](https://docs.claude.com/en/docs/agents-and-tools/agent-skills/overview) 的理念不谋而合——所谓 Skills，正是打包了可复用指令、脚本与资源的文件夹，帮助模型在特定专业任务上越做越好。为这些沉淀下来的函数配上一份 `SKILL.md` 文件，就能形成可供模型随时查阅与调用的结构化技能。假以时日，你的 Agent 便能不断积攒起一套高阶能力工具箱，自主演进出最契合自身工作方式的脚手架。

不过也要注意，引入代码执行本身也会带来新的工程复杂度。运行 Agent 生成的代码需要搭建安全可靠的执行环境，配备完善的[沙箱隔离（sandboxing）](https://www.anthropic.com/engineering/claude-code-sandboxing)、资源配额限制与运行监控。这些基础设施会增加运维负担和安全治理成本，而传统直接工具调用则无需操心这些。因此，在架构决策时，需要将代码执行带来的红利（更低 Token 成本、更短延迟与更强工具组合能力）与对应的基础设施投入综合权衡。

## 总结

MCP 为 Agent 接入海量外部工具与系统奠定了通用协议基石。然而，一旦挂载的服务器数量过多，工具定义与中间结果所吞噬的巨量 Token 就会严重拖累 Agent 的运行效率。

尽管上下文管理、工具组合编排、状态持久化这些问题在 AI 时代看起来颇为新颖，但软件工程领域早已沉淀出成熟解法。代码执行正是把这些久经考验的工程范式引入 Agent 体系，让模型得以运用熟悉的编程结构，以极高效率与 MCP 服务器协同工作。如果你在自己的系统中落地了这一方案，欢迎将你的实践心得分享给 [MCP 社区](https://modelcontextprotocol.io/community/communication)。
