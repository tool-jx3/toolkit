/** 聲音的響度、最大音量、破音（純計算）。響度照 ITU-R BS.1770：先加權，再丟掉太安靜的段落取平均。 */
import type { SoundData } from './findings';

interface Biquad {
  b0: number;
  b1: number;
  b2: number;
  a1: number;
  a2: number;
}
/** K 加權的兩段濾波（照取樣率算係數） */
export function kWeighting(rate: number): [Biquad, Biquad] {
  const shelf = (() => {
    const K = Math.tan((Math.PI * 1681.974450955533) / rate);
    const Vh = 10 ** (3.999843853973347 / 20);
    const Vb = Vh ** 0.4996667741545416;
    const Q = 0.7071752369554196;
    const a0 = 1 + K / Q + K * K;
    return {
      b0: (Vh + (Vb * K) / Q + K * K) / a0,
      b1: (2 * (K * K - Vh)) / a0,
      b2: (Vh - (Vb * K) / Q + K * K) / a0,
      a1: (2 * (K * K - 1)) / a0,
      a2: (1 - K / Q + K * K) / a0,
    };
  })();
  const K = Math.tan((Math.PI * 38.13547087602444) / rate);
  const Q = 0.5003270373238773;
  const a0 = 1 + K / Q + K * K;
  return [
    shelf,
    { b0: 1, b1: -2, b2: 1, a1: (2 * (K * K - 1)) / a0, a2: (1 - K / Q + K * K) / a0 },
  ];
}
const db = (energy: number): number => (energy > 1e-12 ? 10 * Math.log10(energy) : -120);
const FULL = 0.9995;

export class LoudnessMeter {
  private readonly bin: number;
  private readonly filters: [Biquad, Biquad];
  /** 每個聲道兩段濾波的前兩個值 */
  private readonly state: Float64Array[];
  private readonly weighted: number[] = [];
  private readonly peaks: number[] = [];
  private readonly levels: number[] = [];
  private readonly clips: number[] = [];
  private readonly sides: [number, number] = [0, 0];
  private readonly run: Int32Array;
  private sumK = 0;
  private sum = 0;
  private top = 0;
  private filled = 0;
  private total = 0;
  private most = 0;
  constructor(
    private readonly rate: number,
    private readonly channels: number,
  ) {
    this.bin = Math.max(1, Math.round(rate / 10));
    this.filters = kWeighting(rate);
    this.state = Array.from({ length: channels }, () => new Float64Array(4));
    this.run = new Int32Array(channels);
  }
  add(data: readonly Float32Array[], frames: number): void {
    const [f, g] = this.filters;
    const { channels } = this;
    for (let i = 0; i < frames; i++) {
      for (let c = 0; c < channels; c++) {
        const x = data[c]![i]!;
        const s = this.state[c]!;
        const w = x - f.a1 * s[0]! - f.a2 * s[1]!;
        const y = f.b0 * w + f.b1 * s[0]! + f.b2 * s[1]!;
        s[1] = s[0]!;
        s[0] = w;
        const w2 = y - g.a1 * s[2]! - g.a2 * s[3]!;
        const z = g.b0 * w2 + g.b1 * s[2]! + g.b2 * s[3]!;
        s[3] = s[2]!;
        s[2] = w2;
        this.sumK += z * z;
        const e = x * x;
        this.sum += e;
        if (c < 2) this.sides[c]! += e;
        const a = Math.abs(x);
        if (a > this.top) this.top = a;
        /* 連續三個取樣都頂到滿格才算破音 */
        if (a >= FULL) {
          this.run[c]!++;
          if (this.run[c] === 3) this.clips.push((this.total + i) / this.rate);
        } else this.run[c] = 0;
      }
      if (++this.filled >= this.bin) this.flush();
    }
    this.total += frames;
  }
  private flush(): void {
    if (!this.filled) return;
    this.weighted.push(this.sumK / this.filled);
    this.levels.push(db(this.sum / this.filled / this.channels));
    this.peaks.push(Math.min(1, this.top));
    this.most = Math.max(this.most, this.top);
    this.sumK = 0;
    this.sum = 0;
    this.top = 0;
    this.filled = 0;
  }
  finish(): SoundData {
    this.flush();
    const blocks: number[] = [];
    const w = this.weighted;
    for (let i = 0; i + 4 <= w.length; i++)
      blocks.push((w[i]! + w[i + 1]! + w[i + 2]! + w[i + 3]!) / 4);
    const loud = (e: number) => -0.691 + db(e);
    const mean = (list: number[]) => list.reduce((a, b) => a + b, 0) / list.length;
    const heard = blocks.filter((e) => loud(e) > -70);
    let lufs = -99;
    if (heard.length) {
      const gate = loud(mean(heard)) - 10;
      const kept = heard.filter((e) => loud(e) > gate);
      lufs = kept.length ? loud(mean(kept)) : -99;
    }
    const [l, r] = this.sides;
    const side =
      this.channels < 2 || Math.max(l, r) < 1e-6 ? 0 : l > r * 1000 ? -1 : r > l * 1000 ? 1 : 0;
    return {
      lufs,
      peak: Math.max(-99, 20 * Math.log10(Math.max(1e-6, this.most))),
      peaks: Float32Array.from(this.peaks),
      levels: Float32Array.from(this.levels),
      clips: this.clips,
      side,
      seconds: this.total / this.rate,
    };
  }
}
