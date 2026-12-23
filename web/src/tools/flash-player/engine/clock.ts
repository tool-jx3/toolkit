/**
 * 播放器那個視窗的時間（純函式）：rAF、performance.now、Date 都看同一個時鐘，
 * 所以可以暫停、一格一格走，錄出來的每一格間隔都一樣。
 */

/** 一次更新做超過這麼久，才讓程式發現時間過去了（動畫裡的無限迴圈要靠它停下來） */
const STUCK_MS = 1000;

export class PlayerClock {
  /** 毫秒；每部動畫從 0 開始 */
  time = 0;
  /** 之前的動畫一共走了多久（日期要接著往前，不能倒退） */
  before = 0;
  private callbacks = new Map<number, FrameRequestCallback>();
  private nextId = 1;
  private busySince: number | null = null;
  private readonly real: () => number;
  constructor(real: () => number = () => performance.now()) {
    this.real = real;
  }

  request = (cb: FrameRequestCallback): number => {
    const id = this.nextId++;
    this.callbacks.set(id, cb);
    return id;
  };
  cancel = (id: number): void => {
    this.callbacks.delete(id);
  };
  now = (): number => {
    const busy = this.busySince === null ? 0 : this.real() - this.busySince;
    return this.time + (busy > STUCK_MS ? busy : 0);
  };
  /** 換一部動畫：播放器把新動畫的第一格當成 0，時鐘也要歸零，不然一開始會少掉幾格 */
  restart(): void {
    this.before += this.time;
    this.time = 0;
  }
  /** 走 ms 毫秒，更新一次畫面（0＝時間不動，只處理大小改變、滑鼠） */
  tick(ms: number): void {
    this.time += ms;
    const list = [...this.callbacks.values()];
    this.callbacks.clear();
    this.busySince = this.real();
    try {
      for (const cb of list) cb(this.time);
    } finally {
      this.busySince = null;
    }
  }
}

/** 逐格錄製要停在哪些時間：每一格取中間，避開兩格交界的誤差。回傳第 i 格的時間（毫秒） */
export const captureTime = (i: number, fps: number): number => ((i + 0.5) * 1000) / fps;
