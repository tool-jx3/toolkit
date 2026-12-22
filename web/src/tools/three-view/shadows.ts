/** 立體的三個剪影與它們離圖案還差多少（規格 3.4、3.5）：加一顆、拿掉一顆方塊時跟著更新。 */
import { growMask } from '@/core/image/mask';
import { cellOnFace, FACE_IDS, type FaceId, type Masks } from './views';

export const perFace = <T>(make: (f: FaceId) => T): Record<FaceId, T> => ({
  front: make('front'),
  side: make('side'),
  top: make('top'),
});

/** 露在圖案外面、但離圖案這麼近（格）時只像筆畫粗了一點；更遠的才叫「看得到」 */
export const nearReach = (n: number): number => Math.max(1, Math.round(n / 48));

/**
 * 三個方向的剪影：每一格的視線上有幾顆方塊（count）、還缺的圖案（missing＝1）、再放一顆就會露到圖案外面的格子（open＝1）；
 * 順便記重疊（inside）、溢出（spill）與離圖案比較遠的溢出（stray），隨時知道一致率。不用的面 missing、open 都是 0。
 */
export class Shadows {
  readonly used: FaceId[];
  readonly count: Record<FaceId, Uint16Array>;
  readonly missing: Record<FaceId, Uint8Array>;
  readonly open: Record<FaceId, Uint8Array>;
  /** 離圖案比較遠的格子 */
  readonly remote: Record<FaceId, Uint8Array>;
  /** 剪影的每一列、每一欄還缺幾格 */
  readonly rowGap: Record<FaceId, Uint16Array>;
  readonly colGap: Record<FaceId, Uint16Array>;
  readonly area: Record<FaceId, number>;
  readonly inside = perFace(() => 0);
  readonly spill = perFace(() => 0);
  readonly stray = perFace(() => 0);

  constructor(
    readonly n: number,
    readonly masks: Masks,
  ) {
    this.used = FACE_IDS.filter((f) => masks[f]);
    this.count = perFace(() => new Uint16Array(n * n));
    this.missing = perFace((f) => Uint8Array.from(masks[f] ?? new Uint8Array(n * n)));
    this.open = perFace((f) => {
      const m = masks[f];
      return m ? Uint8Array.from(m, (v) => 1 - v) : new Uint8Array(n * n);
    });
    this.remote = perFace((f) => {
      const m = masks[f];
      if (!m) return new Uint8Array(n * n);
      const wide = growMask(
        m.map((v) => v * 255),
        n,
        n,
        nearReach(n),
      );
      return Uint8Array.from(wide, (v) => (v ? 0 : 1));
    });
    this.area = perFace(() => 0);
    this.rowGap = perFace(() => new Uint16Array(n));
    this.colGap = perFace(() => new Uint16Array(n));
    for (const f of this.used)
      this.missing[f].forEach((v, p) => {
        if (!v) return;
        this.area[f]++;
        this.rowGap[f][Math.floor(p / n)]++;
        this.colGap[f][p % n]++;
      });
  }

  shift(x: number, y: number, z: number, by: 1 | -1): void {
    for (const f of FACE_IDS) {
      const p = cellOnFace(f, this.n, x, y, z);
      const before = this.count[f][p];
      this.count[f][p] = before + by;
      const mask = this.masks[f];
      if (!mask || (by === 1 ? before !== 0 : before !== 1)) continue;
      const bare = by === 1 ? 0 : 1;
      if (mask[p]) {
        this.inside[f] += by;
        this.missing[f][p] = bare;
        this.rowGap[f][Math.floor(p / this.n)] -= by;
        this.colGap[f][p % this.n] -= by;
      } else {
        this.spill[f] += by;
        this.open[f][p] = bare;
        if (this.remote[f][p]) this.stray[f] += by;
      }
    }
  }

  /** 在這裡多一顆方塊時，圖案外面多露出幾格 */
  newSpill(x: number, y: number, z: number): number {
    const { n, open } = this;
    const row = (n - 1 - z) * n;
    return open.front[row + x] + open.side[row + y] + open.top[(n - 1 - y) * n + x];
  }

  /** 一致率：重疊 ÷ 聯集（不用的面 null） */
  score(f: FaceId): number | null {
    if (!this.masks[f]) return null;
    const union = this.area[f] + this.spill[f];
    return union ? this.inside[f] / union : 0;
  }

  /** 還差多少（越小越像）：各面離 100% 的平方和；伸到空的地方的加倍算。hope：假設 hopeFace 這一面再補好幾格 */
  regret(care: Record<FaceId, number>, hopeFace?: FaceId, hope = 0): number {
    let sum = 0;
    for (const f of this.used) {
      const good = this.inside[f] + (f === hopeFace ? hope : 0);
      const off = 1 - good / (this.area[f] + this.spill[f] + this.stray[f]);
      sum += care[f] * (off * off + 0.05 * off);
    }
    return sum;
  }
}
