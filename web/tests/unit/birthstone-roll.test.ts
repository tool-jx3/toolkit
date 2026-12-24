/** 誕生石登場（birthstone-roll）：寶石、切工、滾動、範本、讀回來的檔案。規格 docs/refactor/specs/birthstone-roll.md 第 6 節。 */
import { describe, expect, it } from 'vitest';
import { CUTS, facesOf, MAX_PLANES, solidFor } from '@/tools/birthstone-roll/cuts';
import { MAX_SIDE, spanOf, viewSize } from '@/tools/birthstone-roll/exporting';
import { LIGHTS, MAX_LAMPS } from '@/tools/birthstone-roll/lights';
import {
  ASPECTS,
  arrange,
  gemFrom,
  imageIds,
  initialDoc,
  MAX_GEMS,
  normalizeDoc,
  PLACES,
  type RollDoc,
  SPINS,
  setEntry,
  setStone,
} from '@/tools/birthstone-roll/model';
import { PAPERS } from '@/tools/birthstone-roll/papers';
import { ENTRIES, poseIn, simulate, sole } from '@/tools/birthstone-roll/roll';
import { docFrom, monthDoc, SAMPLE_TAGS, SAMPLES } from '@/tools/birthstone-roll/samples';
import { gemAt, halfOf, loopStart, posesAt, shotAt, totalOf } from '@/tools/birthstone-roll/scene';
import { MONTH_STONES, STONES, stoneOf } from '@/tools/birthstone-roll/stones';
import { PLACE_LABEL, SPIN_LABEL } from '@/tools/birthstone-roll/strings';
import { thumbUrl } from '@/tools/birthstone-roll/thumbs';
import { type Quat, turnBy } from '@/tools/birthstone-roll/vec';

const ids = (list: readonly { id: string }[]) => list.map((v) => v.id);
const numbers = (v: unknown): number[] =>
  typeof v === 'number' ? [v] : v && typeof v === 'object' ? Object.values(v).flatMap(numbers) : [];
/** 兩個方向差多少（1＝一樣） */
const alike = (a: Quat, b: Quat) => Math.abs(a.reduce((s, v, i) => s + v * (b[i] as number), 0));

describe('清單', () => {
  it('編號與名稱不重複，縮圖都拍了', () => {
    for (const [kind, list] of [
      ['stone', STONES],
      ['cut', CUTS],
      ['entry', ENTRIES],
      ['light', LIGHTS],
      ['paper', PAPERS.filter((p) => p.id !== 'own')],
      ['sample', SAMPLES],
    ] as const) {
      expect(new Set(ids(list)).size).toBe(list.length);
      expect(new Set(list.map((v) => v.name)).size).toBe(list.length);
      for (const v of list) expect(thumbUrl(kind, v.id), `${kind}-${v.id}`).toBeTruthy();
    }
    for (const id of SPINS) expect(SPIN_LABEL[id]).toBeTruthy();
    for (const id of PLACES) expect(PLACE_LABEL[id]).toBeTruthy();
    for (const l of LIGHTS) expect(l.lamps.length).toBeLessThanOrEqual(MAX_LAMPS);
  });
  it('十二個月都有誕生石，排第一的那一種真的是那個月的', () => {
    MONTH_STONES.forEach((id, i) => {
      expect(stoneOf(id).id).toBe(id);
      expect(stoneOf(id).months, id).toContain(i + 1);
    });
    for (const s of STONES) expect(ids(CUTS), s.id).toContain(s.cut);
  });
});

describe('切工', () => {
  it('每一種都是圍得起來的形狀：每條邊剛好兩面共用', () => {
    for (const c of CUTS) {
      const s = solidFor(c.id);
      expect(s.planes.length, c.id).toBeLessThanOrEqual(MAX_PLANES);
      expect(
        numbers([s.half, s.inertia, s.reach]).every((v) => v > 0 && v < 3),
        c.id,
      ).toBe(true);
      if (s.egg) continue;
      const edges = new Map<string, number>();
      const key = (v: readonly number[]) => v.map((x) => Math.round(x * 500)).join();
      for (const f of facesOf(s.planes))
        f.ring.forEach((a, i) => {
          const b = f.ring[(i + 1) % f.ring.length] ?? a;
          const [p, q] = [key(a), key(b)];
          if (p === q) return;
          const k = [p, q].sort().join('|');
          edges.set(k, (edges.get(k) ?? 0) + 1);
        });
      const odd = [...edges.values()].filter((n) => n !== 2).length;
      expect(odd / edges.size, c.id).toBeLessThan(0.05);
    }
  });
});

describe('滾動', () => {
  const run = (entry: (typeof ENTRIES)[number], cut: string, seed = 5) => {
    const solid = solidFor(cut);
    const rolling = simulate(
      [{ solid, size: 1, x: 0.4, y: -0.3, entry, from: 2.8, away: 5, delay: 0, seed }],
      entry.seconds,
    );
    return { solid, rolling, frames: rolling.frames[0] as Float32Array };
  };
  it('每一種登場 × 五種切工：從外面來、停在定位、不會穿過紙', () => {
    for (const entry of ENTRIES)
      for (const cut of ['oval-faceted', 'emerald', 'cabochon', 'd20', 'point']) {
        const name = `${entry.id}／${cut}`;
        const { solid, rolling, frames } = run(entry, cut);
        const first = poseIn(frames, rolling.count, 0);
        const last = poseIn(frames, rolling.count, entry.seconds);
        if (entry.id !== 'drop')
          expect(Math.hypot(first.p[0] - 0.4, first.p[1] + 0.3), name).toBeGreaterThan(3);
        expect(Math.hypot(last.p[0] - 0.4, last.p[1] + 0.3), name).toBeLessThan(0.5);
        let deep = 0;
        for (let t = 0; t <= entry.seconds; t += 0.05) {
          const { p, q } = poseIn(frames, rolling.count, t);
          expect(p.every(Number.isFinite), name).toBe(true);
          deep = Math.max(deep, sole(solid, 1, q) - p[2]);
        }
        expect(deep, name).toBeLessThan(0.06);
      }
  });
  it('同一個滾法每次都一樣，換一個就不同', () => {
    const [a, b, c] = [5, 5, 6].map((s) => run(ENTRIES[0]!, 'oval', s).frames);
    expect(a).toEqual(b);
    expect(a).not.toEqual(c);
  });
  it('兩顆不會停在同一個地方', () => {
    const solid = solidFor('cabochon-round');
    const at = (x: number, from: number, seed: number) => ({
      solid,
      size: 1,
      x,
      y: 0,
      entry: ENTRIES[0]!,
      from,
      away: 5,
      delay: 0,
      seed,
    });
    const r = simulate([at(-0.3, Math.PI, 1), at(0.3, 0, 2)], 3.4);
    const [a, b] = r.frames.map((f) => poseIn(f, r.count, 3.4).p);
    expect(Math.hypot(a![0] - b![0], a![1] - b![1])).toBeGreaterThan(0.7);
  });
});

describe('一整段', () => {
  it('五種轉法：頭尾接得起來，段落之間不會跳，轉的時候不碰到紙', () => {
    for (const spin of SPINS) {
      const d: RollDoc = { ...monthDoc(1), spin };
      const [from, end] = [loopStart(d), totalOf(d)];
      const [a, b] = [posesAt(d, from)[0]!, posesAt(d, end)[0]!];
      expect(alike(a.q, b.q), spin).toBeGreaterThan(0.9999);
      for (const t of [d.enter, from]) {
        const [x, y] = [posesAt(d, t - 0.004)[0]!, posesAt(d, t + 0.004)[0]!];
        expect(Math.hypot(...x.p.map((v, i) => v - (y.p[i] as number))), spin).toBeLessThan(0.03);
        expect(alike(x.q, y.q), spin).toBeGreaterThan(0.998);
      }
      const solid = solidFor(d.gems[0]!.cut);
      for (let t = d.enter; t <= end; t += 0.1) {
        const { p, q } = posesAt(d, t)[0]!;
        expect(p[2] - sole(solid, 1, q), spin).toBeGreaterThan(-0.01);
      }
    }
  });
  it('點得到寶石：傾斜、拉近、搬到旁邊之後都一樣', () => {
    for (const [tilt, zoom] of [
      [0, 100],
      [24, 100],
      [50, 60],
    ] as const) {
      const d = docFrom({
        title: '',
        paper: 'plain',
        light: 'studio',
        aspect: '16:9',
        gems: [
          { stone: 'ruby', x: -25, y: 10, size: 60 },
          { stone: 'pearl', x: 25, y: -10, size: 60 },
        ],
        tilt,
        zoom,
      });
      const t = totalOf(d) - 1;
      expect(gemAt(d, t, 0.25, 0.4)).toBe(0);
      expect(gemAt(d, t, 0.75, 0.6)).toBe(1);
      expect(gemAt(d, t, 0.5, 0.95)).toBe(-1);
    }
  });
  it('排整齊：每一種比例、1～12 顆都不超出畫面、互相不重疊', () => {
    for (const aspect of ASPECTS)
      for (let n = 1; n <= MAX_GEMS; n++) {
        const list = arrange(n, aspect);
        expect(list).toHaveLength(n);
        const [w, h] = halfOf({ aspect, zoom: 100 });
        const at = list.map((p) => [(p.x / 50) * w, (p.y / 50) * h, p.size / 100] as const);
        for (const [x, y, s] of at) {
          expect(Math.abs(x) + s * 0.8, `${aspect} ${n}`).toBeLessThan(w * 1.02);
          expect(Math.abs(y) + s * 0.8, `${aspect} ${n}`).toBeLessThan(h * 1.02);
        }
        for (let i = 0; i < n; i++)
          for (let j = i + 1; j < n; j++) {
            const [a, b] = [at[i]!, at[j]!];
            expect(Math.hypot(a[0] - b[0], a[1] - b[1]), `${aspect} ${n}`).toBeGreaterThan(
              (a[2] + b[2]) * 0.72,
            );
          }
      }
  });
});

describe('文件', () => {
  it('每個範本都合規則，畫得出每一刻', () => {
    for (const s of SAMPLES) {
      expect(SAMPLE_TAGS).toContain(s.tag);
      const d = s.data();
      expect(normalizeDoc(JSON.parse(JSON.stringify(d))), s.id).toEqual(d);
      for (const t of [0, d.enter, totalOf(d)]) {
        const shot = shotAt(d, t);
        expect(shot.gems).toHaveLength(d.gems.length);
        expect(numbers(shot.gems.map((g) => [g.p, g.q])).every(Number.isFinite), s.id).toBe(true);
      }
      /* 停好之後中心都在畫面裡 */
      for (const g of d.gems) expect(Math.max(Math.abs(g.x), Math.abs(g.y))).toBeLessThan(46);
    }
  });
  it('亂的專案檔讀得回來', () => {
    for (const raw of [null, 3, [], { gems: 'x', paper: 7, light: null, text: [] }]) {
      const d = normalizeDoc(raw);
      expect(d.gems).toHaveLength(1);
      expect(normalizeDoc(d)).toEqual(d);
    }
    const d = normalizeDoc({
      enter: 99,
      after: -1,
      gems: [
        { id: 'a', stone: '沒有', cut: '沒有', size: 9999, x: Number.NaN, look: { depth: -5 } },
        { id: 'a' },
        ...Array.from({ length: 20 }, () => ({})),
      ],
      paper: { kind: '沒有', color: 'red' },
      light: { kind: '沒有', alt: 0 },
    });
    expect(d.gems).toHaveLength(MAX_GEMS);
    expect(new Set(ids(d.gems)).size).toBe(MAX_GEMS);
    expect(d.gems[0]).toMatchObject({ stone: 'garnet', size: 180, x: 0 });
    expect(d.gems[0]?.look.depth).toBe(0);
    expect([d.enter, d.after, d.light.alt]).toEqual([8, 3, 15]);
    expect(d.paper.kind).toBe('plain');
    expect(imageIds(initialDoc())).toEqual([]);
  });
  it('換寶石：自己改過的名字與切工不動', () => {
    const g = gemFrom({ id: 'a', stone: 'garnet' });
    setStone(g, 'emerald');
    expect(g).toMatchObject({ name: '祖母綠', cut: 'emerald' });
    g.name = '小綠';
    g.cut = 'd20';
    setStone(g, 'pearl');
    expect(g).toMatchObject({ name: '小綠', cut: 'd20', stone: 'pearl' });
    const d = initialDoc();
    setEntry(d, d.gems[0]!, 'stroll');
    expect(d.enter).toBe(4.8);
  });
  it('匯出的大小與段落', () => {
    for (const aspect of ASPECTS)
      for (const format of ['png', 'gif', 'mp4']) {
        const { width, height } = viewSize({ aspect }, format);
        expect((width % 2) + (height % 2)).toBe(0);
        expect(Math.max(width, height) * 2).toBeLessThanOrEqual(MAX_SIDE);
      }
    const d = initialDoc();
    expect(spanOf(d, 'all')).toEqual({ from: 0, seconds: totalOf(d) });
    expect(spanOf(d, 'enter').seconds).toBe(spanOf(d, 'loop').from);
    const loop = spanOf(d, 'loop');
    expect(loop.from + loop.seconds).toBeCloseTo(totalOf(d));
  });
  it('四元數的長度固定是 1', () => {
    expect(Math.hypot(...turnBy([1, 2, 3], 0.7))).toBeCloseTo(1);
  });
});
