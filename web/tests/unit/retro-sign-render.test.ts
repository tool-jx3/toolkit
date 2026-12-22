/**
 * 懷舊招牌產生器：真的畫出來（node-canvas；小的倍率）。
 * 同樣的設定每次一樣、倍率只改解析度、透明的光暈不切邊也不變黑、晚上會發光的才亮、只重畫有改到的層。
 */
import { describe, expect, it } from 'vitest';
import type { Canvas } from '@/tools/retro-sign/draw/kit';
import { grain, noiseRow } from '@/tools/retro-sign/draw/noise';
import { type Doc, KINDS, type Kind, newDoc } from '@/tools/retro-sign/model';
import { SAMPLES } from '@/tools/retro-sign/samples';
import { buildScene, Painter, paintFrame, planScene } from '@/tools/retro-sign/scene';
import type { Letters } from '@/tools/retro-sign/text';
import { nodeCanvas } from '../helpers/nodeCanvas';

const nc = await nodeCanvas();

const L: Letters = {
  face: { family: 'sans-serif', weight: 700, generic: 'sans-serif' },
  swap: new Map(),
};

/** node-canvas 沒有 Path2D，圖案（實心的那種）留給 e2e */
const make = (kind: Kind, p: Partial<Doc> = {}): Doc => ({
  ...newDoc(),
  kind,
  name: '月光堂',
  sub: '純喫茶',
  notes: '咖啡',
  icon: 'none',
  age: 60,
  wall: 'none',
  time: 'night',
  ...p,
});

const on = () => 1;
const pixels = (c: Canvas): Uint8ClampedArray =>
  (c.getContext('2d') as OffscreenCanvasRenderingContext2D).getImageData(0, 0, c.width, c.height)
    .data;
const picture = (d: Doc, scale = 0.16, levels: (c: number) => number = on): Canvas =>
  paintFrame(buildScene(planScene(d, L, L), scale), levels);

/** 平均亮度（乘上不透明度） */
function light(px: Uint8ClampedArray): number {
  let sum = 0;
  for (let i = 0; i < px.length; i += 4)
    sum += ((px[i] + px[i + 1] + px[i + 2]) / 3) * (px[i + 3] / 255);
  return sum / (px.length / 4);
}

describe('雜訊', () => {
  it('大致平均分布、連續、同樣的種子同樣的值', () => {
    const row = new Float32Array(4000);
    grain(5, 1, { size: 40 })(row, row.length, 0, 77, 1);
    const mean = row.reduce((a, b) => a + b, 0) / row.length;
    expect(mean).toBeGreaterThan(0.35);
    expect(mean).toBeLessThan(0.65);
    expect(Math.min(...row)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...row)).toBeLessThanOrEqual(1);
    for (let i = 1; i < row.length; i++) expect(Math.abs(row[i] - row[i - 1])).toBeLessThan(0.3);
    /* 超出雜訊圖就接續 */
    const [a, b] = [new Float32Array(64), new Float32Array(64)];
    noiseRow(a, 64, 1000.25, 9.5, 1);
    noiseRow(b, 64, 1000.25 - 1024, 9.5 + 1024, 1);
    expect(a).toEqual(b);
  });

  it('每像素幾單位不同時，同一個位置的值一樣（倍率只改解析度）', () => {
    const g = grain(8, 2, { size: 60, sy: 3 });
    const a = new Float32Array(100);
    const b = new Float32Array(200);
    g(a, 100, 10, 33, 1);
    g(b, 200, 10, 33, 0.5);
    for (let i = 0; i < 100; i++) expect(b[i * 2]).toBeCloseTo(a[i], 4);
  });
});

describe.runIf(nc)('畫出來', () => {
  it.each(KINDS)('%s：同樣的設定畫兩次逐位元組相同，換種子不一樣', (kind) => {
    const d = make(kind, { wall: 'plaster' });
    const a = pixels(picture(d));
    expect(pixels(picture(structuredClone(d)))).toEqual(a);
    expect(pixels(picture({ ...d, seed: d.seed + 1 }))).not.toEqual(a);
  });

  it.each(KINDS)('%s：全新和廢墟看得出差別，中間慢慢變', (kind) => {
    const at = (age: number) => pixels(picture(make(kind, { age, time: 'day' })));
    const base = at(0);
    const far = (px: Uint8ClampedArray) => {
      let sum = 0;
      for (let i = 0; i < px.length; i++) sum += Math.abs(px[i] - base[i]);
      return sum / px.length;
    };
    const [some, much, most] = [30, 65, 100].map((v) => far(at(v)));
    expect(some).toBeGreaterThan(0.05);
    expect(much).toBeGreaterThan(some);
    expect(most).toBeGreaterThan(much);
  });

  it.each(KINDS)('%s：放大兩倍再縮回來，和原來的差不多（鏽斑、紋路的位置不變）', (kind) => {
    const d = make(kind, { time: 'day' });
    const a = picture(d, 0.2);
    const b = picture(d, 0.4);
    const small = nc?.createCanvas(a.width, a.height) as OffscreenCanvas;
    const x = small.getContext('2d') as OffscreenCanvasRenderingContext2D;
    x.imageSmoothingQuality = 'high';
    x.drawImage(b as OffscreenCanvas, 0, 0, a.width, a.height);
    const [p, q] = [pixels(a), pixels(small)];
    let sum = 0;
    let n = 0;
    for (let i = 0; i < p.length; i += 4) {
      if (p[i + 3] < 250 || q[i + 3] < 250) continue;
      n++;
      sum +=
        (Math.abs(p[i] - q[i]) + Math.abs(p[i + 1] - q[i + 1]) + Math.abs(p[i + 2] - q[i + 2])) / 3;
    }
    expect(n).toBeGreaterThan(1000);
    expect(sum / n).toBeLessThan(16);
  });

  it.each(['lightbox', 'side', 'neon', 'lantern'] as const)(
    '%s：透明背景的光暈在圖的邊緣剛好沒有，半透明的地方不發黑',
    (kind) => {
      for (const angle of [0, 24]) {
        const c = picture(make(kind, { angle }), 0.25);
        const px = pixels(c);
        const { width: w, height: h } = c;
        let edge = 0;
        for (let x = 0; x < w; x++)
          for (const y of [0, h - 1]) edge = Math.max(edge, px[(y * w + x) * 4 + 3]);
        for (let y = 0; y < h; y++)
          for (const x of [0, w - 1]) edge = Math.max(edge, px[(y * w + x) * 4 + 3]);
        expect(edge).toBeLessThanOrEqual(2);
        /* 光暈（招牌的範圍以外）：淡淡的地方也是亮的顏色 */
        const { area, piece } = planScene(make(kind, { angle }), L, L);
        const inside = (x: number, y: number) =>
          Math.abs(x / w - 0.5) < (piece.bounds.w / area.w) * 0.55 &&
          Math.abs(y / h - 0.5) < (piece.bounds.h / area.h) * 0.55;
        let glow = 0;
        let dark = 0;
        for (let i = 0; i < px.length; i += 4) {
          const a = px[i + 3];
          const n = i / 4;
          if (a < 12 || a > 200 || inside(n % w, Math.floor(n / w))) continue;
          glow++;
          if (Math.max(px[i], px[i + 1], px[i + 2]) < 120) dark++;
        }
        expect(glow).toBeGreaterThan(400);
        expect(dark / glow).toBeLessThan(0.01);
      }
    },
  );

  it('晚上：會發光的比燈全關時亮很多；不發光的加一盞燈才亮', () => {
    for (const kind of ['lightbox', 'neon', 'lantern', 'side'] as const) {
      const d = make(kind, { wall: 'plaster', age: 20 });
      const lit = light(pixels(picture(d)));
      const off = light(pixels(picture(d, 0.16, () => 0)));
      expect(lit).toBeGreaterThan(off * 1.25);
      /* 白天不開燈 */
      const day = { ...d, time: 'day' as const };
      expect(pixels(picture(day))).toEqual(pixels(picture(day, 0.16, () => 0)));
    }
    const plate = make('enamel', { wall: 'boards', age: 20 });
    const plain = light(pixels(picture(plate)));
    expect(light(pixels(picture({ ...plate, spot: true })))).toBeGreaterThan(plain * 1.2);
  });

  it('壞掉的字：只有那個字的地方暗下來', () => {
    const d = make('lightbox', { age: 0, sub: '', notes: '' });
    const all = pixels(picture(d));
    const broken = pixels(picture({ ...d, lamps: { 1: 'dead' } }));
    const c = picture(d);
    const drop = (from: number, to: number) => {
      let sum = 0;
      for (let y = Math.floor(c.height * 0.35); y < c.height * 0.65; y++)
        for (let x = Math.floor(c.width * from); x < c.width * to; x++)
          sum += all[(y * c.width + x) * 4] - broken[(y * c.width + x) * 4];
      return sum / ((to - from) * c.width * c.height * 0.3);
    };
    expect(drop(0.47, 0.53)).toBeGreaterThan(60);
    expect(drop(0.22, 0.28)).toBeLessThan(25);
    expect(drop(0.72, 0.78)).toBeLessThan(25);
  });

  it('布簾的開衩只把布分開，不會切掉字：字的墨不會少', () => {
    /* 三個字排在四片布上，開衩一定穿過字 */
    const d = make('noren', { age: 0, time: 'day', sub: '', notes: '' });
    const ink = (cloths: number) => {
      const x = structuredClone(d);
      x.looks.noren.cloths = cloths;
      const px = pixels(picture(x, 0.3));
      let n = 0;
      for (let i = 0; i < px.length; i += 4) if (px[i + 3] > 200 && px[i] > 150) n++;
      return n;
    };
    const three = ink(3);
    expect(Math.abs(ink(4) - three) / three).toBeLessThan(0.08);
  });

  it('只重畫有改到的：改時間不重畫材質，改燈不重畫牆', () => {
    const p = new Painter();
    const d = make('lightbox', { wall: 'brick' });
    p.build(planScene(d, L, L), 0.1);
    expect(p.fresh).toContain('made');
    const dusk = planScene({ ...d, time: 'dusk' }, L, L);
    expect(p.warm(dusk, 0.1)).toBe(true);
    p.build(dusk, 0.1);
    expect(p.fresh).toEqual(['sky', 'shade']);
    p.build(planScene({ ...d, time: 'dusk', lamps: { 0: 'dead' } }, L, L), 0.1);
    expect(p.fresh).toEqual(['glow']);
    expect(p.warm(planScene({ ...d, age: 61 }, L, L), 0.1)).toBe(false);
  });

  it('範本都畫得出來（圖案先拿掉）', () => {
    for (const s of SAMPLES) {
      const c = picture({ ...s.doc, icon: 'none' }, 0.06);
      expect(light(pixels(c))).toBeGreaterThan(1);
    }
  });
});
