/**
 * VTT 棋子產生器 2026-12-06 跟進 token-workshop b922955：
 * - 自動的四個選項（規格 F97）：一律給 4 個彼此不一樣的（重疊 < 90%；畫面單調、亂色、很小的圖也是）、
 *   本站原本的「自動」的結果一定在裡面、背景很雜時有一個接近「頭與頭髮」、貼齊邊緣把歪掉的輪廓拉回真的邊、
 *   變化的「緊一點／鬆一點」真的比較小／大（測試圖照原作 tests/suggest.test.mjs 的場景，node-canvas 畫）；
 * - 沿邊緣找路（livewire）與磁性套索（規格 F98）：手抖的描邊也貼著邊（IoU > 0.96，套索只有照手的形狀）、
 *   不會跳到離游標很遠的強邊、很近的邊吸得到、一下一下點與退一點（照原作 tests/magnet.test.mjs 的場景）。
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
  fillUp,
  headOnly,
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
function paint(w: number, h: number, fn: (x: Ctx) => void): Rgba {
  const c = makeCanvas(w, h);
  const x = c.getContext('2d') as Ctx;
  fn(x);
  const d = x.getImageData(0, 0, w, h);
  return { width: w, height: h, data: d.data };
}

function rng(seed: number) {
  let z = seed;
  return () => {
    z = (z * 1664525 + 1013904223) >>> 0;
    return z / 4294967296;
  };
}

/** 原作的場景：漸層＋雜點的背景、頭（臉＋頭髮）在外框中心、身體在外框下面 */
const busyHead = () =>
  paint(600, 600, (x) => {
    const g = x.createLinearGradient(0, 0, 600, 600);
    g.addColorStop(0, '#2f6f78');
    g.addColorStop(0.5, '#b8873a');
    g.addColorStop(1, '#4b3a6e');
    x.fillStyle = g;
    x.fillRect(0, 0, 600, 600);
    const r = rng(7);
    for (let i = 0; i < 900; i++) {
      x.fillStyle = `rgba(${(r() * 255) | 0},${(r() * 255) | 0},${(r() * 255) | 0},.035)`;
      x.fillRect(r() * 600, r() * 600, 12 + r() * 30, 3 + r() * 6);
    }
    x.fillStyle = '#2b2530';
    x.beginPath();
    x.moveTo(90, 540);
    x.lineTo(130, 430);
    x.lineTo(470, 430);
    x.lineTo(510, 540);
    x.fill();
    x.fillStyle = '#c98f6b';
    x.fillRect(255, 380, 90, 80);
    x.fillStyle = '#3a1d12';
    x.beginPath();
    x.ellipse(300, 252, 100, 124, 0, 0, 7);
    x.fill();
    x.fillStyle = '#d9a07c';
    x.beginPath();
    x.ellipse(300, 285, 82, 105, 0, 0, 7);
    x.fill();
  });

/** 頭髮細的人形（40 條 1 px 的髮絲）在有雜點的漸層上，身體在下面 */
const hairFigure = () =>
  paint(600, 750, (x) => {
    const g = x.createLinearGradient(0, 0, 600, 750);
    g.addColorStop(0, '#2f6f78');
    g.addColorStop(1, '#bb8746');
    x.fillStyle = g;
    x.fillRect(0, 0, 600, 750);
    const r = rng(11);
    for (let i = 0; i < 1500; i++) {
      x.fillStyle = `rgba(${(r() * 255) | 0},${(r() * 255) | 0},${(r() * 255) | 0},.15)`;
      x.fillRect(r() * 600, r() * 750, 8 + r() * 30, 3 + r() * 6);
    }
    x.fillStyle = '#2b2530';
    x.beginPath();
    x.moveTo(60, 750);
    x.lineTo(110, 580);
    x.lineTo(490, 580);
    x.lineTo(540, 750);
    x.fill();
    x.fillStyle = '#c98f6b';
    x.fillRect(255, 420, 90, 170);
    x.fillStyle = '#3a1d12';
    x.beginPath();
    x.ellipse(300, 300, 100, 124, 0, 0, 7);
    x.fill();
    x.fillStyle = '#d9a07c';
    x.beginPath();
    x.ellipse(300, 335, 82, 105, 0, 0, 7);
    x.fill();
    x.strokeStyle = '#3a1d12';
    x.lineWidth = 1.2;
    for (let s = 0; s < 40; s++) {
      x.beginPath();
      let px = 205 + s * 4.8;
      let py = 210;
      x.moveTo(px, py);
      const dx = (r() - 0.5) * 1.6;
      for (let k = 0; k < 24; k++) {
        px += dx + (r() - 0.5) * 3;
        py += 10;
        x.lineTo(px, py);
      }
      x.stroke();
    }
  });

const plainOval = () =>
  paint(500, 500, (x) => {
    x.fillStyle = '#eee8d8';
    x.fillRect(0, 0, 500, 500);
    x.fillStyle = '#31405e';
    x.beginPath();
    x.ellipse(250, 260, 120, 170, 0, 0, 7);
    x.fill();
  });

const flat = () =>
  paint(500, 500, (x) => {
    x.fillStyle = '#808080';
    x.fillRect(0, 0, 500, 500);
  });

const noise = () =>
  paint(500, 500, (x) => {
    const r = rng(3);
    for (let i = 0; i < 4000; i++) {
      x.fillStyle = `rgb(${(r() * 255) | 0},${(r() * 255) | 0},${(r() * 255) | 0})`;
      x.fillRect(r() * 500, r() * 500, 10, 10);
    }
  });

const tiny = () =>
  paint(64, 64, (x) => {
    x.fillStyle = '#eee8d8';
    x.fillRect(0, 0, 64, 64);
    x.fillStyle = '#31405e';
    x.fillRect(20, 20, 24, 30);
  });

/** 透明背景的立繪（本站 e2e 的 cutout：橘色的圓＋長方形） */
const cutout = () =>
  paint(300, 400, (x) => {
    x.fillStyle = '#f07814';
    x.beginPath();
    x.arc(150, 150, 100, 0, Math.PI * 2);
    x.fill();
    x.fillRect(51, 251, 198, 149);
  });

const view = (zoom: number, y = 0) => ({ x: 0, y, zoom, rotate: 0, flip: false });
const opts = { sens: 50, shrink: 0, fix: true };
const spotOf = (img: Rgba, zoom: number, y = 0) => ringSpotFor(img, img, view(zoom, y), 0.11);

const maxOverlap = (list: readonly Suggestion[]) => {
  let m = 0;
  for (let i = 0; i < list.length; i++)
    for (let j = i + 1; j < list.length; j++) m = Math.max(m, overlap(list[i], list[j]));
  return m;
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

describe.runIf(!!canvasLib)('自動的四個選項（node-canvas 畫的測試圖）', () => {
  for (const [name, make, zoom] of [
    ['背景很雜、身體在外框下面', busyHead, 2.2],
    ['頭髮細的人形、背景很雜', hairFigure, 2.2],
    ['背景單純', plainOval, 2.2],
    ['整張同一個顏色（找不到東西）', flat, 2.2],
    ['亂色的方塊', noise, 2.2],
    ['很小的圖', tiny, 2.2],
    ['透明背景', cutout, 1],
  ] as const)
    it(`一律 4 個、彼此不一樣、每個有自己的名稱與種類：${name}`, async () => {
      const img = make();
      const r = await suggestMasks(img, spotOf(img, zoom), opts);
      const list = r?.options ?? [];
      expect(list).toHaveLength(4);
      expect(maxOverlap(list)).toBeLessThan(SAME_OVERLAP);
      expect(new Set(list.map((o) => o.id)).size).toBe(4);
      expect(new Set(list.map((o) => `${o.method}|${o.variant ?? ''}|${o.kind}`)).size).toBe(4);
      for (const o of list) expect(o.mask.data.length).toBe(img.width * img.height);
    });

  it('背景單純：原本的「自動」（軟選取）一定在裡面，遮罩和原本逐位元組相同', async () => {
    const img = plainOval();
    const r = await suggestMasks(img, spotOf(img, 2.2), opts);
    const orig = r?.options.filter((o) => o.original) ?? [];
    expect(orig).toHaveLength(1);
    expect(orig[0].method).toBe('plain');
    expect(orig[0].apply).toBe('matte');
    const soft = softAuto(img, { sens: 50, shrink: 0 });
    expect(Array.from(orig[0].mask.data)).toEqual(Array.from(soft?.mask.data ?? []));
  });

  it('透明背景：原本的（圖片的透明度）一定在裡面；每個選項套用時都不修邊', async () => {
    const img = cutout();
    const r = await suggestMasks(img, spotOf(img, 1), opts);
    const orig = r?.options.find((o) => o.original);
    expect(orig?.method).toBe('alpha');
    expect(Array.from(orig?.mask.data ?? [])).toEqual(Array.from(maskFromAlpha(img).data));
    for (const o of r?.options ?? []) expect(o.apply).toBe('alpha');
  });

  it('背景不單純：原本的（相連的背景，不貼齊）一定在裡面；套用時照原本的做法修邊', async () => {
    const img = busyHead();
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

  it('背景很雜、身體在外框下面：至少一個選項接近「頭與頭髮」（外框帶上的誤差 < 25%，同原作的測試）', async () => {
    const img = busyHead();
    const spot = spotOf(img, 2.2);
    const r = await suggestMasks(img, spot, opts);
    const truth = paint(600, 600, (x) => {
      x.fillStyle = '#000';
      x.beginPath();
      x.ellipse(300, 252, 100, 124, 0, 0, 7);
      x.fill();
    });
    const band = Math.PI * (spot.R * spot.R - spot.ri * spot.ri);
    const err = (m: Mask) => {
      let n = 0;
      for (let y = 0; y < 600; y++)
        for (let x = 0; x < 600; x++) {
          if (Math.hypot(x - spot.cx, y - spot.cy) <= spot.ri) continue;
          if (m.data[y * 600 + x] >= 128 !== truth.data[(y * 600 + x) * 4 + 3] > 128) n++;
        }
      return n / band;
    };
    const best = Math.min(...(r?.options ?? []).map((o) => err(o.mask)));
    expect(best).toBeLessThan(0.25);
  });

  it('頭髮細的人形：有「全身」也有「只有頭與頭髮」，頭髮的範圍選得到', async () => {
    const img = hairFigure();
    const r = await suggestMasks(img, spotOf(img, 2.2, 0.05), opts);
    const kinds = new Set(r?.options.map((o) => o.kind));
    expect(kinds.has('pop')).toBe(true);
    expect(kinds.has('whole')).toBe(true);
    /* 頭頂（髮絲的起點 y≈215、x 205～395）至少有一個選項選到 */
    const top = (m: Mask) => {
      let n = 0;
      for (let x = 210; x < 390; x++) if (m.data[230 * 600 + x] >= 128) n++;
      return n / 180;
    };
    expect(Math.max(...(r?.options ?? []).map((o) => top(o.mask)))).toBeGreaterThan(0.5);
  });

  it('只有頭與頭髮：外框中心往下 0.3 R 以下淡掉', async () => {
    const img = plainOval();
    const spot = spotOf(img, 2.2);
    const G = makeGrid(img, spot);
    const all = new Uint8Array(500 * 500).fill(255);
    const head = headOnly(all, G);
    const lim = Math.round((G.cy + G.R * 0.3) / G.k);
    expect(head[(lim + 2) * 500 + 250]).toBe(0);
    expect(head[(lim - 40) * 500 + 250]).toBe(255);
    expect(head[(lim - 1) * 500 + 250]).toBeGreaterThan(0);
    expect(head[(lim - 1) * 500 + 250]).toBeLessThan(255);
  });

  it('變化的「緊一點」比原本小、「鬆一點」比原本大（同原作的測試）', async () => {
    const img = plainOval();
    const spot = spotOf(img, 2.2);
    const r = await suggestMasks(img, spot, opts);
    const base = r?.options.find((o) => o.method === 'plain' && o.kind === 'whole');
    expect(base).toBeDefined();
    if (!base || !r) return;
    const out = await fillUp([base], r.grid, 4);
    const tight = out.find((o) => o.variant === 'tighter');
    const loose = out.find((o) => o.variant === 'looser');
    expect(tight && tight.feat.area < base.feat.area).toBe(true);
    expect(loose && loose.feat.area > base.feat.area).toBe(true);
  });

  it('挑選：最好的出框在第一個、最好的全身在第二個；重疊 90% 以上的不會同時被選', () => {
    const G = makeGrid(plainOval(), spotOf(plainOval(), 2.2));
    const bits = (fn: (i: number) => boolean) =>
      Uint8Array.from({ length: G.n }, (_, i) => (fn(i) ? 1 : 0));
    const mk = (id: string, kind: 'pop' | 'whole', score: number, b: Uint8Array): Suggestion => ({
      id,
      method: 'outline',
      kind,
      apply: 'other',
      mask: emptyMask(1, 1),
      bits: b,
      feat: { edge: 0, centre: 1, border: 0, band: 0.1, area: 0.2, out: 0 },
      score,
    });
    const a = bits((i) => i < G.n / 2);
    const same = bits((i) => i < G.n / 2 + 10);
    const other = bits((i) => i >= G.n / 2);
    const picked = pickDistinct(
      [mk('w1', 'whole', 1, a), mk('w2', 'whole', 0.9, same), mk('p1', 'pop', 0.5, other)],
      4,
    );
    expect(picked.map((p) => p.id)).toEqual(['p1', 'w1']);
  });

  it('貼齊邊緣：歪掉幾 px 的輪廓拉回真的邊上（同原作的測試）', async () => {
    const img = paint(500, 500, (x) => {
      x.fillStyle = '#e9e4d8';
      x.fillRect(0, 0, 500, 500);
      x.fillStyle = '#31405e';
      x.beginPath();
      x.ellipse(250, 250, 150, 190, 0.3, 0, 7);
      x.fill();
    });
    const shape = (cx: number, cy: number, rx: number, ry: number) => {
      const m = paint(500, 500, (x) => {
        x.fillStyle = '#000';
        x.beginPath();
        x.ellipse(cx, cy, rx, ry, 0.3, 0, 7);
        x.fill();
      });
      return Uint8Array.from({ length: 500 * 500 }, (_, i) => (m.data[i * 4 + 3] > 128 ? 255 : 0));
    };
    const truth = shape(250, 250, 150, 190);
    const off = shape(252, 247, 153, 187);
    const iou = (m: Uint8Array) => {
      let a = 0;
      let b = 0;
      for (let i = 0; i < m.length; i++) {
        const p = m[i] >= 128;
        const q = truth[i] >= 128;
        if (p || q) b++;
        if (p && q) a++;
      }
      return a / b;
    };
    const snapped = await snapEdges(off, img);
    expect(iou(snapped)).toBeGreaterThan(iou(off) + 0.01);
    expect(iou(snapped)).toBeGreaterThan(0.98);
  });
});

describe.runIf(!!canvasLib)('沿邊緣找路與磁性套索', () => {
  /* 淺色有一點紋理的底、深色的花形（半徑 200＋28 sin 5θ） */
  const flower = () =>
    paint(640, 640, (x) => {
      x.fillStyle = '#e8e2d4';
      x.fillRect(0, 0, 640, 640);
      const r = rng(3);
      for (let i = 0; i < 400; i++) {
        x.fillStyle = 'rgba(120,110,90,.06)';
        x.fillRect(r() * 640, r() * 640, 20, 4);
      }
      x.fillStyle = '#2a3a55';
      x.beginPath();
      for (let a = 0; a <= 360; a += 2) {
        const t = (a / 180) * Math.PI;
        const rad = 200 + 28 * Math.sin(t * 5);
        if (a) x.lineTo(320 + Math.cos(t) * rad, 320 + Math.sin(t) * rad);
        else x.moveTo(320 + Math.cos(t) * rad, 320 + Math.sin(t) * rad);
      }
      x.fill();
    });
  const truthIn = (x: number, y: number) => {
    const t = Math.atan2(y - 320, x - 320);
    return Math.hypot(x - 320, y - 320) < 200 + 28 * Math.sin(t * 5);
  };
  const iouWithTruth = (m: Mask) => {
    let a = 0;
    let b = 0;
    for (let y = 0; y < 640; y++)
      for (let x = 0; x < 640; x++) {
        const p = m.data[y * 640 + x] >= 128;
        const q = truthIn(x + 0.5, y + 0.5);
        if (p || q) b++;
        if (p && q) a++;
      }
    return a / b;
  };
  /* 手抖：離邊最多約 14 px */
  const wobble = (i: number) => Math.sin(i * 1.7) * 9 + Math.cos(i * 0.9) * 5;
  const sloppyTrace = () =>
    Array.from({ length: 121 }, (_, i) => {
      const t = (i / 120) * Math.PI * 2;
      const rad = 200 + 28 * Math.sin(t * 5) + wobble(i);
      return { x: 320 + Math.cos(t) * rad, y: 320 + Math.sin(t) * rad };
    });
  /* 畫面上 1 px＝遮罩 1 px（預覽和圖片一樣大） */
  const scale = magnetScale(1, 640);

  it('梯度：邊上大、平地小；紋理（低於門檻）和平地一樣貴', () => {
    const map = buildEdgeMap(flower());
    expect(map.grad[320 * 640 + 320]).toBe(0);
    expect(map.grad[320 * 640 + 520]).toBeGreaterThan(map.floor);
    expect(map.cost[map.grad[320 * 640 + 520]]).toBeLessThan(0.2);
    expect(map.cost[0]).toBeCloseTo(1.03, 5);
    expect(map.cost[map.floor - 1]).toBeCloseTo(1.03, 5);
  });

  it('手抖地拖一圈：磁性套索貼著邊（IoU > 0.96），只照手的形狀的套索比較差', () => {
    const img = flower();
    const pts = sloppyTrace();
    const plain = fillPolygon(emptyMask(640, 640), pts, 255).mask;
    const trace = new MagnetTrace(img, pts[0], 'add', scale);
    for (const p of pts.slice(1)) trace.move(p, true);
    const ring = trace.close();
    const mag = fillPolygon(emptyMask(640, 640), ring, 255).mask;
    const a = iouWithTruth(mag);
    expect(a).toBeGreaterThan(0.96);
    expect(a).toBeGreaterThan(iouWithTruth(plain) + 0.01);
  });

  it('一下一下點：點回第一個點收起來；退一點；只剩起點時退掉＝整條丟掉', () => {
    const img = flower();
    const ringPt = (f: number) => {
      const t = f * Math.PI * 2;
      const rad = 200 + 28 * Math.sin(t * 5);
      return { x: 320 + Math.cos(t) * rad, y: 320 + Math.sin(t) * rad };
    };
    const trace = new MagnetTrace(img, ringPt(0), 'add', scale);
    expect(trace.click(ringPt(0))).toBe('start');
    /* 點和點之間的線只能離兩點的直線 reach 以內：點夠密（24 點）時貼著花瓣的邊 */
    for (let i = 1; i < 24; i++) {
      trace.move(ringPt((i - 0.5) / 24), false);
      expect(trace.click(ringPt(i / 24))).toBe('point');
    }
    expect(trace.anchors).toHaveLength(24);
    expect(trace.back()).toBe(true);
    expect(trace.anchors).toHaveLength(23);
    expect(trace.click(ringPt(23 / 24))).toBe('point');
    /* 點回起點 */
    expect(trace.click(ringPt(0))).toBe('close');
    const mag = fillPolygon(emptyMask(640, 640), trace.close(), 255).mask;
    expect(iouWithTruth(mag)).toBeGreaterThan(0.96);
    const t2 = new MagnetTrace(img, ringPt(0), 'add', scale);
    t2.click(ringPt(0));
    expect(t2.back()).toBe(false);
  });

  /* 淺色的底，右邊 x ≥ 380 是深色（很強的直邊） */
  const wall = () =>
    paint(640, 640, (x) => {
      x.fillStyle = '#e8e2d4';
      x.fillRect(0, 0, 640, 640);
      const r = rng(5);
      for (let i = 0; i < 300; i++) {
        x.fillStyle = 'rgba(120,110,90,.05)';
        x.fillRect(r() * 640, r() * 640, 20, 4);
      }
      x.fillStyle = '#20263a';
      x.fillRect(380, 0, 260, 640);
    });
  const dragBox = (img: Rgba, l: number, t: number, r: number, b: number) => {
    const P: { x: number; y: number }[] = [];
    const side = (x0: number, y0: number, x1: number, y1: number) => {
      for (let i = 0; i < 40; i++)
        P.push({ x: x0 + ((x1 - x0) * i) / 40, y: y0 + ((y1 - y0) * i) / 40 });
    };
    side(l, t, r, t);
    side(r, t, r, b);
    side(r, b, l, b);
    side(l, b, l, t);
    P.push({ x: l, y: t });
    const trace = new MagnetTrace(img, P[0], 'add', scale);
    for (const p of P.slice(1)) trace.move(p, true);
    const m = fillPolygon(emptyMask(640, 640), trace.close(), 255).mask;
    let right = -1;
    let n = 0;
    for (let x = 0; x < 640; x++) if (m.data[300 * 640 + x] >= 128) right = x;
    for (const v of m.data) if (v >= 128) n++;
    return { right, n };
  };

  it('離游標很遠的強邊不會把線拉過去（同原作的測試）', () => {
    const gap = Math.round(scale.reach * 3);
    const res = dragBox(wall(), 120, 150, 380 - gap, 450);
    expect(Math.abs(res.right - (380 - gap))).toBeLessThanOrEqual(4);
    const want = (380 - gap - 120) * 300;
    expect(Math.abs(res.n - want) / want).toBeLessThan(0.06);
  });

  it('游標旁邊很近的明顯的邊吸得到', () => {
    const res = dragBox(wall(), 120, 150, 380 - Math.max(1, Math.floor(scale.snap / 2)), 450);
    expect(res.right).toBeGreaterThanOrEqual(378);
    expect(res.right).toBeLessThanOrEqual(380);
  });

  it('吸附：r 以內最明顯的邊；只有紋理時不動', () => {
    const map = buildEdgeMap(wall());
    expect(snapToEdge(map, { x: 376.2, y: 300 }, 7).x).toBeGreaterThanOrEqual(378);
    expect(snapToEdge(map, { x: 200.4, y: 300.6 }, 7)).toEqual({ x: 200, y: 301 });
  });

  it('找路：導引線附近最省力；外圈：一塊正方形繞一圈回到起點', () => {
    const map = buildEdgeMap(wall());
    const path = wireRoute(
      map,
      { x: 379, y: 100 },
      { x: 379, y: 200 },
      [
        { x: 379, y: 100 },
        { x: 379, y: 200 },
      ],
      16,
    );
    expect(path[0]).toEqual({ x: 379.5, y: 100.5 });
    expect(path[path.length - 1]).toEqual({ x: 379.5, y: 200.5 });
    const bin = new Uint8Array(20 * 20);
    for (let y = 5; y < 15; y++) for (let x = 5; x < 15; x++) bin[y * 20 + x] = 1;
    const outline = traceOutline(bin, 20, 20, 5, 5);
    expect(outline[0]).toEqual({ x: 5, y: 5 });
    /* 外圈 36 格（10 × 4 − 4），每格一次，最後回到起點旁邊 */
    expect(new Set(outline.map((p) => `${p.x},${p.y}`)).size).toBe(36);
  });
});
