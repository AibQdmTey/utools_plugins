import type { SideLine } from '../diff/SideBuilder.js';

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function rowClass(type: SideLine['type']): string {
  return type === 'delete' ? 'del' : type === 'insert' ? 'add' : 'eq';
}

/**
 * 把单侧行数据渲染到 gutter（行号栏）与 highlight（pre 背景层）。
 *
 * 每行用 `<div class="hl-row row-xxx">` 包裹，内部为 HTML 转义后的文本。
 * - 行尾不再塞 `\n`，因为外层 `<div>` 天然是 block
 * - textarea 文本透明叠加在此层之上，光标仍然可见
 *
 * 为了保证 textarea 里的最后一行（如 `"a\nb"` 末尾无 `\n`）也有对应的高亮行，
 * lines 长度应等于 textarea 里的实际行数（`value.split('\n').length`）。
 *
 * 空行用 `\u00a0` 占位，防止 `<div>` 塌缩为 0 高度而与 textarea 错位。
 */
export function renderSide(
  gutterEl: HTMLElement,
  highlightEl: HTMLElement,
  lines: SideLine[],
): void {
  if (lines.length === 0) {
    gutterEl.innerHTML = '';
    highlightEl.innerHTML = '';
    return;
  }

  let gutterHtml = '';
  let hlHtml = '';
  for (const line of lines) {
    const cls = rowClass(line.type);
    const text = line.text === '' ? '\u00a0' : escapeHtml(line.text);
    gutterHtml += `<div class="gutter-row row-${cls}">${line.ln}</div>`;
    hlHtml += `<div class="hl-row row-${cls}">${text}</div>`;
  }
  gutterEl.innerHTML = gutterHtml;
  highlightEl.innerHTML = hlHtml;
}

/**
 * textarea 滚动时同步滚动对应侧的 gutter 与 highlight。
 */
export function bindSideScroll(
  textarea: HTMLTextAreaElement,
  gutterEl: HTMLElement,
  highlightEl: HTMLElement,
): void {
  textarea.addEventListener('scroll', () => {
    gutterEl.scrollTop = textarea.scrollTop;
    highlightEl.scrollTop = textarea.scrollTop;
    highlightEl.scrollLeft = textarea.scrollLeft;
  });
}
