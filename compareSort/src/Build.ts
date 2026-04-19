/**
 * 插件总入口（contenteditable editor 架构）：
 *
 * - 每一侧是一个 `.editor`（contenteditable="plaintext-only"）
 * - 内部由 `.line`（真正的文本行）和 `.spacer`（对齐用的占位行，不可编辑、
 *   不可选中、不会被复制）混合组成
 * - diff 计算完成后整体重建 editor 子节点，重建前后保存/恢复光标
 */

import { diffText } from './diff/LcsDiff.js';
import { buildAligned } from './diff/SideBuilder.js';
import { renderAlignedPair, bindEditorGutterScroll, bindPairedVerticalScroll } from './render/SideRenderer.js';
import {
  extractPlainText,
  getCaretOffset,
  setCaretOffset,
  setEditorPlainText,
} from './render/EditorDom.js';
import { smartSort } from './sort/Sorter.js';
import { debounce } from './utils/Debounce.js';
import { context } from './Context.js';
import type { DiffLine } from './Types.js';

function $<T extends HTMLElement = HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`missing DOM element #${id}`);
  return el as T;
}

const leftEditor  = $('left-editor');
const rightEditor = $('right-editor');
const leftGutter  = $('left-gutter');
const rightGutter = $('right-gutter');
const statsEl     = $('stats');
const clearBtn    = $<HTMLButtonElement>('clear-btn');
const swapBtn     = $<HTMLButtonElement>('swap-btn');
const sortBtn     = $<HTMLButtonElement>('sort-btn');

/** 读取 editor 当前纯文本（spacer 自动跳过） */
function getValue(editor: HTMLElement): string {
  return extractPlainText(editor);
}

/**
 * 外部赋值 editor：设置扁平的 .line 结构，无高亮无占位。
 * 调用方若希望触发 diff 需自行 runDiff。
 */
function setValue(editor: HTMLElement, text: string): void {
  setEditorPlainText(editor, text);
}

/** IME 组合态锁：中文等输入期间不触发 diff 重建 */
let composing = false;
leftEditor.addEventListener('compositionstart', () => { composing = true; });
rightEditor.addEventListener('compositionstart', () => { composing = true; });
leftEditor.addEventListener('compositionend', () => {
  composing = false;
  scheduleDiff();
});
rightEditor.addEventListener('compositionend', () => {
  composing = false;
  scheduleDiff();
});

function runDiff(): void {
  if (composing) return;

  const leftText = getValue(leftEditor);
  const rightText = getValue(rightEditor);

  if (!leftText && !rightText) {
    // 清空视图
    leftEditor.innerHTML = '';
    rightEditor.innerHTML = '';
    leftGutter.innerHTML = '';
    rightGutter.innerHTML = '';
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

  const rows = buildAligned(diffResult);

  // 保存当前 focus 侧的光标 offset（纯文本坐标）
  const active = document.activeElement;
  const savedLeft  = active === leftEditor  ? getCaretOffset(leftEditor)  : null;
  const savedRight = active === rightEditor ? getCaretOffset(rightEditor) : null;
  const savedScrollTop = {
    left:  leftEditor.scrollTop,
    right: rightEditor.scrollTop,
  };

  renderAlignedPair(rows, leftGutter, leftEditor, rightGutter, rightEditor);

  // 恢复光标 & 滚动位置
  if (savedLeft != null) setCaretOffset(leftEditor, savedLeft);
  if (savedRight != null) setCaretOffset(rightEditor, savedRight);
  leftEditor.scrollTop = savedScrollTop.left;
  rightEditor.scrollTop = savedScrollTop.right;
  leftGutter.scrollTop = savedScrollTop.left;
  rightGutter.scrollTop = savedScrollTop.right;

  if (addCount === 0 && delCount === 0) {
    statsEl.innerHTML = '<span class="ac">✓ 相同</span>';
  } else {
    statsEl.innerHTML =
      `<span class="ac">+${addCount}</span>&nbsp;<span class="dc">-${delCount}</span>`;
  }
}

const scheduleDiff = debounce(runDiff, context.diffDebounceMs);

leftEditor.addEventListener('input', scheduleDiff);
rightEditor.addEventListener('input', scheduleDiff);

bindEditorGutterScroll(leftEditor,  leftGutter);
bindEditorGutterScroll(rightEditor, rightGutter);
bindPairedVerticalScroll(leftEditor, rightEditor);

clearBtn.addEventListener('click', () => {
  setValue(leftEditor, '');
  setValue(rightEditor, '');
  leftGutter.innerHTML = '';
  rightGutter.innerHTML = '';
  statsEl.innerHTML = '';
  leftEditor.focus();
});

swapBtn.addEventListener('click', () => {
  const l = getValue(leftEditor);
  const r = getValue(rightEditor);
  setValue(leftEditor, r);
  setValue(rightEditor, l);
  runDiff();
});

sortBtn.addEventListener('click', () => {
  const leftText  = getValue(leftEditor);
  const rightText = getValue(rightEditor);
  const leftRes  = smartSort(leftText);
  const rightRes = smartSort(rightText);

  const noChange = leftRes.text === leftText && rightRes.text === rightText;
  if (noChange) return;

  setValue(leftEditor, leftRes.text);
  setValue(rightEditor, rightRes.text);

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
      setValue(leftEditor, payload);
      rightEditor.focus();
    } else {
      leftEditor.focus();
    }
    runDiff();
  });
}
