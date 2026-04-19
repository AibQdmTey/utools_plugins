/**
 * 排序模块：既支持按行字典序，也支持把标准 JSON 按 key 递归排序。
 */

export type SortMode = 'json' | 'lines' | 'noop';

export interface SortResult {
  text: string;
  mode: SortMode;
}

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

/**
 * 按字典序对多行文本进行排序。
 *
 * - `numeric: true` 让 `a2` 排在 `a10` 之前
 * - `sensitivity: 'base'` 忽略大小写与重音
 */
export function sortLines(text: string): string {
  if (!text) return text;
  return text
    .split('\n')
    .sort((a, b) => collator.compare(a, b))
    .join('\n');
}

/**
 * 递归排序：
 * - 对象：按 key 字典序重排后递归处理 value
 * - 数组：保持原顺序，只对每一项递归（动手排数组会破坏业务语义）
 * - 其他原始值：原样返回
 */
function sortKeysDeep(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(sortKeysDeep);
  }
  if (value !== null && typeof value === 'object') {
    const obj = value as Record<string, unknown>;
    const keys = Object.keys(obj).sort((a, b) => collator.compare(a, b));
    const out: Record<string, unknown> = {};
    for (const k of keys) out[k] = sortKeysDeep(obj[k]);
    return out;
  }
  return value;
}

/**
 * 如果 text 是合法 JSON，则递归按 key 排序并格式化（2 空格缩进）后返回；
 * 否则返回 null，让调用方决定降级行为。
 *
 * 注意：只接受以 `{` 或 `[` 开头的内容，避免把像 `"abc"`、`123`、`true` 这种
 * 单值 JSON 也当成要排序的对象——它们在对比场景里基本没意义。
 */
export function sortJsonKeys(text: string): string | null {
  const trimmed = text.trim();
  if (!trimmed) return null;
  const first = trimmed[0];
  if (first !== '{' && first !== '[') return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    return null;
  }
  if (parsed === null || typeof parsed !== 'object') return null;

  const sorted = sortKeysDeep(parsed);
  return JSON.stringify(sorted, null, 2);
}

/**
 * 智能排序：
 * - 空文本直接返回 noop
 * - 标准 JSON（对象/数组）：按 key 递归排序
 * - 其他：按行字典序排序
 */
export function smartSort(text: string): SortResult {
  if (!text) return { text, mode: 'noop' };

  const json = sortJsonKeys(text);
  if (json !== null) return { text: json, mode: 'json' };

  return { text: sortLines(text), mode: 'lines' };
}
