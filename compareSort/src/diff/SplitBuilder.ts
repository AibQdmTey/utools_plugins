import type { DiffLine, VisibleRow, SplitRow } from '../Types.js';

interface EqualGroup {
  kind: 'equal';
  lines: string[];
}

interface ChangeGroup {
  kind: 'change';
  dels: string[];
  ins: string[];
}

type Group = EqualGroup | ChangeGroup;

/**
 * 将扁平 diff 结果按「连续 equal」「连续 delete+insert」切成分组。
 */
function groupDiff(diffResult: DiffLine[]): Group[] {
  const groups: Group[] = [];
  let i = 0;
  while (i < diffResult.length) {
    const cur = diffResult[i];
    if (cur.type === 'equal') {
      const lines: string[] = [cur.text];
      i++;
      while (i < diffResult.length && diffResult[i].type === 'equal') {
        lines.push(diffResult[i].text);
        i++;
      }
      groups.push({ kind: 'equal', lines });
    } else {
      const dels: string[] = [];
      const ins: string[] = [];
      while (i < diffResult.length && diffResult[i].type === 'delete') {
        dels.push(diffResult[i].text);
        i++;
      }
      while (i < diffResult.length && diffResult[i].type === 'insert') {
        ins.push(diffResult[i].text);
        i++;
      }
      groups.push({ kind: 'change', dels, ins });
    }
  }
  return groups;
}

/**
 * 基于分组结果给每一行分配行号并对齐：
 * - equal 段：两侧都有内容且行号同时前进
 * - change 段：左右按索引配对，短的一侧用 empty 占位
 */
function assignRows(groups: Group[]): SplitRow[] {
  let oldLn = 1;
  let newLn = 1;
  const rows: SplitRow[] = [];

  for (const g of groups) {
    if (g.kind === 'equal') {
      for (const t of g.lines) {
        rows.push({
          left: { type: 'equal', ln: oldLn++, text: t },
          right: { type: 'equal', ln: newLn++, text: t },
        });
      }
    } else {
      const maxLen = Math.max(g.dels.length, g.ins.length);
      for (let k = 0; k < maxLen; k++) {
        const hasDel = k < g.dels.length;
        const hasIns = k < g.ins.length;
        rows.push({
          left: hasDel
            ? { type: 'delete', ln: oldLn++, text: g.dels[k] }
            : { type: 'empty', ln: null, text: '' },
          right: hasIns
            ? { type: 'insert', ln: newLn++, text: g.ins[k] }
            : { type: 'empty', ln: null, text: '' },
        });
      }
    }
  }
  return rows;
}

/**
 * 折叠连续 equal 段（长度 > context*2+1 时保留首尾 context 行，中间插 hunk 占位）。
 */
function collapse(rows: SplitRow[], context: number): VisibleRow[] {
  const visible: VisibleRow[] = [];
  let i = 0;
  while (i < rows.length) {
    if (rows[i].left.type === 'equal') {
      let end = i;
      while (end < rows.length && rows[end].left.type === 'equal') end++;
      const len = end - i;
      if (len <= context * 2 + 1) {
        for (let k = i; k < end; k++) visible.push(rows[k]);
      } else {
        for (let k = i; k < i + context; k++) visible.push(rows[k]);
        const oldStart = rows[i].left.ln ?? 0;
        const newStart = rows[i].right.ln ?? 0;
        visible.push({ hunk: `@@ -${oldStart},${len} +${newStart},${len} @@` });
        for (let k = end - context; k < end; k++) visible.push(rows[k]);
      }
      i = end;
    } else {
      visible.push(rows[i]);
      i++;
    }
  }
  return visible;
}

/**
 * 把扁平 diff 结果转成左右分栏视图所需的可见行数组。
 *
 * @param diffResult   lcsLines 的返回值
 * @param collapseCtx  连续 equal 段保留的上下文行数，默认 3
 */
export function buildSplitRows(diffResult: DiffLine[], collapseCtx = 3): VisibleRow[] {
  const groups = groupDiff(diffResult);
  const rows = assignRows(groups);
  return collapse(rows, collapseCtx);
}
