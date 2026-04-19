/**
 * 封装一个"带占位行"的 contenteditable 编辑器的 DOM 操作。
 *
 * editor 的结构约定：
 *   <div class="editor" contenteditable="plaintext-only">
 *     <div class="line row-eq" data-ln="1">...text...</div>
 *     <div class="spacer" contenteditable="false"></div>
 *     <div class="line row-del" data-ln="2">...</div>
 *     ...
 *   </div>
 *
 * 关键性质：
 * - `.spacer` 是 contenteditable=false + user-select:none 的占位行，
 *   用户不能把光标放进去、不能被选中、不会被复制
 * - `.line` 的 `textContent` 就是该行原文；editor 的"值"等于所有 `.line.textContent`
 *   按序以 '\n' 连接（spacer 完全忽略）
 * - `.line` 为空时用 CSS `.line:empty::before` 撑出高度
 *
 * 浏览器在 contenteditable 里输入时可能产生非 `.line` 的结构（裸文本节点、
 * 嵌套 div、`<br>` 等）。`extractPlainText` 对此做了容忍处理，会正确拼出文本。
 */

export type LineKind = 'eq' | 'del' | 'add';

export interface LineItem {
  kind: LineKind;
  ln: number | null;
  text: string;
}

export interface SpacerItem {
  kind: 'spacer';
}

export type EditorItem = LineItem | SpacerItem;

/* ── 值读取 ─────────────────────────────────────────── */

/**
 * 从 editor 里提取"纯文本值"：
 * - 跳过所有 spacer 节点
 * - 每个顶层子节点（line / text / br / 非 spacer 元素）视为一行
 */
export function extractPlainText(editor: HTMLElement): string {
  const parts: string[] = [];
  for (const child of Array.from(editor.childNodes)) {
    if (isSpacer(child)) continue;
    parts.push(nodeToLineText(child));
  }
  return parts.join('\n');
}

function isSpacer(node: Node): boolean {
  return (
    node.nodeType === Node.ELEMENT_NODE &&
    (node as HTMLElement).classList.contains('spacer')
  );
}

/**
 * 把一个"行级节点"转成纯文本。
 * 内部的 <br> 视作换行，嵌套元素递归取 textContent。
 */
function nodeToLineText(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) {
    return node.textContent || '';
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return '';
  const el = node as HTMLElement;
  if (el.tagName === 'BR') return '';
  // line 或其他元素，直接读 textContent（浏览器会处理内部 <br> 为空字符，不理想但够用）
  return el.textContent || '';
}

/* ── 光标（selection） ─────────────────────────────── */

/**
 * 返回当前 selection 起点相对 editor 纯文本起始位置的 offset（按 \n 计算，跳过 spacer）。
 * 若 selection 不在 editor 内返回 null。
 */
export function getCaretOffset(editor: HTMLElement): number | null {
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0) return null;
  const range = sel.getRangeAt(0);
  if (!editor.contains(range.startContainer)) return null;

  let offset = 0;
  let first = true;

  for (const child of Array.from(editor.childNodes)) {
    if (isSpacer(child)) continue;

    if (!first) offset += 1; // 行间 '\n'
    first = false;

    if (child === range.startContainer) {
      return offset + offsetBeforeChildIndex(child, range.startOffset);
    }
    if (child.nodeType === Node.ELEMENT_NODE && (child as HTMLElement).contains(range.startContainer)) {
      return offset + offsetInElement(child as HTMLElement, range.startContainer, range.startOffset);
    }

    offset += nodeToLineText(child).length;
  }
  return offset;
}

/** 对于把 range.startContainer 指向的容器本身，计算它 childNodes[0..idx) 的总长度 */
function offsetBeforeChildIndex(container: Node, idx: number): number {
  if (container.nodeType === Node.TEXT_NODE) {
    return idx;
  }
  let off = 0;
  for (let i = 0; i < idx; i++) {
    const c = container.childNodes[i];
    if (!c) break;
    if (isSpacer(c)) continue;
    off += nodeToLineText(c).length;
  }
  return off;
}

/** 计算 target（range.startContainer）在 el 的纯文本中的偏移 + localOffset */
function offsetInElement(el: HTMLElement, target: Node, localOffset: number): number {
  let off = 0;
  const walk = (node: Node): number | null => {
    if (node === target) {
      if (node.nodeType === Node.TEXT_NODE) return off + localOffset;
      return off + offsetBeforeChildIndex(node, localOffset);
    }
    if (node.nodeType === Node.TEXT_NODE) {
      off += (node.textContent || '').length;
      return null;
    }
    if (node.nodeType === Node.ELEMENT_NODE) {
      const e = node as HTMLElement;
      if (isSpacer(e)) return null;
      if (e.tagName === 'BR') return null;
      for (const child of Array.from(e.childNodes)) {
        const r = walk(child);
        if (r !== null) return r;
      }
    }
    return null;
  };
  for (const child of Array.from(el.childNodes)) {
    const r = walk(child);
    if (r !== null) return r;
  }
  return off;
}

/**
 * 把光标恢复到 editor 纯文本 offset 位置。
 * 如果 offset 超出 editor 内容长度，则放到末尾。
 */
export function setCaretOffset(editor: HTMLElement, offset: number): void {
  let cur = 0;
  let first = true;

  const items = Array.from(editor.childNodes).filter((n) => !isSpacer(n));
  for (const child of items) {
    if (!first) cur += 1; // '\n'
    first = false;

    const len = nodeToLineText(child).length;

    if (offset <= cur + len) {
      const localOffset = offset - cur;
      placeCaretAt(child, localOffset);
      return;
    }
    cur += len;
  }

  placeCaretAtEnd(editor);
}

/** 在 node（line 或文本节点）里把光标放到 localOffset 的位置 */
function placeCaretAt(node: Node, localOffset: number): void {
  let remain = localOffset;
  const walk = (n: Node): boolean => {
    if (n.nodeType === Node.TEXT_NODE) {
      const len = (n.textContent || '').length;
      if (remain <= len) {
        const range = document.createRange();
        range.setStart(n, Math.max(0, Math.min(remain, len)));
        range.collapse(true);
        applyRange(range);
        return true;
      }
      remain -= len;
      return false;
    }
    if (n.nodeType === Node.ELEMENT_NODE) {
      const el = n as HTMLElement;
      if (isSpacer(el)) return false;
      if (el.tagName === 'BR') return false;
      if (el.childNodes.length === 0) {
        // 空元素（如空 line）：把光标放进来
        const range = document.createRange();
        range.setStart(el, 0);
        range.collapse(true);
        applyRange(range);
        return true;
      }
      for (const c of Array.from(el.childNodes)) {
        if (walk(c)) return true;
      }
    }
    return false;
  };

  if (!walk(node)) {
    // 兜底：放到这个 node 末尾
    placeCaretAtEnd(node);
  }
}

function placeCaretAtEnd(node: Node): void {
  const range = document.createRange();
  range.selectNodeContents(node);
  range.collapse(false);
  applyRange(range);
}

function applyRange(range: Range): void {
  const sel = window.getSelection();
  if (!sel) return;
  sel.removeAllRanges();
  sel.addRange(range);
}

/* ── 渲染 ───────────────────────────────────────────── */

/**
 * 把 editor 渲染为若干行（含可选 spacer 占位）。
 * 渲染后原有光标会丢失，调用方需自行保存/恢复。
 */
export function renderEditor(editor: HTMLElement, items: EditorItem[]): void {
  const frag = document.createDocumentFragment();

  if (items.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'line';
    frag.appendChild(empty);
    editor.replaceChildren(frag);
    return;
  }

  for (const item of items) {
    if (item.kind === 'spacer') {
      const sp = document.createElement('div');
      sp.className = 'spacer';
      sp.setAttribute('contenteditable', 'false');
      frag.appendChild(sp);
    } else {
      const line = document.createElement('div');
      line.className = `line row-${item.kind}`;
      if (item.ln != null) line.dataset.ln = String(item.ln);
      line.textContent = item.text;
      frag.appendChild(line);
    }
  }
  editor.replaceChildren(frag);
}

/**
 * 将 editor 设置为扁平编辑态：每行一个无高亮、无 spacer 的 .line。
 * 用于初始化、清空、外部赋值等场景。
 */
export function setEditorPlainText(editor: HTMLElement, text: string): void {
  const lines = text === '' ? [''] : text.split('\n');
  const frag = document.createDocumentFragment();
  for (const l of lines) {
    const d = document.createElement('div');
    d.className = 'line';
    d.textContent = l;
    frag.appendChild(d);
  }
  editor.replaceChildren(frag);
}
