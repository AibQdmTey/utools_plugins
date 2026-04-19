/**
 * 全局类型定义
 *
 * 这里集中维护核心类型，避免在各模块里重复声明。
 */

declare global {
  // uTools 注入到 window 的全局对象。
  // 只在 Build.ts 入口处用到，保持 any 以避免拉入 @types/utools 依赖。
  const utools: any;
}

/** diff 中每一行的类型 */
export type DiffLineType = 'equal' | 'insert' | 'delete';

/** 扁平 diff 结果：按序排列的增/删/等行 */
export interface DiffLine {
  type: DiffLineType;
  text: string;
}

/** 分栏视图中单侧一行的状态 */
export type CellType = 'equal' | 'insert' | 'delete' | 'empty';

export interface SplitCell {
  type: CellType;
  ln: number | null;
  text: string;
}

/** 分栏视图中一整行（左右对齐） */
export interface SplitRow {
  left: SplitCell;
  right: SplitCell;
}

/** 折叠占位行 */
export interface HunkRow {
  hunk: string;
}

export type VisibleRow = SplitRow | HunkRow;

export function isHunkRow(row: VisibleRow): row is HunkRow {
  return (row as HunkRow).hunk !== undefined;
}

/** diff 行为可选项（预留给未来扩展，如忽略大小写/空白等） */
export interface DiffOptions {
  /** 连续未变段折叠的上下文行数 */
  collapseContext?: number;
}

export {};
