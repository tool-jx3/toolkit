/**
 * VTT 棋子產生器 2026-12-06 跟進 token-workshop b922955：
 * - 自動的四個選項（規格 F97）：一律給 4 個彼此不一樣的（重疊 < 90%；畫面單調、亂色、很小的圖也是）、
 *   本站原本的「自動」的結果一定在裡面（什麼都沒選到時不算，對話框說明；整張透明時沒有選項）、
 *   背景很雜時有一個接近「頭與頭髮」、貼齊邊緣把歪掉的輪廓拉回真的邊、變化的「緊一點／鬆一點」真的比較小／大；
 * - 沿邊緣找路（livewire）與磁性套索（規格 F98）：手抖的描邊也貼著邊（IoU > 0.96，套索只有照手的形狀）、
 *   不會跳到離游標很遠的強邊、很近的邊吸得到、一下一下點與退一點；
 * - 分段計算（steps.ts，D59）：讓出主執行緒、取消。
 * 測試圖是本站自己畫的（node-canvas）；要驗證的情況與門檻參考原作的測試。
 */
import { describe, expect, it } from 'vitest';
import { makeCanvas } from '../../src/core/image';
import { autoEdgeReach, fillPolygon, fixEdges, softAuto } from '../../src/tools/token-maker/edges';
import {
  buildEdgeMap,
  snapToEdge,
  traceOutline,
  wireRoute,
} from '../../src/tools/token-maker/livewire';
import { MagnetTrace, magnetScale } from '../../src/tools/token-maker/magnet';
import {
  autoSubject,
  emptyMask,
  type Mask,
  maskFromAlpha,
  type Rgba,
} from '../../src/tools/token-maker/mask';
import {
  inBands,
  runSteps,
  Slicer,
  SliceStopped,
  type Steps,
  untilDone,
} from '../../src/tools/token-maker/steps';
import {
  fillUp,
  keepHead,
  makeGrid,
  overlap,
  pickDistinct,
  ringSpotFor,
  SAME_OVERLAP,
  type Suggestion,
  snapEdges,
  suggestMasks,
} from '../../src/tools/token-maker/suggest';
import { nodeCanvas } from '../helpers/nodeCanvas';

const canvasLib = await nodeCanvas();

type Ctx = CanvasRenderingContext2D;

/** node-canvas 畫一張圖 → RGBA */
function draw(w: number, h: number, paint: (c: Ctx) => void): Rgba {
  const canvas = makeCanvas(w, h);
  const c = canvas.getContext('2d') as Ctx;
  paint(c);
  return { width: w, height: h, data: c.getImageData(0, 0, w, h).data };
}

/** 固定的亂數（xorshift32） */
function xorshift(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5;
    s >>>= 0;
    return s / 2 ** 32;
  };
}

const oval = (c: Ctx, colour: string, x: number, y: number, rx: number, ry: number, tilt = 0) => {
  c.fillStyle = colour;
  c.beginPath();
  c.ellipse(x, y, rx, ry, tilt, 0, Math.PI * 2);
  c.fill();
};

const polygon = (c: Ctx, colour: string, pts: readonly [number, number][]) => {
  c.fillStyle = colour;
  c.beginPath();
  for (const [i, [x, y]] of pts.entries()) {
    if (i === 0) c.moveTo(x, y);
    else c.lineTo(x, y);
  }
  c.closePath();
  c.fill();
};

/** 很雜的背景：右上往左下的三色漸層＋一堆半透明的短線與小圓 */
function clutter(c: Ctx, w: number, h: number, seed: number, alpha: number) {
  const g = c.createLinearGradient(w, 0, 0, h);
  g.addColorStop(0, '#3f7d4f');
  g.addColorStop(0.5, '#d1a46a');
  g.addColorStop(1, '#4b4f93');
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  const rand = xorshift(seed);
  for (let k = 0; k < 700; k++) {
    const hue = Math.floor(rand() * 360);
    c.strokeStyle = `hsla(${hue}, 60%, 50%, ${alpha})`;
    c.lineWidth = 2 + rand() * 5;
    const x = rand() * w;
    const y = rand() * h;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + (rand() - 0.5) * 50, y + (rand() - 0.5) * 18);
    c.stroke();
    if (k % 3 === 0) {
      const tint = `hsla(${(hue + 90) % 360}, 50%, 60%, ${alpha})`;
      oval(c, tint, x, y, 4 + rand() * 9, 3 + rand() * 6);
    }
  }
}

/** 頭與頭髮的位置（雜背景的人像；正確答案也用它畫） */
const HAIR = { x: 320, y: 236, rx: 94, ry: 114 };

/** 雜背景的人像：外框（縮放 2.2）一帶是頭，身體在外框下面 */
const clutteredPortrait = () =>
  draw(640, 560, (c) => {
    clutter(c, 640, 560, 2026, 0.05);
    polygon(c, '#283044', [
      [70, 560],
      [128, 412],
      [512, 412],
      [570, 560],
    ]);
    c.fillStyle = '#b07a5a';
    c.fillRect(284, 350, 72, 74);
    oval(c, '#4a2a1a', HAIR.x, HAIR.y, HAIR.rx, HAIR.ry);
    oval(c, '#e3b28f', 320, 268, 76, 94);
  });

/** 頭髮是一條一條細線的人形（雜背景），身體在下面 */
const strandFigure = () =>
  draw(560, 700, (c) => {
    clutter(c, 560, 700, 77, 0.12);
    polygon(c, '#33293d', [
      [50, 700],
      [104, 548],
      [456, 548],
      [510, 700],
    ]);
    c.fillStyle = '#c98f6b';
    c.fillRect(240, 400, 80, 160);
    oval(c, '#3b2216', 280, 286, 92, 112);
    oval(c, '#dfae86', 280, 318, 76, 96);
    const rand = xorshift(9);
    c.strokeStyle = '#3b2216';
    c.lineWidth = 1.1;
    for (let k = 0; k < 36; k++) {
      let x = 196 + k * 4.8;
      let y = 200;
      c.beginPath();
      c.moveTo(x, y);
      const lean = (rand() - 0.5) * 1.4;
      for (let s = 0; s < 22; s++) {
        x += lean + (rand() - 0.5) * 2.6;
        y += 10;
        c.lineTo(x, y);
      }
      c.stroke();
    }
  });

/** 單純的紙底：深色的梨形（兩個圓疊起來） */
const paperPear = () =>
  draw(480, 520, (c) => {
    c.fillStyle = '#f1ecdf';
    c.fillRect(0, 0, 480, 520);
    oval(c, '#3d2f52', 240, 210, 92, 92);
    oval(c, '#3d2f52', 240, 330, 128, 120);
  });

const oneColour = () =>
  draw(400, 400, (c) => {
    c.fillStyle = '#6f7a86';
    c.fillRect(0, 0, 400, 400);
  });

/** 透明底上一堆亂色的小圓 */
const confetti = () =>
  draw(480, 480, (c) => {
    const rand = xorshift(41);
    for (let k = 0; k < 3000; k++) {
      const colour = `hsl(${Math.floor(rand() * 360)}, 70%, ${30 + rand() * 40}%)`;
      oval(c, colour, rand() * 480, rand() * 480, 4 + rand() * 5, 4 + rand() * 5);
    }
  });

const tinyBadge = () =>
  draw(56, 72, (c) => {
    c.fillStyle = '#ece3cf';
    c.fillRect(0, 0, 56, 72);
    oval(c, '#24405a', 28, 34, 13, 17);
  });

/** 透明背景的立繪：五角形的身體＋圓的頭 */
const sticker = () =>
  draw(280, 360, (c) => {
    oval(c, '#2f8f6a', 140, 120, 84, 84);
    polygon(c, '#2f8f6a', [
      [140, 190],
      [236, 250],
      [236, 360],
      [44, 360],
      [44, 250],
    ]);
  });

/** 整張透明 */
const nothing = () => draw(240, 240, () => undefined);

const view = (zoom: number, y = 0) => ({ x: 0, y, zoom, rotate: 0, flip: false });
const opts = { sens: 50, shrink: 0, fix: true };
const spotOf = (img: Rgba, zoom: number, y = 0) => ringSpotFor(img, img, view(zoom, y), 0.11);

const worstPair = (list: readonly Suggestion[]) => {
  let worst = 0;
  list.forEach((a, i) => {
    for (const b of list.slice(i + 1)) worst = Math.max(worst, overlap(a, b));
  });
  return worst;
};

/** 兩個遮罩（≥ 128 算選到）的交集 ÷ 聯集 */
const jaccard = (a: ArrayLike<number>, b: ArrayLike<number>) => {
  let both = 0;
  let either = 0;
  for (let i = 0; i < a.length; i++) {
    const p = a[i] >= 128;
    const q = b[i] >= 128;
    if (p && q) both++;
    if (p || q) either++;
  }
  return either ? both / either : 1;
};

describe('外框的位置（遮罩的 px）', () => {
  it('縮放 1、置中：外框中心＝圖片中心，外半徑＝短邊的一半；位移、縮放、遮罩比圖片小時跟著換算', () => {
    const img = { width: 800, height: 600 };
    expect(ringSpotFor(img, img, view(1), 0.11)).toEqual({ cx: 400, cy: 300, R: 300, ri: 267 });
    /* 圖片往下移 0.1 R：外框中心在圖片上往上 0.1 R（縮放 2：R＝150 圖片 px） */
    const s = ringSpotFor(img, { width: 400, height: 300 }, view(2, 0.1), 0.2);
    expect(s.cx).toBeCloseTo(200, 9);
    expect(s.cy).toBeCloseTo((300 - 15) / 2, 9);
    expect(s.R).toBeCloseTo(75, 9);
    expect(s.ri).toBeCloseTo(60, 9);
    /* 鏡像、旋轉：中心不變 */
    const t = ringSpotFor(img, img, { x: 0, y: 0, zoom: 1, rotate: 37, flip: true }, 0.11);
    expect(t.cx).toBeCloseTo(400, 9);
    expect(t.cy).toBeCloseTo(300, 9);
  });
});

describe('分段計算', () => {
  function* threeParts(log: string[]): Steps<number> {
    log.push('a');
    yield;
    log.push('b');
    yield;
    log.push('c');
    return 7;
  }

  it('一口氣做完與一段一段做的結果相同；每段之間讓出', async () => {
    const log: string[] = [];
    expect(runSteps(threeParts(log))).toBe(7);
    expect(log.join('')).toBe('abc');
    let rests = 0;
    const slicer = new Slicer(
      () => {
        rests++;
      },
      () => false,
      0,
    );
    const again: string[] = [];
    expect(await slicer.run(threeParts(again))).toBe(7);
    expect(again.join('')).toBe('abc');
    expect(rests).toBe(2);
  });

  it('分段的工具：inBands 每段的範圍、untilDone 做到 false', () => {
    const seen: [number, number][] = [];
    runSteps(inBands(10, 4, (from, to) => seen.push([from, to])));
    expect(seen).toEqual([
      [0, 4],
      [4, 8],
      [8, 10],
    ]);
    let left = 3;
    runSteps(untilDone(() => --left > 0));
    expect(left).toBe(0);
  });

  it('讓出之後已經取消：丟出 SliceStopped；選項的計算中途放棄（null）', async () => {
    const slicer = new Slicer(undefined, () => true, 0);
    await expect(slicer.run(threeParts([]))).rejects.toBeInstanceOf(SliceStopped);
    if (!canvasLib) return;
    const img = paperPear();
    let pauses = 0;
    const r = await suggestMasks(img, spotOf(img, 2.2), opts, {
      pause: () => {
        pauses++;
      },
      cancelled: () => pauses > 0,
    });
    expect(r).toBeNull();
  });
});

describe.runIf(!!canvasLib)('自動的四個選項（node-canvas 畫的測試圖）', () => {
  for (const [name, make, zoom] of [
    ['背景很雜、身體在外框下面', clutteredPortrait, 2.2],
    ['頭髮細的人形、背景很雜', strandFigure, 2.2],
    ['背景單純', paperPear, 2.2],
    ['整張同一個顏色（原本的找不到東西）', oneColour, 2.2],
    ['亂色的小圓', confetti, 2.2],
    ['很小的圖', tinyBadge, 2.2],
    ['透明背景', sticker, 1],
  ] as const)
    it(`一律 4 個、彼此不一樣、每個有自己的名稱與種類：${name}`, async () => {
      const img = make();
      const r = await suggestMasks(img, spotOf(img, zoom), opts);
      const list = r?.options ?? [];
      expect(list).toHaveLength(4);
      expect(worstPair(list)).toBeLessThan(SAME_OVERLAP);
      expect(new Set(list.map((o) => o.id)).size).toBe(4);
      expect(new Set(list.map((o) => `${o.method}|${o.variant ?? ''}|${o.kind}`)).size).toBe(4);
      for (const o of list) expect(o.mask.data.length).toBe(img.width * img.height);
    });

  it('原本的「自動」什麼都沒選到（整張同一個顏色）：不算選項、noOriginal；整張透明：沒有選項', async () => {
    const flat = oneColour();
    const r = await suggestMasks(flat, spotOf(flat, 2.2), opts);
    expect(r?.noOriginal).toBe(true);
    expect(r?.options.some((o) => o.original)).toBe(false);
    const clear = nothing();
    const none = await suggestMasks(clear, spotOf(clear, 1), opts);
    expect(none?.options).toEqual([]);
    /* 有找到時 noOriginal 是 false */
    const pear = paperPear();
    expect((await suggestMasks(pear, spotOf(pear, 2.2), opts))?.noOriginal).toBe(false);
  });

  it('背景單純：原本的「自動」（軟選取）一定在裡面，遮罩和原本逐位元組相同', async () => {
    const img = paperPear();
    const r = await suggestMasks(img, spotOf(img, 2.2), opts);
    const orig = r?.options.filter((o) => o.original) ?? [];
    expect(orig).toHaveLength(1);
    expect(orig[0].method).toBe('plain');
    expect(orig[0].apply).toBe('matte');
    const soft = softAuto(img, { sens: 50, shrink: 0 });
    expect(Array.from(orig[0].mask.data)).toEqual(Array.from(soft?.mask.data ?? []));
  });

  it('透明背景：原本的（圖片的透明度）一定在裡面；每個選項套用時都不修邊', async () => {
    const img = sticker();
    const r = await suggestMasks(img, spotOf(img, 1), opts);
    const orig = r?.options.find((o) => o.original);
    expect(orig?.method).toBe('alpha');
    expect(Array.from(orig?.mask.data ?? [])).toEqual(Array.from(maskFromAlpha(img).data));
    for (const o of r?.options ?? []) expect(o.apply).toBe('alpha');
  });

  it('背景不單純：原本的（相連的背景，不貼齊）一定在裡面；套用時照原本的做法修邊', async () => {
    const img = clutteredPortrait();
    const r = await suggestMasks(img, spotOf(img, 2.2), opts);
    const orig = r?.options.find((o) => o.original);
    expect(orig?.method).toBe('connected');
    const hard = autoSubject(img);
    expect(Array.from(orig?.mask.data ?? [])).toEqual(Array.from(hard?.data ?? []));
    /* 套用＝原本的 runAuto（修邊；autoEdgeReach） */
    if (orig && hard) {
      const a = fixEdges(orig.mask, img, autoEdgeReach(img.width, img.height));
      const b = fixEdges(hard, img, autoEdgeReach(img.width, img.height));
      expect(Array.from(a.mask.data)).toEqual(Array.from(b.mask.data));
    }
  });

  it('背景很雜、身體在外框下面：至少一個選項接近「頭與頭髮」（外框帶上的誤差 < 25%）', async () => {
    const img = clutteredPortrait();
    const spot = spotOf(img, 2.2);
    const r = await suggestMasks(img, spot, opts);
    const answer = draw(640, 560, (c) => oval(c, '#000', HAIR.x, HAIR.y, HAIR.rx, HAIR.ry));
    /* 只看外框帶與外面（開口裡面本來就看得到） */
    const ringArea = Math.PI * (spot.R ** 2 - spot.ri ** 2);
    const miss = (m: Mask) => {
      let wrong = 0;
      for (let i = 0; i < m.data.length; i++) {
        const x = i % 640;
        const y = Math.floor(i / 640);
        if (Math.hypot(x - spot.cx, y - spot.cy) <= spot.ri) continue;
        if (m.data[i] >= 128 !== answer.data[i * 4 + 3] > 128) wrong++;
      }
      return wrong / ringArea;
    };
    const best = Math.min(...(r?.options ?? []).map((o) => miss(o.mask)));
    expect(best).toBeLessThan(0.25);
  });

  it('頭髮細的人形：有「全身」也有「只有頭與頭髮」，頭髮的範圍選得到', async () => {
    const img = strandFigure();
    const r = await suggestMasks(img, spotOf(img, 2.2, 0.05), opts);
    const kinds = new Set(r?.options.map((o) => o.kind));
    expect(kinds.has('pop')).toBe(true);
    expect(kinds.has('whole')).toBe(true);
    /* 頭頂（細線從 y＝200、x 196～370 開始）至少有一個選項選到一半以上 */
    const crown = (m: Mask) => {
      let hit = 0;
      for (let x = 200; x < 366; x++) if (m.data[216 * 560 + x] >= 128) hit++;
      return hit / 166;
    };
    expect(Math.max(...(r?.options ?? []).map((o) => crown(o.mask)))).toBeGreaterThan(0.5);
  });

  it('只有頭與頭髮：外框中心往下 0.3 R 以下淡掉', () => {
    const img = paperPear();
    const G = makeGrid(img, spotOf(img, 2.2));
    const head = keepHead(new Uint8Array(480 * 520).fill(255), G);
    const edgeRow = Math.round((G.cy + G.R * 0.3) / G.k);
    const at = (y: number) => head[y * 480 + 240];
    expect(at(edgeRow + 2)).toBe(0);
    expect(at(edgeRow - 40)).toBe(255);
    expect(at(edgeRow - 1)).toBeGreaterThan(0);
    expect(at(edgeRow - 1)).toBeLessThan(255);
  });

  it('變化的「緊一點」比原本小、「鬆一點」比原本大', async () => {
    const img = paperPear();
    const r = await suggestMasks(img, spotOf(img, 2.2), opts);
    const base = r?.options.find((o) => o.method === 'plain' && o.kind === 'whole');
    expect(base).toBeDefined();
    if (!base || !r) return;
    const out = await fillUp([base], r.grid, { count: 4 });
    const area = (v: string) => out.find((o) => o.variant === v)?.feat.area ?? Number.NaN;
    expect(area('tighter')).toBeLessThan(base.feat.area);
    expect(area('looser')).toBeGreaterThan(base.feat.area);
  });

  it('挑選：最好的出框在第一個、最好的全身在第二個；重疊 90% 以上的不會同時被選', () => {
    const img = paperPear();
    const G = makeGrid(img, spotOf(img, 2.2));
    const half = Math.floor(G.n / 2);
    const bitsWhere = (keep: (i: number) => boolean) =>
      Uint8Array.from({ length: G.n }, (_, i) => (keep(i) ? 1 : 0));
    const fake = (id: string, kind: 'pop' | 'whole', score: number, bits: Uint8Array) =>
      ({
        id,
        method: 'colour',
        kind,
        apply: 'other',
        mask: emptyMask(1, 1),
        bits,
        feat: { edge: 0, centre: 1, border: 0, band: 0.1, area: 0.2, out: 0 },
        score,
      }) satisfies Suggestion;
    const top = bitsWhere((i) => i < half);
    const nearlyTop = bitsWhere((i) => i < half + 12);
    const bottom = bitsWhere((i) => i >= half);
    const picked = pickDistinct(
      [
        fake('whole-a', 'whole', 1.1, top),
        fake('whole-b', 'whole', 1, nearlyTop),
        fake('pop-a', 'pop', 0.4, bottom),
      ],
      4,
    );
    expect(picked.map((p) => p.id)).toEqual(['pop-a', 'whole-a']);
  });

  it('貼齊邊緣：歪掉幾 px 的輪廓拉回真的邊上', async () => {
    const shape = { x: 262, y: 238, rx: 168, ry: 136, tilt: -0.45 };
    const img = draw(520, 480, (c) => {
      c.fillStyle = '#efe9dc';
      c.fillRect(0, 0, 520, 480);
      oval(c, '#46325e', shape.x, shape.y, shape.rx, shape.ry, shape.tilt);
    });
    const solid = (dx: number, dy: number, grow: number) => {
      const m = draw(520, 480, (c) =>
        oval(c, '#000', shape.x + dx, shape.y + dy, shape.rx + grow, shape.ry - grow, shape.tilt),
      );
      return Uint8Array.from({ length: 520 * 480 }, (_, i) => (m.data[i * 4 + 3] > 128 ? 255 : 0));
    };
    const answer = solid(0, 0, 0);
    const skewed = solid(-3, 2, 3);
    const snapped = await snapEdges(skewed, img);
    expect(jaccard(snapped, answer)).toBeGreaterThan(jaccard(skewed, answer) + 0.01);
    expect(jaccard(snapped, answer)).toBeGreaterThan(0.98);
  });
});

describe.runIf(!!canvasLib)('沿邊緣找路與磁性套索', () => {
  /* 有一點紋理的淺色底、深色的六瓣花（半徑 180＋24 sin 6θ） */
  const petalRadius = (t: number) => 180 + 24 * Math.sin(t * 6);
  const petal = () =>
    draw(600, 600, (c) => {
      c.fillStyle = '#ece5d6';
      c.fillRect(0, 0, 600, 600);
      const rand = xorshift(17);
      c.strokeStyle = 'rgba(110, 100, 80, 0.07)';
      c.lineWidth = 3;
      for (let k = 0; k < 360; k++) {
        const x = rand() * 600;
        const y = rand() * 600;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + 18, y + 3);
        c.stroke();
      }
      const pts: [number, number][] = [];
      for (let deg = 0; deg < 360; deg += 2) {
        const t = (deg / 180) * Math.PI;
        pts.push([300 + Math.cos(t) * petalRadius(t), 300 + Math.sin(t) * petalRadius(t)]);
      }
      polygon(c, '#2c3d58', pts);
    });
  const insidePetal = (x: number, y: number) =>
    Math.hypot(x - 300, y - 300) < petalRadius(Math.atan2(y - 300, x - 300));
  const petalScore = (m: Mask) => {
    let both = 0;
    let either = 0;
    for (let i = 0; i < m.data.length; i++) {
      const p = m.data[i] >= 128;
      const q = insidePetal((i % 600) + 0.5, Math.floor(i / 600) + 0.5);
      if (p && q) both++;
      if (p || q) either++;
    }
    return both / either;
  };
  const onPetal = (f: number, jitter = 0) => {
    const t = f * Math.PI * 2;
    const r = petalRadius(t) + jitter;
    return { x: 300 + Math.cos(t) * r, y: 300 + Math.sin(t) * r };
  };
  /* 手抖：離邊最多約 13 px */
  const shaky = () =>
    Array.from({ length: 133 }, (_, k) =>
      onPetal(k / 132, Math.sin(k * 2.3) * 8 + Math.sin(k * 0.7 + 1) * 5),
    );
  /* 畫面上 1 px＝遮罩 1 px（預覽和圖片一樣大） */
  const scale = magnetScale(1, 600);
  const filled = (pts: readonly { x: number; y: number }[]) =>
    fillPolygon(emptyMask(600, 600), pts, 255).mask;

  it('梯度：邊上大、平地小；紋理（低於門檻）和平地一樣貴', () => {
    const map = buildEdgeMap(petal());
    const edgeX = Math.round(onPetal(0).x);
    expect(map.grad[300 * 600 + 300]).toBe(0);
    expect(map.grad[300 * 600 + edgeX]).toBeGreaterThan(map.floor);
    expect(map.cost[map.grad[300 * 600 + edgeX]]).toBeLessThan(0.2);
    expect(map.cost[0]).toBeCloseTo(1.03, 5);
    expect(map.cost[map.floor - 1]).toBeCloseTo(1.03, 5);
  });

  it('手抖地拖一圈：磁性套索貼著邊（IoU > 0.96），只照手的形狀的套索比較差', () => {
    const img = petal();
    const pts = shaky();
    const trace = new MagnetTrace(img, pts[0], 'add', scale);
    for (const p of pts.slice(1)) trace.move(p, true);
    const magnet = petalScore(filled(trace.close()));
    expect(magnet).toBeGreaterThan(0.96);
    expect(magnet).toBeGreaterThan(petalScore(filled(pts)) + 0.01);
  });

  it('一下一下點：點回第一個點收起來；退一點；只剩起點時退掉＝整條丟掉', () => {
    const img = petal();
    const trace = new MagnetTrace(img, onPetal(0), 'add', scale);
    expect(trace.click(onPetal(0))).toBe('start');
    /* 點和點之間的線只能離兩點的直線 reach 以內：點夠密（24 點）時貼著花瓣的邊 */
    for (let k = 1; k < 24; k++) {
      trace.move(onPetal((k - 0.5) / 24), false);
      expect(trace.click(onPetal(k / 24))).toBe('point');
    }
    expect(trace.anchors).toHaveLength(24);
    expect(trace.back()).toBe(true);
    expect(trace.anchors).toHaveLength(23);
    expect(trace.click(onPetal(23 / 24))).toBe('point');
    expect(trace.click(onPetal(0))).toBe('close');
    expect(petalScore(filled(trace.close()))).toBeGreaterThan(0.96);
    const single = new MagnetTrace(img, onPetal(0), 'add', scale);
    single.click(onPetal(0));
    expect(single.back()).toBe(false);
  });

  /* 淺色的底，x ≥ 360 是深色（很強的直邊） */
  const cliff = () =>
    draw(600, 600, (c) => {
      c.fillStyle = '#ebe4d3';
      c.fillRect(0, 0, 600, 600);
      const rand = xorshift(23);
      c.fillStyle = 'rgba(110, 100, 80, 0.06)';
      for (let k = 0; k < 280; k++) c.fillRect(rand() * 600, rand() * 600, 16, 5);
      c.fillStyle = '#1d2433';
      c.fillRect(360, 0, 240, 600);
    });
  /** 沿長方形拖一圈（每邊 36 點）：圈到的範圍在 y＝280 最右邊的 x 與總面積 */
  const dragRect = (img: Rgba, left: number, top: number, right: number, bottom: number) => {
    const corners = [
      { x: left, y: top },
      { x: right, y: top },
      { x: right, y: bottom },
      { x: left, y: bottom },
    ];
    const pts = corners.flatMap((a, k) => {
      const b = corners[(k + 1) % 4];
      return Array.from({ length: 36 }, (_, s) => ({
        x: a.x + ((b.x - a.x) * s) / 36,
        y: a.y + ((b.y - a.y) * s) / 36,
      }));
    });
    pts.push(corners[0]);
    const trace = new MagnetTrace(img, pts[0], 'add', scale);
    for (const p of pts.slice(1)) trace.move(p, true);
    const m = filled(trace.close());
    let edgeX = -1;
    for (let x = 0; x < 600; x++) if (m.data[280 * 600 + x] >= 128) edgeX = x;
    const area = m.data.reduce((n, v) => n + (v >= 128 ? 1 : 0), 0);
    return { edgeX, area };
  };

  it('離游標很遠的強邊不會把線拉過去', () => {
    const far = Math.round(scale.reach * 3);
    const res = dragRect(cliff(), 110, 130, 360 - far, 430);
    expect(Math.abs(res.edgeX - (360 - far))).toBeLessThanOrEqual(4);
    const expected = (360 - far - 110) * 300;
    expect(Math.abs(res.area - expected) / expected).toBeLessThan(0.06);
  });

  it('游標旁邊很近的明顯的邊吸得到', () => {
    const res = dragRect(cliff(), 110, 130, 360 - Math.max(1, Math.floor(scale.snap / 2)), 430);
    expect(res.edgeX).toBeGreaterThanOrEqual(358);
    expect(res.edgeX).toBeLessThanOrEqual(360);
  });

  it('吸附：r 以內最明顯的邊；只有紋理時不動', () => {
    const map = buildEdgeMap(cliff());
    expect(snapToEdge(map, { x: 355.4, y: 280 }, 7).x).toBeGreaterThanOrEqual(358);
    expect(snapToEdge(map, { x: 180.3, y: 280.7 }, 7)).toEqual({ x: 180, y: 281 });
  });

  it('找路：導引線附近最省力；外圈：一塊長方形繞一圈回到起點', () => {
    const map = buildEdgeMap(cliff());
    const a = { x: 359, y: 90 };
    const b = { x: 359, y: 210 };
    const path = wireRoute(map, a, b, [a, b], 16);
    expect(path[0]).toEqual({ x: 359.5, y: 90.5 });
    expect(path[path.length - 1]).toEqual({ x: 359.5, y: 210.5 });
    const bin = new Uint8Array(24 * 18);
    for (let y = 4; y < 12; y++) for (let x = 6; x < 18; x++) bin[y * 24 + x] = 1;
    const ring = traceOutline(bin, 24, 18, 6, 4);
    expect(ring[0]).toEqual({ x: 6, y: 4 });
    /* 外圈（12 × 8 的長方形）36 格，每格一次 */
    expect(new Set(ring.map((p) => `${p.x},${p.y}`)).size).toBe(36);
  });
});
