import type { DiffLine } from '../Types.js';

/**
 * 超大文本降级：对于行数乘积过大的输入，不跑 O(m*n) LCS，
 * 而是直接返回「全删 + 全增」避免内存或时间爆炸。
 */
function diffFallback(oldLines: string[], newLines: string[]): DiffLine[] {
  const out: DiffLine[] = [];
  for (const t of oldLines) out.push({ type: 'delete', text: t });
  for (const t of newLines) out.push({ type: 'insert', text: t });
  return out;
}

/**
 * 基于最长公共子序列（LCS）的逐行 diff。
 *
 * @param oldLines 旧文本按行拆分后的数组
 * @param newLines 新文本按行拆分后的数组
 * @returns       按顺序排列的 DiffLine 数组
 */
export function lcsLines(oldLines: string[], newLines: string[]): DiffLine[] {
  const m = oldLines.length;
  const n = newLines.length;

  if (m * n > 4_000_000) return diffFallback(oldLines, newLines);

  const stride = n + 1;
  const dp = new Uint32Array((m + 1) * stride);

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const idx = i * stride + j;
      if (oldLines[i - 1] === newLines[j - 1]) {
        dp[idx] = dp[(i - 1) * stride + (j - 1)] + 1;
      } else {
        const up = dp[(i - 1) * stride + j];
        const left = dp[i * stride + (j - 1)];
        dp[idx] = up >= left ? up : left;
      }
    }
  }

  const result: DiffLine[] = [];
  let i = m;
  let j = n;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && oldLines[i - 1] === newLines[j - 1]) {
      result.push({ type: 'equal', text: oldLines[i - 1] });
      i--;
      j--;
    } else if (j > 0 && (i === 0 || dp[i * stride + (j - 1)] >= dp[(i - 1) * stride + j])) {
      result.push({ type: 'insert', text: newLines[j - 1] });
      j--;
    } else {
      result.push({ type: 'delete', text: oldLines[i - 1] });
      i--;
    }
  }
  result.reverse();
  return result;
}

/** 便捷入口：直接接受两段文本 */
export function diffText(oldText: string, newText: string): DiffLine[] {
  const oldLines = oldText ? oldText.split('\n') : [];
  const newLines = newText ? newText.split('\n') : [];
  return lcsLines(oldLines, newLines);
}
