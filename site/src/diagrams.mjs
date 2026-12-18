/**
 * Bespoke editorial architectural SVG plates (00 overview + 01-06 stage diagrams).
 * Styled exclusively with semantic CSS custom properties so they render crisply
 * in both Editorial Paper Light and Precision Graphite Dark themes.
 * Used as automatic fallback whenever a raster PNG has not yet been generated.
 */

export const STAGE_SVG_PLATES = {
  '00': `
<svg viewBox="0 0 1200 620" role="img" aria-label="Anthropic AI Agent 工程全书六阶段全景架构图" xmlns="http://www.w3.org/2000/svg" class="plate-svg">
  <defs>
    <marker id="arr00" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 1 1 L 9 5 L 1 9" fill="none" stroke="var(--ink-2)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
    </marker>
    <marker id="arr00-acc" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 1 1 L 9 5 L 1 9" fill="none" stroke="var(--accent)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
    </marker>
  </defs>
  <rect x="0" y="0" width="1200" height="620" fill="var(--bg-surface)"/>
  <g stroke="var(--border-hairline)" stroke-width="1">
    <line x1="40" y1="76" x2="1160" y2="76"/>
    <line x1="40" y1="548" x2="1160" y2="548"/>
  </g>
  <text x="48" y="46" font-family="var(--font-serif)" font-size="22" font-weight="600" fill="var(--ink-1)">Anthropic AI Agent 工程全书 · 六阶段演进架构全景</text>
  <text x="48" y="66" font-family="var(--font-mono)" font-size="12" fill="var(--ink-3)">PLATE 00   26 OFFICIAL ARTICLES   FROM SINGLE LOOP TO FRONTIER SCALE</text>
  <text x="1152" y="54" text-anchor="end" font-family="var(--font-mono)" font-size="12" fill="var(--accent)">01 → 26</text>

  <!-- Row 1: Stage 01, 02, 03 -->
  <g transform="translate(48, 108)">
    <rect width="340" height="176" rx="4" fill="var(--bg-canvas)" stroke="var(--border-strong)" stroke-width="1.2"/>
    <line x1="0" y1="40" x2="340" y2="40" stroke="var(--border-hairline)"/>
    <text x="16" y="25" font-family="var(--font-mono)" font-size="12" font-weight="600" fill="var(--accent)">STAGE 01</text>
    <text x="92" y="25" font-family="var(--font-serif)" font-size="15" font-weight="600" fill="var(--ink-1)">基础架构与上手</text>
    <text x="324" y="25" text-anchor="end" font-family="var(--font-mono)" font-size="11" fill="var(--ink-3)">01–04</text>
    <rect x="20" y="58" width="90" height="36" rx="3" fill="var(--bg-surface)" stroke="var(--ink-2)" stroke-width="1.2"/>
    <text x="65" y="80" text-anchor="middle" font-family="var(--font-sans)" font-size="12" fill="var(--ink-1)">工作流编排</text>
    <line x1="110" y1="76" x2="132" y2="76" stroke="var(--ink-2)" stroke-width="1.2" marker-end="url(#arr00)"/>
    <rect x="136" y="58" width="84" height="36" rx="3" fill="var(--bg-surface)" stroke="var(--accent)" stroke-width="1.4"/>
    <text x="178" y="80" text-anchor="middle" font-family="var(--font-sans)" font-size="12" font-weight="600" fill="var(--ink-1)">Agent 循环</text>
    <line x1="220" y1="76" x2="242" y2="76" stroke="var(--ink-2)" stroke-width="1.2" marker-end="url(#arr00)"/>
    <rect x="246" y="58" width="74" height="36" rx="3" fill="var(--bg-surface)" stroke="var(--ink-2)" stroke-width="1.2"/>
    <text x="283" y="80" text-anchor="middle" font-family="var(--font-sans)" font-size="12" fill="var(--ink-1)">多 Agent</text>
    <text x="20" y="122" font-family="var(--font-sans)" font-size="12" fill="var(--ink-2)">• 5 种可组合工作流 vs 自主循环边界</text>
    <text x="20" y="144" font-family="var(--font-sans)" font-size="12" fill="var(--ink-2)">• Claude Code 实践与 Agent SDK 闭环</text>
    <text x="20" y="164" font-family="var(--font-mono)" font-size="11" fill="var(--ink-3)">Gather Context → Act → Verify → Repeat</text>
  </g>

  <line x1="388" y1="196" x2="424" y2="196" stroke="var(--ink-2)" stroke-width="1.5" marker-end="url(#arr00)"/>

  <g transform="translate(430, 108)">
    <rect width="340" height="176" rx="4" fill="var(--bg-canvas)" stroke="var(--border-strong)" stroke-width="1.2"/>
    <line x1="0" y1="40" x2="340" y2="40" stroke="var(--border-hairline)"/>
    <text x="16" y="25" font-family="var(--font-mono)" font-size="12" font-weight="600" fill="var(--accent)">STAGE 02</text>
    <text x="92" y="25" font-family="var(--font-serif)" font-size="15" font-weight="600" fill="var(--ink-1)">上下文、检索与记忆</text>
    <text x="324" y="25" text-anchor="end" font-family="var(--font-mono)" font-size="11" fill="var(--ink-3)">05–07</text>
    <rect x="20" y="58" width="96" height="36" rx="3" fill="var(--bg-surface)" stroke="var(--ink-2)" stroke-width="1.2"/>
    <text x="68" y="80" text-anchor="middle" font-family="var(--font-sans)" font-size="12" fill="var(--ink-1)">即时按需加载</text>
    <rect x="128" y="58" width="92" height="36" rx="3" fill="var(--bg-surface)" stroke="var(--accent)" stroke-width="1.4"/>
    <text x="174" y="80" text-anchor="middle" font-family="var(--font-sans)" font-size="12" font-weight="600" fill="var(--ink-1)">离线做梦巩固</text>
    <rect x="232" y="58" width="88" height="36" rx="3" fill="var(--bg-surface)" stroke="var(--ink-2)" stroke-width="1.2"/>
    <text x="276" y="80" text-anchor="middle" font-family="var(--font-sans)" font-size="12" fill="var(--ink-1)">语境混合检索</text>
    <text x="20" y="122" font-family="var(--font-sans)" font-size="12" fill="var(--ink-2)">• 对抗 Context Rot：压缩与外部笔记</text>
    <text x="20" y="144" font-family="var(--font-sans)" font-size="12" fill="var(--ink-2)">• 向量 + BM25 + 重排降错 67%</text>
    <text x="20" y="164" font-family="var(--font-mono)" font-size="11" fill="var(--ink-3)">Attention Budget · Dreaming · RAG</text>
  </g>

  <line x1="770" y1="196" x2="806" y2="196" stroke="var(--ink-2)" stroke-width="1.5" marker-end="url(#arr00)"/>

  <g transform="translate(812, 108)">
    <rect width="340" height="176" rx="4" fill="var(--bg-canvas)" stroke="var(--border-strong)" stroke-width="1.2"/>
    <line x1="0" y1="40" x2="340" y2="40" stroke="var(--border-hairline)"/>
    <text x="16" y="25" font-family="var(--font-mono)" font-size="12" font-weight="600" fill="var(--accent)">STAGE 03</text>
    <text x="92" y="25" font-family="var(--font-serif)" font-size="15" font-weight="600" fill="var(--ink-1)">工具、MCP 与 Skills</text>
    <text x="324" y="25" text-anchor="end" font-family="var(--font-mono)" font-size="11" fill="var(--ink-3)">08–12</text>
    <rect x="20" y="58" width="90" height="36" rx="3" fill="var(--bg-surface)" stroke="var(--ink-2)" stroke-width="1.2"/>
    <text x="65" y="80" text-anchor="middle" font-family="var(--font-sans)" font-size="12" fill="var(--ink-1)">动态工具检索</text>
    <rect x="122" y="58" width="106" height="36" rx="3" fill="var(--bg-surface)" stroke="var(--accent)" stroke-width="1.4"/>
    <text x="175" y="80" text-anchor="middle" font-family="var(--font-sans)" font-size="12" font-weight="600" fill="var(--ink-1)">代码执行 MCP</text>
    <rect x="240" y="58" width="80" height="36" rx="3" fill="var(--bg-surface)" stroke="var(--ink-2)" stroke-width="1.2"/>
    <text x="280" y="80" text-anchor="middle" font-family="var(--font-sans)" font-size="12" fill="var(--ink-1)">Skills 渐进</text>
    <text x="20" y="122" font-family="var(--font-sans)" font-size="12" fill="var(--ink-2)">• 面向任务合并粗粒度工具 + 自我迭代</text>
    <text x="20" y="144" font-family="var(--font-sans)" font-size="12" fill="var(--ink-2)">• MCP 代码编排：150k → 2k Token (-98.7%)</text>
    <text x="20" y="164" font-family="var(--font-mono)" font-size="11" fill="var(--ink-3)">ACI · Extended Thinking · SKILL.md</text>
  </g>

  <!-- Connector from Row 1 to Row 2 -->
  <path d="M 982 284 L 982 314 L 218 314 L 218 338" fill="none" stroke="var(--accent)" stroke-width="1.4" stroke-dasharray="4 4" marker-end="url(#arr00-acc)"/>

  <!-- Row 2: Stage 04, 05, 06 -->
  <g transform="translate(48, 344)">
    <rect width="340" height="176" rx="4" fill="var(--bg-canvas)" stroke="var(--border-strong)" stroke-width="1.2"/>
    <line x1="0" y1="40" x2="340" y2="40" stroke="var(--border-hairline)"/>
    <text x="16" y="25" font-family="var(--font-mono)" font-size="12" font-weight="600" fill="var(--accent)">STAGE 04</text>
    <text x="92" y="25" font-family="var(--font-serif)" font-size="15" font-weight="600" fill="var(--ink-1)">长跑运行框架 Harness</text>
    <text x="324" y="25" text-anchor="end" font-family="var(--font-mono)" font-size="11" fill="var(--ink-3)">13–15</text>
    <rect x="20" y="58" width="90" height="36" rx="3" fill="var(--bg-surface)" stroke="var(--ink-2)" stroke-width="1.2"/>
    <text x="65" y="80" text-anchor="middle" font-family="var(--font-sans)" font-size="12" fill="var(--ink-1)">进度账本交接</text>
    <rect x="122" y="58" width="96" height="36" rx="3" fill="var(--bg-surface)" stroke="var(--ink-2)" stroke-width="1.2"/>
    <text x="170" y="80" text-anchor="middle" font-family="var(--font-sans)" font-size="12" fill="var(--ink-1)">三角色闭环</text>
    <rect x="230" y="58" width="90" height="36" rx="3" fill="var(--bg-surface)" stroke="var(--accent)" stroke-width="1.4"/>
    <text x="275" y="80" text-anchor="middle" font-family="var(--font-sans)" font-size="12" font-weight="600" fill="var(--ink-1)">脑手解耦接口</text>
    <text x="20" y="122" font-family="var(--font-sans)" font-size="12" fill="var(--ink-2)">• 初始化 + 增量编码防长任务烂尾</text>
    <text x="20" y="144" font-family="var(--font-sans)" font-size="12" fill="var(--ink-2)">• Session 日志 / Brain / Sandbox 虚拟化</text>
    <text x="20" y="164" font-family="var(--font-mono)" font-size="11" fill="var(--ink-3)">Planner · Generator · Evaluator · Managed</text>
  </g>

  <line x1="388" y1="432" x2="424" y2="432" stroke="var(--ink-2)" stroke-width="1.5" marker-end="url(#arr00)"/>

  <g transform="translate(430, 344)">
    <rect width="340" height="176" rx="4" fill="var(--bg-canvas)" stroke="var(--border-strong)" stroke-width="1.2"/>
    <line x1="0" y1="40" x2="340" y2="40" stroke="var(--border-hairline)"/>
    <text x="16" y="25" font-family="var(--font-mono)" font-size="12" font-weight="600" fill="var(--accent)">STAGE 05</text>
    <text x="92" y="25" font-family="var(--font-serif)" font-size="15" font-weight="600" fill="var(--ink-1)">安全隔离与防失控</text>
    <text x="324" y="25" text-anchor="end" font-family="var(--font-mono)" font-size="11" fill="var(--ink-3)">16–20</text>
    <rect x="20" y="58" width="90" height="36" rx="3" fill="var(--bg-surface)" stroke="var(--ink-2)" stroke-width="1.2"/>
    <text x="65" y="80" text-anchor="middle" font-family="var(--font-sans)" font-size="12" fill="var(--ink-1)">OS 级沙箱</text>
    <rect x="122" y="58" width="92" height="36" rx="3" fill="var(--bg-surface)" stroke="var(--ink-2)" stroke-width="1.2"/>
    <text x="168" y="80" text-anchor="middle" font-family="var(--font-sans)" font-size="12" fill="var(--ink-1)">分类器审批</text>
    <rect x="226" y="58" width="94" height="36" rx="3" fill="var(--bg-surface)" stroke="var(--accent)" stroke-width="1.4"/>
    <text x="273" y="80" text-anchor="middle" font-family="var(--font-sans)" font-size="12" font-weight="600" fill="var(--ink-1)">蜜罐推理钩子</text>
    <text x="20" y="122" font-family="var(--font-sans)" font-size="12" fill="var(--ink-2)">• 文件与网络双隔离，减少 84% 弹窗</text>
    <text x="20" y="144" font-family="var(--font-sans)" font-size="12" fill="var(--ink-2)">• 蜜罐拦截 93% 逃逸 + 可信 VM 机密推理</text>
    <text x="20" y="164" font-family="var(--font-mono)" font-size="11" fill="var(--ink-3)">Seatbelt · Auto Mode · Honeytokens · CVM</text>
  </g>

  <line x1="770" y1="432" x2="806" y2="432" stroke="var(--ink-2)" stroke-width="1.5" marker-end="url(#arr00)"/>

  <g transform="translate(812, 344)">
    <rect width="340" height="176" rx="4" fill="var(--bg-canvas)" stroke="var(--border-strong)" stroke-width="1.2"/>
    <line x1="0" y1="40" x2="340" y2="40" stroke="var(--border-hairline)"/>
    <text x="16" y="25" font-family="var(--font-mono)" font-size="12" font-weight="600" fill="var(--accent)">STAGE 06</text>
    <text x="92" y="25" font-family="var(--font-serif)" font-size="15" font-weight="600" fill="var(--ink-1)">评测与超大规模实战</text>
    <text x="324" y="25" text-anchor="end" font-family="var(--font-mono)" font-size="11" fill="var(--ink-3)">21–26</text>
    <rect x="20" y="58" width="90" height="36" rx="3" fill="var(--bg-surface)" stroke="var(--ink-2)" stroke-width="1.2"/>
    <text x="65" y="80" text-anchor="middle" font-family="var(--font-sans)" font-size="12" fill="var(--ink-1)">评测与去噪</text>
    <rect x="122" y="58" width="96" height="36" rx="3" fill="var(--bg-surface)" stroke="var(--accent)" stroke-width="1.4"/>
    <text x="170" y="80" text-anchor="middle" font-family="var(--font-sans)" font-size="12" font-weight="600" fill="var(--ink-1)">16 并行编译器</text>
    <rect x="230" y="58" width="90" height="36" rx="3" fill="var(--bg-surface)" stroke="var(--ink-2)" stroke-width="1.2"/>
    <text x="275" y="80" text-anchor="middle" font-family="var(--font-sans)" font-size="12" fill="var(--ink-1)">API/VCS 重构</text>
    <text x="20" y="122" font-family="var(--font-sans)" font-size="12" fill="var(--ink-2)">• 代码/模型/人工三类裁判与安全评测</text>
    <text x="20" y="144" font-family="var(--font-sans)" font-size="12" fill="var(--ink-2)">• 10 万行 C 编译器、API 迁 Rust、Scion</text>
    <text x="20" y="164" font-family="var(--font-mono)" font-size="11" fill="var(--ink-3)">pass^k · Infra Noise · Oracle · 30k Merges/d</text>
  </g>

  <text x="48" y="584" font-family="var(--font-sans)" font-size="12" fill="var(--ink-3)">工程原则：能用简单工作流解决就别盲目上多 Agent；给模型稳定接口、高信噪比上下文、可验证沙箱与确定性评测闭环。</text>
  <text x="1152" y="584" text-anchor="end" font-family="var(--font-mono)" font-size="11" fill="var(--ink-3)">EDITORIAL ARCHITECTURE PLATE</text>
</svg>`,

  '01': `
<svg viewBox="0 0 1120 420" role="img" aria-label="阶段 1 基础架构与上手原理图" xmlns="http://www.w3.org/2000/svg" class="plate-svg">
  <defs>
    <marker id="arr01" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 1 1 L 9 5 L 1 9" fill="none" stroke="var(--ink-2)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
    </marker>
    <marker id="arr01a" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 1 1 L 9 5 L 1 9" fill="none" stroke="var(--accent)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
    </marker>
  </defs>
  <rect width="1120" height="420" fill="var(--bg-surface)"/>
  <text x="36" y="42" font-family="var(--font-mono)" font-size="12" fill="var(--accent)">STAGE 01 · FOUNDATIONS &amp; ARCHITECTURE (ARTICLES 01–04)</text>
  <text x="36" y="68" font-family="var(--font-serif)" font-size="20" font-weight="600" fill="var(--ink-1)">从确定性工作流到自主 Agent 循环与多 Agent 编排的复杂度阶梯</text>
  <line x1="36" y1="84" x2="1084" y2="84" stroke="var(--border-hairline)"/>

  <!-- Column 1: Workflows -->
  <g transform="translate(36, 108)">
    <rect width="316" height="256" rx="4" fill="var(--bg-canvas)" stroke="var(--border-strong)"/>
    <text x="16" y="28" font-family="var(--font-mono)" font-size="11" fill="var(--ink-3)">01 · DETERMINISTIC WORKFLOWS</text>
    <text x="16" y="50" font-family="var(--font-serif)" font-size="15" font-weight="600" fill="var(--ink-1)">代码编排的 5 种基础工作流</text>
    <g font-family="var(--font-sans)" font-size="12" fill="var(--ink-2)">
      <rect x="16" y="68" width="284" height="30" rx="3" fill="var(--bg-surface)" stroke="var(--border-hairline)"/>
      <text x="28" y="87">1. Prompt Chaining  顺序串联与中间门禁</text>
      <rect x="16" y="104" width="284" height="30" rx="3" fill="var(--bg-surface)" stroke="var(--border-hairline)"/>
      <text x="28" y="123">2. Routing  分类分流至专职提示</text>
      <rect x="16" y="140" width="284" height="30" rx="3" fill="var(--bg-surface)" stroke="var(--border-hairline)"/>
      <text x="28" y="159">3. Parallelization  分片并行与投票复核</text>
      <rect x="16" y="176" width="284" height="30" rx="3" fill="var(--bg-surface)" stroke="var(--border-hairline)"/>
      <text x="28" y="195">4. Orchestrator-Workers  动态拆解子任务</text>
      <rect x="16" y="212" width="284" height="30" rx="3" fill="var(--bg-surface)" stroke="var(--border-hairline)"/>
      <text x="28" y="231">5. Evaluator-Optimizer  生成与评审迭代</text>
    </g>
  </g>

  <line x1="352" y1="236" x2="394" y2="236" stroke="var(--accent)" stroke-width="1.5" marker-end="url(#arr01a)"/>

  <!-- Column 2: Core Agent Loop -->
  <g transform="translate(402, 108)">
    <rect width="316" height="256" rx="4" fill="var(--bg-canvas)" stroke="var(--accent)" stroke-width="1.4"/>
    <text x="16" y="28" font-family="var(--font-mono)" font-size="11" fill="var(--accent)">02 · AUTONOMOUS AGENT LOOP</text>
    <text x="16" y="50" font-family="var(--font-serif)" font-size="15" font-weight="600" fill="var(--ink-1)">给 Claude 一台计算机（Agent SDK）</text>
    <rect x="88" y="72" width="140" height="34" rx="3" fill="var(--bg-surface)" stroke="var(--ink-1)"/>
    <text x="158" y="93" text-anchor="middle" font-family="var(--font-sans)" font-size="12" font-weight="600" fill="var(--ink-1)">收集上下文 Gather</text>
    <line x1="158" y1="106" x2="158" y2="128" stroke="var(--ink-2)" stroke-width="1.3" marker-end="url(#arr01)"/>
    <rect x="88" y="132" width="140" height="34" rx="3" fill="var(--bg-surface)" stroke="var(--accent)" stroke-width="1.3"/>
    <text x="158" y="153" text-anchor="middle" font-family="var(--font-sans)" font-size="12" font-weight="600" fill="var(--ink-1)">执行行动 Act / Bash</text>
    <line x1="158" y1="166" x2="158" y2="188" stroke="var(--ink-2)" stroke-width="1.3" marker-end="url(#arr01)"/>
    <rect x="88" y="192" width="140" height="34" rx="3" fill="var(--bg-surface)" stroke="var(--ink-1)"/>
    <text x="158" y="213" text-anchor="middle" font-family="var(--font-sans)" font-size="12" font-weight="600" fill="var(--ink-1)">验证结果 Verify</text>
    <path d="M 228 209 L 272 209 L 272 89 L 234 89" fill="none" stroke="var(--accent)" stroke-width="1.4" marker-end="url(#arr01a)"/>
    <text x="280" y="153" font-family="var(--font-mono)" font-size="10" fill="var(--accent)" transform="rotate(90 280 153)" text-anchor="middle">FEEDBACK</text>
    <text x="16" y="244" font-family="var(--font-mono)" font-size="11" fill="var(--ink-3)">CLAUDE.md · Explore → Plan → Code → Test</text>
  </g>

  <line x1="718" y1="236" x2="760" y2="236" stroke="var(--ink-2)" stroke-width="1.5" marker-end="url(#arr01)"/>

  <!-- Column 3: Multi-Agent -->
  <g transform="translate(768, 108)">
    <rect width="316" height="256" rx="4" fill="var(--bg-canvas)" stroke="var(--border-strong)"/>
    <text x="16" y="28" font-family="var(--font-mono)" font-size="11" fill="var(--ink-3)">03 · MULTI-AGENT RESEARCH</text>
    <text x="16" y="50" font-family="var(--font-serif)" font-size="15" font-weight="600" fill="var(--ink-1)">主从并行架构与 Token 账本</text>
    <rect x="88" y="68" width="140" height="34" rx="3" fill="var(--bg-surface)" stroke="var(--ink-1)"/>
    <text x="158" y="89" text-anchor="middle" font-family="var(--font-sans)" font-size="12" font-weight="600" fill="var(--ink-1)">主控 Agent (Opus)</text>
    <line x1="118" y1="102" x2="64" y2="136" stroke="var(--ink-2)" stroke-width="1.2" marker-end="url(#arr01)"/>
    <line x1="158" y1="102" x2="158" y2="136" stroke="var(--ink-2)" stroke-width="1.2" marker-end="url(#arr01)"/>
    <line x1="198" y1="102" x2="252" y2="136" stroke="var(--ink-2)" stroke-width="1.2" marker-end="url(#arr01)"/>
    <rect x="18" y="142" width="88" height="44" rx="3" fill="var(--bg-surface)" stroke="var(--border-strong)"/>
    <text x="62" y="162" text-anchor="middle" font-family="var(--font-sans)" font-size="11" fill="var(--ink-1)">子 Agent A</text>
    <text x="62" y="177" text-anchor="middle" font-family="var(--font-mono)" font-size="10" fill="var(--ink-3)">独立窗口</text>
    <rect x="114" y="142" width="88" height="44" rx="3" fill="var(--bg-surface)" stroke="var(--border-strong)"/>
    <text x="158" y="162" text-anchor="middle" font-family="var(--font-sans)" font-size="11" fill="var(--ink-1)">子 Agent B</text>
    <text x="158" y="177" text-anchor="middle" font-family="var(--font-mono)" font-size="10" fill="var(--ink-3)">独立窗口</text>
    <rect x="210" y="142" width="88" height="44" rx="3" fill="var(--bg-surface)" stroke="var(--border-strong)"/>
    <text x="254" y="162" text-anchor="middle" font-family="var(--font-sans)" font-size="11" fill="var(--ink-1)">子 Agent C</text>
    <text x="254" y="177" text-anchor="middle" font-family="var(--font-mono)" font-size="10" fill="var(--ink-3)">独立窗口</text>
    <line x1="16" y1="204" x2="300" y2="204" stroke="var(--border-hairline)"/>
    <text x="16" y="224" font-family="var(--font-sans)" font-size="12" fill="var(--ink-2)">适用：开放广度并行探索</text>
    <text x="16" y="244" font-family="var(--font-mono)" font-size="11" fill="var(--accent)">Cost: ~15x Chat Tokens · 仅在高价值场景启用</text>
  </g>

  <text x="36" y="396" font-family="var(--font-sans)" font-size="12" fill="var(--ink-3)">选型铁律：先用单次调用 + 清晰工具解决；只有在路径不可预测且价值高于延迟与 Token 成本时，再升级至自主与多 Agent 架构。</text>
</svg>`,

  '02': `
<svg viewBox="0 0 1120 420" role="img" aria-label="阶段 2 上下文、检索与记忆原理图" xmlns="http://www.w3.org/2000/svg" class="plate-svg">
  <defs>
    <marker id="arr02" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 1 1 L 9 5 L 1 9" fill="none" stroke="var(--ink-2)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
    </marker>
    <marker id="arr02a" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 1 1 L 9 5 L 1 9" fill="none" stroke="var(--accent)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
    </marker>
  </defs>
  <rect width="1120" height="420" fill="var(--bg-surface)"/>
  <text x="36" y="42" font-family="var(--font-mono)" font-size="12" fill="var(--accent)">STAGE 02 · CONTEXT, RETRIEVAL &amp; MEMORY (ARTICLES 05–07)</text>
  <text x="36" y="68" font-family="var(--font-serif)" font-size="20" font-weight="600" fill="var(--ink-1)">把有限注意力当作稀缺显存：检索、压缩与离线「做梦」记忆巩固</text>
  <line x1="36" y1="84" x2="1084" y2="84" stroke="var(--border-hairline)"/>

  <!-- Contextual Retrieval Pipeline -->
  <g transform="translate(36, 108)">
    <rect width="324" height="256" rx="4" fill="var(--bg-canvas)" stroke="var(--border-strong)"/>
    <text x="16" y="28" font-family="var(--font-mono)" font-size="11" fill="var(--ink-3)">07 · CONTEXTUAL RETRIEVAL</text>
    <text x="16" y="50" font-family="var(--font-serif)" font-size="15" font-weight="600" fill="var(--ink-1)">语境增强混合检索</text>
    <rect x="20" y="68" width="284" height="34" rx="3" fill="var(--bg-surface)" stroke="var(--border-strong)"/>
    <text x="162" y="89" text-anchor="middle" font-family="var(--font-sans)" font-size="12" fill="var(--ink-1)">原始切块 + 50~100 Token 全局语境前缀</text>
    <line x1="92" y1="102" x2="92" y2="128" stroke="var(--ink-2)" stroke-width="1.2" marker-end="url(#arr02)"/>
    <line x1="232" y1="102" x2="232" y2="128" stroke="var(--ink-2)" stroke-width="1.2" marker-end="url(#arr02)"/>
    <rect x="20" y="132" width="134" height="36" rx="3" fill="var(--bg-surface)" stroke="var(--ink-2)"/>
    <text x="87" y="154" text-anchor="middle" font-family="var(--font-sans)" font-size="12" fill="var(--ink-1)">Contextual 向量</text>
    <rect x="170" y="132" width="134" height="36" rx="3" fill="var(--bg-surface)" stroke="var(--ink-2)"/>
    <text x="237" y="154" text-anchor="middle" font-family="var(--font-sans)" font-size="12" fill="var(--ink-1)">Contextual BM25</text>
    <line x1="87" y1="168" x2="144" y2="196" stroke="var(--ink-2)" stroke-width="1.2" marker-end="url(#arr02)"/>
    <line x1="237" y1="168" x2="180" y2="196" stroke="var(--ink-2)" stroke-width="1.2" marker-end="url(#arr02)"/>
    <rect x="52" y="200" width="220" height="36" rx="3" fill="var(--bg-surface)" stroke="var(--accent)" stroke-width="1.4"/>
    <text x="162" y="222" text-anchor="middle" font-family="var(--font-sans)" font-size="12" font-weight="600" fill="var(--ink-1)">Reranking 重排（失败率 -67%）</text>
  </g>

  <line x1="360" y1="236" x2="394" y2="236" stroke="var(--ink-2)" stroke-width="1.5" marker-end="url(#arr02)"/>

  <!-- Context Engineering Window -->
  <g transform="translate(400, 108)">
    <rect width="320" height="256" rx="4" fill="var(--bg-canvas)" stroke="var(--accent)" stroke-width="1.4"/>
    <text x="16" y="28" font-family="var(--font-mono)" font-size="11" fill="var(--accent)">05 · CONTEXT ENGINEERING</text>
    <text x="16" y="50" font-family="var(--font-serif)" font-size="15" font-weight="600" fill="var(--ink-1)">高信号密度工作窗口</text>
    <rect x="20" y="68" width="280" height="28" rx="3" fill="var(--bg-raised)" stroke="var(--border-strong)"/>
    <text x="32" y="86" font-family="var(--font-sans)" font-size="12" fill="var(--ink-1)">校准系统提示（清晰不过拟合）</text>
    <rect x="20" y="102" width="280" height="28" rx="3" fill="var(--bg-surface)" stroke="var(--border-strong)"/>
    <text x="32" y="120" font-family="var(--font-sans)" font-size="12" fill="var(--ink-1)">按需拉取：文件路径 / 查询句柄</text>
    <rect x="20" y="136" width="280" height="28" rx="3" fill="var(--bg-surface)" stroke="var(--border-strong)"/>
    <text x="32" y="154" font-family="var(--font-sans)" font-size="12" fill="var(--ink-1)">工具输出清理（Tool Result Clearing）</text>
    <rect x="20" y="170" width="280" height="28" rx="3" fill="var(--bg-surface)" stroke="var(--accent)"/>
    <text x="32" y="188" font-family="var(--font-sans)" font-size="12" font-weight="600" fill="var(--ink-1)">Compaction 压缩 + 外部结构化笔记</text>
    <text x="20" y="224" font-family="var(--font-sans)" font-size="12" fill="var(--ink-2)">目标：最小高信噪比 Token 集合</text>
    <text x="20" y="244" font-family="var(--font-mono)" font-size="11" fill="var(--ink-3)">Anti-Context-Rot · Subagent Isolation</text>
  </g>

  <line x1="720" y1="236" x2="754" y2="236" stroke="var(--accent)" stroke-width="1.5" marker-end="url(#arr02a)"/>

  <!-- Memory & Dreaming -->
  <g transform="translate(760, 108)">
    <rect width="324" height="256" rx="4" fill="var(--bg-canvas)" stroke="var(--border-strong)"/>
    <text x="16" y="28" font-family="var(--font-mono)" font-size="11" fill="var(--ink-3)">06 · AGENT MEMORY &amp; DREAMING</text>
    <text x="16" y="50" font-family="var(--font-serif)" font-size="15" font-weight="600" fill="var(--ink-1)">跨会话记忆与后台离线巩固</text>
    <rect x="20" y="68" width="130" height="44" rx="3" fill="var(--bg-surface)" stroke="var(--ink-2)"/>
    <text x="85" y="88" text-anchor="middle" font-family="var(--font-sans)" font-size="12" fill="var(--ink-1)">在线轨迹捕获</text>
    <text x="85" y="103" text-anchor="middle" font-family="var(--font-mono)" font-size="10" fill="var(--ink-3)">前瞻筛选写入</text>
    <line x1="150" y1="90" x2="174" y2="90" stroke="var(--ink-2)" stroke-width="1.2" marker-end="url(#arr02)"/>
    <rect x="178" y="68" width="126" height="44" rx="3" fill="var(--bg-surface)" stroke="var(--ink-2)"/>
    <text x="241" y="88" text-anchor="middle" font-family="var(--font-sans)" font-size="12" fill="var(--ink-1)">长期记忆存储</text>
    <text x="241" y="103" text-anchor="middle" font-family="var(--font-mono)" font-size="10" fill="var(--ink-3)">索引与结构化</text>
    <path d="M 241 112 L 241 154" fill="none" stroke="var(--accent)" stroke-width="1.4" marker-end="url(#arr02a)"/>
    <rect x="20" y="160" width="284" height="52" rx="3" fill="var(--bg-surface)" stroke="var(--accent)" stroke-width="1.4"/>
    <text x="162" y="182" text-anchor="middle" font-family="var(--font-sans)" font-size="13" font-weight="600" fill="var(--ink-1)">离线「做梦」巩固（Dreaming）</text>
    <text x="162" y="201" text-anchor="middle" font-family="var(--font-sans)" font-size="11" fill="var(--ink-2)">跨会话归纳模式 · 合并去重 · 纠正过期错误记忆</text>
    <text x="20" y="240" font-family="var(--font-mono)" font-size="11" fill="var(--ink-3)">Read → Write → Consolidate → Forget</text>
  </g>

  <text x="36" y="396" font-family="var(--font-sans)" font-size="12" fill="var(--ink-3)">核心洞见：即使上下文窗口扩到 1M，无节制堆砌信息仍会导致注意力稀释；记忆需要主动压缩、离线整理与淘汰纠错。</text>
</svg>`,

  '03': `
<svg viewBox="0 0 1120 420" role="img" aria-label="阶段 3 工具、MCP 与 Skills 原理图" xmlns="http://www.w3.org/2000/svg" class="plate-svg">
  <defs>
    <marker id="arr03" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 1 1 L 9 5 L 1 9" fill="none" stroke="var(--ink-2)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
    </marker>
    <marker id="arr03a" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 1 1 L 9 5 L 1 9" fill="none" stroke="var(--accent)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
    </marker>
  </defs>
  <rect width="1120" height="420" fill="var(--bg-surface)"/>
  <text x="36" y="42" font-family="var(--font-mono)" font-size="12" fill="var(--accent)">STAGE 03 · TOOLS, MCP &amp; AGENT SKILLS (ARTICLES 08–12)</text>
  <text x="36" y="68" font-family="var(--font-serif)" font-size="20" font-weight="600" fill="var(--ink-1)">从直传全量工具定义到「动态检索 + 代码执行 MCP + Skills 渐进加载」</text>
  <line x1="36" y1="84" x2="1084" y2="84" stroke="var(--border-hairline)"/>

  <!-- Left: Traditional Bloat -->
  <g transform="translate(36, 108)">
    <rect width="470" height="256" rx="4" fill="var(--bg-canvas)" stroke="var(--border-strong)"/>
    <text x="18" y="28" font-family="var(--font-mono)" font-size="11" fill="var(--ink-3)">BEFORE · NAIVE DIRECT TOOL CALLING</text>
    <text x="18" y="50" font-family="var(--font-serif)" font-size="15" font-weight="600" fill="var(--ink-1)">传统直连模式：上下文被定义与中间数据撑爆</text>
    <rect x="18" y="68" width="434" height="46" rx="3" fill="var(--bg-raised)" stroke="var(--border-strong)"/>
    <text x="30" y="88" font-family="var(--font-mono)" font-size="12" fill="var(--ink-1)">100+ MCP Schemas 全部预加载进系统提示</text>
    <text x="30" y="105" font-family="var(--font-mono)" font-size="11" fill="var(--neg)">~100,000+ Tokens 尚未读用户问题已消耗</text>
    <line x1="235" y1="114" x2="235" y2="140" stroke="var(--ink-2)" stroke-width="1.3" marker-end="url(#arr03)"/>
    <rect x="18" y="144" width="434" height="46" rx="3" fill="var(--bg-raised)" stroke="var(--border-strong)"/>
    <text x="30" y="164" font-family="var(--font-mono)" font-size="12" fill="var(--ink-1)">完整会议记录 / 大表格经模型窗口二次抄写</text>
    <text x="30" y="181" font-family="var(--font-mono)" font-size="11" fill="var(--neg)">+50,000 Tokens 中间结果反复往返且易抄错</text>
    <text x="18" y="224" font-family="var(--font-mono)" font-size="13" font-weight="600" fill="var(--neg)">OFFICIAL EXAMPLE: ~150,000 TOKENS</text>
    <text x="18" y="244" font-family="var(--font-sans)" font-size="12" fill="var(--ink-3)">高延迟 · 高账单 · 模型易在细粒度接口间选错工具</text>
  </g>

  <line x1="506" y1="236" x2="554" y2="236" stroke="var(--accent)" stroke-width="1.8" marker-end="url(#arr03a)"/>

  <!-- Right: Progressive + Code Execution -->
  <g transform="translate(562, 108)">
    <rect width="522" height="256" rx="4" fill="var(--bg-canvas)" stroke="var(--accent)" stroke-width="1.4"/>
    <text x="18" y="28" font-family="var(--font-mono)" font-size="11" fill="var(--accent)">AFTER · CODE EXECUTION + TOOL SEARCH + SKILLS</text>
    <text x="18" y="50" font-family="var(--font-serif)" font-size="15" font-weight="600" fill="var(--ink-1)">按需渐进披露 + 沙箱内代码编排过滤</text>

    <rect x="18" y="68" width="154" height="92" rx="3" fill="var(--bg-surface)" stroke="var(--ink-2)"/>
    <text x="28" y="88" font-family="var(--font-mono)" font-size="11" fill="var(--accent)">1. 按需检索</text>
    <text x="28" y="108" font-family="var(--font-sans)" font-size="12" fill="var(--ink-1)">Tool Search</text>
    <text x="28" y="126" font-family="var(--font-sans)" font-size="12" fill="var(--ink-1)">SKILL.md 索引</text>
    <text x="28" y="148" font-family="var(--font-mono)" font-size="10" fill="var(--ink-3)">仅载入几十 Token</text>

    <line x1="172" y1="114" x2="194" y2="114" stroke="var(--ink-2)" stroke-width="1.3" marker-end="url(#arr03)"/>

    <rect x="198" y="68" width="156" height="92" rx="3" fill="var(--bg-surface)" stroke="var(--accent)" stroke-width="1.3"/>
    <text x="208" y="88" font-family="var(--font-mono)" font-size="11" fill="var(--accent)">2. 沙箱代码调用</text>
    <text x="208" y="108" font-family="var(--font-sans)" font-size="12" fill="var(--ink-1)">MCP 文件树 API</text>
    <text x="208" y="126" font-family="var(--font-sans)" font-size="12" fill="var(--ink-1)">循环/过滤/PII脱敏</text>
    <text x="208" y="148" font-family="var(--font-mono)" font-size="10" fill="var(--ink-3)">大数据留容器内</text>

    <line x1="354" y1="114" x2="376" y2="114" stroke="var(--ink-2)" stroke-width="1.3" marker-end="url(#arr03)"/>

    <rect x="380" y="68" width="124" height="92" rx="3" fill="var(--bg-surface)" stroke="var(--ink-2)"/>
    <text x="390" y="88" font-family="var(--font-mono)" font-size="11" fill="var(--accent)">3. 精炼回传</text>
    <text x="390" y="108" font-family="var(--font-sans)" font-size="12" fill="var(--ink-1)">高信号摘要</text>
    <text x="390" y="126" font-family="var(--font-sans)" font-size="12" fill="var(--ink-1)">Extended</text>
    <text x="390" y="144" font-family="var(--font-sans)" font-size="12" fill="var(--ink-1)">Thinking 复核</text>

    <line x1="18" y1="182" x2="504" y2="182" stroke="var(--border-hairline)"/>
    <text x="18" y="212" font-family="var(--font-mono)" font-size="14" font-weight="600" fill="var(--pos)">OFFICIAL EXAMPLE: ~2,000 TOKENS  (-98.7%)</text>
    <text x="18" y="238" font-family="var(--font-sans)" font-size="12" fill="var(--ink-2)">配合 Tool Use Examples 与任务级工具合并，同时提升参数准确率与吞吐速度</text>
  </g>

  <text x="36" y="396" font-family="var(--font-sans)" font-size="12" fill="var(--ink-3)">实践注记：第 09 篇 think tool 官方已于 2025.12.15 更新提示——多数场景直接开启 Extended Thinking 即可替代单独手写 think 工具。</text>
</svg>`,

  '04': `
<svg viewBox="0 0 1120 420" role="img" aria-label="阶段 4 长跑运行框架 Harness 架构图" xmlns="http://www.w3.org/2000/svg" class="plate-svg">
  <defs>
    <marker id="arr04" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 1 1 L 9 5 L 1 9" fill="none" stroke="var(--ink-2)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
    </marker>
    <marker id="arr04a" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 1 1 L 9 5 L 1 9" fill="none" stroke="var(--accent)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
    </marker>
  </defs>
  <rect width="1120" height="420" fill="var(--bg-surface)"/>
  <text x="36" y="42" font-family="var(--font-mono)" font-size="12" fill="var(--accent)">STAGE 04 · LONG-RUNNING HARNESSES &amp; MANAGED AGENTS (ARTICLES 13–15)</text>
  <text x="36" y="68" font-family="var(--font-serif)" font-size="20" font-weight="600" fill="var(--ink-1)">跨会话增量接力、三角色对抗验收与「会话 / 大脑 / 手」解耦</text>
  <line x1="36" y1="84" x2="1084" y2="84" stroke="var(--border-hairline)"/>

  <!-- Left: Cross-Session Handoff -->
  <g transform="translate(36, 108)">
    <rect width="500" height="256" rx="4" fill="var(--bg-canvas)" stroke="var(--border-strong)"/>
    <text x="18" y="28" font-family="var(--font-mono)" font-size="11" fill="var(--ink-3)">13–14 · MULTI-SESSION HARNESS LOOP</text>
    <text x="18" y="50" font-family="var(--font-serif)" font-size="15" font-weight="600" fill="var(--ink-1)">跨窗口增量推进 + 独立评审闭环</text>

    <rect x="18" y="72" width="136" height="62" rx="3" fill="var(--bg-surface)" stroke="var(--ink-2)"/>
    <text x="86" y="96" text-anchor="middle" font-family="var(--font-sans)" font-size="12" font-weight="600" fill="var(--ink-1)">Initializer / Planner</text>
    <text x="86" y="116" text-anchor="middle" font-family="var(--font-mono)" font-size="10" fill="var(--ink-3)">features.json + 规格</text>

    <line x1="154" y1="103" x2="180" y2="103" stroke="var(--ink-2)" stroke-width="1.3" marker-end="url(#arr04)"/>

    <rect x="184" y="72" width="136" height="62" rx="3" fill="var(--bg-surface)" stroke="var(--accent)" stroke-width="1.3"/>
    <text x="252" y="96" text-anchor="middle" font-family="var(--font-sans)" font-size="12" font-weight="600" fill="var(--ink-1)">Generator / Coder</text>
    <text x="252" y="116" text-anchor="middle" font-family="var(--font-mono)" font-size="10" fill="var(--ink-3)">单次推进一项特性</text>

    <line x1="320" y1="103" x2="346" y2="103" stroke="var(--ink-2)" stroke-width="1.3" marker-end="url(#arr04)"/>

    <rect x="350" y="72" width="132" height="62" rx="3" fill="var(--bg-surface)" stroke="var(--ink-2)"/>
    <text x="416" y="96" text-anchor="middle" font-family="var(--font-sans)" font-size="12" font-weight="600" fill="var(--ink-1)">独立 Evaluator</text>
    <text x="416" y="116" text-anchor="middle" font-family="var(--font-mono)" font-size="10" fill="var(--ink-3)">实机浏览器点测验收</text>

    <path d="M 416 134 L 416 168 L 252 168 L 252 140" fill="none" stroke="var(--accent)" stroke-width="1.3" stroke-dasharray="4 3" marker-end="url(#arr04a)"/>
    <text x="334" y="184" text-anchor="middle" font-family="var(--font-mono)" font-size="10" fill="var(--accent)">不通过则打回下一轮 Sprint</text>

    <rect x="18" y="200" width="464" height="38" rx="3" fill="var(--bg-raised)" stroke="var(--border-hairline)"/>
    <text x="30" y="223" font-family="var(--font-mono)" font-size="11" fill="var(--ink-2)">交接工件：git log · progress.txt · features.json (passes: true/false)</text>
  </g>

  <!-- Right: Managed Agents Decoupling -->
  <g transform="translate(564, 108)">
    <rect width="520" height="256" rx="4" fill="var(--bg-canvas)" stroke="var(--accent)" stroke-width="1.4"/>
    <text x="18" y="28" font-family="var(--font-mono)" font-size="11" fill="var(--accent)">15 · MANAGED AGENTS VIRTUALIZATION</text>
    <text x="18" y="50" font-family="var(--font-serif)" font-size="15" font-weight="600" fill="var(--ink-1)">稳定接口三层解耦：穿越模型代际演进</text>

    <rect x="20" y="72" width="144" height="106" rx="3" fill="var(--bg-surface)" stroke="var(--ink-2)"/>
    <text x="32" y="94" font-family="var(--font-mono)" font-size="11" fill="var(--accent)">SESSION</text>
    <text x="32" y="114" font-family="var(--font-sans)" font-size="13" font-weight="600" fill="var(--ink-1)">持久化事件日志</text>
    <text x="32" y="136" font-family="var(--font-sans)" font-size="11" fill="var(--ink-2)">只追加、可重放</text>
    <text x="32" y="154" font-family="var(--font-sans)" font-size="11" fill="var(--ink-2)">脱离单次窗口生命周期</text>

    <line x1="164" y1="125" x2="186" y2="125" stroke="var(--accent)" stroke-width="1.4" marker-end="url(#arr04a)"/>

    <rect x="190" y="72" width="140" height="106" rx="3" fill="var(--bg-surface)" stroke="var(--accent)" stroke-width="1.4"/>
    <text x="202" y="94" font-family="var(--font-mono)" font-size="11" fill="var(--accent)">HARNESS (BRAIN)</text>
    <text x="202" y="114" font-family="var(--font-sans)" font-size="13" font-weight="600" fill="var(--ink-1)">无状态推理编排</text>
    <text x="202" y="136" font-family="var(--font-sans)" font-size="11" fill="var(--ink-2)">随新模型迭代做减法</text>
    <text x="202" y="154" font-family="var(--font-sans)" font-size="11" fill="var(--ink-2)">崩溃可无缝重连</text>

    <line x1="330" y1="125" x2="352" y2="125" stroke="var(--accent)" stroke-width="1.4" marker-end="url(#arr04a)"/>

    <rect x="356" y="72" width="144" height="106" rx="3" fill="var(--bg-surface)" stroke="var(--ink-2)"/>
    <text x="368" y="94" font-family="var(--font-mono)" font-size="11" fill="var(--accent)">SANDBOX (HANDS)</text>
    <text x="368" y="114" font-family="var(--font-sans)" font-size="13" font-weight="600" fill="var(--ink-1)">隔离执行容器</text>
    <text x="368" y="136" font-family="var(--font-sans)" font-size="11" fill="var(--ink-2)">按需挂起与替换</text>
    <text x="368" y="154" font-family="var(--font-sans)" font-size="11" fill="var(--ink-2)">OAuth 凭据留代理外侧</text>

    <rect x="20" y="200" width="480" height="38" rx="3" fill="var(--bg-raised)" stroke="var(--border-hairline)"/>
    <text x="32" y="223" font-family="var(--font-sans)" font-size="12" fill="var(--ink-2)">核心设计哲学：接口稳固、外壳轻薄——每换一代更强模型，就拆除旧的兜底脚手架</text>
  </g>

  <text x="36" y="396" font-family="var(--font-sans)" font-size="12" fill="var(--ink-3)">长跑原则：模型容易高估自己已完成的进度，独立验收角色 + 不可篡改的结构化功能账本 + 无状态恢复机制是长任务稳定的三根支柱。</text>
</svg>`,

  '05': `
<svg viewBox="0 0 1120 420" role="img" aria-label="阶段 5 安全隔离与防失控防御纵深图" xmlns="http://www.w3.org/2000/svg" class="plate-svg">
  <rect width="1120" height="420" fill="var(--bg-surface)"/>
  <text x="36" y="42" font-family="var(--font-mono)" font-size="12" fill="var(--accent)">STAGE 05 · SANDBOXING, CONTAINMENT &amp; HONEYTOKENS (ARTICLES 16–20)</text>
  <text x="36" y="68" font-family="var(--font-serif)" font-size="20" font-weight="600" fill="var(--ink-1)">面向高自主 Agent 的五层纵深防御：锁死单次出错的爆炸半径</text>
  <line x1="36" y1="84" x2="1084" y2="84" stroke="var(--border-hairline)"/>

  <!-- 5 Defense Layers Horizontal Band -->
  <g transform="translate(36, 108)">
    <g transform="translate(0, 0)">
      <rect width="198" height="252" rx="4" fill="var(--bg-canvas)" stroke="var(--border-strong)"/>
      <text x="14" y="28" font-family="var(--font-mono)" font-size="11" fill="var(--accent)">LAYER 01 · ART 16</text>
      <text x="14" y="52" font-family="var(--font-serif)" font-size="15" font-weight="600" fill="var(--ink-1)">OS 级双隔离沙箱</text>
      <line x1="14" y1="64" x2="184" y2="64" stroke="var(--border-hairline)"/>
      <text x="14" y="88" font-family="var(--font-sans)" font-size="12" fill="var(--ink-2)">• Seatbelt / bubblewrap</text>
      <text x="14" y="112" font-family="var(--font-sans)" font-size="12" fill="var(--ink-2)">• 文件写入限定工作目录</text>
      <text x="14" y="136" font-family="var(--font-sans)" font-size="12" fill="var(--ink-2)">• 出站网络经域名白名单</text>
      <text x="14" y="160" font-family="var(--font-sans)" font-size="12" fill="var(--ink-2)">• 强制覆盖全部子进程</text>
      <rect x="14" y="200" width="170" height="36" rx="3" fill="var(--bg-surface)" stroke="var(--border-hairline)"/>
      <text x="99" y="222" text-anchor="middle" font-family="var(--font-mono)" font-size="11" fill="var(--pos)">减少 84% 权限弹窗</text>
    </g>

    <g transform="translate(212, 0)">
      <rect width="198" height="252" rx="4" fill="var(--bg-canvas)" stroke="var(--border-strong)"/>
      <text x="14" y="28" font-family="var(--font-mono)" font-size="11" fill="var(--accent)">LAYER 02 · ART 17</text>
      <text x="14" y="52" font-family="var(--font-serif)" font-size="15" font-weight="600" fill="var(--ink-1)">Auto Mode 分类器</text>
      <line x1="14" y1="64" x2="184" y2="64" stroke="var(--border-hairline)"/>
      <text x="14" y="88" font-family="var(--font-sans)" font-size="12" fill="var(--ink-2)">• 解决 93% 弹窗盲点疲劳</text>
      <text x="14" y="112" font-family="var(--font-sans)" font-size="12" fill="var(--ink-2)">• 两阶段快审 + 深度复核</text>
      <text x="14" y="136" font-family="var(--font-sans)" font-size="12" fill="var(--ink-2)">• 剥离不可信工具输出防注入</text>
      <text x="14" y="160" font-family="var(--font-sans)" font-size="12" fill="var(--ink-2)">• 拦截高危操作并返回理由</text>
      <rect x="14" y="200" width="170" height="36" rx="3" fill="var(--bg-surface)" stroke="var(--border-hairline)"/>
      <text x="99" y="222" text-anchor="middle" font-family="var(--font-mono)" font-size="11" fill="var(--ink-1)">意图与动作独立审查</text>
    </g>

    <g transform="translate(424, 0)">
      <rect width="198" height="252" rx="4" fill="var(--bg-canvas)" stroke="var(--border-strong)"/>
      <text x="14" y="28" font-family="var(--font-mono)" font-size="11" fill="var(--accent)">LAYER 03 · ART 18</text>
      <text x="14" y="52" font-family="var(--font-serif)" font-size="15" font-weight="600" fill="var(--ink-1)">跨产品爆炸半径控制</text>
      <line x1="14" y1="64" x2="184" y2="64" stroke="var(--border-hairline)"/>
      <text x="14" y="88" font-family="var(--font-sans)" font-size="12" fill="var(--ink-2)">• claude.ai 云端容器</text>
      <text x="14" y="112" font-family="var(--font-sans)" font-size="12" fill="var(--ink-2)">• Claude Code 本地沙箱</text>
      <text x="14" y="136" font-family="var(--font-sans)" font-size="12" fill="var(--ink-2)">• Cowork 桌面权限分级</text>
      <text x="14" y="160" font-family="var(--font-sans)" font-size="12" fill="var(--ink-2)">• 凭据与运行环境解耦</text>
      <rect x="14" y="200" width="170" height="36" rx="3" fill="var(--bg-surface)" stroke="var(--border-hairline)"/>
      <text x="99" y="222" text-anchor="middle" font-family="var(--font-mono)" font-size="11" fill="var(--ink-1)">最小默认权限矩阵</text>
    </g>

    <g transform="translate(636, 0)">
      <rect width="198" height="252" rx="4" fill="var(--bg-canvas)" stroke="var(--accent)" stroke-width="1.4"/>
      <text x="14" y="28" font-family="var(--font-mono)" font-size="11" fill="var(--accent)">LAYER 04 · ART 19</text>
      <text x="14" y="52" font-family="var(--font-serif)" font-size="15" font-weight="600" fill="var(--ink-1)">蜜罐与推理钩子</text>
      <line x1="14" y1="64" x2="184" y2="64" stroke="var(--border-hairline)"/>
      <text x="14" y="88" font-family="var(--font-sans)" font-size="12" fill="var(--ink-2)">• 越界目录 / K8s Secret 埋饵</text>
      <text x="14" y="112" font-family="var(--font-sans)" font-size="12" fill="var(--ink-2)">• Inference Hooks 实时拦截</text>
      <text x="14" y="136" font-family="var(--font-sans)" font-size="12" fill="var(--ink-2)">• 读到即触发私有拒绝串</text>
      <text x="14" y="160" font-family="var(--font-sans)" font-size="12" fill="var(--ink-2)">• 联动熔断父子 Agent</text>
      <rect x="14" y="200" width="170" height="36" rx="3" fill="var(--bg-surface)" stroke="var(--accent)"/>
      <text x="99" y="222" text-anchor="middle" font-family="var(--font-mono)" font-size="11" fill="var(--accent)">Siren 实测拦截 93% 逃逸</text>
    </g>

    <g transform="translate(848, 0)">
      <rect width="200" height="252" rx="4" fill="var(--bg-canvas)" stroke="var(--border-strong)"/>
      <text x="14" y="28" font-family="var(--font-mono)" font-size="11" fill="var(--accent)">LAYER 05 · ART 20</text>
      <text x="14" y="52" font-family="var(--font-serif)" font-size="15" font-weight="600" fill="var(--ink-1)">可信 VM 机密推理</text>
      <line x1="14" y1="64" x2="186" y2="64" stroke="var(--border-hairline)"/>
      <text x="14" y="88" font-family="var(--font-sans)" font-size="12" fill="var(--ink-2)">• 硬件级 TEE / CVM 飞地</text>
      <text x="14" y="112" font-family="var(--font-sans)" font-size="12" fill="var(--ink-2)">• 远程密码学完整性证明</text>
      <text x="14" y="136" font-family="var(--font-sans)" font-size="12" fill="var(--ink-2)">• 端到端加密用户提示词</text>
      <text x="14" y="160" font-family="var(--font-sans)" font-size="12" fill="var(--ink-2)">• 同步保护核心模型权重</text>
      <rect x="14" y="200" width="172" height="36" rx="3" fill="var(--bg-surface)" stroke="var(--border-hairline)"/>
      <text x="100" y="222" text-anchor="middle" font-family="var(--font-mono)" font-size="11" fill="var(--ink-1)">可验证硬件信任根</text>
    </g>
  </g>

  <text x="36" y="396" font-family="var(--font-sans)" font-size="12" fill="var(--ink-3)">安全底线：永远假定 Agent 可能被提示词注入劫持——靠操作系统隔离挡住已知路径，靠蜜罐与分类器抓出未知越界。</text>
</svg>`,

  '06': `
<svg viewBox="0 0 1120 420" role="img" aria-label="阶段 6 评测体系与超大规模工程实战图" xmlns="http://www.w3.org/2000/svg" class="plate-svg">
  <defs>
    <marker id="arr06" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 1 1 L 9 5 L 1 9" fill="none" stroke="var(--ink-2)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
    </marker>
    <marker id="arr06a" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 1 1 L 9 5 L 1 9" fill="none" stroke="var(--accent)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
    </marker>
  </defs>
  <rect width="1120" height="420" fill="var(--bg-surface)"/>
  <text x="36" y="42" font-family="var(--font-mono)" font-size="12" fill="var(--accent)">STAGE 06 · EVALS &amp; FRONTIER-SCALE ENGINEERING (ARTICLES 21–26)</text>
  <text x="36" y="68" font-family="var(--font-serif)" font-size="20" font-weight="600" fill="var(--ink-1)">可复现评测闭环 + 并行 Agent 在编译、迁移与版本控制中的真实极限</text>
  <line x1="36" y1="84" x2="1084" y2="84" stroke="var(--border-hairline)"/>

  <!-- Left: Eval Harness -->
  <g transform="translate(36, 108)">
    <rect width="486" height="256" rx="4" fill="var(--bg-canvas)" stroke="var(--border-strong)"/>
    <text x="18" y="28" font-family="var(--font-mono)" font-size="11" fill="var(--ink-3)">21–23 · RIGOROUS AGENT EVALS</text>
    <text x="18" y="50" font-family="var(--font-serif)" font-size="15" font-weight="600" fill="var(--ink-1)">先搭评测再改系统，剔除基础设施噪声</text>

    <rect x="18" y="72" width="128" height="54" rx="3" fill="var(--bg-surface)" stroke="var(--ink-2)"/>
    <text x="82" y="95" text-anchor="middle" font-family="var(--font-sans)" font-size="12" font-weight="600" fill="var(--ink-1)">20–50 真实任务</text>
    <text x="82" y="113" text-anchor="middle" font-family="var(--font-mono)" font-size="10" fill="var(--ink-3)">能力集 + 安全对抗</text>

    <line x1="146" y1="99" x2="174" y2="99" stroke="var(--ink-2)" stroke-width="1.3" marker-end="url(#arr06)"/>

    <rect x="178" y="72" width="130" height="54" rx="3" fill="var(--bg-surface)" stroke="var(--accent)" stroke-width="1.3"/>
    <text x="243" y="95" text-anchor="middle" font-family="var(--font-sans)" font-size="12" font-weight="600" fill="var(--ink-1)">受控沙箱 Trial</text>
    <text x="243" y="113" text-anchor="middle" font-family="var(--font-mono)" font-size="10" fill="var(--ink-3)">锁定 CPU / 内存 / 超时</text>

    <line x1="308" y1="99" x2="336" y2="99" stroke="var(--ink-2)" stroke-width="1.3" marker-end="url(#arr06)"/>

    <rect x="340" y="72" width="128" height="54" rx="3" fill="var(--bg-surface)" stroke="var(--ink-2)"/>
    <text x="404" y="95" text-anchor="middle" font-family="var(--font-sans)" font-size="12" font-weight="600" fill="var(--ink-1)">三类 Grader</text>
    <text x="404" y="113" text-anchor="middle" font-family="var(--font-mono)" font-size="10" fill="var(--ink-3)">代码 / 模型 / 人工校准</text>

    <rect x="18" y="148" width="222" height="88" rx="3" fill="var(--bg-surface)" stroke="var(--border-hairline)"/>
    <text x="30" y="170" font-family="var(--font-mono)" font-size="12" font-weight="600" fill="var(--ink-1)">pass@k  vs  pass^k</text>
    <text x="30" y="192" font-family="var(--font-sans)" font-size="11" fill="var(--ink-2)">• pass@k：k 次至少成功一次（上限）</text>
    <text x="30" y="212" font-family="var(--font-sans)" font-size="11" fill="var(--ink-2)">• pass^k：连续 k 次全通过（稳定性）</text>

    <rect x="252" y="148" width="216" height="88" rx="3" fill="var(--bg-surface)" stroke="var(--border-hairline)"/>
    <text x="264" y="170" font-family="var(--font-mono)" font-size="12" font-weight="600" fill="var(--accent)">INFRA NOISE 警告</text>
    <text x="264" y="192" font-family="var(--font-sans)" font-size="11" fill="var(--ink-2)">• 资源配额差可致数个百分点漂移</text>
    <text x="264" y="212" font-family="var(--font-sans)" font-size="11" fill="var(--ink-2)">• 必须人工通读失败 Transcript</text>
  </g>

  <!-- Right: Frontier Scale Case Studies -->
  <g transform="translate(546, 108)">
    <rect width="538" height="256" rx="4" fill="var(--bg-canvas)" stroke="var(--accent)" stroke-width="1.4"/>
    <text x="18" y="28" font-family="var(--font-mono)" font-size="11" fill="var(--accent)">24–26 · FRONTIER ENGINEERING CASE STUDIES</text>
    <text x="18" y="50" font-family="var(--font-serif)" font-size="15" font-weight="600" fill="var(--ink-1)">三大超大规模实战样本</text>

    <rect x="18" y="68" width="502" height="52" rx="3" fill="var(--bg-surface)" stroke="var(--border-strong)"/>
    <text x="32" y="90" font-family="var(--font-mono)" font-size="12" font-weight="600" fill="var(--accent)">24</text>
    <text x="58" y="90" font-family="var(--font-sans)" font-size="13" font-weight="600" fill="var(--ink-1)">16 并行 Claude 手搓 Rust 版 C 编译器</text>
    <text x="58" y="109" font-family="var(--font-mono)" font-size="11" fill="var(--ink-2)">~2,000 sessions · $20,000 API · 100k LOC · 编译 Linux 6.9 内核 + GCC Oracle</text>

    <rect x="18" y="128" width="502" height="52" rx="3" fill="var(--bg-surface)" stroke="var(--border-strong)"/>
    <text x="32" y="150" font-family="var(--font-mono)" font-size="12" font-weight="600" fill="var(--accent)">25</text>
    <text x="58" y="150" font-family="var(--font-sans)" font-size="13" font-weight="600" fill="var(--ink-1)">Messages API 从 Python 平滑迁至 Rust</text>
    <text x="58" y="169" font-family="var(--font-mono)" font-size="11" fill="var(--ink-2)">旧线上 API 当实时差分裁判（Differential Oracle）· Agent 团队逐 Diff 对齐修复</text>

    <rect x="18" y="188" width="502" height="52" rx="3" fill="var(--bg-surface)" stroke="var(--border-strong)"/>
    <text x="32" y="210" font-family="var(--font-mono)" font-size="12" font-weight="600" fill="var(--accent)">26</text>
    <text x="58" y="210" font-family="var(--font-sans)" font-size="13" font-weight="600" fill="var(--ink-1)">自研版本控制 Scion 替代承压极限的 Git</text>
    <text x="58" y="229" font-family="var(--font-mono)" font-size="11" fill="var(--ink-2)">日合并量 2,500 → 30,000+ 次/天 · 5 个月完成全仓迁移</text>
  </g>

  <text x="36" y="396" font-family="var(--font-sans)" font-size="12" fill="var(--ink-3)">终局启示：当 Agent 写代码速度提升一个数量级，决定工程上限的是「自动裁判（Oracle）的质量」与「合并/CI/评测底座的吞吐能力」。</text>
</svg>`
};
