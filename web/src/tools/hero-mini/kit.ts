/** 做棋子的共用工具：顏色的編號、把形狀一塊一塊放上去。形狀的單位是公分（標準身高 172），放上去時換成 mm。 */
import { type Frame, place, type Shape, type Solid } from '@/core/sdf';

export const TONES = [
  'skin',
  'hair',
  'main',
  'second',
  'leather',
  'metal',
  'trim',
  'wood',
  'light',
  'dark',
  'glow',
  'eye',
  'lips',
  'base',
  'ground',
  'plant',
] as const;
export type Tone = (typeof TONES)[number];
export const toneIndex = (t: Tone): number => TONES.indexOf(t);

export interface Put {
  /** 同一個名字的會融在一起；不給就各自一塊 */
  g?: string;
  /** 融邊（公分） */
  k?: number;
  mode?: Solid['mode'];
}
export class Kit {
  readonly solids: Solid[] = [];
  private groups = new Map<string, number>();
  private lone = 0;
  /** mm ÷ 公分 */
  constructor(readonly scale: number) {}
  put(fr: Frame, s: Shape, tone: Tone, { g, k = 0, mode }: Put = {}): void {
    const name = g ?? `~${this.lone++}`;
    let group = this.groups.get(name);
    if (group === undefined) {
      group = this.groups.size;
      this.groups.set(name, group);
    }
    this.solids.push({ ...place(fr, s), tone: toneIndex(tone), group, k: k * this.scale, mode });
  }
}
/** 照種子產生的亂數 */
export function dice(seed: number): () => number {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
