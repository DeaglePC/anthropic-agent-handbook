import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { marked } from 'marked';
import { STAGE_SVG_PLATES } from './src/diagrams.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const CONTENT_DIR = path.join(REPO_ROOT, 'content');
const ARTICLES_DIR = path.join(CONTENT_DIR, 'articles');
const MANIFEST_PATH = path.join(CONTENT_DIR, 'manifest.json');
const PUBLIC_DIR = path.join(__dirname, 'public');
const SRC_DIR = path.join(__dirname, 'src');
const DIST_DIR = path.join(REPO_ROOT, 'dist');

/* --------------------------------------------------------------------------
   Monochrome 1.5px Linear SVG Icons (Zero Emoji)
   -------------------------------------------------------------------------- */
const ICONS = {
  book: `<svg class="icon brand-mark" viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 3.25A1.25 1.25 0 0 1 3.75 2H7a2 2 0 0 1 1 .27A2 2 0 0 1 9 2h3.25a1.25 1.25 0 0 1 1.25 1.25v9.5a.75.75 0 0 1-.75.75H9.25A1.25 1.25 0 0 0 8 14.5a1.25 1.25 0 0 0-1.25-1H3.25a.75.75 0 0 1-.75-.75v-9.5Z"/><path d="M8 2.5v11"/></svg>`,
  github: `<svg class="icon" viewBox="0 0 16 16" aria-hidden="true"><path d="M6.2 12.6c-2.8.85-2.8-1.4-3.9-1.7m7.8 3.4v-2.2a1.9 1.9 0 0 0-.55-1.5c1.8-.2 3.7-.9 3.7-4a3.1 3.1 0 0 0-.85-2.15 2.9 2.9 0 0 0-.08-2.12s-.68-.22-2.25.82a7.8 7.8 0 0 0-4.1 0C4.4 2.11 3.72 2.33 3.72 2.33a2.9 2.9 0 0 0-.08 2.12 3.1 3.1 0 0 0-.85 2.15c0 3.1 1.9 3.8 3.7 4a1.9 1.9 0 0 0-.54 1.48v2.22"/></svg>`,
  moon: `<svg class="icon icon-sm" data-icon-moon viewBox="0 0 16 16" aria-hidden="true"><path d="M13.2 10.2A5.5 5.5 0 0 1 5.8 2.8a5.5 5.5 0 1 0 7.4 7.4Z"/></svg>`,
  sun: `<svg class="icon icon-sm" data-icon-sun style="display:none" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="2.8"/><path d="M8 1.5v1.5M8 13v1.5M1.5 8H3M13 8h1.5M3.4 3.4l1.05 1.05M11.55 11.55l1.05 1.05M12.6 3.4l-1.05 1.05M4.45 11.55 3.4 12.6"/></svg>`,
  search: `<svg class="icon icon-sm search-icon" viewBox="0 0 16 16" aria-hidden="true"><circle cx="7.2" cy="7.2" r="4.6"/><path d="m10.7 10.7 3 3"/></svg>`,
  check: `<svg class="icon icon-sm" viewBox="0 0 16 16" aria-hidden="true"><path d="m3.5 8.5 3 3 6-6.5"/></svg>`,
  arrowRight: `<svg class="icon icon-sm" viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8h9"/><path d="m8.8 4.2 3.7 3.8-3.7 3.8"/></svg>`,
  arrowLeft: `<svg class="icon icon-sm" viewBox="0 0 16 16" aria-hidden="true"><path d="M12.5 8h-9"/><path d="M7.2 4.2 3.5 8l3.7 3.8"/></svg>`,
  external: `<svg class="icon icon-sm" viewBox="0 0 16 16" aria-hidden="true"><path d="M9.5 2.5h4v4"/><path d="m7 9 6.5-6.5"/><path d="M12.5 9.2v3.3a1 1 0 0 1-1 1h-8a1 1 0 0 1-1-1v-8a1 1 0 0 1 1-1h3.3"/></svg>`,
  expand: `<svg class="icon icon-sm" viewBox="0 0 16 16" aria-hidden="true"><path d="M10 2.5h3.5V6M6 13.5H2.5V10M13.5 2.5 9.2 6.8M2.5 13.5l4.3-4.3"/></svg>`,
  close: `<svg class="icon icon-sm" viewBox="0 0 16 16" aria-hidden="true"><path d="m4 4 8 8M12 4l-8 8"/></svg>`,
  copy: `<svg class="icon icon-sm" viewBox="0 0 16 16" aria-hidden="true"><rect x="5.5" y="5.5" width="8" height="8" rx="1"/><path d="M3.5 10.5h-.75a.75.75 0 0 1-.75-.75v-7a.75.75 0 0 1 .75-.75h7a.75.75 0 0 1 .75.75v.75"/></svg>`,
  layers: `<svg class="icon icon-sm" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2.2 13.8 5.2 8 8.2 2.2 5.2 8 2.2Z"/><path d="m2.2 8.2 5.8 3 5.8-3"/><path d="m2.2 11.2 5.8 3 5.8-3"/></svg>`,
};

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function copyDirRecursive(src, dest) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDirRecursive(s, d);
    } else if (entry.isFile()) {
      fs.copyFileSync(s, d);
    }
  }
}

/**
 * Strip the leading `# H1` title, archive blockquote banner, and opening `---` rule
 * because the page hero already displays title, publication date, team, and official link.
 */
function stripArticlePreamble(md) {
  let text = md.replace(/^\uFEFF/, '').trim();
  // Remove leading H1 line
  text = text.replace(/^#\s+.+\r?\n+/, '');
  // Remove leading source blockquote block + optional horizontal rule
  const lines = text.split(/\r?\n/);
  let idx = 0;
  let sawQuote = false;
  while (idx < lines.length) {
    const l = lines[idx].trim();
    if (l.startsWith('>')) {
      sawQuote = true;
      idx += 1;
      continue;
    }
    if (sawQuote && l === '') {
      idx += 1;
      continue;
    }
    if (sawQuote && l === '---') {
      idx += 1;
      while (idx < lines.length && lines[idx].trim() === '') idx += 1;
      break;
    }
    break;
  }
  if (sawQuote) {
    text = lines.slice(idx).join('\n');
  }
  return text.trim();
}

/**
 * Preprocess simple Markdown footnote references `[^1]` and definitions `[^1]: ...`
 * outside fenced code blocks.
 */
function preprocessFootnotes(md, prefix) {
  const lines = md.split(/\r?\n/);
  let inCode = false;
  const out = [];
  for (const line of lines) {
    if (line.trim().startsWith('```')) {
      inCode = !inCode;
      out.push(line);
      continue;
    }
    if (inCode) {
      out.push(line);
      continue;
    }
    const defMatch = line.match(/^\[\^(\d+)\]:\s*(.*)$/);
    if (defMatch) {
      const [, num, body] = defMatch;
      out.push(`<p id="${prefix}-fn-${num}" class="footnote-def"><span class="mono">[${num}]</span> ${body}</p>`);
    } else {
      const replaced = line.replace(/\[\^(\d+)\]/g, (_, num) => {
        return `<sup class="footnote-ref"><a href="#${prefix}-fn-${num}" aria-label="Footnote ${num}">[${num}]</a></sup>`;
      });
      out.push(replaced);
    }
  }
  return out.join('\n');
}

/**
 * Render Markdown to clean HTML, capturing TOC entries and wrapping code blocks & tables.
 */
function renderMarkdown(md, idPrefix) {
  const prepped = preprocessFootnotes(md, idPrefix);
  const toc = [];
  let headingCounter = 0;

  const renderer = new marked.Renderer();

  renderer.heading = function ({ tokens, depth }) {
    const text = this.parser.parseInline(tokens);
    const plain = text.replace(/<[^>]+>/g, '').trim();
    const slug = `sec-${headingCounter++}`;
    const fullId = `${idPrefix}-${slug}`;
    if (depth === 2 || depth === 3) {
      toc.push({ depth, slug, id: fullId, text: plain });
    }
    return `<h${depth} id="${fullId}">${text}</h${depth}>\n`;
  };

  renderer.code = function ({ text, lang }) {
    const cleanLang = (lang || '').trim().split(/\s+/)[0] || 'text';
    return `<div class="code-block-wrap">
  <div class="code-block-bar">
    <span>${escapeHtml(cleanLang)}</span>
    <button type="button" class="copy-code-btn" data-copy-code>${ICONS.copy}<span data-copy-label>复制代码</span></button>
  </div>
  <pre><code class="language-${escapeHtml(cleanLang)}">${escapeHtml(text)}</code></pre>
</div>\n`;
  };

  renderer.table = function (token) {
    const headerCells = token.header
      .map((cell) => `<th>${this.parser.parseInline(cell.tokens)}</th>`)
      .join('');
    const bodyRows = token.rows
      .map(
        (row) =>
          `<tr>${row.map((cell) => `<td>${this.parser.parseInline(cell.tokens)}</td>`).join('')}</tr>`
      )
      .join('\n');
    return `<div class="table-scroll"><table><thead><tr>${headerCells}</tr></thead><tbody>${bodyRows}</tbody></table></div>\n`;
  };

  renderer.image = function ({ href, title, text }) {
    const src = href || '';
    const alt = escapeHtml(text || '');
    const titleAttr = title ? ` title="${escapeHtml(title)}"` : '';
    const isSvg = /\.svg(\?|$)/i.test(src);
    const cls = isSvg ? 'inline-figure-img inline-figure-svg' : 'inline-figure-img';
    const ariaLbl = alt ? `点击放大查看：${alt}` : '点击放大查看正文图解';
    return `<span class="inline-figure-frame"><img class="${cls}" src="${escapeHtml(src)}" alt="${alt}"${titleAttr} loading="lazy" decoding="async" tabindex="0" role="button" aria-label="${ariaLbl}" /><span class="inline-figure-zoom-badge" aria-hidden="true">${ICONS.expand}<span>点击放大</span></span></span>`;
  };

  renderer.link = function ({ href, title, tokens }) {
    const label = this.parser.parseInline(tokens);
    const safeHref = href || '#';
    const isExternal = /^https?:\/\//i.test(safeHref);
    const extra = isExternal ? ' target="_blank" rel="noopener noreferrer"' : '';
    const titleAttr = title ? ` title="${escapeHtml(title)}"` : '';
    return `<a href="${escapeHtml(safeHref)}"${titleAttr}${extra}>${label}</a>`;
  };

  const html = marked.parse(prepped, { renderer, gfm: true, breaks: false });
  return { html, toc };
}

/**
 * Split body Markdown into aligned top-level sections for bilingual side-by-side layout.
 * Uses `## ` headings when present, or `### ` headings if the article has no H2 (e.g. Article 06).
 */
function splitMarkdownSections(md) {
  const lines = md.split(/\r?\n/);
  let inCode = false;
  let hasH2 = false;
  for (const l of lines) {
    if (l.trim().startsWith('```')) {
      inCode = !inCode;
      continue;
    }
    if (!inCode && /^##\s+/.test(l)) {
      hasH2 = true;
      break;
    }
  }
  const splitRe = hasH2 ? /^##\s+/ : /^###\s+/;

  const sections = [];
  let current = [];
  inCode = false;
  for (const l of lines) {
    if (l.trim().startsWith('```')) {
      inCode = !inCode;
      current.push(l);
      continue;
    }
    if (!inCode && splitRe.test(l) && current.some((x) => x.trim() !== '')) {
      sections.push(current.join('\n').trim());
      current = [l];
    } else {
      current.push(l);
    }
  }
  if (current.some((x) => x.trim() !== '')) {
    sections.push(current.join('\n').trim());
  }
  return sections;
}

function renderBilingualRows(zhBody, enBody) {
  const zhSections = splitMarkdownSections(zhBody);
  const enSections = splitMarkdownSections(enBody);
  const maxLen = Math.max(zhSections.length, enSections.length);
  let headingCounter = 0;

  const rows = [];
  for (let i = 0; i < maxLen; i += 1) {
    const zhMd = zhSections[i] || '';
    const enMd = enSections[i] || '';

    const zhRes = renderMarkdownWithCounter(zhMd, 'bi', headingCounter);
    headingCounter = zhRes.nextCounter;
    const enRes = renderMarkdownWithCounter(enMd, 'bien', i * 100);

    rows.push(`
      <div class="bilingual-row">
        <div class="bilingual-col bilingual-col-zh">
          <div class="bilingual-col-label">中文精译</div>
          <div class="prose lang-zh">${zhRes.html}</div>
        </div>
        <div class="bilingual-col bilingual-col-en">
          <div class="bilingual-col-label">English Original</div>
          <div class="prose lang-en">${enRes.html}</div>
        </div>
      </div>`);
  }
  return rows.join('\n');
}

function renderMarkdownWithCounter(md, idPrefix, startCounter) {
  if (!md.trim()) return { html: '', nextCounter: startCounter };
  const prepped = preprocessFootnotes(md, idPrefix);
  let counter = startCounter;
  const renderer = new marked.Renderer();

  renderer.heading = function ({ tokens, depth }) {
    const text = this.parser.parseInline(tokens);
    const fullId = `${idPrefix}-sec-${counter++}`;
    return `<h${depth} id="${fullId}">${text}</h${depth}>\n`;
  };

  renderer.code = function ({ text, lang }) {
    const cleanLang = (lang || '').trim().split(/\s+/)[0] || 'text';
    return `<div class="code-block-wrap">
  <div class="code-block-bar">
    <span>${escapeHtml(cleanLang)}</span>
    <button type="button" class="copy-code-btn" data-copy-code>${ICONS.copy}<span data-copy-label>复制代码</span></button>
  </div>
  <pre><code class="language-${escapeHtml(cleanLang)}">${escapeHtml(text)}</code></pre>
</div>\n`;
  };

  renderer.table = function (token) {
    const headerCells = token.header
      .map((cell) => `<th>${this.parser.parseInline(cell.tokens)}</th>`)
      .join('');
    const bodyRows = token.rows
      .map(
        (row) =>
          `<tr>${row.map((cell) => `<td>${this.parser.parseInline(cell.tokens)}</td>`).join('')}</tr>`
      )
      .join('\n');
    return `<div class="table-scroll"><table><thead><tr>${headerCells}</tr></thead><tbody>${bodyRows}</tbody></table></div>\n`;
  };

  renderer.image = function ({ href, title, text }) {
    const src = href || '';
    const alt = escapeHtml(text || '');
    const titleAttr = title ? ` title="${escapeHtml(title)}"` : '';
    const isSvg = /\.svg(\?|$)/i.test(src);
    const cls = isSvg ? 'inline-figure-img inline-figure-svg' : 'inline-figure-img';
    const ariaLbl = alt ? `点击放大查看：${alt}` : '点击放大查看正文图解';
    return `<span class="inline-figure-frame"><img class="${cls}" src="${escapeHtml(src)}" alt="${alt}"${titleAttr} loading="lazy" decoding="async" tabindex="0" role="button" aria-label="${ariaLbl}" /><span class="inline-figure-zoom-badge" aria-hidden="true">${ICONS.expand}<span>点击放大</span></span></span>`;
  };

  renderer.link = function ({ href, title, tokens }) {
    const label = this.parser.parseInline(tokens);
    const safeHref = href || '#';
    const isExternal = /^https?:\/\//i.test(safeHref);
    const extra = isExternal ? ' target="_blank" rel="noopener noreferrer"' : '';
    const titleAttr = title ? ` title="${escapeHtml(title)}"` : '';
    return `<a href="${escapeHtml(safeHref)}"${titleAttr}${extra}>${label}</a>`;
  };

  const html = marked.parse(prepped, { renderer, gfm: true, breaks: false });
  return { html, nextCounter: counter };
}

/* --------------------------------------------------------------------------
   Shared HTML Shell
   -------------------------------------------------------------------------- */
const THEME_BOOT_SCRIPT = `<script>(function(){try{var t=localStorage.getItem('aah-theme');if(!t&&window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches){t='dark';}if(t==='dark'){document.documentElement.setAttribute('data-theme','dark');}}catch(e){}})();</script>`;

function renderHead({ title, description, assetPrefix }) {
  return `<!DOCTYPE html>
<html lang="zh-Hans">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='%23C84B28' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M2.5 3.25A1.25 1.25 0 0 1 3.75 2H7a2 2 0 0 1 1 .27A2 2 0 0 1 9 2h3.25a1.25 1.25 0 0 1 1.25 1.25v9.5a.75.75 0 0 1-.75.75H9.25A1.25 1.25 0 0 0 8 14.5a1.25 1.25 0 0 0-1.25-1H3.25a.75.75 0 0 1-.75-.75v-9.5Z'/%3E%3Cpath d='M8 2.5v11'/%3E%3C/svg%3E" />
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}" />
  ${THEME_BOOT_SCRIPT}
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&family=Noto+Sans+SC:wght@400;500;600;700&family=Noto+Serif+SC:wght@600;700&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="${assetPrefix}assets/styles.css" />
</head>`;
}

function renderHeader({ homeHref, repoUrl, totalCount, isArticlePage = false, articleId = '' }) {
  return `
  <header class="site-header">
    <div class="header-inner">
      <a class="brand-link" href="${homeHref}">
        ${ICONS.book}
        <span class="brand-title">Anthropic AI Agent 工程全书</span>
      </a>
      <div class="header-actions">
        <div class="header-progress" aria-label="学习进度">
          <span>已读</span>
          <span class="header-progress-count" data-read-count>0 / ${totalCount}</span>
        </div>
        ${
          isArticlePage
            ? `<button type="button" class="ui-btn ui-btn-read" data-read-toggle="${escapeHtml(articleId)}" aria-pressed="false">${ICONS.check}<span data-read-label>标记已读</span></button>`
            : ''
        }
        <a class="ui-btn ui-btn-quiet" href="${escapeHtml(repoUrl)}" target="_blank" rel="noopener noreferrer" aria-label="GitHub 仓库">
          ${ICONS.github}
          <span class="github-label">GitHub</span>
        </a>
        <button type="button" class="ui-btn" data-theme-toggle aria-pressed="false">
          ${ICONS.moon}
          ${ICONS.sun}
          <span data-theme-label>石墨深色</span>
        </button>
      </div>
    </div>
  </header>`;
}

function renderFooter({ repoUrl, updatedDate }) {
  return `
  <footer class="site-footer">
    <div class="footer-inner">
      <div>
        <div>所有英文原文版权归 Anthropic, PBC 所有。本站仅用于中文技术社区非商业学习、双语精译与工程导读，每篇均标注官方原始直链。</div>
        <div style="margin-top: 6px;">最近同步核验日期：<span class="mono">${escapeHtml(updatedDate)}</span></div>
      </div>
      <div class="footer-links">
        <a href="https://www.anthropic.com/engineering" target="_blank" rel="noopener noreferrer">Anthropic Engineering</a>
        <a href="${escapeHtml(repoUrl)}" target="_blank" rel="noopener noreferrer">GitHub 开源仓库</a>
        <a href="${escapeHtml(repoUrl)}/blob/main/scripts/sync_anthropic.py" target="_blank" rel="noopener noreferrer">自动同步脚本</a>
      </div>
    </div>
  </footer>

  <div id="lightbox" class="lightbox" role="dialog" aria-modal="true" aria-hidden="true" aria-label="图解放大视图">
    <div class="lightbox-toolbar">
      <div class="lightbox-title" data-lightbox-title>原理图解</div>
      <button type="button" class="lightbox-close" data-lightbox-close>${ICONS.close}<span>关闭</span><kbd>Esc</kbd></button>
    </div>
    <div class="lightbox-stage" data-lightbox-stage></div>
  </div>`;
}

function renderDiagramPlate({ src, alt, caption, svgCode, eager = false }) {
  const svgFallback = STAGE_SVG_PLATES[svgCode] || STAGE_SVG_PLATES['00'];
  return `
  <figure class="diagram-plate" style="margin:0" data-diagram-wrap>
    <button type="button" class="diagram-trigger" data-lightbox-trigger data-caption="${escapeHtml(caption)}" aria-label="点击全屏放大查看：${escapeHtml(alt)}">
      <img
        class="diagram-img"
        data-diagram-img
        src="${escapeHtml(src)}"
        alt="${escapeHtml(alt)}"
        width="2048"
        height="1152"
        loading="${eager ? 'eager' : 'lazy'}"
        decoding="async"
      />
      <div class="diagram-fallback" data-diagram-fallback>${svgFallback}</div>
    </button>
    <figcaption class="diagram-bar">
      <p class="diagram-caption">${escapeHtml(caption)}</p>
      <span class="diagram-zoom-hint">${ICONS.expand}<span>点击全屏看大图</span></span>
    </figcaption>
  </figure>`;
}

/* --------------------------------------------------------------------------
   Homepage Generator (dist/index.html)
   -------------------------------------------------------------------------- */
function buildHomepage(manifest, articles, totalZhChars, diagramCount) {
  const totalCount = articles.length;
  const stageCount = manifest.stages.length;
  const newCount = articles.filter((a) => a.isNewlyAdded).length;
  const updatedDate = (manifest.updatedAt || '2026-12-21').slice(0, 10);

  const stageMap = new Map(manifest.stages.map((s) => [s.stage, s]));

  const pathsHtml = manifest.learningPaths
    .map(
      (p) => `
      <button type="button" class="path-btn" data-path-btn="${escapeHtml(p.id)}" data-path-articles="${escapeHtml(p.articleIds.join(','))}" data-path-title="${escapeHtml(p.titleZh)}" aria-pressed="false">
        <div>
          <div class="path-title">${escapeHtml(p.titleZh)}</div>
          <p class="path-desc" style="margin-top:8px">${escapeHtml(p.descriptionZh)}</p>
        </div>
        <div class="path-ids">
          <span>推荐精读</span>
          ${p.articleIds.map((id) => `<span class="path-id-chip">${escapeHtml(id)}</span>`).join('')}
        </div>
      </button>`
    )
    .join('\n');

  const stageFilterTabs = manifest.stages
    .map((s) => {
      const count = articles.filter((a) => a.stage === s.stage).length;
      return `<button type="button" class="filter-tab" data-filter-tab="stage-${s.stage}"><span>阶段 ${escapeHtml(s.code)}</span><span class="filter-count">${count}</span></button>`;
    })
    .join('\n');

  const stagesHtml = manifest.stages
    .map((stage) => {
      const stageArticles = articles.filter((a) => a.stage === stage.stage);
      const drawerId = `stage-diagram-${stage.code}`;
      const cellsHtml = stageArticles
        .map((a) => {
          const searchBlob = [
            a.id,
            a.slug,
            a.titleZh,
            a.titleEn,
            a.summaryZh,
            a.practiceNoteZh,
            a.stageTitle,
            ...(a.keyTakeawaysZh || []),
          ].join(' ');
          return `
          <article class="article-cell" data-article-id="${escapeHtml(a.id)}" data-stage="${a.stage}" data-newly-added="${Boolean(a.isNewlyAdded)}" data-search="${escapeHtml(searchBlob)}">
            <div>
              <div class="cell-top">
                <div class="cell-id-group">
                  <span class="cell-id">${escapeHtml(a.id)}</span>
                  ${a.isNewlyAdded ? '<span class="tag-new">新补齐</span>' : ''}
                </div>
                <button type="button" class="read-toggle" data-read-toggle="${escapeHtml(a.id)}" aria-pressed="false">
                  ${ICONS.check}
                  <span data-read-label>标记已读</span>
                </button>
              </div>
              <a class="article-zh-title" style="margin-top:10px" href="./articles/${escapeHtml(a.slug)}/">${escapeHtml(a.titleZh)}</a>
              <div class="article-en-title">${escapeHtml(a.titleEn)}</div>
              <p class="article-summary">${escapeHtml(a.summaryZh)}</p>
            </div>
            <div class="cell-foot">
              <div class="cell-meta-cols">
                <span>${escapeHtml(a.publishedOn)}</span>
                <span>${a.readingTimeMin} 分钟</span>
              </div>
              <a class="cell-read-link" href="./articles/${escapeHtml(a.slug)}/">
                <span>双语精读</span>
                ${ICONS.arrowRight}
              </a>
            </div>
          </article>`;
        })
        .join('\n');

      return `
      <section class="stage-section" id="stage-${stage.code}" data-stage-section="${stage.stage}">
        <div class="stage-header">
          <div class="stage-title-group">
            <span class="stage-num">阶段 ${escapeHtml(stage.code)}</span>
            <h2 class="stage-title">${escapeHtml(stage.titleZh)}</h2>
            <span class="stage-title-en">${escapeHtml(stage.titleEn)}</span>
          </div>
          <div class="stage-controls">
            <span class="mono" style="font-size:12px;color:var(--ink-3)">${stageArticles.length} 篇</span>
            <button type="button" class="ui-btn" data-stage-diagram-toggle="${drawerId}" aria-expanded="false" aria-controls="${drawerId}">
              ${ICONS.layers}
              <span data-drawer-label>展开阶段原理图</span>
            </button>
          </div>
        </div>
        <div class="stage-note">
          <span class="stage-note-label">实战提醒</span>${escapeHtml(stage.practiceNoteZh)}
        </div>
        <div id="${drawerId}" class="stage-diagram-drawer">
          ${renderDiagramPlate({
            src: `./${stage.diagram}`,
            alt: `阶段 ${stage.code} ${stage.titleZh} 手绘原理图`,
            caption: stage.diagramCaptionZh,
            svgCode: stage.code,
          })}
        </div>
        <div class="article-matrix">
          ${cellsHtml}
        </div>
      </section>`;
    })
    .join('\n');

  return `${renderHead({
    title: `${manifest.handbookTitle} — ${manifest.handbookSubtitle}`,
    description: `系统收录 Anthropic 工程与安全团队公开发表的 ${totalCount} 篇 AI Agent 核心实战长文，提供完整中英双语精译、${stageCount} 阶段学习路线图、手绘原理图解与官网自动同步脚本。`,
    assetPrefix: './',
  })}
<body data-total-articles="${totalCount}">
  ${renderHeader({ homeHref: './', repoUrl: manifest.repositoryUrl, totalCount })}

  <main class="page-wrap">
    <section class="masthead">
      <div class="masthead-grid">
        <div>
          <h1 class="masthead-title">${escapeHtml(manifest.handbookTitle)}</h1>
          <p class="masthead-desc">系统收录 Anthropic 工程与安全团队公开发表的 ${totalCount} 篇 AI Agent 核心实战长文，按真实工程落地顺序组织为 ${stageCount} 个递进阶段，提供无删减中英双语对照、一线实战避坑导读与 ${diagramCount} 张手绘原理图解。</p>
        </div>
        <div class="masthead-meta">
          <div class="masthead-meta-row">
            <span>官方收录范围</span>
            <span class="masthead-meta-val">2024.09 – 2026.12</span>
          </div>
          <div class="masthead-meta-row">
            <span>中文精译规模</span>
            <span class="masthead-meta-val">${Math.round(totalZhChars / 1000)}k+ 汉字全文</span>
          </div>
          <div class="masthead-meta-row">
            <span>最新补齐收录</span>
            <span class="masthead-meta-val">${newCount} 篇（含 SWE-bench、蜜罐与记忆）</span>
          </div>
          <div class="masthead-meta-row">
            <span>全部原文权限</span>
            <span class="masthead-meta-val">官方公开免费阅读</span>
          </div>
        </div>
      </div>
    </section>

    <section class="stats-strip" aria-label="核心概览">
      <div class="stat-cell">
        <div class="stat-value stat-value-accent">${totalCount}</div>
        <div class="stat-label">官方长文全收录（HTTP 200 核验）</div>
      </div>
      <div class="stat-cell">
        <div class="stat-value">${String(stageCount).padStart(2, '0')}</div>
        <div class="stat-label">从入门到超大规模的递进阶段</div>
      </div>
      <div class="stat-cell">
        <div class="stat-value">3 模式</div>
        <div class="stat-label">中文精译 / 双栏对照 / 英文原文</div>
      </div>
      <div class="stat-cell">
        <div class="stat-value">${String(diagramCount).padStart(2, '0')} 图</div>
        <div class="stat-label">暖白纸本钢笔淡彩高清原理图</div>
      </div>
    </section>

    <section class="section-band" aria-labelledby="overview-heading">
      <div class="section-head">
        <div>
          <h2 id="overview-heading" class="section-title">全景架构路线图</h2>
          <p class="section-sub">先花一分钟看清 ${stageCount} 大阶段与 ${totalCount} 篇文章的依赖顺序，点击画面可全屏放大查看细节</p>
        </div>
        <span class="mono" style="font-size:12px;color:var(--ink-3)">PLATE 00</span>
      </div>
      ${renderDiagramPlate({
        src: `./${manifest.overviewDiagram}`,
        alt: 'Anthropic AI Agent 工程全书六阶段全景路线图',
        caption: manifest.overviewCaptionZh,
        svgCode: '00',
        eager: true,
      })}
    </section>

    <section class="section-band" aria-labelledby="paths-heading">
      <div class="section-head">
        <div>
          <h2 id="paths-heading" class="section-title">按当前卡点快速切入</h2>
          <p class="section-sub">不知道从第 01 篇还是第 19 篇读起，点选你当前最紧迫的工程场景，一键高亮 3 篇直达答案</p>
        </div>
      </div>
      <div class="paths-grid">
        ${pathsHtml}
      </div>
    </section>

    <section class="controls-band" aria-label="站内检索与学习进度">
      <div class="controls-top">
        <div class="search-box">
          ${ICONS.search}
          <label for="handbook-search" class="sr-only">检索 ${totalCount} 篇文章标题、关键词与要点</label>
          <input id="handbook-search" class="search-input" type="search" placeholder="搜索文章标题、关键词、MCP、Harness、蜜罐或编号..." autocomplete="off" />
          <kbd class="search-kbd">/</kbd>
        </div>
        <div class="progress-inline">
          <span>学习进度</span>
          <div class="progress-bar-rail" aria-hidden="true">
            <div class="progress-bar-fill" data-read-progress-fill></div>
          </div>
          <span class="mono" data-read-count>0 / ${totalCount}</span>
          <span class="mono" data-read-pct>0%</span>
        </div>
      </div>
      <div class="filter-row" role="tablist" aria-label="阶段筛选">
        <button type="button" class="filter-tab is-active" data-filter-tab="all"><span>全部</span><span class="filter-count" id="visible-count">${totalCount}</span></button>
        ${stageFilterTabs}
        <button type="button" class="filter-tab" data-filter-tab="new"><span>新补齐</span><span class="filter-count">${newCount}</span></button>
        <button type="button" class="filter-tab" data-filter-tab="unread"><span>未读</span></button>
      </div>
      <div id="active-filter-banner" class="active-filter-banner" role="status">
        <span id="active-filter-text"></span>
        <button type="button" id="clear-filters-btn" class="ui-btn">清除筛选</button>
      </div>
    </section>

    <div class="curriculum">
      ${stagesHtml}
      <div id="empty-state" class="empty-state">
        <p style="margin:0 0 12px">没有匹配当前检索条件或筛选状态的文章</p>
        <button type="button" id="empty-reset-btn" class="ui-btn">重置全部筛选</button>
      </div>
    </div>
  </main>

  ${renderFooter({ repoUrl: manifest.repositoryUrl, updatedDate })}
  <script src="./assets/app.js" defer></script>
</body>
</html>`;
}

/* --------------------------------------------------------------------------
   Standalone Article Reader Page Generator (dist/articles/<slug>/index.html)
   -------------------------------------------------------------------------- */
function buildArticlePage(manifest, article, index, allArticles, stageObj, zhRaw, enRaw) {
  const totalCount = allArticles.length;
  const updatedDate = (manifest.updatedAt || '2026-12-21').slice(0, 10);
  const isCustomArticleDiagram = Boolean(article.stageDiagram && article.stageDiagram !== stageObj.diagram);
  const prev = index > 0 ? allArticles[index - 1] : null;
  const next = index < allArticles.length - 1 ? allArticles[index + 1] : null;

  const zhBody = stripArticlePreamble(zhRaw);
  const enBody = stripArticlePreamble(enRaw);

  const zhRendered = renderMarkdown(zhBody, 'zh');
  const enRendered = renderMarkdown(enBody, 'en');
  const bilingualHtml = renderBilingualRows(zhBody, enBody);

  const renderTocList = (items) =>
    items
      .map(
        (item) =>
          `<li><a class="toc-link ${item.depth === 3 ? 'toc-link-h3' : ''}" href="#${escapeHtml(item.id)}" data-toc-slug="${escapeHtml(item.slug)}">${escapeHtml(item.text)}</a></li>`
      )
      .join('\n');

  const takeawaysHtml = (article.keyTakeawaysZh || [])
    .map(
      (t, i) => `
      <li class="takeaway-item">
        <span class="takeaway-num">0${i + 1}</span>
        <span>${escapeHtml(t)}</span>
      </li>`
    )
    .join('\n');

  return `${renderHead({
    title: `${article.id}. ${article.titleZh} — ${manifest.handbookTitle}`,
    description: article.summaryZh,
    assetPrefix: '../../',
  })}
<body data-total-articles="${totalCount}">
  <div class="reading-progress-track" aria-hidden="true">
    <div id="reading-progress-fill" class="reading-progress-fill"></div>
  </div>

  ${renderHeader({
    homeHref: '../../',
    repoUrl: manifest.repositoryUrl,
    totalCount,
    isArticlePage: true,
    articleId: article.id,
  })}

  <main class="article-page-wrap">
    <nav class="breadcrumb-bar" aria-label="页面路径">
      <div class="breadcrumb-trail">
        <a href="../../" style="display:inline-flex;align-items:center;gap:6px">${ICONS.arrowLeft}<span>返回全书目录</span></a>
        <span style="color:var(--ink-3)">/</span>
        <a href="../../#stage-${escapeHtml(stageObj.code)}">阶段 ${escapeHtml(stageObj.code)} ${escapeHtml(stageObj.titleZh)}</a>
        <span style="color:var(--ink-3)">/</span>
        <span class="mono" style="color:var(--ink-1)">${escapeHtml(article.id)}</span>
      </div>
      <a class="official-link" href="${escapeHtml(article.canonicalUrl)}" target="_blank" rel="noopener noreferrer">
        <span>官方原文直达</span>
        ${ICONS.external}
      </a>
    </nav>

    <header class="article-hero">
      <div class="article-hero-top">
        <span>第 ${escapeHtml(article.id)} 篇</span>
        <span>阶段 ${escapeHtml(stageObj.code)} ${escapeHtml(stageObj.titleZh)}</span>
        ${article.isNewlyAdded ? '<span class="tag-new">新补齐</span>' : ''}
      </div>
      <h1 class="article-h1">${escapeHtml(article.titleZh)}</h1>
      <div class="article-h1-en">${escapeHtml(article.titleEn)}</div>
      <div class="article-meta-bar">
        <div class="article-meta-cols">
          <div class="meta-item"><span class="meta-key">发布日期</span><span class="meta-val">${escapeHtml(article.publishedOn)}</span></div>
          <div class="meta-item"><span class="meta-key">预计阅读</span><span class="meta-val">${article.readingTimeMin} 分钟</span></div>
          <div class="meta-item"><span class="meta-key">团队来源</span><span class="meta-val">${escapeHtml(article.team)}</span></div>
          <div class="meta-item"><span class="meta-key">英文原文字数</span><span class="meta-val">${article.wordCountEn || '—'} 词</span></div>
        </div>
        <a class="ui-btn" href="${escapeHtml(article.canonicalUrl)}" target="_blank" rel="noopener noreferrer">
          <span>在 Anthropic 官网查看</span>
          ${ICONS.external}
        </a>
      </div>
    </header>

    <section class="section-band" style="padding:24px 0" aria-labelledby="plate-heading">
      <div class="section-head" style="margin-bottom:12px">
        <div>
          <h2 id="plate-heading" class="section-title" style="font-size:17px">${isCustomArticleDiagram ? '本文专属核心原理图解' : '所属阶段核心原理图解'}</h2>
        </div>
        <span class="mono" style="font-size:12px;color:var(--ink-3)">${isCustomArticleDiagram ? `ARTICLE ${escapeHtml(article.id)} PLATE` : `STAGE ${escapeHtml(stageObj.code)} PLATE`}</span>
      </div>
      ${renderDiagramPlate({
        src: `../../${article.stageDiagram}`,
        alt: isCustomArticleDiagram ? `${article.titleZh} 核心原理图解` : `阶段 ${stageObj.code} ${stageObj.titleZh} 核心原理图解`,
        caption: article.diagramCaptionZh || stageObj.diagramCaptionZh,
        svgCode: stageObj.code,
      })}
    </section>

    <section class="briefing-band" aria-label="30 秒速览与一线实战避坑">
      <div class="briefing-takeaways">
        <h2 class="briefing-title">30 秒核心要点</h2>
        <ol class="takeaway-list">
          ${takeawaysHtml}
        </ol>
      </div>
      <div class="briefing-practice">
        <h2 class="briefing-title">一线实战避坑</h2>
        <p class="practice-text">${escapeHtml(article.practiceNoteZh)}</p>
      </div>
    </section>

    <div class="mode-bar" role="region" aria-label="阅读模式切换">
      <div class="mode-tabs" role="tablist" aria-label="语言视图">
        <button type="button" class="mode-tab" role="tab" data-reader-mode="zh" aria-selected="true">中文精译</button>
        <button type="button" class="mode-tab" role="tab" data-reader-mode="bilingual" aria-selected="false">中英双栏对照</button>
        <button type="button" class="mode-tab" role="tab" data-reader-mode="en" aria-selected="false">英文原文</button>
      </div>
      <div class="mode-hint">全文无删减对齐，版权归 Anthropic, PBC</div>
    </div>

    <div id="reader-layout" class="reader-layout" data-mode="zh">
      <aside class="toc-aside" aria-label="目录大纲">
        <div class="toc-heading">目录大纲</div>
        <ul id="toc-zh" class="toc-list">
          ${renderTocList(zhRendered.toc)}
        </ul>
        <ul id="toc-en" class="toc-list" style="display:none">
          ${renderTocList(enRendered.toc)}
        </ul>
      </aside>

      <div>
        <div class="reader-panel is-active" data-reader-panel="zh">
          <article class="prose lang-zh">
            ${zhRendered.html}
          </article>
        </div>

        <div class="reader-panel" data-reader-panel="bilingual">
          <div class="bilingual-head" aria-hidden="true">
            <div class="bilingual-head-cell">中文精译（按章节精准对齐）</div>
            <div class="bilingual-head-cell">English Original (Official Text)</div>
          </div>
          ${bilingualHtml}
        </div>

        <div class="reader-panel" data-reader-panel="en">
          <article class="prose lang-en">
            ${enRendered.html}
          </article>
        </div>
      </div>
    </div>

    <nav class="article-nav" aria-label="上一篇与下一篇导航">
      ${
        prev
          ? `<a class="article-nav-link" href="../${escapeHtml(prev.slug)}/">
              <span class="article-nav-dir">${ICONS.arrowLeft}<span>上一篇 ${escapeHtml(prev.id)}</span></span>
              <span class="article-nav-title">${escapeHtml(prev.titleZh)}</span>
            </a>`
          : `<a class="article-nav-link" href="../../">
              <span class="article-nav-dir">${ICONS.arrowLeft}<span>已是第一篇</span></span>
              <span class="article-nav-title">返回全书六阶段目录</span>
            </a>`
      }
      ${
        next
          ? `<a class="article-nav-link article-nav-next" href="../${escapeHtml(next.slug)}/">
              <span class="article-nav-dir"><span>下一篇 ${escapeHtml(next.id)}</span>${ICONS.arrowRight}</span>
              <span class="article-nav-title">${escapeHtml(next.titleZh)}</span>
            </a>`
          : `<a class="article-nav-link article-nav-next" href="../../">
              <span class="article-nav-dir"><span>全书 ${totalCount} 篇完结</span>${ICONS.arrowRight}</span>
              <span class="article-nav-title">返回目录检查学习进度</span>
            </a>`
      }
    </nav>
  </main>

  ${renderFooter({ repoUrl: manifest.repositoryUrl, updatedDate })}
  <script src="../../assets/app.js" defer></script>
</body>
</html>`;
}

function build404Page(manifest, totalCount) {
  return `${renderHead({
    title: `页面未找到 — ${manifest.handbookTitle}`,
    description: '返回 Anthropic AI Agent 工程全书首页目录。',
    assetPrefix: './',
  })}
<body>
  <main class="page-wrap" style="padding-top:64px">
    <h1 class="masthead-title" style="font-size:28px">页面未找到</h1>
    <p class="masthead-desc" style="margin-bottom:24px">你访问的路径不存在或已更新，请返回全书目录浏览 ${totalCount} 篇双语文章。</p>
    <a class="ui-btn" href="./">返回首页目录</a>
  </main>
</body>
</html>`;
}

/* --------------------------------------------------------------------------
   Build Entrypoint
   -------------------------------------------------------------------------- */
function main() {
  if (!fs.existsSync(MANIFEST_PATH)) {
    throw new Error(`Missing manifest: ${MANIFEST_PATH}`);
  }
  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
  const stagesById = new Map(manifest.stages.map((s) => [s.stage, s]));

  // Clean dist/
  fs.rmSync(DIST_DIR, { recursive: true, force: true });
  fs.mkdirSync(path.join(DIST_DIR, 'assets'), { recursive: true });
  fs.mkdirSync(path.join(DIST_DIR, 'articles'), { recursive: true });

  // Copy static assets (CSS, JS, public/assets/diagrams/*)
  fs.copyFileSync(path.join(SRC_DIR, 'styles.css'), path.join(DIST_DIR, 'assets', 'styles.css'));
  fs.copyFileSync(path.join(SRC_DIR, 'app.js'), path.join(DIST_DIR, 'assets', 'app.js'));
  copyDirRecursive(PUBLIC_DIR, DIST_DIR);

  // Discover diagram assets copied into dist/assets/diagrams
  const diagDir = path.join(DIST_DIR, 'assets', 'diagrams');
  const diagFiles = fs.existsSync(diagDir)
    ? fs.readdirSync(diagDir).filter((f) => /\.(png|webp|jpg|svg)$/i.test(f)).sort()
    : [];
  const diagramCount = diagFiles.length || manifest.stages.length + 1;

  // Load all articles & verify files
  let totalZhChars = 0;
  let totalEnWords = 0;
  const loaded = [];

  for (const entry of manifest.articles) {
    const dir = path.join(ARTICLES_DIR, `${entry.id}-${entry.slug}`);
    const metaPath = path.join(dir, 'meta.json');
    const enPath = path.join(dir, 'original.md');
    const zhPath = path.join(dir, 'zh.md');

    if (!fs.existsSync(enPath)) {
      throw new Error(`Missing original.md for ${entry.id}-${entry.slug}`);
    }
    if (!fs.existsSync(zhPath)) {
      throw new Error(`Missing zh.md for ${entry.id}-${entry.slug}`);
    }

    const meta = fs.existsSync(metaPath) ? JSON.parse(fs.readFileSync(metaPath, 'utf8')) : entry;
    const enRaw = fs.readFileSync(enPath, 'utf8');
    const zhRaw = fs.readFileSync(zhPath, 'utf8');

    const cjkMatches = zhRaw.match(/[\u4e00-\u9fff]/g);
    totalZhChars += cjkMatches ? cjkMatches.length : 0;
    totalEnWords += Number(meta.wordCountEn || 0);

    loaded.push({ meta, enRaw, zhRaw });
  }

  const allMetas = loaded.map((x) => x.meta);

  // Write homepage
  const indexHtml = buildHomepage(manifest, allMetas, totalZhChars, diagramCount);
  fs.writeFileSync(path.join(DIST_DIR, 'index.html'), indexHtml, 'utf8');

  // Write standalone article pages
  for (let i = 0; i < loaded.length; i += 1) {
    const { meta, enRaw, zhRaw } = loaded[i];
    const stageObj = stagesById.get(meta.stage) || manifest.stages[0];
    const html = buildArticlePage(manifest, meta, i, allMetas, stageObj, zhRaw, enRaw);
    const outDir = path.join(DIST_DIR, 'articles', meta.slug);
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(path.join(outDir, 'index.html'), html, 'utf8');
  }

  // Write 404.html & .nojekyll
  fs.writeFileSync(path.join(DIST_DIR, '404.html'), build404Page(manifest, allMetas.length), 'utf8');
  fs.writeFileSync(path.join(DIST_DIR, '.nojekyll'), '', 'utf8');

  // Report inline figure assets copied

  const figDir = path.join(DIST_DIR, 'assets', 'figures');
  let figTotal = 0;
  let figZhSvg = 0;
  if (fs.existsSync(figDir)) {
    for (const sub of fs.readdirSync(figDir)) {
      const sp = path.join(figDir, sub);
      if (!fs.statSync(sp).isDirectory()) continue;
      for (const f of fs.readdirSync(sp)) {
        if (/\.(png|webp|jpg|jpeg|gif|svg)$/i.test(f)) {
          figTotal += 1;
          if (/-zh\.svg$/i.test(f)) figZhSvg += 1;
        }
      }
    }
  }

  console.log(`Built handbook site into ${DIST_DIR}`);
  console.log(`  Articles: ${loaded.length}`);
  console.log(`  English words: ${totalEnWords.toLocaleString()}`);
  console.log(`  Chinese Hanzi chars: ${totalZhChars.toLocaleString()}`);
  console.log(`  Diagram assets (${diagFiles.length}): ${diagFiles.join(', ')}`);
  console.log(`  Inline figure assets: ${figTotal} total (${figZhSvg} Chinese SVGs)`);
}

main();
