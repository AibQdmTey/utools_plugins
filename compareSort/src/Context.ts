/**
 * 插件全局运行时上下文。
 *
 * 目前 compareSort 没有设置页，这里只是一个占位封装：
 * - 所有对 utools.dbStorage 的读取都统一从这里走
 * - 每个配置项都有明确的默认值
 * - 未来新增设置项时改这一个文件即可
 *
 * 参考 README 第 8.6 节：避免散落 dbStorage 调用。
 */
class ContextImpl {
  private readItem<T>(key: string, fallback: T): T {
    try {
      if (typeof utools === 'undefined' || !utools?.dbStorage) return fallback;
      const v = utools.dbStorage.getItem(key);
      return (v == null ? fallback : v) as T;
    } catch {
      return fallback;
    }
  }

  /** 连续未变段折叠时保留的上下文行数 */
  get collapseContext(): number {
    const v = this.readItem<number>('collapseContext', 3);
    return typeof v === 'number' && v >= 0 ? v : 3;
  }

  /** debounce 输入防抖延迟（ms） */
  get diffDebounceMs(): number {
    const v = this.readItem<number>('diffDebounceMs', 280);
    return typeof v === 'number' && v >= 0 ? v : 280;
  }
}

export const context = new ContextImpl();
