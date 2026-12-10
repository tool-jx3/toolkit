/**
 * 復原／重做（規格 F185、F186）：每一步存「操作之後」整個畫布的快照，最多 50 步。
 * 同名的連續修改（拖滑桿、打字）停 0.5 秒才記成一步。做法與舊版相同（A 方式：全狀態快照）。
 * 方向鍵的連按（pushRepeat，2026-12-09）看按鍵的時間：和上一下相隔 0.5 秒以內就併進同一步，
 * 重畫慢、按鍵處理得晚（計時器先跑、已經記了一步）時改寫那一步，不會一下變成一步。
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
  /** 等待中的是方向鍵的連按（pushRepeat）；amend：計時到了改寫這一串已經記的那一步，不是新的一步 */
  private pendingRepeat: { amend: boolean } | null = null;
  /** 方向鍵的連按：名稱、最後一下按鍵的時間、記下的那一步（之後有別的步驟、復原、重做就不再併） */
  private repeat: { name: string; at: number; step: Step | null } | null = null;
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
    this.repeat = null;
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
    /* 等待中的是方向鍵的連按（pushRepeat）時也先記下來：不和別的連續修改併在一起 */
    if (this.timer && (this.pending !== name || this.pendingRepeat)) this.flush();
    this.pending = name;
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      this.timer = null;
      this.fire();
    }, HISTORY_DEBOUNCE_MS);
  }

  /**
   * 方向鍵的連按：at＝按鍵的時間（鍵盤事件的 timeStamp）。和上一下相隔 ms 以內、同名、中間沒有別的步驟就併進同一步
   * （還沒記時照舊等；已經記了〔計時器先跑〕時，計時到了改寫那一步）。快照照舊在停 0.5 秒時才拍。
   */
  pushRepeat(name: string, at: number, ms = HISTORY_DEBOUNCE_MS): void {
    if (this.restoring) return;
    const run = this.repeat;
    const chained = !!run && run.name === name && at >= run.at && at - run.at <= ms;
    let amend = false;
    if (chained && run && this.timer && this.pendingRepeat && this.pending === name) {
      amend = this.pendingRepeat.amend;
    } else {
      this.flush();
      amend = chained && !!run?.step && this.stack.at(-1) === run.step && !this.redoStack.length;
      if (!amend) this.repeat = { name, at, step: null };
    }
    if (this.repeat) this.repeat.at = at;
    this.pending = name;
    this.pendingRepeat = { amend };
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      this.timer = null;
      this.fire();
    }, HISTORY_DEBOUNCE_MS);
  }

  /** 等待中的連續修改立刻記下來 */
  flush(): void {
    if (!this.timer) return;
    clearTimeout(this.timer);
    this.timer = null;
    this.fire();
  }

  /** 記下等待中的修改（方向鍵的連按：新的一步，或改寫這一串已經記的那一步） */
  private fire(): void {
    const n = this.pending;
    const rep = this.pendingRepeat;
    this.pending = '';
    this.pendingRepeat = null;
    if (rep?.amend && this.repeat?.step && this.stack.at(-1) === this.repeat.step) {
      const base = this.stack.at(-2)?.snap ?? this.initial;
      const { snap, own } = shareSnapshot(this.host.snapshot(), base);
      const step = { snap, own, name: n };
      this.stack[this.stack.length - 1] = step;
      this.current = snap;
      this.repeat.step = step;
      this.trim();
      this.host.changed('push', n);
      return;
    }
    this.push(n);
    if (rep && this.repeat && this.repeat.name === n) this.repeat.step = this.stack.at(-1) ?? null;
  }

  private cancelPending(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    this.pending = '';
    this.pendingRepeat = null;
  }

  async undo(): Promise<string | null> {
    this.flush();
    this.repeat = null;
    const top = this.stack.pop();
    if (!top) return null;
    this.redoStack.push(top);
    await this.apply(this.stack.at(-1)?.snap ?? this.initial);
    this.host.changed('undo', top.name);
    return top.name;
  }

  async redo(): Promise<string | null> {
    this.flush();
    this.repeat = null;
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
