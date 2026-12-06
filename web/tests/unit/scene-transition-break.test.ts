/**
 * 場景轉換素材產生器：碎裂與燃燒 E58～E64（紙張燒盡、燒穿畫面、玻璃裂開、玻璃粉碎、白幕碎開、牆面龜裂、牆面崩塌；
 * 2026-12-05，規格 1.13、3.6.2）。
 * - 效果、分類、初始設定；依效果出現的設定（F22）、可以用的轉場方式（F38）、存檔修正（F65）；
 * - 每一種的頭尾：蓋上從透明開始、蓋滿結束；揭開反過來；只裂開的停在裂開的樣子（F87）；
 * - 紙張燃燒的方向、反向順序、掃過、蓋上再揭開的回程（第二條火線，F86）、不發光；
 * - 圖（F88）：燒過的地方、碎片帶著圖；沒選圖時和不給圖一樣；
 * - 同一個花紋編號畫面相同；牆面龜裂與牆面崩塌的裂痕相同；點陣化的小工具。
 */
import { describe, expect, it } from 'vitest';
import { glassPattern, wallPattern } from '@/tools/scene-transition/cracks';
import { CATEGORIES, EFFECTS, effectById } from '@/tools/scene-transition/effects';
import { FX_SHAPES } from '@/tools/scene-transition/fx';
import { FxLayer, fitCover, type PixelSource } from '@/tools/scene-transition/fxlayer';
import {
  applyEffect,
  exportFileName,
  modesOf,
  normalizeSettings,
  usesImage,
  visibleFields,
} from '@/tools/scene-transition/model';
import {
  mergeRuns,
  type PlanExtras,
  planOf,
  renderFrame,
  stepwiseRuns,
} from '@/tools/scene-transition/render';
import type { Settings } from '@/tools/scene-transition/settings';

const IDS = ['E58', 'E59', 'E60', 'E61', 'E62', 'E63', 'E64'] as const;

function frames(s: Settings, w = 160, h = 90, extras: PlanExtras = {}) {
  const plan = planOf(s, w, h, w / 1280, extras);
  return {
    plan,
    at(index: number) {
      const out = new Uint8ClampedArray(w * h * 4);
      renderFrame(plan, plan.frames[index < 0 ? plan.frames.length + index : index], null, out);
      return out;
    },
  };
}

/** 不透明度的平均（0～1）與全透明、全不透明的比例 */
function alphaStats(px: Uint8ClampedArray) {
  let sum = 0;
  let clear = 0;
  let full = 0;
  const n = px.length / 4;
  for (let i = 3; i < px.length; i += 4) {
    sum += px[i];
    if (px[i] === 0) clear++;
    if (px[i] === 255) full++;
  }
  return { mean: sum / n / 255, clear: clear / n, full: full / n };
}

const hexRgb = (c: string) => [1, 3, 5].map((i) => Number.parseInt(c.slice(i, i + 2), 16));

function expectSolid(px: Uint8ClampedArray, color: string, label: string) {
  const [r, g, b] = hexRgb(color);
  let bad = 0;
  for (let i = 0; i < px.length; i += 4)
    if (px[i + 3] !== 255 || px[i] !== r || px[i + 1] !== g || px[i + 2] !== b) bad++;
  expect(bad, label).toBe(0);
}

/** 一列（y 是 0～1）的平均不透明度 */
function rowAlpha(px: Uint8ClampedArray, w: number, h: number, v: number) {
  const y = Math.min(h - 1, Math.floor(v * h));
  let sum = 0;
  for (let x = 0; x < w; x++) sum += px[(y * w + x) * 4 + 3];
  return sum / w / 255;
}

/** 測試用的圖：橫條紋（每 8 px 換一次顏色） */
function stripes(w: number, h: number): PixelSource {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4;
      const k = ((x / 8) | 0) % 2;
      data[o] = k ? 220 : 30;
      data[o + 1] = k ? 40 : 200;
      data[o + 2] = 90;
      data[o + 3] = 255;
    }
  return { width: w, height: h, data };
}

const IMAGE_ID = 'a0123456789abcdef0123456';

describe('E58～E64：效果與分類', () => {
  it('64 種效果；E58～E64 在新的「碎裂與燃燒」類，形狀是 5 種', () => {
    expect(EFFECTS).toHaveLength(64);
    expect(CATEGORIES.at(-1)).toEqual({ id: 'break', label: '碎裂與燃燒' });
    expect(IDS.map((id) => effectById(id).category)).toEqual(Array(7).fill('break'));
    expect(IDS.map((id) => effectById(id).shape)).toEqual([
      'burn',
      'burn',
      'glassCrack',
      'glass',
      'glass',
      'wallCrack',
      'wallBreak',
    ]);
    expect([...FX_SHAPES].sort()).toEqual([
      'burn',
      'glass',
      'glassCrack',
      'wallBreak',
      'wallCrack',
    ]);
  });

  it('初始設定（本站自己定）與檔名', () => {
    const e58 = applyEffect(null, 'E58');
    expect([
      e58.mode,
      e58.color,
      e58.duration,
      e58.hold,
      e58.option,
      e58.direction,
      e58.glow,
    ]).toEqual(['cover', '#0b0806', 2, 0.5, 'direction', 'up', true]);
    expect(applyEffect(null, 'E59')).toMatchObject({ mode: 'reveal', option: 'center' });
    expect(applyEffect(null, 'E60')).toMatchObject({ color: '#ffffff', count: 16, centerY: 0.55 });
    expect(applyEffect(null, 'E61')).toMatchObject({
      mode: 'cover',
      color: '#000000',
      lineColor: '#ffffff',
      option: 'cracked',
    });
    expect(applyEffect(null, 'E62')).toMatchObject({
      mode: 'reveal',
      option: 'shatter',
      duration: 2,
    });
    expect(applyEffect(null, 'E63')).toMatchObject({ option: 'bang', count: 70, duration: 1.5 });
    expect(applyEffect(null, 'E64')).toMatchObject({
      mode: 'reveal',
      option: 'bang',
      duration: 2,
    });
    expect(exportFileName(applyEffect(null, 'E61'), 'webp')).toBe('玻璃粉碎.webp');
    /* 圖與裂痕的顏色跟著效果換回預設（4.5） */
    const withImage = { ...applyEffect(null, 'E58'), image: IMAGE_ID, lineColor: '#123456' };
    expect(applyEffect(withImage, 'E61')).toMatchObject({ image: '', lineColor: '#ffffff' });
    expect(applyEffect(withImage, 'E01')).toMatchObject({ image: '' });
  });

  it('依效果出現的設定（F22）', () => {
    const show = (id: string, p: Partial<Settings> = {}) =>
      [...visibleFields({ ...applyEffect(null, id), ...p })].sort();
    expect(show('E58')).toEqual(['direction', 'glowColor', 'image', 'option', 'seed', 'strength']);
    expect(show('E58', { option: 'center' })).toEqual([
      'center',
      'glowColor',
      'image',
      'option',
      'seed',
      'strength',
    ]);
    expect(show('E58', { option: 'spots', glow: false })).toEqual([
      'image',
      'option',
      'seed',
      'strength',
    ]);
    expect(show('E60')).toEqual(['center', 'count', 'seed', 'strength']);
    expect(show('E61')).toEqual(['center', 'count', 'image', 'lineColor', 'option', 'seed']);
    expect(show('E61', { option: 'shatter' })).toContain('strength');
    expect(show('E63')).toEqual(['center', 'count', 'glowColor', 'option', 'seed', 'strength']);
    expect(show('E64', { mode: 'reveal' })).toEqual(show('E63'));
    expect(IDS.filter((id) => usesImage({ effect: id }))).toEqual(['E58', 'E59', 'E61', 'E62']);
  });

  it('可以用的轉場方式（F38）；存檔修正', () => {
    expect(modesOf('E01')).toEqual(['cover', 'reveal', 'sweep', 'roundtrip']);
    expect(modesOf('E58')).toEqual(['cover', 'reveal', 'sweep', 'roundtrip']);
    expect(modesOf('E60')).toEqual(['cover']);
    expect(modesOf('E61')).toEqual(['cover', 'reveal']);
    expect(modesOf('E63')).toEqual(['cover']);
    expect(modesOf('E64')).toEqual(['reveal']);
    expect(normalizeSettings({ effect: 'E64', mode: 'cover' }).mode).toBe('reveal');
    expect(normalizeSettings({ effect: 'E61', mode: 'sweep' }).mode).toBe('cover');
    expect(normalizeSettings({ effect: 'E09', mode: 'sweep' }).mode).toBe('sweep');
    expect(
      normalizeSettings({ effect: 'E61', image: IMAGE_ID, lineColor: '#ABCDEF' }),
    ).toMatchObject({
      image: IMAGE_ID,
      lineColor: '#abcdef',
    });
    expect(
      normalizeSettings({ effect: 'E61', image: 'javascript:1', lineColor: 'red' }),
    ).toMatchObject({
      image: '',
      lineColor: '#ffffff',
    });
    expect(normalizeSettings({ effect: 'E63', count: 999, option: 'x' })).toMatchObject({
      count: 160,
      option: 'bang',
    });
    /* 讀存檔時數值夾在介面的範圍內（2026-12-06 驗證後補測） */
    const read = (effect: string, p: Record<string, unknown>) =>
      normalizeSettings({ ...applyEffect(null, effect), ...p });
    expect(read('E63', { count: 8 }).count).toBe(24);
    expect(read('E64', { count: 1000 }).count).toBe(160);
    expect(read('E64', { count: 70.6 }).count).toBe(71);
    expect(read('E64', { count: Number.NaN }).count).toBe(24);
    expect(read('E60', { count: 2 }).count).toBe(8);
    expect(read('E61', { count: 99 }).count).toBe(32);
    expect(read('E58', { strength: 500, softness: 0, centerX: 3, centerY: -1 })).toMatchObject({
      strength: 100,
      softness: 1,
      centerX: 1,
      centerY: 0,
    });
    expect(read('E62', { mode: 'roundtrip', option: 'cracked' })).toMatchObject({
      mode: 'cover',
      option: 'cracked',
    });
    /* 以前的存檔（沒有 lineColor、image）照讀 */
    expect(normalizeSettings({ effect: 'E09' })).toMatchObject({ lineColor: '#ffffff', image: '' });
  });
});

describe('頭尾（F87）', () => {
  for (const size of [
    [160, 90],
    [480, 270],
  ] as const) {
    it(`蓋上從透明開始、蓋滿結束；揭開反過來（${size[0]} × ${size[1]}）`, () => {
      const [w, h] = size;
      const e58 = applyEffect(null, 'E58');
      let f = frames(e58, w, h);
      expect(alphaStats(f.at(0)).clear).toBe(1);
      expectSolid(f.at(-1), e58.color, 'E58 最後一格');
      f = frames(applyEffect(null, 'E59'), w, h);
      expectSolid(f.at(0), '#0b0806', 'E59 第一格');
      expect(alphaStats(f.at(-1)).clear).toBe(1);
      /* 玻璃裂開：第一格透明，最後停在裂開的樣子（大部分透明） */
      f = frames(applyEffect(null, 'E60'), w, h);
      expect(alphaStats(f.at(0)).clear).toBe(1);
      const cracked = alphaStats(f.at(-1));
      expect(cracked.mean).toBeGreaterThan(0.01);
      expect(cracked.mean).toBeLessThan(0.35);
      /* 玻璃粉碎：第一格就是裂開的玻璃，最後整片顏色；揭開時最後透明 */
      const e61 = applyEffect(null, 'E61');
      f = frames(e61, w, h);
      expect(alphaStats(f.at(0)).mean).toBeCloseTo(cracked.mean, 1);
      expectSolid(f.at(-1), e61.color, 'E61 最後一格');
      f = frames({ ...e61, mode: 'reveal' }, w, h);
      expect(alphaStats(f.at(0)).full).toBeGreaterThan(0.95);
      expect(alphaStats(f.at(-1)).clear).toBe(1);
      f = frames(applyEffect(null, 'E62'), w, h);
      expectSolid(f.at(0), '#f4f4f2', 'E62 第一格');
      expect(alphaStats(f.at(-1)).clear).toBe(1);
      /* 牆面龜裂：第一格整面牆，最後是有裂縫的牆 */
      f = frames(applyEffect(null, 'E63'), w, h);
      expectSolid(f.at(0), '#0e0e10', 'E63 第一格');
      const wall = alphaStats(f.at(-1));
      expect(wall.mean).toBeGreaterThan(0.8);
      expect(wall.full).toBeLessThan(0.99);
      /* 牆面崩塌：第一格整面牆，最後全部透明 */
      f = frames(applyEffect(null, 'E64'), w, h);
      expectSolid(f.at(0), '#0e0e10', 'E64 第一格');
      expect(alphaStats(f.at(-1)).clear).toBe(1);
    });
  }

  it('只能用一種轉場方式的效果：存的轉場方式不對時照能用的畫（影格數也照能用的）', () => {
    const e64 = applyEffect(null, 'E64');
    const odd = { ...e64, mode: 'roundtrip' as const };
    const a = frames(e64);
    const b = frames(odd);
    expect(b.plan.frames.length).toBe(a.plan.frames.length);
    expect(b.at(30)).toEqual(a.at(30));
  });
});

describe('紙張燃燒（F86）', () => {
  it('沿方向：從下往上燒（下面先蓋）；反向順序時上面先', () => {
    const s = applyEffect(null, 'E58');
    const mid = frames(s).at(24);
    expect(rowAlpha(mid, 160, 90, 0.95)).toBeGreaterThan(0.9);
    expect(rowAlpha(mid, 160, 90, 0.05)).toBeLessThan(0.1);
    const rev = frames({ ...s, reverseOrder: true }).at(24);
    expect(rowAlpha(rev, 160, 90, 0.05)).toBeGreaterThan(0.9);
    expect(rowAlpha(rev, 160, 90, 0.95)).toBeLessThan(0.1);
  });

  it('從中心：中間先燒；揭開時中間先露出來', () => {
    const s = { ...applyEffect(null, 'E58'), option: 'center' };
    const mid = frames(s).at(18);
    const at = (px: Uint8ClampedArray, x: number, y: number) => px[(y * 160 + x) * 4 + 3];
    expect(at(mid, 80, 45)).toBe(255);
    expect(at(mid, 2, 2)).toBe(0);
    const rev = frames(applyEffect(null, 'E59')).at(18);
    expect(at(rev, 80, 45)).toBe(0);
    expect(at(rev, 2, 2)).toBe(255);
  });

  it('蓋上再揭開的回程是第二條火線把顏色燒掉（同一個方向，不是去程倒過來）', () => {
    const s = { ...applyEffect(null, 'E58'), mode: 'roundtrip' as const };
    const f = frames(s);
    const n = (f.plan.frames.length + 1) / 2;
    /* 去程停住的那一格整片顏色；回程的中間：下面（先燒的地方）已經透明、上面還是顏色 */
    expectSolid(f.at(n - 1), s.color, '回程開始');
    const back = f.at(n - 1 + Math.round(n / 2));
    expect(rowAlpha(back, 160, 90, 0.95)).toBeLessThan(0.1);
    expect(rowAlpha(back, 160, 90, 0.05)).toBeGreaterThan(0.9);
    expect(alphaStats(f.at(-1)).clear).toBe(1);
  });

  it('掃過：頭尾透明，中間有一段顏色', () => {
    const f = frames({ ...applyEffect(null, 'E58'), mode: 'sweep', bandWidth: 120 });
    expect(alphaStats(f.at(0)).clear).toBe(1);
    expect(alphaStats(f.at(-1)).clear).toBe(1);
    expect(alphaStats(f.at(24)).full).toBeGreaterThan(0.2);
  });

  it('邊緣發光關掉時沒有火線（沒有亮的像素）', () => {
    const hot = (px: Uint8ClampedArray) => {
      let n = 0;
      for (let i = 0; i < px.length; i += 4)
        if (px[i + 3] > 0 && px[i] > 200 && px[i + 1] > 120) n++;
      return n;
    };
    const s = applyEffect(null, 'E58');
    expect(hot(frames(s).at(24))).toBeGreaterThan(20);
    expect(hot(frames({ ...s, glow: false }).at(24))).toBe(0);
  });
});

describe('圖（F88）', () => {
  it('紙張燃燒：燒過的地方是圖；沒選圖（image 空）時不用給的圖', () => {
    const img = stripes(160, 90);
    const s = { ...applyEffect(null, 'E58'), image: IMAGE_ID };
    const last = frames(s, 160, 90, { image: img }).at(-1);
    expect(Array.from(last.subarray(0, 4))).toEqual([30, 200, 90, 255]);
    expect(Array.from(last.subarray(8 * 4, 8 * 4 + 4))).toEqual([220, 40, 90, 255]);
    const noId = frames({ ...s, image: '' }, 160, 90, { image: img }).at(-1);
    expectSolid(noId, s.color, '沒有選圖');
    /* 選了圖但讀不到（給 null）時用顏色 */
    expectSolid(frames(s, 160, 90, { image: null }).at(-1), s.color, '讀不到圖');
  });

  it('玻璃粉碎：蓋上時還在的玻璃是圖，最後是顏色；揭開時圖代替顏色', () => {
    const img = stripes(160, 90);
    const s = { ...applyEffect(null, 'E61'), image: IMAGE_ID };
    const f = frames(s, 160, 90, { image: img });
    const first = f.at(0);
    expect(alphaStats(first).full).toBeGreaterThan(0.9);
    expect(Array.from(first.subarray(0, 4))).toEqual([30, 200, 90, 255]);
    expectSolid(f.at(-1), s.color, '蓋上的最後一格');
    const r = frames({ ...s, mode: 'reveal' }, 160, 90, { image: img });
    expect(Array.from(r.at(0).subarray(8 * 4, 8 * 4 + 4))).toEqual([220, 40, 90, 255]);
    expect(alphaStats(r.at(-1)).clear).toBe(1);
  });

  it('圖會裁切填滿、置中成畫面大小（fitCover）', () => {
    const src = stripes(40, 40);
    const fit = fitCover(src, 32, 18);
    expect([fit.width, fit.height]).toEqual([32, 18]);
    expect(fit.data.length).toBe(32 * 18 * 4);
  });
});

describe('花紋與裂痕', () => {
  it('同一個花紋編號畫面相同，換編號就不同', () => {
    for (const id of IDS) {
      const s = applyEffect(null, id);
      const k = id === 'E60' || id === 'E63' ? -1 : 20;
      const a = frames(s).at(k);
      expect(frames(s).at(k), id).toEqual(a);
      expect(frames({ ...s, seed: 4321 }).at(k), id).not.toEqual(a);
    }
  });

  it('牆面龜裂與牆面崩塌：同一個撞擊點、碎塊數、花紋，裂痕一樣', () => {
    const o = { center: [0.5, 0.5] as const, cells: 70, seed: 7, unit: 1 };
    const a = wallPattern(640, 360, o);
    const b = wallPattern(640, 360, o);
    expect(a.segments).toEqual(b.segments);
    expect(wallPattern(640, 360, { ...o, seed: 8 }).segments).not.toEqual(a.segments);
    /* E63 停住的裂縫 ≒ E64 崩落前（一擊之後、震動停了）的裂縫（掉下來的小碎塊不算，九成五以上一樣） */
    const holes = (px: Uint8ClampedArray) => {
      const out: number[] = [];
      for (let i = 3; i < px.length; i += 4) if (px[i] < 128) out.push(i);
      return out;
    };
    const a63 = holes(frames({ ...applyEffect(null, 'E63'), glow: false }).at(-1));
    /* 第 12 格（進度約 0.26）：一擊之後、崩落（0.3）之前 */
    const e64 = frames({ ...applyEffect(null, 'E64'), glow: false }).at(12);
    const same = a63.filter((i) => e64[i] < 128).length;
    expect(a63.length).toBeGreaterThan(100);
    expect(same / a63.length).toBeGreaterThan(0.95);
  });

  it('玻璃裂開的最後一格 ＝ 玻璃粉碎（從裂開的樣子）的第一格：可以接著放', () => {
    const a = frames(applyEffect(null, 'E60'), 320, 180).at(-1);
    const b = frames(applyEffect(null, 'E61'), 320, 180).at(0);
    /* 完全透明的像素存的顏色不同（各自的「顏色」），只比看得到的 */
    let diff = 0;
    for (let i = 0; i < a.length; i += 4) {
      diff = Math.max(diff, Math.abs(a[i + 3] - b[i + 3]));
      if (a[i + 3] && b[i + 3])
        for (let k = 0; k < 3; k++) diff = Math.max(diff, Math.abs(a[i + k] - b[i + k]));
    }
    expect(diff).toBeLessThanOrEqual(1);
  });

  it('玻璃：碎片蓋滿整個畫面、裂痕分三段（由外往內），反向順序時倒過來', () => {
    const p = glassPattern(640, 360, {
      center: [0.5, 0.55],
      rays: 16,
      seed: 7,
      unit: 1,
      reverse: false,
    });
    const orders = new Set(p.segments.map((s) => s.order));
    expect([...orders].sort()).toEqual([0, 0.5, 1]);
    const outer = p.segments.filter((s) => s.order === 0);
    const inner = p.segments.filter((s) => s.order === 1);
    const avg = (xs: { near: number }[]) => xs.reduce((a, s) => a + s.near, 0) / xs.length;
    expect(avg(outer)).toBeGreaterThan(avg(inner));
    const r = glassPattern(640, 360, {
      center: [0.5, 0.55],
      rays: 16,
      seed: 7,
      unit: 1,
      reverse: true,
    });
    expect(avg(r.segments.filter((s) => s.order === 0))).toBeLessThan(
      avg(r.segments.filter((s) => s.order === 1)),
    );
    /* 碎片蓋滿畫面（外圈在畫面外；相鄰兩片的接縫是各一半的反鋸齒，所以看 0.45） */
    const layer = new FxLayer(640, 360);
    for (const q of p.pieces) layer.fillPolygon(q.pts, [255, 255, 255], 1);
    let holes = 0;
    for (let i = 0; i < layer.a.length; i++) if (layer.a[i] < 0.45) holes++;
    expect(holes / layer.a.length).toBeLessThan(0.002);
  });
});

describe('預覽的分段合併（2026-12-06）', () => {
  it('一格一格分段算的合併結果和一次算完（mergeRuns）相同', () => {
    for (const [id, p] of [
      ['E58', {}],
      ['E60', {}],
      ['E61', { mode: 'reveal' }],
      ['E63', {}],
      ['E64', { option: 'none' }],
      ['E01', {}],
      ['E07', {}],
      ['E42', {}],
    ] as const) {
      const plan = planOf({ ...applyEffect(null, id), ...p }, 96, 54, 96 / 1280);
      const job = stepwiseRuns(plan, null);
      let calls = 0;
      let runs = job.run(() => true);
      while (!runs) {
        calls++;
        runs = job.run(() => true);
      }
      expect(runs, id).toEqual(mergeRuns(plan, null));
      expect(calls, id).toBe(plan.frames.length - 1);
    }
  });
});

describe('FxLayer', () => {
  it('多邊形的覆蓋率、疊合與輸出', () => {
    const L = new FxLayer(20, 10);
    L.fillPolygon([2, 2, 12, 2, 12, 7, 2, 7], [255, 0, 0], 1);
    let area = 0;
    for (const a of L.a) area += a;
    expect(area).toBeCloseTo(50, 5);
    L.fillPolygon([2, 2, 12, 2, 12, 7, 2, 7], [0, 0, 255], 0.5);
    const out = new Uint8ClampedArray(20 * 10 * 4);
    L.toRgba(out, [9, 9, 9]);
    const i = (4 * 20 + 5) * 4;
    expect(Array.from(out.subarray(i, i + 4))).toEqual([128, 0, 128, 255]);
    /* 透明的像素存成 fallback 的顏色 */
    expect(Array.from(out.subarray(0, 4))).toEqual([9, 9, 9, 0]);
  });
});
