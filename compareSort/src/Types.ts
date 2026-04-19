/**
 * 全局类型定义。
 */

declare global {
  // uTools 注入到 window 的全局对象。保持 any，避免拉 @types/utools 依赖。
  const utools: any;
}

/** diff 中每一行的类型 */
export type DiffLineType = 'equal' | 'insert' | 'delete';

/** 扁平 diff 结果：按序排列的增/删/等行 */
export interface DiffLine {
  type: DiffLineType;
  text: string;
}

export {};
