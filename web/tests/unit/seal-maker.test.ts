/** 印章產生器：印面排版、印泥與火漆的像素、放大後不變、換種類、讀回壞資料 */
import { describe, expect, it } from 'vitest';
import type { Shape } from '@/core/vector';
import { sealPicture } from '@/tools/seal-maker/art';
import { inkPixels } from '@/tools/seal-maker/ink';
import { initialDoc, KINDS, normalize, type SealDoc, switchKind } from '@/tools/seal-maker/model';
import { waxPixels, waxRadius } from '@/tools/seal-maker/wax';

type Text = Extract<Shape, { type: 'text' }>;
const flat = (items: readonly Shape[]): Shape[] =>
  items.flatMap((s) => (s.type === 'group' ? flat(s.items) : [s]));
const textsOf = (d: SealDoc) =>
  flat(sealPicture(d).items).filter((s): s is Text => s.type === 'text');
const kind = (k: SealDoc['kind'], part: Partial<SealDoc> = {}): SealDoc => {
  const d = initialDoc();
  switchKind(d, k);
  return { ...d, ...part };
};

describe('印面', () => {
  it('六種都畫得出來，字沒有少', () => {
    for (const k of KINDS) {
      const d = kind(k);
      const p = sealPicture(d);
      expect(p.width).toBeGreaterThan(200);
      expect(JSON.stringify(p)).not.toMatch(/null/);
    }
    expect(
      textsOf(kind('round'))
        .map((t) => t.text)
        .join(''),
    ).toBe('北谷縣立精神療養院病歷專用章');
  });
  it('方印由上往下、由右往左', () => {
    const group = sealPicture(kind('square', { main: '北谷縣印', angle: 0 })).items[0]!;
    if (group.type !== 'group') throw new Error();
    const at = group.items
      .filter((s) => s.type === 'group')
      .map(
        (g) => (g.type === 'group' ? { x: g.x!, y: g.y!, t: (g.items[0] as Text).text } : null)!,
      );
    expect(at.map((a) => a.t).join('')).toBe('北谷縣印');
    expect(at[0]!.x).toBeGreaterThan(at[2]!.x);
    expect(at[0]!.y).toBeLessThan(at[1]!.y);
    expect(at[0]!.x).toBe(at[1]!.x);
  });
  it('弧形的字太長會縮小、不會繞過頭', () => {
    const long = textsOf(kind('round', { top: '很'.repeat(40), bottom: '章' }));
    const short = textsOf(kind('round', { top: '短章', bottom: '章' }));
    expect(long[0]!.size).toBeLessThan(short[0]!.size);
    for (const t of long.slice(0, 40)) expect(Math.abs(t.rotate!)).toBeLessThan(110);
  });
  it('歪斜之後畫布變大，字不會被切掉', () => {
    const a = sealPicture(kind('rect', { angle: 0 }));
    const b = sealPicture(kind('rect', { angle: 30 }));
    expect(b.height).toBeGreaterThan(a.height);
  });
});

/** 中間一個黑色方塊 */
function block(size: number, scale: number): Uint8ClampedArray {
  const n = size * scale;
  const px = new Uint8ClampedArray(n * n * 4);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++)
      if (x > n * 0.2 && x < n * 0.8 && y > n * 0.2 && y < n * 0.8) px[(y * n + x) * 4 + 3] = 255;
  return px;
}
const cover = (px: Uint8ClampedArray) => {
  let s = 0;
  for (let i = 3; i < px.length; i += 4) s += px[i]!;
  return s / (px.length / 4) / 255;
};

describe('印泥', () => {
  const base = { color: '#c5262c', lack: 0, spread: 0, rough: 0, press: 0, density: 100, seed: 3 };
  const run = (part: Partial<typeof base>, scale = 1) => {
    const px = block(160, scale);
    inkPixels(px, 160 * scale, 160 * scale, scale, { ...base, ...part });
    return px;
  };
  it('顏色是選的顏色，外面是透明的', () => {
    const px = run({});
    const mid = (80 * 160 + 80) * 4;
    expect([...px.slice(mid, mid + 3)]).toEqual([197, 38, 44]);
    expect(px[mid + 3]).toBeGreaterThan(180);
    expect(px[3]).toBe(0);
  });
  it('缺墨越多越空、暈開會變粗、蓋歪會變淡', () => {
    const plain = cover(run({}));
    expect(cover(run({ lack: 50 }))).toBeLessThan(plain);
    expect(cover(run({ lack: 100 }))).toBeLessThan(cover(run({ lack: 50 })));
    expect(cover(run({ spread: 100 }))).toBeGreaterThan(plain);
    expect(cover(run({ press: 100 }))).toBeLessThan(plain);
  });
  it('同一個種子同樣的痕跡，換種子不一樣；放大兩倍的樣子差不多', () => {
    const o = { lack: 60, rough: 40, press: 40 };
    expect(run(o)).toEqual(run(o));
    expect(run({ ...o, seed: 4 })).not.toEqual(run(o));
    const [a, b] = [run(o), run(o, 2)];
    let diff = 0;
    for (let y = 0; y < 160; y++)
      for (let x = 0; x < 160; x++) {
        let s = 0;
        for (const [i, j] of [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
        ])
          s += b[((y * 2 + j!) * 320 + x * 2 + i!) * 4 + 3]!;
        diff += Math.abs(s / 4 - a[(y * 160 + x) * 4 + 3]!) / 255;
      }
    expect(diff / 25600).toBeLessThan(0.05);
  });
});

describe('火漆', () => {
  it('邊緣繞一圈接得起來，不超出畫布', () => {
    for (const seed of [1, 2, 3, 99])
      for (const edge of [0, 50, 100]) {
        expect(waxRadius(0, edge, seed)).toBeCloseTo(waxRadius(Math.PI * 2, edge, seed), 6);
        for (let a = 0; a < 6.3; a += 0.05) {
          const r = waxRadius(a, edge, seed);
          expect(r).toBeGreaterThan(185);
          expect(r).toBeLessThan(312);
        }
      }
  });
  it('中間不透明、角落透明；關掉影子沒有黑邊', () => {
    const n = 320;
    const px = new Uint8ClampedArray(n * n * 4);
    waxPixels(px, n, n, 0.5, {
      color: '#8e1b22',
      edge: 40,
      sunk: false,
      gloss: 0,
      shadow: false,
      seed: 1,
    });
    const mid = (160 * n + 160) * 4;
    expect(px[mid + 3]).toBe(255);
    /* 平的地方就是選的顏色 */
    expect(Math.abs(px[mid]! - 0x8e)).toBeLessThan(12);
    expect(px[3]).toBe(0);
  });
});

describe('設定', () => {
  it('換種類：沒改過的換成新的預設，自己打的留著', () => {
    const d = initialDoc();
    d.top = '我的醫院';
    switchKind(d, 'date');
    expect(d.top).toBe('我的醫院');
    expect(d.bottom).toBe('收發室');
    for (const k of [...KINDS, 'round'] as const) switchKind(d, k);
    expect(d.top).toBe('我的醫院');
    expect(d.main).toBe('');
    expect(d.color).toBe(initialDoc().color);
    d.color = '#123456';
    switchKind(d, 'wax');
    expect(d.color).toBe('#123456');
  });
  it('讀回壞資料', () => {
    expect(normalize(null).kind).toBe('round');
    expect(normalize({ kind: 'post', angle: 999, emblem: null, font: 3 })).toMatchObject({
      kind: 'post',
      angle: 90,
      emblem: null,
    });
    const d = kind('wax');
    expect(normalize(JSON.parse(JSON.stringify(d)))).toEqual(d);
  });
});
