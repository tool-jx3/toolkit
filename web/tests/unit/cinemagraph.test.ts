/** 局部動態圖：頭尾接得起來、四角貼圖、挑像素、影片剪哪一段、讀檔整理、範例 */
import { describe, expect, it } from 'vitest';
import { cutOf, wantOf } from '../../src/tools/cinemagraph/films';
import { KIND, KINDS, paramsOf } from '../../src/tools/cinemagraph/kinds';
import {
  fileIds,
  initialDoc,
  MAX_SPOTS,
  mirrored,
  moveSpot,
  newSpot,
  normalize,
  sampleDoc,
  twin,
} from '../../src/tools/cinemagraph/model';
import {
  blinkTimes,
  curveAt,
  cycles,
  filmTime,
  findSparks,
  insidePoly,
  lidAt,
  mapPoint,
  type Pt,
  pickPixel,
  quadToUnit,
  roundPoly,
  simplify,
  wobble,
} from '../../src/tools/cinemagraph/rules';
import { SAMPLE_IDS } from '../../src/tools/cinemagraph/samplePlans';

describe('頭尾接得起來', () => {
  it('一圈裡都跑整數次，至少一次', () => {
    for (const T of [1, 3.5, 8, 20])
      for (const speed of [0, 0.03, 0.4, 2.7]) {
        const n = cycles(speed, T);
        expect(Number.isInteger(n)).toBe(true);
        expect(n).toBeGreaterThanOrEqual(1);
      }
  });
  it('忽大忽小的波，結尾回到開頭', () => {
    for (const seed of [1, 7, 99]) expect(wobble(1, 3, seed)).toBeCloseTo(wobble(0, 3, seed), 6);
  });
  it('眨眼不會跨過結尾，每一次都閉得起來', () => {
    for (const every of [1, 4, 15])
      for (const seed of [1, 2, 3, 40]) {
        const list = blinkTimes(8, every, 0.2, 50, seed);
        expect(list.length).toBeGreaterThan(0);
        for (const t of list) {
          expect(t).toBeGreaterThanOrEqual(0);
          expect(t + 0.2).toBeLessThanOrEqual(8 + 1e-9);
          expect(lidAt(t + 0.1, list, 0.2)).toBe(2);
        }
        expect(lidAt(0, list, 0.2)).toBe(lidAt(8, list, 0.2));
      }
  });
});

describe('電視裡的影片', () => {
  it('短的重複整數次，長的結尾和開頭疊在一起', () => {
    const short = filmTime(8, 8, 3, 1, 0);
    expect(short.mix).toBe(0);
    expect(short.a).toBeCloseTo(0, 5);
    const start = filmTime(0, 8, 9, 1, 0);
    const end = filmTime(8, 8, 9, 1, 0);
    expect(end.mix).toBe(1);
    expect(end.b).toBeCloseTo(start.a, 5);
  });
  it('只抽一圈要用的那一段', () => {
    const w = { id: 'a', start: 5, rate: 2, seconds: 4 };
    const c = cutOf(60, w);
    expect(c.from).toBe(5);
    expect(c.span).toBeCloseTo(4 * 2 * 1.12 + 0.1, 5);
    expect(c.count).toBeLessThanOrEqual(240);
    /* 開始的時間超過影片：從快結束的地方播 */
    expect(cutOf(3, w).from).toBeCloseTo(2.8, 5);
    expect(cutOf(3, w).span).toBeGreaterThan(0);
  });
  it('只有選了影片的才要抽', () => {
    const s = newSpot('screen', { film: { id: 'v', name: 'a.mp4' } });
    expect(wantOf(s, 8)).toEqual({ id: 'v', start: 0, rate: 1, seconds: 8 });
    expect(wantOf({ ...s, style: 'noise' }, 8)).toBeNull();
    expect(wantOf(newSpot('rain'), 8)).toBeNull();
  });
});

describe('範圍', () => {
  it('四個角對到畫面的四個角，擠成一條線時不畫', () => {
    const quad: Pt[] = [
      [10, 10],
      [110, 30],
      [100, 90],
      [5, 120],
    ];
    const m = quadToUnit(quad)!;
    for (const [i, want] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ].entries()) {
      const [u, v] = mapPoint(m, ...(quad[i] as [number, number]));
      expect(u).toBeCloseTo(want[0]!, 5);
      expect(v).toBeCloseTo(want[1]!, 5);
    }
    expect(
      quadToUnit([
        [0, 0],
        [1, 0],
        [2, 0],
        [3, 0],
      ]),
    ).toBeNull();
  });
  it('手畫的一圈簡化後還是差不多的形狀', () => {
    const ring = Array.from({ length: 200 }, (_, i): Pt => {
      const a = (i / 200) * Math.PI * 2;
      return [100 + 80 * Math.cos(a), 100 + 50 * Math.sin(a)];
    });
    const pts = simplify(ring, 2, 28);
    expect(pts.length).toBeLessThanOrEqual(28);
    expect(pts.length).toBeGreaterThan(5);
    expect(insidePoly(pts, 100, 100)).toBe(true);
    expect(insidePoly(pts, 170, 60)).toBe(false);
    expect(roundPoly(pts).length).toBeGreaterThan(pts.length);
  });
  it('熱氣的路經過頭尾', () => {
    const path: Pt[] = [
      [0, 10],
      [3, 5],
      [1, 0],
    ];
    expect(curveAt(path, 0)[1]).toBeCloseTo(10);
    expect(curveAt(path, 1)[1]).toBeCloseTo(0);
  });
  it('挑暗的、亮的、像的顏色', () => {
    const red: [number, number, number] = [220, 30, 30];
    expect(pickPixel('all', 50, red, 1, 2, 3)).toBe(1);
    expect(pickPixel('dark', 35, red, 5, 5, 5)).toBe(1);
    expect(pickPixel('dark', 35, red, 250, 250, 250)).toBe(0);
    expect(pickPixel('bright', 35, red, 250, 250, 250)).toBe(1);
    expect(pickPixel('bright', 35, red, 5, 5, 5)).toBe(0);
    expect(pickPixel('like', 30, red, 218, 32, 30)).toBe(1);
    expect(pickPixel('like', 30, red, 20, 30, 200)).toBe(0);
    expect(pickPixel('unlike', 30, red, 20, 30, 200)).toBe(1);
  });
  it('找得到亮點，不找大片亮的地方與範圍外', () => {
    const [w, h] = [60, 40];
    const px = new Uint8ClampedArray(w * h * 4).fill(20);
    const light = (x: number, y: number) => px.fill(250, (y * w + x) * 4, (y * w + x) * 4 + 4);
    light(10, 10);
    light(40, 20);
    light(55, 35);
    for (let y = 25; y < 40; y++) for (let x = 0; x < 30; x++) light(x, y);
    const mask = new Uint8Array(w * h).fill(255);
    mask[35 * w + 55] = 0;
    const found = findSparks(px, mask, w, h, 55, 5, 50).map((s) => `${s.x},${s.y}`);
    expect(found).toContain('10,10');
    expect(found).toContain('40,20');
    expect(found).not.toContain('55,35');
    expect(found).not.toContain('15,32');
  });
});

describe('文件', () => {
  it('每一種動作的設定都在範圍裡，樣子的條件對得上', () => {
    for (const k of KINDS) {
      const s = newSpot(k);
      for (const p of KIND[k].params) {
        expect(p.def).toBeGreaterThanOrEqual(p.min);
        expect(p.def).toBeLessThanOrEqual(p.max);
        expect(s.n[p.key]).toBe(p.def);
        for (const v of p.styles ?? [])
          expect(KIND[k].styles?.some((q) => q.value === v)).toBe(true);
      }
      expect(paramsOf(k, s.style).length).toBeGreaterThan(0);
    }
  });
  it('四張範例存了讀回來一樣，每個名字都不同', () => {
    for (const id of SAMPLE_IDS) {
      const d = sampleDoc(id);
      expect(normalize(JSON.parse(JSON.stringify(d)))).toEqual(d);
      expect(new Set(d.spots.map((s) => s.id)).size).toBe(d.spots.length);
      for (const s of d.spots)
        for (const [x, y] of s.points) {
          expect(x).toBeGreaterThanOrEqual(0);
          expect(x).toBeLessThanOrEqual(1);
          expect(y).toBeGreaterThanOrEqual(0);
          expect(y).toBeLessThanOrEqual(1);
        }
    }
  });
  it('壞的檔案整理成可以用的', () => {
    expect(normalize(null)).toEqual(initialDoc());
    const d = normalize({
      seconds: 999,
      sample: 'x',
      spots: [
        { kind: 'nope' },
        { kind: 'rain', id: 'a', points: [[0, 0]], n: { amount: 9999, speed: 'x' }, pick: 'x' },
        { kind: 'screen', id: 'a', points: [[5, -3]], film: { id: 3 } },
        ...Array.from({ length: 40 }, () => ({ kind: 'steam' })),
      ],
    });
    expect(d.seconds).toBe(20);
    expect(d.spots.length).toBeLessThanOrEqual(MAX_SPOTS);
    expect(d.spots[0]!.n.amount).toBe(100);
    expect(d.spots[0]!.points.length).toBe(4);
    expect(d.spots[1]!.id).not.toBe('a');
    expect(d.spots[1]!.film).toBeNull();
    expect(d.spots[2]!.points.length).toBe(3);
  });
  it('整塊移動不超出圖，塗的地方跟著走', () => {
    const s = newSpot('water', { strokes: [{ erase: true, size: 0.1, points: [0.4, 0.4] }] });
    moveSpot(s, 5, 0);
    expect(Math.max(...s.points.map((p) => p[0]))).toBeCloseTo(1);
    expect(s.strokes[0]!.points[0]).toBeCloseTo(0.4 + (s.points[0]![0] - 0.35), 5);
    expect(s.strokes[0]!.points[1]).toBeCloseTo(0.4, 5);
  });
  it('再做一個、倒影都是新的一份，用同一段影片', () => {
    const s = newSpot('screen', { film: { id: 'v', name: 'a' } });
    const t = twin(s);
    expect(t.id).not.toBe(s.id);
    expect(t.points[0]).not.toEqual(s.points[0]);
    const m = mirrored(s);
    expect(m.flip).toBe(true);
    expect(m.film).toEqual(s.film);
    expect(m.n.alpha).toBeLessThan(100);
    expect(s.n.alpha).toBe(100);
    const d = { ...initialDoc(), spots: [s, m] };
    expect(fileIds(d).filter(Boolean)).toEqual(['v', 'v']);
  });
});
