// ==UserScript==
// @name         LocalTime for GitHub (24H)
// @name:zh-CN   GitHub 本地 24 时
// @namespace     https://github.com/galaxy-sea/tampermonKey-scripts
// @version       20261218.181400
// @description         Force 24-hour time using the browser's locale on GitHub
// @description:zh-CN   在 GitHub 上按浏览器本地语言以 24 小时制显示时间
// @author       ChangJin Wei (魏昌进)
// @license       Apache-2.0
// @match        https://github.com/*
// @icon         https://www.google.com/s2/favicons?sz=64&domain=github.com
// @run-at       document-idle
// @grant        none
// @homepageURL   https://github.com/galaxy-sea/tampermonKey-scripts
// @supportURL    https://github.com/galaxy-sea/tampermonKey-scripts/issues
// @downloadURL   https://raw.githubusercontent.com/galaxy-sea/tampermonKey-scripts/main/local-time/index.user.js
// @updateURL     https://raw.githubusercontent.com/galaxy-sea/tampermonKey-scripts/main/local-time/index.user.js
// ==/UserScript==

(function () {
  'use strict';

  // 取浏览器首选语言（BCP 47），带多种回退，并做规范化
  const LOCALE = (
    (Array.isArray(navigator.languages) && navigator.languages[0]) ||
    navigator.language ||
    document.documentElement.getAttribute('lang') ||
    'en-US'
  ).replace('_', '-');

  // 24 小时格式配置：无论什么语言都强制 24H（hour12: false + hourCycle: 'h23' 双保险）
  const DATE_TIME_FORMAT = new Intl.DateTimeFormat(LOCALE, {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
    hourCycle: 'h23',
  });

  // 日期（仅日期，不含时间）的本地化格式
  const DATE_ONLY_FORMAT = new Intl.DateTimeFormat(LOCALE, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  // 这些是 GitHub 常见的时间组件标签
  const TIME_TAGS = ['RELATIVE-TIME', 'TIME-AGO', 'LOCAL-TIME'];

  // 标记避免重复处理
  const DONE_ATTR = 'data-24h-done';

  function isTimeEl(node) {
    return node && node.nodeType === 1 && TIME_TAGS.includes(node.tagName);
  }

  function parseDateFromEl(el) {
    // GitHub 时间组件通常有 datetime；备用再尝试 title
    const iso = el.getAttribute('datetime') || el.getAttribute('title') || el.textContent?.trim();
    if (!iso) return null;
    const dt = new Date(iso);
    return isNaN(dt.getTime()) ? null : dt;
  }

  function formatEl(el) {
    if (!el) return;
    const dt = parseDateFromEl(el);
    if (!dt) return;

    if (!el.hasAttribute('title')) el.setAttribute('title', dt.toISOString());
    el.setAttribute('lang', LOCALE);        // <-- 用浏览器语言
    const formatted = DATE_TIME_FORMAT.format(dt);
    // GitHub 会定期重写组件文本；仅在内容不同时写入，避免观察器循环。
    if (el.textContent !== formatted) el.textContent = formatted;

    el.removeAttribute('format');
    el.removeAttribute('precision');
    el.setAttribute('data-24h-done', '1');
  }

  // 「Commits on ...」分组标题本地化
  function isCommitGroupTitle(node) {
    return node && node.nodeType === 1 && node.getAttribute('data-testid') === 'commit-group-title';
  }

  function formatCommitGroupTitle(el) {
    if (!el || el.getAttribute(DONE_ATTR) === '1') return;

    const raw = el.textContent.trim(); // 例如: "Commits on Oct 30, 2025"
    const m = raw.match(/^(.*?\bon\b)\s+(.+)$/i);
    if (!m) return;

    const [, prefix, dateStr] = m;
    const dt = new Date(dateStr);
    if (isNaN(dt)) return;

    if (!el.hasAttribute('title')) el.setAttribute('title', raw);
    el.setAttribute('lang', LOCALE);
    el.textContent = `${prefix} ${DATE_ONLY_FORMAT.format(dt)}`;

    el.setAttribute(DONE_ATTR, '1');
  }

  const timeObservers = new Map();
  const timeObserverOptions = {
    childList: true,
    characterData: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['datetime', 'title', 'format', 'precision'],
  };

  function watchTimeEl(el) {
    let observer = timeObservers.get(el);
    if (!observer) {
      observer = new MutationObserver(() => refresh());
      timeObservers.set(el, observer);
    }

    function refresh() {
      // 暂停监听自身写入，避免产生重复回调或循环。
      observer.disconnect();
      try {
        formatEl(el);
      } finally {
        observer.observe(el, timeObserverOptions);
      }
    }

    refresh();
  }

  function processRoot(root = document) {
    // 先处理自身是时间元素的情况
    if (isTimeEl(root)) watchTimeEl(root);

    // 再批量处理子元素
    const nodes = root.querySelectorAll(TIME_TAGS.join(','));
    nodes.forEach(watchTimeEl);

    // 处理 commit 分组标题
    if (isCommitGroupTitle(root)) formatCommitGroupTitle(root);
    root.querySelectorAll('[data-testid="commit-group-title"]').forEach(formatCommitGroupTitle);
  }

  // 初次处理
  processRoot();

  // 监听后续增量变更（如切换路由、懒加载、PR diff 展开等）
  const observer = new MutationObserver((mutations) => {
    for (const m of mutations) {
      if (m.type === 'childList') {
        m.addedNodes.forEach((node) => {
          if (node.nodeType === 1) processRoot(node);
        });
      }
    }
    // 路由切换后释放已移除组件；同一批次内移动的节点仍保持监听。
    for (const [el, timeObserver] of timeObservers) {
      if (!el.isConnected) {
        timeObserver.disconnect();
        timeObservers.delete(el);
      }
    }
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true,
  });

  // 可选：在页面可见性变化时，重新格式化一次，保证一致性
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      processRoot();
    }
  });
})();
