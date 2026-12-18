#!/usr/bin/env python3
"""
Anthropic AI Agent Engineering Handbook — Official Article Fetcher & Sync Tool

Zero third-party dependencies (Python 3 standard library only).

Usage:
  # 1. Check https://www.anthropic.com/engineering against content/manifest.json (Markdown diff report)
  python3 scripts/sync_anthropic.py

  # 2. Output JSON diff report (for CI / scheduled monitoring)
  python3 scripts/sync_anthropic.py --format json

  # 3. Auto-fetch any newly discovered engineering articles and update content/manifest.json
  python3 scripts/sync_anthropic.py --apply

  # 4. Fetch or refresh original.md for all articles currently listed in content/manifest.json
  python3 scripts/sync_anthropic.py --fetch-all
"""

from __future__ import annotations

import argparse
import concurrent.futures
import html
import json
import math
import os
import re
import sys
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from html.parser import HTMLParser
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parent.parent
CONTENT_DIR = REPO_ROOT / "content"
ARTICLES_DIR = CONTENT_DIR / "articles"
MANIFEST_PATH = CONTENT_DIR / "manifest.json"
ENGINEERING_INDEX_URL = "https://www.anthropic.com/engineering"
USER_AGENT = (
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
    "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
)


def fetch_html(url: str, timeout: int = 30) -> tuple[str, str]:
    """Fetch HTML content and return (final_url, html_text)."""
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": USER_AGENT,
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
            "Accept-Language": "en-US,en;q=0.9",
        },
    )
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        charset = resp.headers.get_content_charset() or "utf-8"
        body = resp.read().decode(charset, errors="replace")
        return resp.geturl(), body


def _extract_balanced_tag(html_text: str, start_match: re.Match[str], tag_name: str) -> str:
    """Given a match for an opening <tag_name ...>, return its full inner HTML up to the balanced closing tag."""
    open_re = re.compile(rf"<{tag_name}\b[^>]*>", re.IGNORECASE)
    close_re = re.compile(rf"</{tag_name}\s*>", re.IGNORECASE)
    token_re = re.compile(rf"<(/?){tag_name}\b[^>]*>", re.IGNORECASE)

    pos = start_match.end()
    depth = 1
    for m in token_re.finditer(html_text, pos):
        is_close = m.group(1) == "/"
        is_self = m.group(0).rstrip().endswith("/>")
        if is_self:
            continue
        if is_close:
            depth -= 1
            if depth == 0:
                return html_text[pos : m.start()]
        else:
            depth += 1
    return html_text[pos:]


def extract_article_fragments(page_html: str, base_url: str) -> dict[str, Any]:
    """Extract clean article title, metadata, main body HTML, and footnotes HTML."""
    # Extract H1 title from <article> or page
    article_m = re.search(r"<article\b[^>]*>", page_html, re.IGNORECASE)
    article_html = _extract_balanced_tag(page_html, article_m, "article") if article_m else page_html

    h1_m = re.search(r"<h1\b[^>]*>(.*?)</h1>", article_html, re.IGNORECASE | re.DOTALL)
    title = ""
    if h1_m:
        title = html.unescape(re.sub(r"<[^>]+>", "", h1_m.group(1))).strip()
        title = re.sub(r"\s+", " ", title)

    if not title:
        t_m = re.search(r"<title[^>]*>(.*?)</title>", page_html, re.IGNORECASE | re.DOTALL)
        if t_m:
            title = html.unescape(t_m.group(1)).split("\\")[0].split("|")[0].strip()

    # Extract meta description
    desc = ""
    desc_m = re.search(
        r'<meta\s+(?:name="description"|property="og:description")\s+content="([^"]*)"',
        page_html,
        re.IGNORECASE,
    )
    if desc_m:
        desc = html.unescape(desc_m.group(1)).strip()

    # Extract published date if available
    published_on = ""
    date_m = re.search(r'"publishedOn"\s*:\s*"(\d{4}-\d{2}-\d{2})"', page_html)
    if not date_m:
        date_m = re.search(r'\\"publishedOn\\":\\"(\d{4}-\d{2}-\d{2})\\"', page_html)
    if not date_m:
        date_m = re.search(r'<time[^>]+dateTime="(\d{4}-\d{2}-\d{2})"', article_html, re.IGNORECASE)
    if date_m:
        published_on = date_m.group(1)

    # Extract main body HTML
    body_html = ""
    footnotes_html = ""

    # Pattern 1: anthropic.com/research/* -> data-article-body="true"
    body_m = re.search(r'<div\b[^>]*data-article-body="true"[^>]*>', article_html, re.IGNORECASE)
    if body_m:
        body_html = _extract_balanced_tag(article_html, body_m, "div")
        fn_m = re.search(r'<div\b[^>]*class="[^"]*Footnotes[^"]*"[^>]*>', article_html, re.IGNORECASE)
        if fn_m:
            footnotes_html = _extract_balanced_tag(article_html, fn_m, "div")
    else:
        # Pattern 2: claude.com/resources/articles/* -> ArticleLayout...__content
        claude_m = re.search(
            r'<div\b[^>]*class="[^"]*ArticleLayout[^"]*__content[^"]*"[^>]*>',
            article_html,
            re.IGNORECASE,
        )
        if claude_m:
            body_html = _extract_balanced_tag(article_html, claude_m, "div")
        else:
            # Fallback: strip header, aside, RelatedPosts sections from article_html
            cleaned = re.sub(r"<aside\b[^>]*>.*?</aside>", "", article_html, flags=re.IGNORECASE | re.DOTALL)
            cleaned = re.sub(
                r'<section\b[^>]*class="[^"]*Related[^"]*"[^>]*>.*?</section>',
                "",
                cleaned,
                flags=re.IGNORECASE | re.DOTALL,
            )
            body_html = cleaned

    return {
        "title": title,
        "description": desc,
        "publishedOn": published_on,
        "bodyHtml": body_html,
        "footnotesHtml": footnotes_html,
        "baseUrl": base_url,
    }


class AnthropicHTMLToMarkdown(HTMLParser):
    """Clean HTML-to-Markdown converter tailored for Anthropic & Claude engineering articles."""

    VOID_TAGS = {"br", "hr", "img", "input", "meta", "link", "source", "wbr"}
    SKIP_TAGS = {"script", "style", "svg", "noscript", "button", "nav", "iframe", "video", "audio"}

    def __init__(self, base_url: str) -> None:
        super().__init__(convert_charrefs=True)
        self.base_url = base_url
        self.out: list[str] = []
        self.skip_depth = 0
        self.in_pre = False
        self.pre_lang = ""
        self.pre_buf: list[str] = []
        self.in_code_inline = False
        self.in_heading = 0
        self.heading_buf: list[str] = []
        self.in_p = False
        self.in_blockquote = 0
        self.in_latest_updates = False
        self.latest_update_depth = 0
        self.link_stack: list[dict[str, Any]] = []
        self.list_stack: list[dict[str, Any]] = []
        self.in_li_first_block = False
        self.in_table = False
        self.table_depth = 0
        self.row_depth = 0
        self.cell_depth = 0
        self.table_rows: list[list[str]] = []
        self.current_row: list[str] = []
        self.in_cell = False
        self.cell_buf: list[str] = []
        self.in_figcaption = False
        self.figcaption_buf: list[str] = []
        self.in_sup = False
        self.sup_buf: list[str] = []
        self.strong_depth = 0
        self.em_depth = 0
        self.in_update_time = False
        self.update_time_buf: list[str] = []

    def _emit(self, text: str) -> None:
        if self.skip_depth > 0:
            return
        if self.in_pre:
            self.pre_buf.append(text)
            return
        if self.in_update_time:
            self.update_time_buf.append(text)
            return
        if self.in_sup:
            self.sup_buf.append(text)
            return
        if self.in_figcaption:
            self.figcaption_buf.append(text)
            return
        if self.in_cell:
            self.cell_buf.append(text)
            return
        if self.link_stack:
            self.link_stack[-1]["buf"].append(text)
            return
        if self.in_heading:
            self.heading_buf.append(text)
            return
        self.out.append(text)

    def _resolve_url(self, href: str) -> str:
        href = href.strip()
        if not href or href.startswith("#") or href.startswith("mailto:"):
            return href
        return urllib.parse.urljoin(self.base_url, href)

    def _bq_prefix(self) -> str:
        if self.in_latest_updates or self.in_blockquote > 0:
            depth = self.in_blockquote + (1 if self.in_latest_updates else 0)
            return "> " * depth
        return ""

    def _ensure_blank_line(self) -> None:
        if not self.out:
            return
        joined = "".join(self.out[-4:])
        if joined.endswith("\n\n"):
            return
        if joined.endswith("\n"):
            self.out.append("\n")
        else:
            self.out.append("\n\n")

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        tag = tag.lower()
        attr_map = {k.lower(): (v or "") for k, v in attrs}
        cls = attr_map.get("class", "")

        if self.skip_depth > 0:
            if tag not in self.VOID_TAGS:
                self.skip_depth += 1
            return

        # Skip non-content / UI-chrome elements
        if tag in self.SKIP_TAGS:
            if tag not in self.VOID_TAGS:
                self.skip_depth = 1
            return
        if "sr-only" in cls or attr_map.get("aria-hidden") == "true" and tag != "hr":
            if tag not in self.VOID_TAGS:
                self.skip_depth = 1
            return
        if attr_map.get("role") == "doc-backlink":
            self.skip_depth = 1
            return
        if "copy" in cls.lower() and tag in {"div", "span"} and "code" not in cls.lower():
            pass

        # Detect Anthropic official latestUpdates callout box
        if attr_map.get("data-type") == "latestUpdates":
            self.in_latest_updates = True
            self.latest_update_depth = 1
            self._ensure_blank_line()
            self.out.append("> **Official Update**\n>\n")
            return
        if self.in_latest_updates and tag not in self.VOID_TAGS:
            self.latest_update_depth += 1
            if tag == "time":
                self.in_update_time = True
                self.update_time_buf = []
                return

        role = attr_map.get("role", "").lower()

        # Track nested tags inside ARIA tables/rows/cells
        if self.in_table and tag not in self.VOID_TAGS:
            if not (tag in {"tr", "th", "td"} or role in {"row", "columnheader", "rowheader", "cell"}):
                self.table_depth += 1
                if self.row_depth > 0:
                    self.row_depth += 1
                if self.in_cell:
                    self.cell_depth += 1

        if tag == "table" or role == "table":
            self._ensure_blank_line()
            self.in_table = True
            self.table_depth = 1
            self.row_depth = 0
            self.cell_depth = 0
            self.table_rows = []
            return

        if (tag == "tr" or role == "row") and self.in_table:
            self.table_depth += 1
            self.row_depth = 1
            self.current_row = []
            return

        if (tag in {"th", "td"} or role in {"columnheader", "rowheader", "cell"}) and self.in_table:
            self.table_depth += 1
            if self.row_depth > 0:
                self.row_depth += 1
            self.in_cell = True
            self.cell_depth = 1
            self.cell_buf = []
            return

        if tag in {"h1", "h2", "h3", "h4", "h5", "h6"}:
            level = int(tag[1])
            # Normalize h1 inside body to h2
            if level == 1:
                level = 2
            self.in_heading = level
            self.heading_buf = []
            return

        if tag == "pre":
            self.in_pre = True
            self.pre_lang = ""
            self.pre_buf = []
            return

        if tag == "code":
            if self.in_pre:
                m = re.search(r"language-([a-zA-Z0-9_+-]+)", cls)
                if m and m.group(1) not in {"plaintext", "text", "none"}:
                    self.pre_lang = m.group(1)
                return
            self.in_code_inline = True
            self._emit("`")
            return

        if tag == "p":
            if not self.list_stack and not self.in_table:
                self._ensure_blank_line()
                if self._bq_prefix():
                    self.out.append(self._bq_prefix())
            elif self.list_stack:
                if self.in_li_first_block:
                    self.in_li_first_block = False
                else:
                    indent = "  " * len(self.list_stack)
                    self.out.append(f"\n\n{self._bq_prefix()}{indent}")
            self.in_p = True
            return

        if tag == "br":
            if self.in_pre:
                self.pre_buf.append("\n")
            elif self.in_cell:
                self.cell_buf.append(" ")
            else:
                self._emit("  \n" + self._bq_prefix())
            return

        if tag == "hr":
            self._ensure_blank_line()
            self.out.append("---\n\n")
            return

        if tag == "blockquote":
            self._ensure_blank_line()
            self.in_blockquote += 1
            return

        if tag in {"ul", "ol"}:
            if self.in_latest_updates and "sg7Vka_list" in cls:
                # Render latestUpdates items as clean blockquote paragraphs rather than bullets
                return
            if not self.list_stack:
                self._ensure_blank_line()
            else:
                self.out.append("\n")
            self.list_stack.append({"type": tag, "index": 0})
            return

        if tag == "li":
            if self.in_latest_updates and "sg7Vka_update" in cls:
                return
            if not self.list_stack:
                self.list_stack.append({"type": "ul", "index": 0})
            top = self.list_stack[-1]
            top["index"] += 1
            indent = "  " * (len(self.list_stack) - 1)
            marker = f"{top['index']}. " if top["type"] == "ol" else "- "
            if self.out and not self.out[-1].endswith("\n"):
                self.out.append("\n")
            self.out.append(f"{self._bq_prefix()}{indent}{marker}")
            self.in_li_first_block = True
            return

        if tag in {"strong", "b"}:
            if not self.in_pre and not self.in_code_inline:
                self.strong_depth += 1
                if self.strong_depth == 1:
                    self._emit("**")
            return

        if tag in {"em", "i"}:
            if not self.in_pre and not self.in_code_inline:
                self.em_depth += 1
                if self.em_depth == 1:
                    self._emit("*")
            return

        if tag == "a":
            href = self._resolve_url(attr_map.get("href", ""))
            self.link_stack.append({"href": href, "buf": []})
            return

        if tag == "sup":
            self.in_sup = True
            self.sup_buf = []
            return

        if tag == "img":
            src = self._resolve_url(attr_map.get("src", ""))
            alt = re.sub(r"\s+", " ", attr_map.get("alt", "")).strip()
            if src and not src.startswith("data:"):
                # Clean Next.js query string bloat only if needed; keep original URL intact
                self._ensure_blank_line()
                self.out.append(f"![{alt}]({src})\n\n")
            return

        if tag == "figcaption":
            self.in_figcaption = True
            self.figcaption_buf = []
            return

    def handle_endtag(self, tag: str) -> None:
        tag = tag.lower()

        if self.skip_depth > 0:
            if tag not in self.VOID_TAGS:
                self.skip_depth -= 1
            return

        if self.in_latest_updates and tag not in self.VOID_TAGS:
            if tag == "time" and self.in_update_time:
                t_text = re.sub(r"\s+", " ", "".join(self.update_time_buf)).strip()
                self.in_update_time = False
                self.update_time_buf = []
                if t_text:
                    self.out.append(f"> *{t_text}*\n>\n")
            self.latest_update_depth -= 1
            if self.latest_update_depth <= 0:
                self.in_latest_updates = False
                self._ensure_blank_line()
                return

        if self.in_table and tag not in self.VOID_TAGS:
            if self.in_cell:
                self.cell_depth -= 1
                if self.cell_depth <= 0:
                    cell_text = re.sub(r"\s+", " ", "".join(self.cell_buf)).strip()
                    cell_text = cell_text.replace("|", "\\|")
                    self.current_row.append(cell_text)
                    self.in_cell = False
                    self.cell_buf = []
            if self.row_depth > 0:
                self.row_depth -= 1
                if self.row_depth <= 0:
                    if self.current_row:
                        self.table_rows.append(self.current_row)
                    self.current_row = []
            self.table_depth -= 1
            if self.table_depth <= 0:
                self.in_table = False
                if self.table_rows:
                    max_cols = max(len(r) for r in self.table_rows)
                    norm = [r + [""] * (max_cols - len(r)) for r in self.table_rows]
                    header = "| " + " | ".join(norm[0]) + " |"
                    sep = "| " + " | ".join(["---"] * max_cols) + " |"
                    lines = [header, sep]
                    for row in norm[1:]:
                        lines.append("| " + " | ".join(row) + " |")
                    self.out.append("\n".join(lines) + "\n\n")
                self.table_rows = []
                return

        if tag in {"h1", "h2", "h3", "h4", "h5", "h6"} and self.in_heading:
            text = re.sub(r"\s+", " ", "".join(self.heading_buf)).strip()
            level = self.in_heading
            self.in_heading = 0
            self.heading_buf = []
            if text:
                if self.in_latest_updates:
                    self.out.append(f"> **{text}**\n>\n")
                else:
                    self._ensure_blank_line()
                    self.out.append(f"{'#' * level} {text}\n\n")
            return

        if tag == "pre" and self.in_pre:
            code_text = "".join(self.pre_buf).strip("\n")
            lang = self.pre_lang
            self.in_pre = False
            self.pre_lang = ""
            self.pre_buf = []
            self._ensure_blank_line()
            fence = "````" if "```" in code_text else "```"
            self.out.append(f"{fence}{lang}\n{code_text}\n{fence}\n\n")
            return

        if tag == "code":
            if self.in_pre:
                return
            if self.in_code_inline:
                self._emit("`")
                self.in_code_inline = False
            return

        if tag == "p":
            self.in_p = False
            if self.in_latest_updates:
                self.out.append("\n>\n")
            elif not self.list_stack and not self.in_table:
                self.out.append("\n\n")
            return

        if tag == "blockquote":
            self.in_blockquote = max(0, self.in_blockquote - 1)
            self._ensure_blank_line()
            return

        if tag in {"ul", "ol"}:
            if self.list_stack:
                self.list_stack.pop()
            if not self.list_stack:
                self._ensure_blank_line()
            return

        if tag == "li":
            self.in_li_first_block = False
            if self.out and not self.out[-1].endswith("\n"):
                self.out.append("\n")
            return

        if tag in {"strong", "b"}:
            if not self.in_pre and not self.in_code_inline and self.strong_depth > 0:
                self.strong_depth -= 1
                if self.strong_depth == 0:
                    self._emit("**")
            return

        if tag in {"em", "i"}:
            if not self.in_pre and not self.in_code_inline and self.em_depth > 0:
                self.em_depth -= 1
                if self.em_depth == 0:
                    self._emit("*")
            return

        if tag == "a" and self.link_stack:
            link = self.link_stack.pop()
            label = re.sub(r"\s+", " ", "".join(link["buf"])).strip()
            href = link["href"]
            if not label:
                return
            if href and not href.startswith("#footnote"):
                self._emit(f"[{label}]({href})")
            elif href.startswith("#footnote"):
                self._emit(f"[^{label}]")
            else:
                self._emit(label)
            return

        if tag == "sup" and self.in_sup:
            sup_text = re.sub(r"\s+", "", "".join(self.sup_buf)).strip()
            self.in_sup = False
            self.sup_buf = []
            if sup_text:
                if sup_text.isdigit():
                    self._emit(f"[^{sup_text}]")
                else:
                    self._emit(f"^{sup_text}")
            return

        if tag == "figcaption" and self.in_figcaption:
            cap = re.sub(r"\s+", " ", "".join(self.figcaption_buf)).strip()
            self.in_figcaption = False
            self.figcaption_buf = []
            if cap:
                self.out.append(f"*{cap}*\n\n")
            return

    def handle_data(self, data: str) -> None:
        if self.skip_depth > 0:
            return
        if self.in_pre:
            self.pre_buf.append(data)
            return
        # Collapse whitespace outside <pre>
        collapsed = re.sub(r"\s+", " ", data)
        if not collapsed.strip():
            # Preserve single space between inline elements
            if self.out or self.link_stack or self.in_heading or self.in_cell:
                self._emit(" ")
            return
        self._emit(collapsed)


def html_to_markdown(fragment: str, base_url: str) -> str:
    parser = AnthropicHTMLToMarkdown(base_url=base_url)
    parser.feed(fragment)
    parser.close()
    raw = "".join(parser.out)

    # Clean up excessive whitespace and formatting artifacts
    lines = []
    in_code = False
    for line in raw.splitlines():
        if line.strip().startswith("```"):
            in_code = not in_code
            lines.append(line.rstrip())
            continue
        if in_code:
            lines.append(line.rstrip())
        else:
            cleaned = line.strip() if not line.startswith(("  ", "- ", "> ")) else line.rstrip()
            # Clean double spaces around bold/italic/links
            cleaned = re.sub(r"\*\*\s+\*\*", "", cleaned)
            cleaned = re.sub(r"^\>\s*$", ">", cleaned)
            lines.append(cleaned)

    text = "\n".join(lines)
    # Remove trailing empty quote lines inside blockquotes
    text = re.sub(r"(\n>){2,}\n(?!>)", "\n\n", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


def format_footnotes_markdown(footnotes_html: str, base_url: str) -> str:
    if not footnotes_html:
        return ""
    items = re.findall(r'<p\b[^>]*id="footnote-(\d+)"[^>]*>(.*?)</p>', footnotes_html, re.IGNORECASE | re.DOTALL)
    if not items:
        md = html_to_markdown(footnotes_html, base_url)
        return md
    lines = ["## Footnotes", ""]
    for num, inner in items:
        # Remove leading footnote number span
        inner_clean = re.sub(r'<span\b[^>]*Sup[^>]*>.*?</span>', "", inner, count=1, flags=re.IGNORECASE | re.DOTALL)
        text = html_to_markdown(inner_clean, base_url).replace("\n", " ").strip()
        lines.append(f"[^{int(num)}]: {text}")
    return "\n".join(lines)


def build_original_markdown(
    title: str,
    canonical_url: str,
    published_on: str,
    body_md: str,
    footnotes_md: str,
) -> str:
    header = [
        f"# {title}",
        "",
        f"> **Original Source**: [{title}]({canonical_url})  ",
        f"> **Published**: {published_on or 'Unknown'} · **Copyright**: Anthropic, PBC  ",
        "> **Archive Note**: Extracted cleanly from the official Anthropic publication for bilingual engineering study. All rights to the original English text remain with Anthropic, PBC.",
        "",
        "---",
        "",
    ]
    parts = ["\n".join(header), body_md.strip()]
    if footnotes_md.strip():
        parts.extend(["", "---", "", footnotes_md.strip()])
    return "\n".join(parts).strip() + "\n"


def fetch_and_convert_article(url: str, fallback_published_on: str = "") -> dict[str, Any]:
    final_url, page_html = fetch_html(url)
    extracted = extract_article_fragments(page_html, final_url)
    published_on = extracted["publishedOn"] or fallback_published_on
    body_md = html_to_markdown(extracted["bodyHtml"], final_url)
    footnotes_md = format_footnotes_markdown(extracted["footnotesHtml"], final_url)
    full_md = build_original_markdown(
        title=extracted["title"],
        canonical_url=url,
        published_on=published_on,
        body_md=body_md,
        footnotes_md=footnotes_md,
    )
    words = len(re.findall(r"[A-Za-z0-9_'-]+", body_md))
    reading_min = max(3, math.ceil(words / 230))
    return {
        "title": extracted["title"],
        "description": extracted["description"],
        "publishedOn": published_on,
        "finalUrl": final_url,
        "wordCountEn": words,
        "readingTimeMin": reading_min,
        "markdown": full_md,
    }


def scrape_engineering_index() -> list[dict[str, Any]]:
    """Scrape https://www.anthropic.com/engineering for all listed Engineering articles."""
    _, page_html = fetch_html(ENGINEERING_INDEX_URL)
    found: dict[str, dict[str, Any]] = {}

    # 1. Parse embedded Next.js payload objects containing article metadata
    unescaped = page_html.replace('\\"', '"')
    obj_pattern = re.compile(
        r'"title"\s*:\s*"([^"]+)"\s*,\s*"slug"\s*:\s*\{"current"\s*:\s*"([a-z0-9-]+)"\}\s*,\s*'
        r'"articleType"\s*:\s*"([^"]+)"\s*,\s*"publishedOn"\s*:\s*"(\d{4}-\d{2}-\d{2})"\s*,\s*'
        r'"category"\s*:\s*"([^"]+)"'
    )
    for m in obj_pattern.finditer(unescaped):
        title, slug, article_type, published_on, category = m.groups()
        if category.lower() != "engineering":
            continue
        url_prefix = "research" if article_type == "research" else article_type
        found[slug] = {
            "slug": slug,
            "titleEn": title,
            "publishedOn": published_on,
            "category": category,
            "canonicalUrl": f"https://www.anthropic.com/{url_prefix}/{slug}",
            "source": "engineering-index-payload",
        }

    # 2. Also capture direct <article data-listing-row="..."> cards rendered in HTML
    card_pattern = re.compile(
        r'<article\b[^>]*data-listing-row="[^"]*"[^>]*>(.*?)</article>',
        re.IGNORECASE | re.DOTALL,
    )
    for m in card_pattern.finditer(page_html):
        card = m.group(1)
        href_m = re.search(r'href="(/(?:research|engineering)/([a-z0-9-]+))"[^>]*>(.*?)</a>', card, re.DOTALL)
        if not href_m:
            continue
        path, slug, raw_title = href_m.groups()
        clean_title = html.unescape(re.sub(r"<[^>]+>", "", raw_title)).strip()
        date_m = re.search(r'dateTime="(\d{4}-\d{2}-\d{2})"', card)
        pub = date_m.group(1) if date_m else ""
        if slug not in found:
            found[slug] = {
                "slug": slug,
                "titleEn": clean_title,
                "publishedOn": pub,
                "category": "Engineering",
                "canonicalUrl": f"https://www.anthropic.com{path}",
                "source": "engineering-index-dom",
            }
        elif not found[slug]["publishedOn"] and pub:
            found[slug]["publishedOn"] = pub

    items = list(found.values())
    items.sort(key=lambda x: (x.get("publishedOn") or "0000-00-00", x["slug"]), reverse=True)
    return items


def load_manifest() -> dict[str, Any]:
    with MANIFEST_PATH.open("r", encoding="utf-8") as f:
        return json.load(f)


def save_manifest(manifest: dict[str, Any]) -> None:
    manifest["updatedAt"] = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    with MANIFEST_PATH.open("w", encoding="utf-8") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=2)
        f.write("\n")


def cmd_fetch_all(manifest: dict[str, Any], max_workers: int = 6) -> int:
    articles = manifest.get("articles", [])
    print(f"Fetching {len(articles)} official articles from manifest...", file=sys.stderr)
    errors: list[tuple[str, str]] = []

    def _work(entry: dict[str, Any]) -> tuple[dict[str, Any], dict[str, Any]]:
        result = fetch_and_convert_article(entry["canonicalUrl"], fallback_published_on=entry.get("publishedOn", ""))
        return entry, result

    with concurrent.futures.ThreadPoolExecutor(max_workers=max_workers) as pool:
        futures = {pool.submit(_work, a): a for a in articles}
        for fut in concurrent.futures.as_completed(futures):
            entry = futures[fut]
            slug = entry["slug"]
            art_id = entry["id"]
            try:
                _, res = fut.result()
                folder = ARTICLES_DIR / f"{art_id}-{slug}"
                folder.mkdir(parents=True, exist_ok=True)
                (folder / "original.md").write_text(res["markdown"], encoding="utf-8")

                # Update entry metadata with live verified facts
                if res["title"] and not entry.get("lockTitleEn"):
                    entry["titleEn"] = res["title"]
                if res["publishedOn"] and not entry.get("publishedOn"):
                    entry["publishedOn"] = res["publishedOn"]
                entry["readingTimeMin"] = res["readingTimeMin"]
                entry["wordCountEn"] = res["wordCountEn"]

                meta_path = folder / "meta.json"
                if meta_path.exists():
                    meta = json.loads(meta_path.read_text(encoding="utf-8"))
                    meta.update(entry)
                else:
                    meta = dict(entry)
                meta_path.write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
                print(
                    f"  [{art_id}] {slug}: OK ({res['wordCountEn']} words, {res['readingTimeMin']} min)",
                    file=sys.stderr,
                )
            except Exception as exc:
                errors.append((f"{art_id}-{slug}", str(exc)))
                print(f"  [{art_id}] {slug}: ERROR - {exc}", file=sys.stderr)

    save_manifest(manifest)
    if errors:
        print(f"\nCompleted with {len(errors)} error(s):", file=sys.stderr)
        for name, msg in errors:
            print(f"  - {name}: {msg}", file=sys.stderr)
        return 1
    print(f"\nSuccessfully fetched all {len(articles)} articles.", file=sys.stderr)
    return 0


def cmd_sync(manifest: dict[str, Any], apply_changes: bool, output_format: str) -> int:
    upstream = scrape_engineering_index()
    tracked_slugs = {a["slug"] for a in manifest.get("articles", [])}
    excluded_slugs = set(manifest.get("excludedSlugs", []))

    new_candidates: list[dict[str, Any]] = []
    excluded_hits: list[dict[str, Any]] = []
    already_tracked: list[dict[str, Any]] = []

    for item in upstream:
        slug = item["slug"]
        if slug in tracked_slugs:
            already_tracked.append(item)
        elif slug in excluded_slugs:
            excluded_hits.append(item)
        else:
            new_candidates.append(item)

    applied: list[dict[str, Any]] = []
    if apply_changes and new_candidates:
        next_num = max((int(a["id"]) for a in manifest.get("articles", [])), default=0) + 1
        # Sort oldest first when assigning sequential IDs
        for item in sorted(new_candidates, key=lambda x: x.get("publishedOn") or "9999-99-99"):
            art_id = f"{next_num:02d}"
            next_num += 1
            slug = item["slug"]
            res = fetch_and_convert_article(item["canonicalUrl"])
            folder = ARTICLES_DIR / f"{art_id}-{slug}"
            folder.mkdir(parents=True, exist_ok=True)
            (folder / "original.md").write_text(res["markdown"], encoding="utf-8")

            meta = {
                "id": art_id,
                "slug": slug,
                "stage": 6,
                "stageTitle": "评测与超大规模工程实战",
                "titleEn": res["title"] or item["titleEn"],
                "titleZh": f"（待翻译）{res['title'] or item['titleEn']}",
                "publishedOn": res["publishedOn"] or item["publishedOn"],
                "team": "Anthropic Engineering",
                "canonicalUrl": item["canonicalUrl"],
                "isNewlyAdded": True,
                "readingTimeMin": res["readingTimeMin"],
                "wordCountEn": res["wordCountEn"],
                "summaryZh": "新同步的 Anthropic 官方工程文章，待补充中文摘要与精译。",
                "keyTakeawaysZh": [
                    "官方原文已自动归档至 original.md，待人工或 Agent 完成中文精译。",
                    "可在阅读页切换「英文原文」立即阅读完整内容。",
                    "完成翻译后请更新 meta.json 与 zh.md。",
                ],
                "practiceNoteZh": "新收录文章：待结合工程实践补充避坑与落地导读。",
                "stageDiagram": "assets/diagrams/06-evals-scale-compiler-scion.png",
                "diagramCaptionZh": "阶段 6 评测体系与超大规模 Agent 工程实战全景图。",
            }
            (folder / "meta.json").write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

            zh_template = (
                f"# {meta['titleZh']}\n\n"
                f"> 原文来源：[{meta['titleEn']}]({meta['canonicalUrl']})（发布于 {meta['publishedOn']}）\n\n"
                "本文已由 `scripts/sync_anthropic.py --apply` 自动抓取英文原文，中文完整精译待补充。\n"
            )
            (folder / "zh.md").write_text(zh_template, encoding="utf-8")

            manifest["articles"].append(meta)
            applied.append(meta)
        save_manifest(manifest)

    report = {
        "checkedAt": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "indexUrl": ENGINEERING_INDEX_URL,
        "trackedCount": len(manifest.get("articles", [])),
        "upstreamEngineeringCount": len(upstream),
        "matchedTrackedCount": len(already_tracked),
        "excludedCount": len(excluded_hits),
        "newCandidatesCount": len(new_candidates),
        "appliedCount": len(applied),
        "newCandidates": new_candidates,
        "excludedObserved": excluded_hits,
        "applied": [{"id": a["id"], "slug": a["slug"], "titleEn": a["titleEn"]} for a in applied],
    }

    if output_format == "json":
        print(json.dumps(report, ensure_ascii=False, indent=2))
    else:
        lines = [
            "# Anthropic Engineering Sync Report",
            "",
            f"- Checked at: `{report['checkedAt']}`",
            f"- Upstream index: `{ENGINEERING_INDEX_URL}`",
            f"- Handbook tracked articles: `{report['trackedCount']}`",
            f"- Upstream Engineering articles found: `{report['upstreamEngineeringCount']}`",
            f"- Already tracked: `{report['matchedTrackedCount']}`",
            f"- Explicitly excluded (non-agent / postmortems): `{report['excludedCount']}`",
            f"- New candidate articles: `{report['newCandidatesCount']}`",
        ]
        if new_candidates:
            lines.extend(["", "## New Candidates", ""])
            for c in new_candidates:
                lines.append(f"- `{c['publishedOn'] or 'unknown'}` **{c['titleEn']}** (`{c['slug']}`) — {c['canonicalUrl']}")
        else:
            lines.extend(["", "## New Candidates", "", "No new untracked engineering articles detected."])
        if excluded_hits:
            lines.extend(["", "## Excluded Upstream Articles (Skipped by Manifest Policy)", ""])
            for e in excluded_hits:
                lines.append(f"- `{e['publishedOn'] or 'unknown'}` {e['titleEn']} (`{e['slug']}`)")
        if applied:
            lines.extend(["", "## Applied Changes", ""])
            for a in applied:
                lines.append(f"- Added `[{a['id']}] {a['slug']}` ({a['titleEn']})")
        print("\n".join(lines))
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="Sync Anthropic Engineering articles with the handbook repository.")
    parser.add_argument("--apply", action="store_true", help="Fetch newly detected articles and update manifest.json")
    parser.add_argument(
        "--fetch-all",
        action="store_true",
        help="Fetch/refresh original.md for all articles in content/manifest.json",
    )
    parser.add_argument(
        "--format",
        choices=["markdown", "json"],
        default="markdown",
        help="Output format for sync report (default: markdown)",
    )
    args = parser.parse_args()

    if not MANIFEST_PATH.exists():
        print(f"Error: manifest not found at {MANIFEST_PATH}", file=sys.stderr)
        return 1

    manifest = load_manifest()
    if args.fetch_all:
        return cmd_fetch_all(manifest)
    return cmd_sync(manifest, apply_changes=args.apply, output_format=args.format)


if __name__ == "__main__":
    raise SystemExit(main())
