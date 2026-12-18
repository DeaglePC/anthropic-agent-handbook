# 超越权限弹窗：用沙箱让 Claude Code 更安全也更自主

> **原文出处**：[Beyond permission prompts: making Claude Code more secure and autonomous](https://www.anthropic.com/research/claude-code-sandboxing)  
> **发布日期**：2025-10-20 · **版权归属**：Anthropic, PBC  
> **译注说明**：本文依据 Anthropic 官方英文原文精译整理，供中英双语工程学习与研究参考。原文完整版权归 Anthropic, PBC 所有。

---

在 [Claude Code](https://www.claude.com/product/claude-code) 中，Claude 可以与你并肩编写、测试和调试代码——它能够浏览代码库、修改多个文件，并运行命令验证自己的工作。赋予 Claude 如此高权限的代码库与文件访问能力难免引入风险，在遭遇提示词注入（Prompt Injection）时尤其如此。

为应对这一挑战，我们在 Claude Code 中推出了两项基于沙箱（Sandboxing）的新功能。两者旨在为开发者提供更安全的工作环境，同时让 Claude 能够以更少的权限弹窗、更高的自主性运行。根据我们的内部使用数据，启用沙箱可以在保障安全的前提下将权限弹窗减少 84%。通过划定明确边界让 Claude 在其内自由工作，这两项功能同时提升了安全性与 Agent 自主能力。

## 保障 Claude Code 用户安全

Claude Code 采用基于权限的安全模型：默认处于只读状态，这意味着它在修改文件或执行任何命令之前都会向用户请求授权。当然也有例外：我们会自动放行 `echo`、`cat` 等安全命令，但绝大多数操作仍需要人工显式批准。

反复点击「批准」会拖慢开发节奏，还容易引发「审批疲劳（approval fatigue）」——用户逐渐不再仔细核查自己批准的内容，反而导致开发过程变得更不安全。

为此，我们为 Claude Code 推出了沙箱机制。

## 沙箱机制（Sandboxing）：更安全、更自主的方案

沙箱机制预先划定清晰边界，让 Claude 可以在边界内更自由地工作，而无需对每一步操作逐一申请权限。启用沙箱后，权限弹窗会大幅减少，同时安全性也显著提高。

我们的沙箱方案基于操作系统底层原语构建，同时强制执行两道隔离边界：

1. **文件系统隔离（Filesystem isolation）**：确保 Claude 只能访问或修改指定目录。这对于防止遭遇提示词注入的 Claude 篡改敏感系统文件尤为关键。
2. **网络隔离（Network isolation）**：确保 Claude 只能连接到经过批准的服务器。这可以防止遭遇提示词注入的 Claude 外泄敏感信息或下载恶意软件。

需要特别强调的是，真正有效的沙箱必须**同时**具备文件系统隔离与网络隔离。如果没有网络隔离，被攻陷的 Agent 依然可以将 SSH 密钥等敏感文件外传；而如果没有文件系统隔离，被攻陷的 Agent 则可以轻松逃逸沙箱并重新获得网络访问权限。正是将两项技术结合起来，我们才能为 Claude Code 用户带来既更安全又更高效的 Agent 开发体验。

### Claude Code 中的两项新沙箱功能

#### 沙箱化 Bash 工具：免权限弹窗的安全 Bash 执行

我们推出了[全新的沙箱运行时（sandbox runtime）](https://docs.claude.com/en/docs/claude-code/sandboxing)（目前以 Beta 研究预览版提供），让你无需承担启动和管理容器的额外开销，即可精确定义 Agent 可访问的目录与网络主机。它可用于隔离任意进程、Agent 和 MCP 服务器，我们也已将其作为[开源研究预览版](https://github.com/anthropic-experimental/sandbox-runtime)发布。

在 Claude Code 中，我们使用这一运行时来对 Bash 工具实施沙箱隔离，使 Claude 能够在你设定的边界内运行命令。在安全沙箱内部，Claude 可以更自主地工作，无需弹出权限确认框即可安全执行命令。一旦 Claude 尝试访问沙箱**之外**的资源，你会立即收到通知，并自行决定是否放行。

该沙箱构建在操作系统级原语之上，例如 [Linux bubblewrap](https://github.com/containers/bubblewrap) 和 macOS Seatbelt，从而在操作系统层面强制执行隔离限制。这些限制不仅覆盖 Claude Code 的直接操作，还覆盖命令派生出的所有脚本、程序及子进程。如前所述，该沙箱同时强制执行两项隔离：

1. **文件系统隔离**：允许对当前工作目录进行读写，同时禁止修改工作目录以外的任何文件。
2. **网络隔离**：仅允许通过连接到沙箱外部代理服务器的 Unix Domain Socket 访问互联网。该代理服务器会强制限制进程可连接的域名，并在请求新域名时交由用户确认。如果你需要更高等级的安全防护，我们还支持自定义该代理，对出站流量实施任意定制规则。

这两大组件均高度可配置：你可以轻松指定允许或禁止访问的特定文件路径与域名。

![此图展示 Claude Code 中沙箱隔离的工作原理。](https://assets.claude.com/0d1c612947c798aef48e6ab4beb7e8544da9d41a.png?w=2560&q=70&fm=webp&fit=max)

图注：Claude Code 的沙箱架构通过文件系统与网络双重控制隔离代码执行，自动放行安全操作、拦截恶意行为，仅在必要时请求人工授权。

沙箱机制确保即便提示词注入得手，其影响也会被完全限制在隔离边界内，不会危及用户的整体安全。如此一来，被劫持的 Claude Code 既无法窃取你的 SSH 密钥，也无法回连攻击者的服务器。

要体验此功能，只需在 Claude Code 中运行 `/sandbox`，并查阅[更多技术细节](https://docs.claude.com/en/docs/claude-code/sandboxing)以了解我们的安全模型。

为了帮助其他团队更容易地构建更安全的 Agent，我们已将该功能[开源](https://github.com/anthropic-experimental/sandbox-runtime)。我们建议其他团队也考虑在自己的 Agent 中引入这项技术，以全面加固安全防线。

#### Claude Code 网页版：在云端安全运行 Claude Code

今天，我们还同步发布了 [Claude Code 网页版（Claude Code on the web）](https://docs.claude.com/en/docs/claude-code/claude-code-on-the-web)，支持用户在云端的独立沙箱中运行 Claude Code。Claude Code 网页版会在专属隔离沙箱中运行每一个会话，使其能够在安全可控的环境中获得对该服务器的完整访问权限。我们在设计这一沙箱时确保敏感凭据（例如 Git 凭据或签名密钥）绝不会与 Claude Code 共处于沙箱内部。这样一来，即便沙箱中运行的代码遭到攻陷，用户也不会遭受进一步损失。

Claude Code 网页版通过一套定制代理服务透明地处理所有 Git 交互。在沙箱内部，Git 客户端使用定制的作用域受限凭据（scoped credential）向该代理进行身份认证。代理服务会校验该凭据以及本次 Git 交互的具体内容（例如确认仅推送到预先配置的分支），随后再附加真实的认证令牌并将请求发送至 GitHub。

![此图展示 Claude Code 网页版如何通过定制代理处理所有 Git 交互。](https://assets.claude.com/e8f66bcf73d9d23cae67e67776b2d31373c13050.png?w=2560&q=70&fm=webp&fit=max)

图注：Claude Code 的 Git 集成通过安全代理路由所有命令，逐一校验认证令牌、分支名称与目标仓库——在保障版本控制工作流顺畅的同时，有效防止未授权推送。

## 快速上手

全新的沙箱化 Bash 工具与 Claude Code 网页版，为借助 Claude 开展工程工作的开发者带来了安全性与生产力的双重跃升。

立即开始使用这些工具：

1. 在 Claude Code 中运行 `/sandbox`，并参阅[我们的文档](https://docs.claude.com/en/docs/claude-code/sandboxing)了解沙箱配置方法。
2. 前往 [claude.com/code](http://claude.ai/code) 体验 Claude Code 网页版。

如果你正在构建自己的 Agent，也欢迎查看我们的[开源沙箱运行时代码](https://github.com/anthropic-experimental/sandbox-runtime)，并考虑将其集成到你的项目中。我们期待看到你的作品。

如需进一步了解 Claude Code 网页版，请参阅我们的[发布博客文章](https://www.anthropic.com/news/claude-code-on-the-web)。
