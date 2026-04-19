import type { AlignedRow, SideCell } from '../diff/SideBuilder.js';
import type { EditorItem, LineKind } from './EditorDom.js';
import { renderEditor } from './EditorDom.js';

function rowClassOf(type: SideCell['type']): LineKind | 'empty' {
  if (type === 'delete') return 'del';
  if (type === 'insert') return 'add';
  if (type === 'equal')  return 'eq';
  return 'empty';
}

function cellToEditorItem(cell: SideCell): EditorItem {
  if (cell.type === 'empty') return { kind: 'spacer' };
  const kind = rowClassOf(cell.type) as LineKind;
  return { kind, ln: cell.ln, text: cell.text };
}

/**
 * 渲染 gutter 里的行号列。spacer / empty 行使用斜线纹。
 */
function renderGutter(gutter: HTMLElement, cells: SideCell[]): void {
  let html = '';
  for (const c of cells) {
    if (c.type === 'empty') {
      html += '<div class="gutter-row row-empty">\u00a0</div>';
      continue;
    }
    const cls = rowClassOf(c.type);
    const ln = c.ln != null ? String(c.ln) : '\u00a0';
    html += `<div class="gutter-row row-${cls}">${ln}</div>`;
  }
  gutter.innerHTML = html;
}

/**
 * 把对齐后的左右 AlignedRow 渲染到两侧的 gutter + editor。
 * editor 内部用 .line / .spacer 构造，spacer 是 contenteditable=false
 * 的占位，用户不能选中、光标进不去、也不会被复制到剪贴板。
 */
export function renderAlignedPair(
  rows: AlignedRow[],
  leftGutter: HTMLElement,
  leftEditor: HTMLElement,
  rightGutter: HTMLElement,
  rightEditor: HTMLElement,
): void {
  const leftCells: SideCell[] = rows.map((r) => r.left);
  const rightCells: SideCell[] = rows.map((r) => r.right);

  renderGutter(leftGutter, leftCells);
  renderGutter(rightGutter, rightCells);

  renderEditor(leftEditor, leftCells.map(cellToEditorItem));
  renderEditor(rightEditor, rightCells.map(cellToEditorItem));
}

/**
 * editor 滚动时同步 gutter 的滚动位置。
 */
export function bindEditorGutterScroll(editor: HTMLElement, gutter: HTMLElement): void {
  editor.addEventListener('scroll', () => {
    gutter.scrollTop = editor.scrollTop;
  });
}

/**
 * 把左右两个 editor 的垂直滚动互相绑定（对齐后同步滚动）。
 */
export function bindPairedVerticalScroll(a: HTMLElement, b: HTMLElement): void {
  let lock = false;
  const sync = (src: HTMLElement, dst: HTMLElement) => {
    src.addEventListener('scroll', () => {
      if (lock) return;
      lock = true;
      dst.scrollTop = src.scrollTop;
      lock = false;
    });
  };
  sync(a, b);
  sync(b, a);
}
