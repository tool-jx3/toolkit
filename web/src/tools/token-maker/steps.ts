/**
 * 分段計算：很久的計算寫成產生器（generator），每個 yield 是可以停一下的地方。
 * 同步的呼叫端一口氣做完（runSteps，結果和以前一樣）；自動的選項用 Slicer 每算約 12 ms 讓出一次主執行緒（規格 D59），
 * 瀏覽器才畫得出進度、按得到取消。
 */
export type Steps<T> = Generator<void, T, void>;

/** 一口氣做完 */
export function runSteps<T>(steps: Steps<T>): T {
  let r = steps.next();
  while (!r.done) r = steps.next();
  return r.value;
}

/**
 * 0～total 一段一段（每段 size）交給 work 做，做完一段 yield 一次。
 * 很重的迴圈寫在 work（一般的函式）裡：產生器本身只負責分段，迴圈才跑得和同步的版本一樣快。
 */
export function* inBands(
  total: number,
  size: number,
  work: (from: number, to: number) => void,
): Steps<void> {
  for (let at = 0; at < total; at += size) {
    work(at, Math.min(total, at + size));
    yield;
  }
}

/** 一直呼叫 step（做一小段），直到它回傳 false；每做一段 yield 一次 */
export function* untilDone(step: () => boolean): Steps<void> {
  while (step()) yield;
}

/** 讓出之後發現已經取消（Slicer.stop() 是 true）時丟出 */
export class SliceStopped extends Error {
  constructor() {
    super('stopped');
  }
}

/** 一段一段算：每段算到 budget ms 就呼叫 relax 讓出主執行緒 */
export class Slicer {
  private since = performance.now();
  constructor(
    private readonly relax: () => Promise<void> | void = () => undefined,
    private readonly stop: () => boolean = () => false,
    private readonly budget = 12,
  ) {}

  /** 這一段算夠久了沒 */
  get due(): boolean {
    return performance.now() - this.since >= this.budget;
  }

  /** 讓出主執行緒；回來時已經取消就丟出 SliceStopped */
  async rest(): Promise<void> {
    await this.relax();
    this.since = performance.now();
    if (this.stop()) throw new SliceStopped();
  }

  /** 算夠久了才讓出 */
  async breathe(): Promise<void> {
    if (this.due) await this.rest();
  }

  /** 照著產生器算，夠久了就讓出 */
  async run<T>(steps: Steps<T>): Promise<T> {
    for (;;) {
      const r = steps.next();
      if (r.done) return r.value;
      if (this.due) await this.rest();
    }
  }
}
