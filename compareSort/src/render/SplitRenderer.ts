import type { VisibleRow, SplitCell } from '../Types.js';
import { isHunkRow } from '../Types.js';

type RowCssClass = 'del' | 'add' | 'eq' | 'empty';

function cssClassOf(cell: SplitCell): RowCssClass {
  switch (cell.type) {
    case 'delete': return 'del';
    case 'insert': return 'add';
    case 'equal':  return 'eq';
    case 'empty':  return 'empty';
  }
}

function signOf(cell: SplitCell): string {
  switch (cell.type) {
    case 'delete': return '-';
    case 'insert': return '+';
    case 'equal':  return ' ';
    case 'empty':  return '';
  }
}

function makeTable(): HTMLTableElement {
  const t = document.createElement('table');
  t.className = 'diff-table';
  return t;
}

function makeRow(cssClass: RowCssClass, ln: number | null, sign: string, text: string): HTMLTableRowElement {
  const tr = document.createElement('tr');
  tr.className = `row-${cssClass}`;

  const lnTd = document.createElement('td');
  lnTd.className = 'td-ln';
  // 用不换行空格填充空行，避免 td 塌缩导致左右错位
  lnTd.textContent = ln != null ? String(ln) : '\u00a0';

  const signTd = document.createElement('td');
  signTd.className = 'td-sign';
  signTd.textContent = sign || '\u00a0';

  const codeTd = document.createElement('td');
  codeTd.className = 'td-code';
  codeTd.textContent = text !== '' ? text : '\u00a0';

  tr.appendChild(lnTd);
  tr.appendChild(signTd);
  tr.appendChild(codeTd);
  return tr;
}

function makeHunkRow(info: string): HTMLTableRowElement {
  const tr = document.createElement('tr');
  tr.className = 'row-hunk';
  const td = document.createElement('td');
  td.colSpan = 3;
  td.textContent = info;
  tr.appendChild(td);
  return tr;
}

/**
 * 把可见行数组渲染到左右两个容器里。
 */
export function renderSplit(
  leftPanel: HTMLElement,
  rightPanel: HTMLElement,
  rows: VisibleRow[],
): void {
  const leftTable = makeTable();
  const rightTable = makeTable();

  for (const row of rows) {
    if (isHunkRow(row)) {
      leftTable.appendChild(makeHunkRow(row.hunk));
      rightTable.appendChild(makeHunkRow(row.hunk));
      continue;
    }

    const { left, right } = row;
    leftTable.appendChild(makeRow(cssClassOf(left), left.ln, signOf(left), left.text));
    rightTable.appendChild(makeRow(cssClassOf(right), right.ln, signOf(right), right.text));
  }

  leftPanel.innerHTML = '';
  rightPanel.innerHTML = '';
  leftPanel.appendChild(leftTable);
  rightPanel.appendChild(rightTable);
}

/**
 * 让两个容器同步滚动（互为源与目标）。
 */
export function installSyncScroll(a: HTMLElement, b: HTMLElement): void {
  let lock = false;
  const bind = (src: HTMLElement, dst: HTMLElement) => {
    src.addEventListener('scroll', () => {
      if (lock) return;
      lock = true;
      dst.scrollTop = src.scrollTop;
      dst.scrollLeft = src.scrollLeft;
      lock = false;
    });
  };
  bind(a, b);
  bind(b, a);
}
