(() => {
  'use strict';

  const THEME_KEY = 'aah-theme';
  const READ_KEY = 'aah-read-ids';
  const MODE_KEY = 'aah-reader-mode';

  /* ------------------------------------------------------------------------
     Theme Management
     ------------------------------------------------------------------------ */
  function getTheme() {
    return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch (_) {}
    document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
      const isDark = theme === 'dark';
      btn.setAttribute('aria-pressed', String(isDark));
      const label = btn.querySelector('[data-theme-label]');
      if (label) label.textContent = isDark ? '纸本浅色' : '石墨深色';
      const sun = btn.querySelector('[data-icon-sun]');
      const moon = btn.querySelector('[data-icon-moon]');
      if (sun) sun.style.display = isDark ? 'inline-block' : 'none';
      if (moon) moon.style.display = isDark ? 'none' : 'inline-block';
    });
  }

  function initTheme() {
    applyTheme(getTheme());
    document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
      btn.addEventListener('click', () => {
        applyTheme(getTheme() === 'dark' ? 'light' : 'dark');
      });
    });
  }

  /* ------------------------------------------------------------------------
     Read Progress (localStorage)
     ------------------------------------------------------------------------ */
  function loadReadSet() {
    try {
      const raw = localStorage.getItem(READ_KEY);
      if (!raw) return new Set();
      const parsed = JSON.parse(raw);
      return new Set(Array.isArray(parsed) ? parsed : []);
    } catch (_) {
      return new Set();
    }
  }

  function saveReadSet(set) {
    try {
      localStorage.setItem(READ_KEY, JSON.stringify(Array.from(set).sort()));
    } catch (_) {}
  }

  function syncReadUI(readSet) {
    const total = Number(document.body.dataset.totalArticles || 27);
    const doneCount = readSet.size;
    const ratio = total > 0 ? Math.min(1, doneCount / total) : 0;
    const pct = Math.round(ratio * 100);

    document.querySelectorAll('[data-read-count]').forEach((el) => {
      el.textContent = `${doneCount} / ${total}`;
    });
    document.querySelectorAll('[data-read-pct]').forEach((el) => {
      el.textContent = `${pct}%`;
    });
    document.querySelectorAll('[data-read-progress-fill]').forEach((el) => {
      el.style.transform = `scaleX(${ratio})`;
    });

    document.querySelectorAll('[data-read-toggle]').forEach((btn) => {
      const id = btn.getAttribute('data-read-toggle');
      const isRead = readSet.has(id);
      btn.setAttribute('aria-pressed', String(isRead));
      const lbl = btn.querySelector('[data-read-label]');
      if (lbl) lbl.textContent = isRead ? '已读' : '标记已读';
      const cell = btn.closest('.article-cell');
      if (cell) cell.classList.toggle('is-read', isRead);
    });
  }

  /* ------------------------------------------------------------------------
     Diagram Fallback & Fullscreen Lightbox
     ------------------------------------------------------------------------ */
  function initDiagramFallbacks() {
    document.querySelectorAll('img[data-diagram-img]').forEach((img) => {
      const showFallback = () => {
        img.style.display = 'none';
        const wrap = img.closest('[data-diagram-wrap]');
        const fb = wrap && wrap.querySelector('[data-diagram-fallback]');
        if (fb) fb.classList.add('is-visible');
      };
      if (img.complete && img.naturalWidth === 0) {
        showFallback();
      } else {
        img.addEventListener('error', showFallback, { once: true });
      }
    });
  }

  function initLightbox() {
    const modal = document.getElementById('lightbox');
    if (!modal) return;
    const stage = modal.querySelector('[data-lightbox-stage]');
    const titleEl = modal.querySelector('[data-lightbox-title]');
    const closeBtn = modal.querySelector('[data-lightbox-close]');
    let lastFocused = null;

    const close = () => {
      modal.classList.remove('is-open');
      modal.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
      if (stage) stage.innerHTML = '';
      if (lastFocused && typeof lastFocused.focus === 'function') {
        lastFocused.focus();
      }
    };

    const openWithImage = (src, alt, caption) => {
      lastFocused = document.activeElement;
      if (titleEl) titleEl.textContent = caption || alt || '原理图解';
      if (stage) {
        stage.innerHTML = '';
        const img = document.createElement('img');
        img.src = src;
        img.alt = alt || '';
        if (/\.svg(\?|$)/i.test(src)) {
          img.className = 'lightbox-img-svg';
        }
        stage.appendChild(img);
      }
      modal.classList.add('is-open');
      modal.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
      if (closeBtn) closeBtn.focus();
    };

    const openWithSvg = (svgEl, caption) => {
      lastFocused = document.activeElement;
      if (titleEl) titleEl.textContent = caption || '架构图解';
      if (stage) {
        stage.innerHTML = '';
        stage.appendChild(svgEl.cloneNode(true));
      }
      modal.classList.add('is-open');
      modal.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
      if (closeBtn) closeBtn.focus();
    };

    document.querySelectorAll('[data-lightbox-trigger]').forEach((trigger) => {
      trigger.addEventListener('click', () => {
        const caption = trigger.getAttribute('data-caption') || '';
        const img = trigger.querySelector('img[data-diagram-img]');
        if (img && img.style.display !== 'none' && img.naturalWidth > 0) {
          openWithImage(img.currentSrc || img.src, img.alt, caption);
          return;
        }
        const svg = trigger.querySelector('svg.plate-svg');
        if (svg) {
          openWithSvg(svg, caption);
        }
      });
    });

    // Also allow zooming inline article illustrations (click or keyboard)
    const getInlineCaption = (img) => {
      if (img.alt && img.alt.trim()) return img.alt.trim();
      const parentP = img.closest('p');
      const nextEl = parentP && parentP.nextElementSibling;
      if (nextEl && nextEl.tagName === 'P') {
        const em = nextEl.querySelector('em');
        if (em && em.textContent && em.textContent.trim().length <= 180) {
          return em.textContent.trim();
        }
      }
      const inEn = Boolean(img.closest('.lang-en'));
      return inEn ? 'Original Figure' : '正文图解';
    };

    const openInlineImg = (img) => {
      const src = img.currentSrc || img.src;
      if (!src) return;
      if (img.naturalWidth > 0 || /\.svg(\?|$)/i.test(src)) {
        openWithImage(src, img.alt, getInlineCaption(img));
      }
    };

    document.querySelectorAll('.prose img').forEach((img) => {
      img.addEventListener('click', () => openInlineImg(img));
      img.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openInlineImg(img);
        }
      });
    });

    if (closeBtn) closeBtn.addEventListener('click', close);
    modal.addEventListener('click', (e) => {
      if (e.target === modal) close();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modal.classList.contains('is-open')) {
        close();
      }
    });
  }

  /* ------------------------------------------------------------------------
     Homepage Interactive Search, Filters, Learning Paths & Stage Diagrams
     ------------------------------------------------------------------------ */
  function initHomepage(readSet) {
    const searchInput = document.getElementById('handbook-search');
    if (!searchInput) return;

    const filterTabs = Array.from(document.querySelectorAll('[data-filter-tab]'));
    const pathBtns = Array.from(document.querySelectorAll('[data-path-btn]'));
    const stageSections = Array.from(document.querySelectorAll('[data-stage-section]'));
    const cells = Array.from(document.querySelectorAll('.article-cell'));
    const emptyState = document.getElementById('empty-state');
    const activeBanner = document.getElementById('active-filter-banner');
    const activeBannerText = document.getElementById('active-filter-text');
    const clearBtn = document.getElementById('clear-filters-btn');
    const countLabel = document.getElementById('visible-count');

    const state = {
      query: '',
      filter: 'all',
      pathId: null,
      pathIds: null,
      pathTitle: '',
    };

    function applyFilters() {
      const q = state.query.trim().toLowerCase();
      let visibleTotal = 0;

      cells.forEach((cell) => {
        const id = cell.dataset.articleId || '';
        const stage = cell.dataset.stage || '';
        const isNew = cell.dataset.newlyAdded === 'true';
        const hay = (cell.dataset.search || '').toLowerCase();
        const isRead = readSet.has(id);

        let match = true;
        if (q && !hay.includes(q)) match = false;
        if (state.filter === 'new' && !isNew) match = false;
        if (state.filter === 'unread' && isRead) match = false;
        if (state.filter.startsWith('stage-')) {
          const targetStage = state.filter.replace('stage-', '');
          if (stage !== targetStage) match = false;
        }
        if (state.pathIds && !state.pathIds.includes(id)) match = false;

        cell.classList.toggle('is-hidden', !match);
        cell.classList.toggle('is-highlighted', Boolean(state.pathIds && state.pathIds.includes(id)));
        if (match) visibleTotal += 1;
      });

      stageSections.forEach((sec) => {
        const visibleInStage = sec.querySelectorAll('.article-cell:not(.is-hidden)').length;
        sec.classList.toggle('is-hidden', visibleInStage === 0);
      });

      if (emptyState) emptyState.classList.toggle('is-visible', visibleTotal === 0);
      if (countLabel) countLabel.textContent = String(visibleTotal);

      const hasSpecialFilter = Boolean(state.pathId || state.filter !== 'all' || q);
      if (activeBanner && activeBannerText) {
        if (state.pathId) {
          activeBannerText.textContent = `已启用快速路线「${state.pathTitle}」：聚焦 ${state.pathIds.join(' / ')} 号推荐文章`;
          activeBanner.classList.add('is-visible');
        } else if (hasSpecialFilter) {
          activeBannerText.textContent = `当前筛选命中 ${visibleTotal} 篇文章`;
          activeBanner.classList.add('is-visible');
        } else {
          activeBanner.classList.remove('is-visible');
        }
      }
    }

    searchInput.addEventListener('input', (e) => {
      state.query = e.target.value;
      applyFilters();
    });

    // '/' keyboard shortcut focuses search
    document.addEventListener('keydown', (e) => {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (document.activeElement && document.activeElement.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      e.preventDefault();
      searchInput.focus();
      searchInput.select();
    });

    filterTabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        state.filter = tab.getAttribute('data-filter-tab') || 'all';
        filterTabs.forEach((t) => t.classList.toggle('is-active', t === tab));
        applyFilters();
      });
    });

    pathBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const pid = btn.getAttribute('data-path-btn');
        if (state.pathId === pid) {
          state.pathId = null;
          state.pathIds = null;
          state.pathTitle = '';
          btn.classList.remove('is-active');
          btn.setAttribute('aria-pressed', 'false');
        } else {
          state.pathId = pid;
          state.pathIds = (btn.getAttribute('data-path-articles') || '').split(',').filter(Boolean);
          state.pathTitle = btn.getAttribute('data-path-title') || '';
          pathBtns.forEach((b) => {
            const active = b === btn;
            b.classList.toggle('is-active', active);
            b.setAttribute('aria-pressed', String(active));
          });
          // Reset stage filter so all 3 path articles across stages are visible
          state.filter = 'all';
          filterTabs.forEach((t) => t.classList.toggle('is-active', t.getAttribute('data-filter-tab') === 'all'));
        }
        applyFilters();
        if (state.pathId) {
          const firstMatch = document.querySelector('.article-cell:not(.is-hidden)');
          if (firstMatch) firstMatch.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      });
    });

    const resetAll = () => {
      state.query = '';
      state.filter = 'all';
      state.pathId = null;
      state.pathIds = null;
      state.pathTitle = '';
      searchInput.value = '';
      filterTabs.forEach((t) => t.classList.toggle('is-active', t.getAttribute('data-filter-tab') === 'all'));
      pathBtns.forEach((b) => {
        b.classList.remove('is-active');
        b.setAttribute('aria-pressed', 'false');
      });
      applyFilters();
    };

    if (clearBtn) clearBtn.addEventListener('click', resetAll);
    const emptyResetBtn = document.getElementById('empty-reset-btn');
    if (emptyResetBtn) emptyResetBtn.addEventListener('click', resetAll);

    // Stage inline diagram drawers
    document.querySelectorAll('[data-stage-diagram-toggle]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetId = btn.getAttribute('data-stage-diagram-toggle');
        const drawer = targetId && document.getElementById(targetId);
        if (!drawer) return;
        const isOpen = drawer.classList.toggle('is-open');
        btn.setAttribute('aria-expanded', String(isOpen));
        const label = btn.querySelector('[data-drawer-label]');
        if (label) label.textContent = isOpen ? '收起阶段原理图' : '展开阶段原理图';
      });
    });

    // Re-filter if unread filter is active when toggling read state
    document.addEventListener('aah:readchange', () => {
      if (state.filter === 'unread') applyFilters();
    });
  }

  /* ------------------------------------------------------------------------
     Article Reader Page: 3-Mode Switching, TOC, Progress Bar, Code Copy
     ------------------------------------------------------------------------ */
  function initArticleReader() {
    const layout = document.getElementById('reader-layout');
    if (!layout) return;

    const tabs = Array.from(document.querySelectorAll('[data-reader-mode]'));
    const panels = Array.from(document.querySelectorAll('[data-reader-panel]'));
    const tocZh = document.getElementById('toc-zh');
    const tocEn = document.getElementById('toc-en');

    function setMode(mode, persist = true) {
      const valid = ['zh', 'bilingual', 'en'].includes(mode) ? mode : 'zh';
      layout.setAttribute('data-mode', valid);
      tabs.forEach((t) => {
        const active = t.getAttribute('data-reader-mode') === valid;
        t.setAttribute('aria-selected', String(active));
      });
      panels.forEach((p) => {
        const active = p.getAttribute('data-reader-panel') === valid;
        p.classList.toggle('is-active', active);
      });
      if (tocZh && tocEn) {
        const showEnToc = valid === 'en';
        tocZh.style.display = showEnToc ? 'none' : 'block';
        tocEn.style.display = showEnToc ? 'block' : 'none';
      }
      if (persist) {
        try {
          localStorage.setItem(MODE_KEY, valid);
        } catch (_) {}
      }
      observeActiveHeadings(valid);
    }

    // Initial mode: URL ?mode= takes priority, then localStorage, default 'zh'
    const params = new URLSearchParams(window.location.search);
    let initialMode = params.get('mode');
    if (!initialMode) {
      try {
        initialMode = localStorage.getItem(MODE_KEY) || 'zh';
      } catch (_) {
        initialMode = 'zh';
      }
    }

    let headingObserver = null;
    function observeActiveHeadings(mode) {
      if (headingObserver) headingObserver.disconnect();
      const panelSelector =
        mode === 'en'
          ? '[data-reader-panel="en"]'
          : mode === 'bilingual'
          ? '[data-reader-panel="bilingual"] .bilingual-col-zh'
          : '[data-reader-panel="zh"]';
      const tocRoot = mode === 'en' ? tocEn : tocZh;
      if (!tocRoot) return;

      const links = Array.from(tocRoot.querySelectorAll('a[data-toc-slug]'));
      if (!links.length) return;

      // In bilingual mode, remap TOC click scroll targets to the aligned bilingual section heading
      links.forEach((link) => {
        const slug = link.getAttribute('data-toc-slug');
        if (mode === 'bilingual') {
          link.setAttribute('href', `#bi-${slug}`);
        } else if (mode === 'en') {
          link.setAttribute('href', `#en-${slug}`);
        } else {
          link.setAttribute('href', `#zh-${slug}`);
        }
      });

      const headings = Array.from(document.querySelectorAll(`${panelSelector} h2[id], ${panelSelector} h3[id]`));
      if (!headings.length || typeof IntersectionObserver === 'undefined') return;

      const setActive = (id) => {
        const normalized = id.replace(/^(zh|en|bi)-/, '');
        links.forEach((l) => {
          l.classList.toggle('is-active', l.getAttribute('data-toc-slug') === normalized);
        });
      };

      headingObserver = new IntersectionObserver(
        (entries) => {
          const visible = entries
            .filter((e) => e.isIntersecting)
            .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
          if (visible.length) {
            setActive(visible[0].target.id);
          }
        },
        { rootMargin: '-110px 0px -70% 0px', threshold: 0 }
      );

      headings.forEach((h) => headingObserver.observe(h));
    }

    tabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        setMode(tab.getAttribute('data-reader-mode') || 'zh', true);
      });
    });

    setMode(initialMode, false);

    // Scroll progress bar (GPU scaleX only)
    const fill = document.getElementById('reading-progress-fill');
    if (fill) {
      let ticking = false;
      const updateBar = () => {
        ticking = false;
        const doc = document.documentElement;
        const max = Math.max(1, doc.scrollHeight - window.innerHeight);
        const pct = Math.max(0, Math.min(1, window.scrollY / max));
        fill.style.transform = `scaleX(${pct})`;
      };
      window.addEventListener(
        'scroll',
        () => {
          if (!ticking) {
            ticking = true;
            window.requestAnimationFrame(updateBar);
          }
        },
        { passive: true }
      );
      updateBar();
    }

    // One-click code block copy
    document.querySelectorAll('[data-copy-code]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const wrap = btn.closest('.code-block-wrap');
        const codeEl = wrap && wrap.querySelector('pre code');
        if (!codeEl) return;
        const text = codeEl.textContent || '';
        const label = btn.querySelector('[data-copy-label]');
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(text);
          } else {
            const ta = document.createElement('textarea');
            ta.value = text;
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            document.body.removeChild(ta);
          }
          btn.classList.add('is-copied');
          if (label) label.textContent = '已复制';
          window.setTimeout(() => {
            btn.classList.remove('is-copied');
            if (label) label.textContent = '复制代码';
          }, 1600);
        } catch (_) {
          if (label) label.textContent = '复制失败';
        }
      });
    });
  }

  /* ------------------------------------------------------------------------
     Bootstrap
     ------------------------------------------------------------------------ */
  document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    const readSet = loadReadSet();
    syncReadUI(readSet);

    document.querySelectorAll('[data-read-toggle]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        const id = btn.getAttribute('data-read-toggle');
        if (!id) return;
        if (readSet.has(id)) {
          readSet.delete(id);
        } else {
          readSet.add(id);
        }
        saveReadSet(readSet);
        syncReadUI(readSet);
        document.dispatchEvent(new CustomEvent('aah:readchange'));
      });
    });

    initDiagramFallbacks();
    initLightbox();
    initHomepage(readSet);
    initArticleReader();
  });
})();
