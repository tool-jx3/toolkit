/**
 * 線條抖動產生器（line-boil）的引擎：設定的整理、作業圖、分析、每一張的畫法、雜訊的強度（規格 3）。
 */
import { describe, expect, it } from 'vitest';
import { boxBlurPlane } from '@/core/image/filters';
import { simplex2 } from '@/core/timeline';
import { analyze, ensureFill, ensureSketch } from '@/tools/line-boil/analysis';
import {
  clearNoiseCache,
  focusOf,
  GRAIN_TILE,
  grainTile,
  NOISE_GAIN,
  noiseSeed,
  renderFrame,
  wobbleField,
} from '@/tools/line-boil/frame';
import {
  applyPreset,
  type BoilParams,
  DEFAULT_PARAMS,
  defaultSettings,
  frameAt,
  newSeed,
  normalizeSettings,
  PRESETS,
  restoreDefaults,
  STROKE_SIZE,
} from '@/tools/line-boil/model';
import {
  contentSize,
  isCutout,
  LiveStroke,
  strokesToMask,
  toSource,
  toWork,
} from '@/tools/line-boil/work';

/** 透明背景上一個黑框的圓（圓內淺色），w × h */
function disc(w: number, h: number, r = Math.min(w, h) * 0.32, line = 4): Uint8ClampedArray {
  const out = new Uint8ClampedArray(w * h * 4);
  const cx = w / 2;
  const cy = h / 2;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
      const o = (y * w + x) * 4;
      if (d > r) continue;
      const ink = d > r - line;
      out[o] = ink ? 30 : 240;
      out[o + 1] = ink ? 28 : 200;
      out[o + 2] = ink ? 26 : 150;
      out[o + 3] = 255;
    }
  }
  return out;
}

const still = (p: Partial<BoilParams> = {}): BoilParams => ({
  ...DEFAULT_PARAMS,
  wobble: 0,
  grain: 0,
  breath: 0,
  sway: 0,
  ...p,
});

describe('設定', () => {
  it('預設值照原作（規格 3.1）', () => {
    const s = defaultSettings();
    expect(s.params).toMatchObject({
      mode: 'outline',
      frames: 3,
      fps: 8,
      wobble: 2.3,
      wave: 36,
      grain: 0.75,
      breath: 0.35,
      sway: 0.25,
      focus: 0.8,
      shift: 3.4,
      ink: '#1f1e1c',
      pickup: 0.24,
      tint: 0.16,
    });
    expect(s.seed).toBe(2026);
    expect(s.backdrop).toBe('clear');
    expect(s.maxSide).toBe(800);
    expect(s.preset).toBe('soft');
  });

  it('整理：夾在範圍內、不認得的值回到預設、壞掉的筆畫丟掉', () => {
    const s = normalizeSettings({
      params: { mode: 'x', frames: 9, fps: 1, wobble: -3, wave: 12.4, ink: 'red', pickup: 0.555 },
      seed: 1e9,
      backdrop: 'paper',
      backdropColor: '#ABCDEF',
      maxSide: 777,
      image: { id: 'a', name: 'cat', width: 10, height: 0 },
      strokes: [
        { points: [1, 2, 3] },
        { points: 'no' },
        { erase: true, size: 4, soft: 30, points: [1, 1] },
      ],
    });
    expect(s.params.mode).toBe('outline');
    expect(s.params.frames).toBe(6);
    expect(s.params.fps).toBe(3);
    expect(s.params.wobble).toBe(0);
    expect(s.params.wave).toBe(12);
    expect(s.params.ink).toBe('#1f1e1c');
    expect(s.params.pickup).toBe(0.55);
    expect(s.seed).toBe(99_999);
    expect(s.backdrop).toBe('paper');
    expect(s.backdropColor).toBe('#abcdef');
    expect(s.maxSide).toBe(800);
    expect(s.image).toBeNull();
    expect(s.strokes).toHaveLength(2);
    expect(s.strokes[0].points).toEqual([1, 2]);
    expect(s.strokes[1]).toEqual({ erase: true, size: 4, soft: 30, points: [1, 1] });
  });

  it('預設集：6 組、參數照原作；套用時背景跟著換（鉛筆原畫＝紙色），種子不動', () => {
    expect(PRESETS.map((p) => p.id)).toEqual([
      'soft',
      'sticker',
      'portrait',
      'retro',
      'pencil',
      'burst',
    ]);
    const burst = PRESETS[5];
    expect(burst.params).toMatchObject({ frames: 4, fps: 12, wobble: 4.8, wave: 26, grain: 1.65 });
    const s = defaultSettings();
    s.seed = 1234;
    s.backdrop = 'white';
    applyPreset(s, PRESETS[4]);
    expect(s.params.mode).toBe('lineart');
    expect(s.params.ink).toBe('#243b6b');
    expect(s.backdrop).toBe('paper');
    expect(s.seed).toBe(1234);
    expect(s.preset).toBe('pencil');
    applyPreset(s, PRESETS[1]);
    expect(s.backdrop).toBe('clear');
    expect(s.params.mode).toBe('whole');
  });

  it('回到預設：參數、背景、種子回到開頁時；圖、長邊上限、筆畫不動', () => {
    const s = defaultSettings();
    s.params.wobble = 9;
    s.seed = 5;
    s.backdrop = 'color';
    s.maxSide = 1600;
    s.strokes = [{ erase: false, size: 3, soft: 50, points: [1, 1] }];
    restoreDefaults(s);
    expect(s.params).toEqual(DEFAULT_PARAMS);
    expect(s.seed).toBe(2026);
    expect(s.backdrop).toBe('clear');
    expect(s.maxSide).toBe(1600);
    expect(s.strokes).toHaveLength(1);
  });

  it('第幾張：每秒張數決定、循環', () => {
    const p = { frames: 3, fps: 8 };
    expect([0, 0.124, 0.125, 0.25, 0.375, 0.5].map((t) => frameAt(t, p))).toEqual([
      0, 0, 1, 2, 0, 1,
    ]);
    expect(newSeed(() => 0)).toBe(1000);
    expect(newSeed(() => 0.99999)).toBe(9999);
  });
});

describe('作業圖', () => {
  it('長邊上限：等比縮小、每邊至少 16 px；原尺寸最多 800 萬像素', () => {
    expect(contentSize(1000, 500, 800)).toEqual({ width: 800, height: 400 });
    expect(contentSize(400, 300, 800)).toEqual({ width: 400, height: 300 });
    expect(contentSize(4000, 20, 512)).toEqual({ width: 512, height: 16 });
    expect(contentSize(3000, 3000, 0)).toEqual({ width: 2828, height: 2828 });
    expect(contentSize(2000, 1000, 0)).toEqual({ width: 2000, height: 1000 });
  });

  it('去背的圖：四邊透明的點超過 25 %', () => {
    const w = 40;
    const h = 40;
    expect(isCutout(disc(w, h), w, h)).toBe(true);
    const opaque = new Uint8ClampedArray(w * h * 4).fill(255);
    expect(isCutout(opaque, w, h)).toBe(false);
  });

  it('筆畫的座標：原圖 ↔ 作業圖', () => {
    const g = { width: 124, height: 84, pad: 12, contentWidth: 100, contentHeight: 60, scale: 0.5 };
    expect(toWork(g, 40, 20)).toEqual([32, 22]);
    expect(toSource(g, 32, 22)).toEqual([40, 20]);
    const m = strokesToMask([{ erase: false, size: 20, soft: 0, points: [40, 20] }], g);
    expect(m?.[22 * 124 + 32]).toBe(255);
    expect(m?.[0]).toBe(0);
    expect(strokesToMask([], g)).toBeNull();
  });
});

describe('固定筆刷：畫的當下和重新建出來的遮罩逐位元組相同', () => {
  /* 縮放不是整數、四周留白，滑鼠的座標有小數 */
  const g = {
    width: 241,
    height: 187,
    pad: 12,
    contentWidth: 217,
    contentHeight: 163,
    scale: 0.37,
  };
  const path = (k: number) =>
    Array.from({ length: 14 }, (_, i) => [30.37 + i * 13.913 + k, 41.21 + Math.sin(i + k) * 33.77]);

  /** 照預覽的做法畫一筆（在 base 的複本上），回傳畫好的遮罩與要存的筆畫 */
  function liveStroke(
    base: Uint8Array | null,
    opts: { erase: boolean; size: number; soft: number },
    k = 0,
  ) {
    const mask = base ? new Uint8Array(base) : new Uint8Array(g.width * g.height);
    const live = new LiveStroke(mask, g, opts);
    for (const [x, y] of path(k)) live.add(x, y);
    return live;
  }

  for (const soft of [0, 75]) {
    it(`塗（柔邊 ${soft} %）`, () => {
      const live = liveStroke(null, { erase: false, size: 37, soft });
      const rebuilt = strokesToMask([live.data], g);
      expect(rebuilt).toEqual(live.mask);
      /* 存檔、讀回（JSON 來回、整理）之後也相同 */
      const back = normalizeSettings(JSON.parse(JSON.stringify({ strokes: [live.data] }))).strokes;
      expect(back).toEqual([live.data]);
      expect(strokesToMask(back, g)).toEqual(live.mask);
    });

    it(`塗再擦（柔邊 ${soft} %）`, () => {
      const paint = liveStroke(null, { erase: false, size: 52, soft });
      const erase = liveStroke(paint.mask, { erase: true, size: 23, soft }, 3);
      expect(erase.mask.some((v, i) => v !== paint.mask[i])).toBe(true);
      expect(strokesToMask([paint.data, erase.data], g)).toEqual(erase.mask);
    });
  }

  it('筆畫的直徑：存原圖 px、取到 0.1，讀回時夾在 4～1920', () => {
    expect(STROKE_SIZE).toEqual({ min: 4, max: 1920 });
    const live = new LiveStroke(new Uint8Array(g.width * g.height), g, {
      erase: false,
      size: 56,
      soft: 75,
    });
    expect(live.data.size).toBe(151.4);
    const s = normalizeSettings({
      strokes: [
        { size: 9999, points: [1, 1] },
        { size: 1, points: [1, 1] },
        { size: 12.345, points: [1, 1] },
        { size: 'x', points: [1, 1] },
      ],
    });
    expect(s.strokes.map((x) => x.size)).toEqual([1920, 4, 12.3, 56]);
  });
});

describe('分析', () => {
  const W = 96;
  const H = 96;
  const img = { width: W, height: H, rgba: disc(W, H) };

  it('方框模糊（共用）：常數不變、半徑 0 是複本', () => {
    const p = new Float32Array(30).fill(0.5);
    expect([...boxBlurPlane(p, 6, 5, 2)].every((v) => Math.abs(v - 0.5) < 1e-6)).toBe(true);
    const q = new Float32Array([1, 2, 3, 4]);
    expect([...boxBlurPlane(q, 2, 2, 0)]).toEqual([1, 2, 3, 4]);
  });

  it('邊緣比重：線上高、塗色的中心低；外框的法線朝外', () => {
    const a = analyze(img);
    const r = Math.min(W, H) * 0.32;
    const at = (x: number, y: number) => y * W + x;
    const rim = at(Math.round(W / 2 + r - 1), H / 2);
    expect(a.edge[rim]).toBeGreaterThan(0.9);
    expect(a.edge[at(W / 2, H / 2)]).toBeLessThan(0.2);
    /* 右邊的外框：法線朝右（往外、往亮的地方） */
    const edgeX = Math.round(W / 2 + r);
    expect(a.nx[at(edgeX, H / 2)]).toBeGreaterThan(0.9);
  });

  it('線稿訊號、墨線比重與塗色層：線上高、塗色裡低；塗色層把墨線底下補成塗色', () => {
    const a = analyze(img);
    const sk = ensureSketch(a);
    const fill = ensureFill(a);
    const r = Math.min(W, H) * 0.32;
    const rim = (H / 2) * W + Math.round(W / 2 + r - 2);
    const mid = (H / 2) * W + W / 2;
    expect(sk[rim]).toBeGreaterThan(0.6);
    expect(sk[mid]).toBeLessThan(0.1);
    expect(a.ink?.[rim]).toBeGreaterThan(0.5);
    expect(a.ink?.[mid]).toBe(0);
    /* 墨線內側的像素：塗色層的顏色比原圖亮（補進了淺色） */
    const inner = (H / 2) * W + Math.round(W / 2 + r - 3);
    expect(fill.r[inner] / (fill.a[inner] / 255)).toBeGreaterThan(100);
  });
});

describe('每一張', () => {
  const W = 80;
  const H = 64;
  const rgba = disc(W, H);
  const a = analyze({ width: W, height: H, rgba });

  it('沒有任何位移時，輪廓優先與全體抖動畫出原圖（預乘取樣不改顏色）', () => {
    for (const mode of ['outline', 'whole'] as const) {
      const out = renderFrame(a, still({ mode }), 2026, 0);
      expect(out).toEqual(rgba);
    }
  });

  it('同樣的設定畫出同樣的圖；換種子、換張就不同', () => {
    clearNoiseCache();
    const p = { ...DEFAULT_PARAMS };
    const a1 = renderFrame(a, p, 2026, 1);
    clearNoiseCache();
    const a2 = renderFrame(a, p, 2026, 1);
    expect(a2).toEqual(a1);
    expect(renderFrame(a, p, 2027, 1)).not.toEqual(a1);
    expect(renderFrame(a, p, 2026, 2)).not.toEqual(a1);
  });

  it('固定筆刷塗滿的地方完全不動（連紙的晃動也不動）', () => {
    const mask = new Uint8Array(W * H).fill(255);
    const out = renderFrame(a, { ...DEFAULT_PARAMS, wobble: 6, sway: 2, grain: 2 }, 7, 0, { mask });
    expect(out).toEqual(rgba);
  });

  it('線稿化：線上是墨色、塗色只留淡彩；透明處透明', () => {
    const out = renderFrame(a, still({ mode: 'lineart', ink: '#102030', tint: 0 }), 1, 0);
    const r = Math.min(W, H) * 0.32;
    const rim = ((H / 2) * W + Math.round(W / 2 + r - 2)) * 4;
    expect([out[rim], out[rim + 1], out[rim + 2]]).toEqual([16, 32, 48]);
    expect(out[rim + 3]).toBeGreaterThan(200);
    const mid = ((H / 2) * W + W / 2) * 4;
    expect(out[mid + 3]).toBe(0);
    expect(out[3]).toBe(0);
  });

  it('手繪色偏：沒有位移時畫出原圖的樣子（墨線疊在補過的塗色上）', () => {
    const out = renderFrame(a, still({ mode: 'split', shift: 0 }), 1, 0);
    let diff = 0;
    for (let i = 0; i < out.length; i += 4)
      diff = Math.max(diff, Math.abs(out[i + 3] - rgba[i + 3]));
    expect(diff).toBeLessThan(40);
  });

  it('輪廓集中度：全體抖動 0、手繪色偏與線稿化打 45 折', () => {
    const p = { ...DEFAULT_PARAMS, focus: 0.8 };
    expect(focusOf({ ...p, mode: 'outline' })).toBe(0.8);
    expect(focusOf({ ...p, mode: 'whole' })).toBe(0);
    expect(focusOf({ ...p, mode: 'split' })).toBeCloseTo(0.36);
  });
});

describe('雜訊', () => {
  it('simplex 乘上倍率之後 RMS ≈ 0.44（和一般正規化的 2D simplex 相同）', () => {
    let s2 = 0;
    let n = 0;
    for (let i = 0; i < 40000; i++) {
      const v = simplex2((i % 200) * 0.173, Math.floor(i / 200) * 0.191, 977) * NOISE_GAIN;
      s2 += v * v;
      n++;
    }
    expect(Math.sqrt(s2 / n)).toBeGreaterThan(0.4);
    expect(Math.sqrt(s2 / n)).toBeLessThan(0.48);
  });

  it('手抖的網格：兩層合起來 RMS ≈ 0.35', () => {
    const f = wobbleField(600, 600, 36, { x1: 1, x2: 2, y1: 3, y2: 4, w: 5 });
    let s2 = 0;
    for (const v of f.x) s2 += v * v;
    const rms = Math.sqrt(s2 / f.x.length);
    expect(rms).toBeGreaterThan(0.28);
    expect(rms).toBeLessThan(0.42);
  });

  it('筆尖的細雜訊：上下左右接得起來（接縫的差和一般相鄰的差差不多）', () => {
    const t = grainTile(5.5, noiseSeed(1, 0, 10), noiseSeed(1, 0, 11));
    const N = GRAIN_TILE;
    let seam = 0;
    let inside = 0;
    for (let y = 0; y < N; y++) {
      seam += Math.abs(t.x[y * N + N - 1] - t.x[y * N]);
      inside += Math.abs(t.x[y * N + 100] - t.x[y * N + 101]);
    }
    expect(seam / inside).toBeLessThan(1.6);
  });
});
