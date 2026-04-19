/**
 * 插件总入口：
 * 1. 拿到 DOM 节点（左右两侧独立的 gutter / highlight / textarea 三件套）
 * 2. 绑定事件（输入 debounce、清空、交换、排序）
 * 3. 串接 diff -> buildSides -> renderSide
 * 4. 对接 utools.onPluginEnter
 */

import { diffText } from './diff/LcsDiff.js';
import { buildSides } from './diff/SideBuilder.js';
import type { SideLine } from './diff/SideBuilder.js';
import { renderSide, bindSideScroll } from './render/SideRenderer.js';
import { smartSort } from './sort/Sorter.js';
import { debounce } from './utils/Debounce.js';
import { context } from './Context.js';
import type { DiffLine } from './Types.js';

function $<T extends HTMLElement = HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`missing DOM element #${id}`);
  return el as T;
}

const leftInput   = $<HTMLTextAreaElement>('left-input');
const rightInput  = $<HTMLTextAreaElement>('right-input');
const leftGutter  = $('left-gutter');
const rightGutter = $('right-gutter');
const leftHl      = $('left-hl');
const rightHl     = $('right-hl');
const statsEl     = $('stats');
const clearBtn    = $<HTMLButtonElement>('clear-btn');
const swapBtn     = $<HTMLButtonElement>('swap-btn');
const sortBtn     = $<HTMLButtonElement>('sort-btn');

/**
 * 把一段文本按 '\n' 切成行。相比 `text.split('\n')`，这里额外保证
 * 空字符串得到空数组，避免后续 SideLine 多出一条 ln=1 的幽灵行。
 */
function splitLines(text: string): string[] {
  return text === '' ? [] : text.split('\n');
}

/**
 * 兜底渲染：当某一侧文本非空但 diff 结果未覆盖它（比如对侧全空），
 * 也要把该侧的所有行当作 equal 展示，确保行号完整、高度不塌缩。
 */
function ensureCoverage(
  lines: SideLine[],
  rawText: string,
  nextLn: number,
): SideLine[] {
  const raw = splitLines(rawText);
  if (lines.length >= raw.length) return lines;
  const extra: SideLine[] = [];
  for (let i = lines.length; i < raw.length; i++) {
    extra.push({ type: 'equal', ln: nextLn + (i - lines.length), text: raw[i] });
  }
  return lines.concat(extra);
}

function runDiff(): void {
  const leftText = leftInput.value;
  const rightText = rightInput.value;

  if (!leftText && !rightText) {
    renderSide(leftGutter, leftHl, []);
    renderSide(rightGutter, rightHl, []);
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

  const { left, right } = buildSides(diffResult);

  // buildSides 的行数应与各自 textarea 的行数一致；这里加一层兜底
  const leftLines  = ensureCoverage(left,  leftText,  left.length + 1);
  const rightLines = ensureCoverage(right, rightText, right.length + 1);

  renderSide(leftGutter,  leftHl,  leftLines);
  renderSide(rightGutter, rightHl, rightLines);

  if (addCount === 0 && delCount === 0) {
    statsEl.innerHTML = '<span class="ac">✓ 相同</span>';
  } else {
    statsEl.innerHTML =
      `<span class="ac">+${addCount}</span>&nbsp;<span class="dc">-${delCount}</span>`;
  }
}

const scheduleDiff = debounce(runDiff, context.diffDebounceMs);

leftInput.addEventListener('input', scheduleDiff);
rightInput.addEventListener('input', scheduleDiff);

bindSideScroll(leftInput,  leftGutter,  leftHl);
bindSideScroll(rightInput, rightGutter, rightHl);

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

  const jsonInvolved = leftRes.mode === 'json' || rightRes.mode === 'json';
  sortBtn.textContent = jsonInvolved ? '⇅ 已按 JSON key 排序' : '⇅ 已排序';
  sortBtn.classList.add('active');
  setTimeout(() => {
    sortBtn.textContent = '⇅ 排序对比';
    sortBtn.classList.remove('active');
  }, 1600);

  runDiff();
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
