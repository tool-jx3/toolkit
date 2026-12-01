/**
 * 復原／重做（規格 F185、F186）：每一步存「操作之後」整個畫布的快照，最多 50 步。
 * 同名的連續修改（拖滑桿、打字）停 0.5 秒才記成一步。做法與舊版相同（A 方式：全狀態快照）。
 *
 * 記憶體（3.6）：快照分成「表頭（物件以外）＋每個最上層物件各自的 JSON 字串」。
 * 和上一步相同的物件沿用上一步的同一個字串（不另外佔記憶體），所以每一步只多佔改到的物件。
 * 全部快照合計超過 HISTORY_BUDGET 字時（大地圖、每一步都改到很大的圖層），最舊的步驟先丟，至少留 HISTORY_MIN_STEPS 步。
 */
export const HISTORY_MAX = 50;
export const HISTORY_DEBOUNCE_MS = 500;
/** 全部快照合計的上限（字數；JSON 一個字約佔 1～2 bytes） */
export const HISTORY_BUDGET = 50_000_000;
/** 超過上限時至少留的步數 */
export const HISTORY_MIN_STEPS = 10;

/** 一份快照：表頭與每個最上層物件的 JSON（依畫布上的順序） */
export interface Snapshot {
  head: string;
  parts: readonly string[];
}

interface Step {
  snap: Snapshot;
  /** 這一步新增的字數（沿用前一步的不算） */
  own: number;
  name: string;
}

export interface HistoryHost {
  /** 目前的狀態（快照） */
  snapshot(): Snapshot;
  /** 還原快照（非同步：Fabric 的 loadFromJSON） */
  restore(snapshot: Snapshot): Promise<void>;
  /** 記了一步／復原／重做之後（自動儲存、更新按鈕） */
  changed(kind: 'push' | 'undo' | 'redo' | 'clear', name: string): void;
}

const sizeOf = (s: Snapshot) => s.parts.reduce((n, p) => n + p.length, s.head.length);

/**
 * 新的快照裡和 base 相同的字串改用 base 的那一個（同一個位置先比，順序變了再查表）；
 * 回傳共用後的快照與新增的字數。
 */
export function shareSnapshot(
  next: Snapshot,
  base: Snapshot | null,
): { snap: Snapshot; own: number } {
  if (!base) return { snap: next, own: sizeOf(next) };
  let index: Map<string, string> | null = null;
  const head = next.head === base.head ? base.head : next.head;
  let own = head === base.head ? 0 : head.length;
  const parts = next.parts.map((p, i) => {
    const same = base.parts[i];
    if (same === p) return same;
    index ??= new Map(base.parts.map((q) => [q, q]));
    const found = index.get(p);
    if (found !== undefined) return found;
    own += p.length;
    return p;
  });
  return { snap: { head, parts }, own };
}

export class History {
  private stack: Step[] = [];
  private redoStack: Step[] = [];
  private initial: Snapshot = { head: '', parts: [] };
  private initialSize = 0;
  /** 畫布目前對應的快照（下一步和它共用字串） */
  private current: Snapshot | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private pending = '';
  /** 還原中（不記錄） */
  restoring = false;

  constructor(private host: HistoryHost) {}

  get canUndo(): boolean {
    return this.stack.length > 0 || this.timer !== null;
  }

  get canRedo(): boolean {
    return this.redoStack.length > 0;
  }

  get size(): number {
    return this.stack.length;
  }

  /** 全部快照實際佔的字數（共用的只算一次） */
  get retained(): number {
    const sum = (list: Step[]) => list.reduce((n, s) => n + s.own, 0);
    return this.initialSize + sum(this.stack) + sum(this.redoStack);
  }

  /** 開啟地圖時：清空，目前的狀態當作最早的狀態 */
  clear(): void {
    this.cancelPending();
    this.stack = [];
    this.redoStack = [];
    this.initial = this.host.snapshot();
    this.initialSize = sizeOf(this.initial);
    this.current = this.initial;
    this.host.changed('clear', '');
  }

  push(name: string): void {
    if (this.restoring) return;
    this.flush();
    const { snap, own } = shareSnapshot(this.host.snapshot(), this.current);
    this.stack.push({ snap, own, name });
    this.current = snap;
    this.redoStack = [];
    this.trim();
    this.host.changed('push', name);
  }

  /** 超過 50 步、或合計超過上限：最舊的一步變成最早的狀態 */
  private trim(): void {
    let total = this.retained;
    while (
      this.stack.length > HISTORY_MAX ||
      (total > HISTORY_BUDGET && this.stack.length > HISTORY_MIN_STEPS)
    ) {
      const dropped = this.stack.shift();
      if (!dropped) break;
      total -= this.initialSize + dropped.own;
      this.initial = dropped.snap;
      this.initialSize = sizeOf(dropped.snap);
      total += this.initialSize;
    }
  }

  /** 連續修改：同名的在 0.5 秒內合成一步；不同名的先把前一個記下來 */
  pushDebounced(name: string): void {
    if (this.restoring) return;
    if (this.timer && this.pending !== name) this.flush();
    this.pending = name;
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      this.timer = null;
      const n = this.pending;
      this.pending = '';
      this.push(n);
    }, HISTORY_DEBOUNCE_MS);
  }

  /** 等待中的連續修改立刻記下來 */
  flush(): void {
    if (!this.timer) return;
    clearTimeout(this.timer);
    this.timer = null;
    const n = this.pending;
    this.pending = '';
    this.push(n);
  }

  private cancelPending(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    this.pending = '';
  }

  async undo(): Promise<string | null> {
    this.flush();
    const top = this.stack.pop();
    if (!top) return null;
    this.redoStack.push(top);
    await this.apply(this.stack.at(-1)?.snap ?? this.initial);
    this.host.changed('undo', top.name);
    return top.name;
  }

  async redo(): Promise<string | null> {
    this.flush();
    const step = this.redoStack.pop();
    if (!step) return null;
    this.stack.push(step);
    await this.apply(step.snap);
    this.host.changed('redo', step.name);
    return step.name;
  }

  private async apply(snapshot: Snapshot): Promise<void> {
    this.restoring = true;
    try {
      await this.host.restore(snapshot);
      this.current = snapshot;
    } finally {
      this.restoring = false;
    }
  }

  dispose(): void {
    this.cancelPending();
  }
}
