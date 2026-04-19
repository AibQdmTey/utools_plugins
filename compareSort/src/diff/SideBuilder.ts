import type { DiffLine } from '../Types.js';

/** 单侧每个单元格的状态 */
export type CellType = 'equal' | 'delete' | 'insert' | 'empty';

export interface SideCell {
  type: CellType;
  /** 本侧的行号（1 起）；empty 占位行为 null */
  ln: number | null;
  text: string;
}

/** 对齐后的一行：左右同时给出，保证左右等长、相同内容处于同一行 */
export interface AlignedRow {
  left: SideCell;
  right: SideCell;
}

interface EqualGroup  { kind: 'equal';  lines: string[]; }
interface ChangeGroup { kind: 'change'; dels: string[]; ins: string[]; }
type Group = EqualGroup | ChangeGroup;

function groupDiff(diff: DiffLine[]): Group[] {
  const groups: Group[] = [];
  let i = 0;
  while (i < diff.length) {
    if (diff[i].type === 'equal') {
      const lines: string[] = [];
      while (i < diff.length && diff[i].type === 'equal') {
        lines.push(diff[i].text);
        i++;
      }
      groups.push({ kind: 'equal', lines });
    } else {
      const dels: string[] = [];
      const ins: string[] = [];
      while (i < diff.length && diff[i].type === 'delete') {
        dels.push(diff[i].text);
        i++;
      }
      while (i < diff.length && diff[i].type === 'insert') {
        ins.push(diff[i].text);
        i++;
      }
      groups.push({ kind: 'change', dels, ins });
    }
  }
  return groups;
}

/**
 * 把 diff 结果对齐展开成左右等长的行序列：
 * - equal 段：左右各一行，行号同步前进
 * - change 段：左右按索引配对，短侧补 empty 占位
 *
 * 产物的语义：两侧 rows.length 相同；相同内容的行在同一索引位置。
 */
export function buildAligned(diff: DiffLine[]): AlignedRow[] {
  const groups = groupDiff(diff);
  const rows: AlignedRow[] = [];
  let oldLn = 1;
  let newLn = 1;

  for (const g of groups) {
    if (g.kind === 'equal') {
      for (const t of g.lines) {
        rows.push({
          left:  { type: 'equal', ln: oldLn++, text: t },
          right: { type: 'equal', ln: newLn++, text: t },
        });
      }
    } else {
      const max = Math.max(g.dels.length, g.ins.length);
      for (let k = 0; k < max; k++) {
        const hasDel = k < g.dels.length;
        const hasIns = k < g.ins.length;
        rows.push({
          left: hasDel
            ? { type: 'delete', ln: oldLn++, text: g.dels[k] }
            : { type: 'empty',  ln: null,   text: '' },
          right: hasIns
            ? { type: 'insert', ln: newLn++, text: g.ins[k] }
            : { type: 'empty',  ln: null,    text: '' },
        });
      }
    }
  }
  return rows;
}
