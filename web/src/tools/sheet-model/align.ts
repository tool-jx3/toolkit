/** 用畫出來的剪影比對與自動對齊（規格 3.4、3.5） */
import { oklabDistance, rgbToOklab } from '@/core/color';
import { bestShift, fitAll, overlapAt, type Score, scoreOf } from './compare';
import { engine, windowOf } from './engine';
import type { SheetDoc, SheetView } from './model';
import { shotOf } from './overlay';
import { maskOf, type Plate, type PlateSet } from './plates';
import { gapOf, type Mask, maskSize, wrap360 } from './space';

export interface ViewScore extends Score {
  id: string;
  /** 重疊的地方顏色平均差多少（0＝一樣，100＝黑和白） */
  color: number;
}
type Need = Pick<SheetDoc, 'fit' | 'hidden' | 'source' | 'style'>;
function modelMask(d: Need, set: PlateSet, yaw: number, fit = d.fit): Mask {
  const { half } = set.frame;
  const { w, h } = maskSize(set.frame);
  const e = engine();
  if (!e) throw new Error('這個瀏覽器開不了 3D 畫面。');
  return maskOf(
    e.shoot(shotOf({ ...d, fit }, windowOf(half), w * 2, h * 2, { yaw, style: 'clay' })),
    set.frame,
  );
}
const pixels = (c: CanvasImageSource, w: number, h: number): Uint8ClampedArray => {
  const t = document.createElement('canvas');
  t.width = w;
  t.height = h;
  const g = t.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(c, 0, 0, w, h);
  return g.getImageData(0, 0, w, h).data;
};
/** 兩張都有東西的地方，顏色差多少 */
function colorGap(d: Need, set: PlateSet, p: Plate): number {
  const { w, h } = maskSize(set.frame);
  const [sw, sh] = [Math.round(w / 2), Math.round(h / 2)];
  const shot = engine()!.shoot(
    shotOf(d, windowOf(set.frame.half), w, h, { yaw: p.view.yaw, style: 'look', plain: true }),
  );
  const a = pixels(shot, sw, sh);
  const b = pixels(p.canvas, sw, sh);
  let [sum, n] = [0, 0];
  for (let i = 0; i < a.length; i += 4) {
    if (a[i + 3]! < 250 || b[i + 3]! < 250) continue;
    sum += oklabDistance(
      rgbToOklab({ r: a[i]!, g: a[i + 1]!, b: a[i + 2]!, a: 1 }),
      rgbToOklab({ r: b[i]!, g: b[i + 1]!, b: b[i + 2]!, a: 1 }),
    );
    n++;
  }
  return n ? (sum / n) * 100 : 0;
}
export function scoreView(d: Need, set: PlateSet, p: Plate): ViewScore {
  return {
    id: p.view.id,
    ...scoreOf(p.mask, modelMask(d, set, p.view.yaw)),
    color: colorGap(d, set, p),
  };
}

export interface Aligned {
  turn: number;
  size: number;
  lift: number;
  /** 每個視圖的中心軸要移多少（身高的比例） */
  shift: Map<string, number>;
  score: number;
}
/** 找朝向、大小、高低；turns＝要試的朝向 */
export function alignModel(d: Need, set: PlateSet, turns: readonly number[]): Aligned {
  const plain = (turn: number) => ({ turn, size: 100, lift: 0, dist: d.fit.dist });
  const pairsFor = (turn: number, list: readonly Plate[]) =>
    list.map((p) => ({ sheet: p.mask, model: modelMask(d, set, p.view.yaw, plain(turn)) }));
  let turn = turns[0] ?? 0;
  if (turns.length > 1) {
    /* 先用最多三張粗略比出朝向；正面和背面的剪影一樣，靠側面和斜面分 */
    const some = [...set.list]
      .sort((a, b) => Math.abs(gapOf(a.view.yaw, 90) - 45) - Math.abs(gapOf(b.view.yaw, 90) - 45))
      .slice(0, 3);
    let best = -1;
    for (const t of turns) {
      const s = fitAll(pairsFor(t, some)).score;
      if (s > best + 0.004) {
        best = s;
        turn = t;
      }
    }
  }
  const f = fitAll(pairsFor(turn, set.list));
  return {
    turn,
    size: f.k * 100,
    lift: f.dy * 100,
    shift: new Map(set.list.map((p, i) => [p.view.id, f.dx[i]!])),
    score: f.score,
  };
}
/** 對齊的結果寫進文件 */
export function applyAligned(d: SheetDoc, a: Aligned, views: readonly SheetView[]): void {
  d.fit.turn = a.turn;
  d.fit.size = Math.round(Math.min(160, Math.max(50, a.size)) * 10) / 10;
  d.fit.lift = Math.round(Math.min(30, Math.max(-30, a.lift)) * 10) / 10;
  d.views = views.map((v) => {
    const dx = a.shift.get(v.id) ?? 0;
    return Math.abs(dx) < 0.002
      ? { ...v }
      : { ...v, cx: Math.round((v.cx + dx * (v.foot - v.top)) * 10) / 10 };
  });
}

/** 標 90° 的側面圖其實常常不是 90°：左右 20° 裡找最像的 */
export function findYaw(d: Need, set: PlateSet, p: Plate): { yaw: number; gain: number } {
  const base = p.view.yaw;
  const score = (yaw: number) => bestShift(p.mask, modelMask(d, set, yaw), 1, 0, 0).score;
  const now = Math.max(score(base), overlapAt(p.mask, modelMask(d, set, base), 1, 0, 0));
  let best = { yaw: base, s: now };
  for (const step of [5, 2, 1]) {
    const from = best.yaw;
    const reach = step === 5 ? 20 : step === 2 ? 4 : 1;
    for (let a = -reach; a <= reach; a += step) {
      const yaw = from + a;
      if (Math.abs(yaw - base) > 20 || yaw === best.yaw) continue;
      const s = score(yaw);
      if (s > best.s) best = { yaw, s };
    }
  }
  return { yaw: wrap360(best.yaw), gain: best.s - now };
}
