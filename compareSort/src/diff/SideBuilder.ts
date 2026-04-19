import type { DiffLine } from '../Types.js';

/** 单侧一行的状态：equal（两边共有）/ delete（只在左）/ insert（只在右） */
export type SideLineType = 'equal' | 'delete' | 'insert';

export interface SideLine {
  type: SideLineType;
  /** 本侧的行号（1 起） */
  ln: number;
  text: string;
}

export interface SideData {
  left: SideLine[];
  right: SideLine[];
}

/**
 * 把 diff 结果按"左右两侧各自独立"展开：
 * - equal 行：两侧都追加一行
 * - delete 行：只追加到左侧
 * - insert 行：只追加到右侧
 *
 * 不做空行对齐、不做折叠——每一侧的行序列完全等同于用户在该侧输入的原文。
 * 这是让 textarea 直接透明覆盖在高亮层上的前提。
 */
export function buildSides(diff: DiffLine[]): SideData {
  let oldLn = 1;
  let newLn = 1;
  const left: SideLine[] = [];
  const right: SideLine[] = [];

  for (const d of diff) {
    if (d.type === 'equal') {
      left.push({ type: 'equal', ln: oldLn++, text: d.text });
      right.push({ type: 'equal', ln: newLn++, text: d.text });
    } else if (d.type === 'delete') {
      left.push({ type: 'delete', ln: oldLn++, text: d.text });
    } else {
      right.push({ type: 'insert', ln: newLn++, text: d.text });
    }
  }
  return { left, right };
}
