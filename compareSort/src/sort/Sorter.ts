/**
 * 按字典序对多行文本进行排序。
 *
 * 使用 `localeCompare` 配合 `numeric: true`，让 `a2` 排在 `a10` 之前；
 * 使用 `sensitivity: 'base'` 忽略大小写与重音，贴合常见对比直觉。
 */
export function sortLines(text: string): string {
  if (!text) return text;
  return text
    .split('\n')
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }))
    .join('\n');
}
