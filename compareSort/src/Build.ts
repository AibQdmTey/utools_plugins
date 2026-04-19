/**
 * 插件总入口：
 * 1. 拿到 DOM 节点
 * 2. 绑定事件（输入 debounce、清空、交换、排序、复制）
 * 3. 串接 diff -> split -> render
 * 4. 对接 utools.onPluginEnter
 */

import { diffText, lcsLines } from './diff/LcsDiff.js';
import { buildSplitRows } from './diff/SplitBuilder.js';
import { renderSplit, installSyncScroll } from './render/SplitRenderer.js';
import { smartSort } from './sort/Sorter.js';
import { debounce } from './utils/Debounce.js';
import { context } from './Context.js';
import type { DiffLine } from './Types.js';

function $<T extends HTMLElement = HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`missing DOM element #${id}`);
  return el as T;
}

const leftInput  = $<HTMLTextAreaElement>('left-input');
const rightInput = $<HTMLTextAreaElement>('right-input');
const leftPanel  = $('left-panel');
const rightPanel = $('right-panel');
const statsEl    = $('stats');
const copyBtn    = $<HTMLButtonElement>('copy-btn');
const clearBtn   = $<HTMLButtonElement>('clear-btn');
const swapBtn    = $<HTMLButtonElement>('swap-btn');
const sortBtn    = $<HTMLButtonElement>('sort-btn');

const EMPTY_HINT = '在上方输入原文与新文，差异将自动显示';

function runDiff(): void {
  const leftText = leftInput.value;
  const rightText = rightInput.value;

  if (!leftText && !rightText) {
    leftPanel.innerHTML = `<div class="hint">${EMPTY_HINT}</div>`;
    rightPanel.innerHTML = '';
    statsEl.innerHTML = '';
    return;
  }

  const diffResult: DiffLine[] = diffText(leftText, rightText);

  let addCount = 0;
  let delCount = 0;
  for (const d of diffResult) {
    if (d.type === 'insert') addCount++;
    else if (d.type === 'delete') delCount++;
  }

  if (addCount === 0 && delCount === 0) {
    leftPanel.innerHTML = '<div class="hint ok">✓ 两段文本完全相同</div>';
    rightPanel.innerHTML = '';
    statsEl.innerHTML = '';
    return;
  }

  const rows = buildSplitRows(diffResult, context.collapseContext);
  renderSplit(leftPanel, rightPanel, rows);

  statsEl.innerHTML =
    `<span class="ac">+${addCount}</span>&nbsp;<span class="dc">-${delCount}</span>`;
}

const scheduleDiff = debounce(runDiff, context.diffDebounceMs);

leftInput.addEventListener('input', scheduleDiff);
rightInput.addEventListener('input', scheduleDiff);

installSyncScroll(leftPanel, rightPanel);

clearBtn.addEventListener('click', () => {
  leftInput.value = '';
  rightInput.value = '';
  runDiff();
  leftInput.focus();
});

swapBtn.addEventListener('click', () => {
  const tmp = leftInput.value;
  leftInput.value = rightInput.value;
  rightInput.value = tmp;
  runDiff();
});

sortBtn.addEventListener('click', () => {
  const leftRes  = smartSort(leftInput.value);
  const rightRes = smartSort(rightInput.value);

  const noChange =
    leftRes.text === leftInput.value && rightRes.text === rightInput.value;
  if (noChange) return;

  leftInput.value = leftRes.text;
  rightInput.value = rightRes.text;

  // 只要有任一侧按 JSON key 排序，就给出 JSON 反馈；否则走行排序反馈
  const jsonInvolved = leftRes.mode === 'json' || rightRes.mode === 'json';
  sortBtn.textContent = jsonInvolved ? '⇅ 已按 JSON key 排序' : '⇅ 已排序';
  sortBtn.classList.add('active');
  setTimeout(() => {
    sortBtn.textContent = '⇅ 排序对比';
    sortBtn.classList.remove('active');
  }, 1600);

  runDiff();
});

copyBtn.addEventListener('click', () => {
  const left = leftInput.value;
  const right = rightInput.value;
  if (!left && !right) return;

  const diffResult = lcsLines(
    left ? left.split('\n') : [],
    right ? right.split('\n') : [],
  );
  const text = diffResult
    .map((d) => (d.type === 'insert' ? '+ ' : d.type === 'delete' ? '- ' : '  ') + d.text)
    .join('\n');

  navigator.clipboard.writeText(text).then(() => {
    copyBtn.textContent = '已复制 ✓';
    copyBtn.classList.add('copied');
    setTimeout(() => {
      copyBtn.textContent = '复制 diff';
      copyBtn.classList.remove('copied');
    }, 1800);
  });
});

if (typeof utools !== 'undefined') {
  utools.onPluginEnter(({ type, payload }: { type: string; payload: unknown }) => {
    if (typeof payload === 'string' && payload && type === 'over') {
      leftInput.value = payload;
      rightInput.focus();
    } else {
      leftInput.focus();
    }
    runDiff();
  });
}
