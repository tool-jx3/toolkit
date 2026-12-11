/**
 * 復原／重做（規格 F185、F186）：每一步存「操作之後」整個畫布的快照，最多 50 步。做法與舊版相同（A 方式：全狀態快照）。
 * 屬性欄的連續修改（拖滑桿、色盤、打字；2026-12-10，D73）用「手勢」記：手勢裡的修改（pushLive）先不記，
 * 手勢結束（放開、離開欄位、Enter）時記成一步，和中間停多久、事件處理得多晚無關。舊版（與 2026-12-09 以前）是停 0.5 秒才記的計時器。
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

/** 手勢的種類：pointer＝按下到放開；key＝鍵盤在輸入欄、滑桿上（到離開那個控制項或按 Enter） */
export type GestureKind = 'pointer' | 'key';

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
  /** 開著的手勢：種類與這個手勢裡最後一個修改的名稱（'' ＝還沒有修改） */
  private gesture: { kind: GestureKind; name: string } | null = null;
  /**
   * 還按著（beginGesture('pointer') 到 endGesture('pointer')）：按著的時候別的步驟插進來、先把手勢記下來之後，
   * 同一次按住的後半段照樣是按下的手勢（放開時記一步），不會因為焦點在滑桿上變成鍵盤的手勢。
   */
  private held = false;
  /** 還原中（不記錄） */
  restoring = false;

  constructor(private host: HistoryHost) {}

  get canUndo(): boolean {
    return this.stack.length > 0 || this.timer !== null || !!this.gesture?.name;
  }

  /** 開著的手勢的種類（沒有時 null） */
  get gestureKind(): GestureKind | null {
    return this.gesture?.kind ?? null;
  }

  /** 還按著（按下的手勢還沒結束；中間被別的步驟記下來也算） */
  get pointerHeld(): boolean {
    return this.held;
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
    this.gesture = null;
    this.held = false;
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
    /* 開著的手勢先記下來（不和這一步併在一起） */
    this.closeGesture();
    this.flush();
    this.record(name, false);
  }

  /** 記一步；skipSame＝內容和目前這一步相同時不記（回傳有沒有記） */
  private record(name: string, skipSame: boolean): boolean {
    const next = this.host.snapshot();
    const cur = this.current;
    if (
      skipSame &&
      cur &&
      next.head === cur.head &&
      next.parts.length === cur.parts.length &&
      next.parts.every((p, i) => p === cur.parts[i])
    )
      return false;
    const { snap, own } = shareSnapshot(next, cur);
    this.stack.push({ snap, own, name });
    this.current = snap;
    this.redoStack = [];
    this.trim();
    this.host.changed('push', name);
    return true;
  }

  /**
   * 開始一個手勢（2026-12-10，D73）：之後的 pushLive 先不記，endGesture 時記成一步。
   * 開著別的手勢時先把它結束（記下來）；等待中的方向鍵連按也先記下來。
   */
  beginGesture(kind: GestureKind): void {
    this.closeGesture();
    this.flush();
    this.gesture = { kind, name: '' };
    if (kind === 'pointer') this.held = true;
  }

  /**
   * 結束手勢：手勢裡有修改、內容和上一步不同時記成一步（名稱是最後一個修改的）。
   * 給 kind 時只結束那一種（例：放開滑鼠不結束鍵盤的手勢）。'pointer' 或不給＝放開了。回傳有沒有記。
   */
  endGesture(kind?: GestureKind): boolean {
    if (kind !== 'key') this.held = false;
    if (!this.gesture || (kind && this.gesture.kind !== kind)) return false;
    return this.closeGesture();
  }

  /**
   * 結束開著的手勢、記成一步。內容和上一步相同時不記（例：拖回原位、打了原本的值）；
   * 復原時 skipSame＝false：一定記，復原退的就是這個手勢，不會退到更早的步驟。
   */
  private closeGesture(skipSame = true): boolean {
    const g = this.gesture;
    this.gesture = null;
    if (!g?.name || this.restoring) return false;
    return this.record(g.name, skipSame);
  }

  /**
   * 屬性欄的修改（已經改好了）：手勢開著時併進手勢（一個手勢一步，名稱用最後一個修改的）；沒有手勢時直接記一步。
   * 取代以前的 pushDebounced（同名的停 0.5 秒才記；換了名稱時先記前一個，但那時快照已經含新的修改）。
   */
  pushLive(name: string): void {
    if (this.restoring) return;
    if (this.gesture) {
      this.gesture.name = name;
      return;
    }
    /* 還按著，但手勢被別的步驟先記下來了：後半段重開一個按下的手勢 */
    if (this.held) this.gesture = { kind: 'pointer', name };
    else this.push(name);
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

  /**
   * 方向鍵的連按：at＝按鍵的時間（鍵盤事件的 timeStamp）。和上一下相隔 ms 以內、同名、中間沒有別的步驟就併進同一步
   * （還沒記時照舊等；已經記了〔計時器先跑〕時，計時到了改寫那一步）。快照照舊在停 0.5 秒時才拍。
   */
  pushRepeat(name: string, at: number, ms = HISTORY_DEBOUNCE_MS): void {
    if (this.restoring) return;
    /* 開著的手勢（屬性欄）先記下來（2026-12-10）；記了的話上面多了一步，這一下不會再改寫連按的那一步 */
    this.closeGesture();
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
    /* 手勢還開著（還沒放開、還在欄位裡）：手勢裡的修改先記成一步，復原退的就是它——一次回到手勢之前 */
    this.closeGesture(false);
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
    this.closeGesture();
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
    this.gesture = null;
    this.held = false;
  }
}
