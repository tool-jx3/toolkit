/**
 * 跨時代的記號與痕跡（規格 F114、3.17）：一個時代在某個地點留下記號，另一個時代的同一個地點看得到它變成的痕跡。
 * 6 種（概念參考原作，畫法本站自己設計）：
 * - 紅圈 → 擦痕：手畫的紅色圈；擦掉之後留下灰灰的擦痕與一點點紅；
 * - 便利貼 → 膠痕：黃色便利貼（可以寫 10 個字）；撕掉之後留下上緣一條膠痕與淡淡的方框；
 * - 雨漬 → 水痕：幾灘不規則的水漬；乾掉之後變成一圈一圈的水痕；
 * - 膠帶 → 泛黃：貼歪的透明膠帶；撕掉之後那一塊泛黃；
 * - 墨水 → 暈開：墨水點與噴濺；多年之後暈開成淡淡的一片；
 * - 焦痕 → 碳化：燒到的焦黃；多年之後變黑、龜裂。
 *
 * 位置：在那張牌的上方或下方，避開牌（含其他牌）、其他記號與圖的邊（自己的圖時是圖片的範圍）：
 * 依序試 3 種大小（1、0.82、0.65 倍）× 上方、下方 × 4 種左右偏移，第一個放得下的就用；有放不下的時候，整組改成
 * 「先試靠地圖邊的那一側」、「上下錯開」再放（D46）；還是放不下的放在第一個位置並標出來（檢算提醒，D47）。
 * 同一個地點在兩張圖上各自找位置（各自移動時兩張的牌不在同一個地方）。
 */
import { createRandom, type Random } from '@/core/timeline';
import { cardCenter, cardSize, imageFrame } from './geometry';
import { type Doc, MAP_BOX, type MarkKind, PLACE_INDEXES, type Side } from './model';
import type { Ctx } from './render';
import { wrapText } from './wrap';

/** 記號的基本大小（牌 100% 時；跟著牌的大小縮放） */
export const MARK_BASE = { w: 210, h: 132 } as const;
/** 試放的大小、偏移（牌寬的比例）、和牌的距離 */
const SCALES = [1, 0.82, 0.65];
const SHIFTS = [0, 0.3, -0.3, 0.55];
const GAP = 8;

export interface MarkSpot {
  place: number;
  kind: Exclude<MarkKind, 'none'>;
  /** 中心與大小（整張圖的 px） */
  x: number;
  y: number;
  w: number;
  h: number;
  /** 旋轉（弧度） */
  rot: number;
  /** 這一邊畫記號（true）或痕跡（false） */
  source: boolean;
  /** 找到不蓋到牌、不出圖的位置 */
  fits: boolean;
}

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

const overlaps = (a: Box, b: Box, pad = 0) =>
  Math.abs(a.x - b.x) * 2 < a.w + b.w + pad * 2 && Math.abs(a.y - b.y) * 2 < a.h + b.h + pad * 2;

/** 可以放的範圍：自己的圖時是圖片的範圍，內建平面圖時是整個地圖範圍（往內留 6 px） */
function areaOf(d: Doc, side: Side): Box {
  const img = d.map.images[side];
  const f = img ? imageFrame(img) : { x: MAP_BOX.x, y: MAP_BOX.y, w: MAP_BOX.w, h: MAP_BOX.h };
  return { x: f.x + f.w / 2, y: f.y + f.h / 2, w: f.w - 12, h: f.h - 12 };
}

const inside = (b: Box, area: Box) =>
  b.x - b.w / 2 >= area.x - area.w / 2 &&
  b.x + b.w / 2 <= area.x + area.w / 2 &&
  b.y - b.h / 2 >= area.y - area.h / 2 &&
  b.y + b.h / 2 <= area.y + area.h / 2;

/** 亂數（每個地點、每一邊固定） */
const rndOf = (d: Doc, place: number, salt: string): Random =>
  createRandom(`${d.salt}|mark|${place}|${salt}`);

/** 牌的位置換掉（預覽拖曳中；同 render.ts 的 drawCards） */
export type CardAt = (place: number) => [number, number] | null;

/** 試放的順序（D46） */
type Order = 'plain' | 'edge' | 'stagger';
const ORDERS: readonly Order[] = ['plain', 'edge', 'stagger'];
/** 交錯：牌的下方先往左偏、上方先往右偏（上下兩排的記號在中間錯開） */
const STAGGER: Record<number, readonly number[]> = {
  1: [-0.3, -0.55, 0, 0.3],
  [-1]: [0.3, 0.55, 0, -0.3],
};

/**
 * 一個記號試放的位置（依序）：
 * - 'plain'：大小 1 → 0.82 → 0.65，每種大小先上方、再下方，各試 4 種左右偏移（0、右 0.3、左 0.3、右 0.55 個牌寬）；
 * - 'edge'：先試靠地圖邊的那一側（牌在上半部時上方、下半部時下方）的 3 種大小與 4 種偏移，再試另一側；
 * - 'stagger'：同 'plain'，但牌的下方先往左偏、上方先往右偏。
 */
function candidates(
  card: Box,
  cw: number,
  ch: number,
  k: number,
  order: Order,
  midY: number,
): Box[] {
  const list: Box[] = [];
  const at = (s: number, dir: number, shift: number) => {
    const h = MARK_BASE.h * k * s;
    list.push({
      x: card.x + shift * cw,
      y: card.y + dir * (ch / 2 + GAP + h / 2),
      w: MARK_BASE.w * k * s,
      h,
    });
  };
  if (order === 'edge') {
    const dirs = card.y < midY ? [-1, 1] : [1, -1];
    for (const dir of dirs) for (const s of SCALES) for (const shift of SHIFTS) at(s, dir, shift);
  } else
    for (const s of SCALES)
      for (const dir of [-1, 1])
        for (const shift of order === 'stagger' ? STAGGER[dir] : SHIFTS) at(s, dir, shift);
  return list;
}

/** 照一種試放的順序依地點 1～6 放；放不下的放在第一個位置（夾在範圍裡） */
function layoutMarks(
  d: Doc,
  side: Side,
  cards: readonly Box[],
  area: Box,
  order: Order,
): MarkSpot[] {
  const [cw, ch] = cardSize(d);
  const k = d.pins.size / 100;
  const out: MarkSpot[] = [];
  for (const i of PLACE_INDEXES) {
    const m = d.marks.list[i];
    if (!m || m.kind === 'none') continue;
    const list = candidates(cards[i], cw, ch, k, order, area.y);
    const found = list.find(
      (b) =>
        inside(b, area) &&
        !cards.some((c) => overlaps(b, c, 4)) &&
        !out.some((o) => overlaps(b, o, 2)),
    );
    const b = found ?? clampInto(list[0], area);
    const r = rndOf(d, i, 'rot');
    out.push({
      place: i,
      kind: m.kind,
      x: b.x,
      y: b.y,
      w: b.w,
      h: b.h,
      rot: r.signed() * 0.12,
      source: d.marks.from === side,
      fits: !!found,
    });
  }
  return out;
}

/**
 * 這一邊的記號與痕跡的位置：先照 'plain' 的順序放，有放不下的再照 'edge'、'stagger' 的順序整組重放
 * （上下兩排的牌之間只夠放一排記號時，靠邊的那一側或錯開常常放得下），取放不下最少的那一組（一樣多時用前面的）。
 */
export function markSpots(d: Doc, side: Side, at?: CardAt): MarkSpot[] {
  const [cw, ch] = cardSize(d);
  const cards: Box[] = PLACE_INDEXES.map((i) => {
    const [x, y] = at?.(i) ?? cardCenter(d, side, i);
    return { x, y, w: cw, h: ch };
  });
  const area = areaOf(d, side);
  const misses = (list: MarkSpot[]) => list.filter((m) => !m.fits).length;
  let best: MarkSpot[] | null = null;
  for (const order of ORDERS) {
    const spots = layoutMarks(d, side, cards, area, order);
    if (!best || misses(spots) < misses(best)) best = spots;
    if (!misses(best)) break;
  }
  return best ?? [];
}

function clampInto(b: Box, area: Box): Box {
  const x = Math.min(area.x + area.w / 2 - b.w / 2, Math.max(area.x - area.w / 2 + b.w / 2, b.x));
  const y = Math.min(area.y + area.h / 2 - b.h / 2, Math.max(area.y - area.h / 2 + b.h / 2, b.y));
  return { ...b, x, y };
}

/** 這一邊放不下（會蓋到牌或出圖）的地點（檢算的提醒用） */
export function crowdedMarks(d: Doc, side: Side): number[] {
  return markSpots(d, side)
    .filter((m) => !m.fits)
    .map((m) => m.place);
}

/* ---------- 畫法 ---------- */

/** 不規則的圈（中心 0,0；半徑 rx、ry；起伏 wob） */
function wobblyLoop(ctx: Ctx, r: Random, rx: number, ry: number, wob: number, turns = 1): void {
  const n = 36;
  const k1 = r.next() * Math.PI * 2;
  ctx.beginPath();
  for (let j = 0; j <= n * turns; j++) {
    const a = (j / n) * Math.PI * 2;
    const f = 1 + wob * Math.sin(a * 3 + k1) + wob * 0.6 * Math.sin(a * 5 + k1 * 1.7);
    const x = Math.cos(a) * rx * f;
    const y = Math.sin(a) * ry * f;
    if (j) ctx.lineTo(x, y);
    else ctx.moveTo(x, y);
  }
}

function blob(ctx: Ctx, r: Random, cx: number, cy: number, rad: number, wob = 0.22): void {
  const n = 18;
  const k = Array.from({ length: n }, () => 1 + (r.next() - 0.5) * 2 * wob);
  ctx.beginPath();
  for (let j = 0; j <= n; j++) {
    const a = (j / n) * Math.PI * 2;
    const f = k[j % n];
    const x = cx + Math.cos(a) * rad * f;
    const y = cy + Math.sin(a) * rad * f;
    if (j) ctx.lineTo(x, y);
    else ctx.moveTo(x, y);
  }
  ctx.closePath();
}

/** 便利貼的字（手寫字型） */
export const NOTE_FONT = '"Iansui", "Noto Sans TC", sans-serif';

const DRAW: Record<
  Exclude<MarkKind, 'none'>,
  (ctx: Ctx, r: Random, w: number, h: number, dark: boolean, text: string) => void
> = {
  circle: (ctx, r, w, h) => {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(196, 40, 36, 0.88)';
    ctx.lineWidth = Math.max(2.5, h * 0.045);
    wobblyLoop(ctx, r, w * 0.42, h * 0.38, 0.05, 1.12);
    ctx.stroke();
    ctx.globalAlpha = 0.55;
    ctx.lineWidth *= 0.6;
    ctx.rotate(0.08);
    wobblyLoop(ctx, r, w * 0.4, h * 0.35, 0.06, 0.7);
    ctx.stroke();
  },
  note: (ctx, _r, w, h, _dark, text) => {
    const s = Math.min(w * 0.62, h * 0.95);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
    ctx.fillRect(-s / 2 + 3, -s / 2 + 4, s, s);
    ctx.fillStyle = '#f5dc6b';
    ctx.fillRect(-s / 2, -s / 2, s, s);
    ctx.fillStyle = 'rgba(160, 120, 20, 0.16)';
    ctx.fillRect(-s / 2, -s / 2, s, s * 0.16);
    const t = text.trim();
    if (!t) return;
    /* 字級從大往小試：最多 3 行、放得進便利貼 */
    let size = s * 0.34;
    let lines: string[] = [t];
    for (; size >= s * 0.14; size *= 0.9) {
      ctx.font = `400 ${size}px ${NOTE_FONT}`;
      lines = wrapText(ctx, t, s * 0.84);
      if (lines.length <= 3 && lines.length * size * 1.2 <= s * 0.74) break;
    }
    ctx.fillStyle = '#3b2f1c';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    lines.forEach((l, i) => {
      ctx.fillText(l, 0, s * 0.06 + (i - (lines.length - 1) / 2) * size * 1.2, s * 0.9);
    });
  },
  rain: (ctx, r, w, h) => {
    for (let i = 0; i < 4; i++) {
      blob(
        ctx,
        r,
        (r.next() - 0.5) * w * 0.6,
        (r.next() - 0.5) * h * 0.5,
        h * (0.14 + r.next() * 0.16),
      );
      ctx.fillStyle = 'rgba(84, 110, 140, 0.16)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(64, 92, 122, 0.32)';
      ctx.lineWidth = Math.max(1.2, h * 0.012);
      ctx.stroke();
    }
  },
  tape: (ctx, r, w, h) => {
    const tw = w * 0.86;
    const th = h * 0.3;
    ctx.rotate(r.signed() * 0.2);
    ctx.beginPath();
    ctx.moveTo(-tw / 2, -th / 2);
    ctx.lineTo(tw / 2, -th / 2);
    for (let j = 1; j <= 6; j++) ctx.lineTo(tw / 2 + (j % 2 ? -5 : 0), -th / 2 + (th * j) / 6);
    ctx.lineTo(-tw / 2, th / 2);
    for (let j = 1; j <= 6; j++) ctx.lineTo(-tw / 2 + (j % 2 ? 5 : 0), th / 2 - (th * j) / 6);
    ctx.closePath();
    ctx.fillStyle = 'rgba(236, 228, 196, 0.55)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(150, 140, 110, 0.35)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  },
  ink: (ctx, r, w, h) => {
    ctx.fillStyle = 'rgba(22, 28, 66, 0.86)';
    blob(ctx, r, 0, 0, h * 0.24, 0.3);
    ctx.fill();
    for (let i = 0; i < 9; i++) {
      const a = r.next() * Math.PI * 2;
      const d = h * (0.3 + r.next() * 0.35);
      ctx.beginPath();
      ctx.arc(
        Math.cos(a) * d * (w / h) * 0.7,
        Math.sin(a) * d,
        h * (0.015 + r.next() * 0.04),
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
  },
  burn: (ctx, r, w, h) => {
    const rad = h * 0.34;
    const g = ctx.createRadialGradient(0, 0, rad * 0.1, 0, 0, rad * 1.3);
    g.addColorStop(0, 'rgba(70, 36, 12, 0.7)');
    g.addColorStop(0.55, 'rgba(150, 84, 28, 0.42)');
    g.addColorStop(1, 'rgba(190, 130, 60, 0)');
    ctx.fillStyle = g;
    blob(ctx, r, 0, 0, rad * 1.25, 0.18);
    ctx.fill();
    void w;
  },
};

const TRACE: Record<
  Exclude<MarkKind, 'none'>,
  (ctx: Ctx, r: Random, w: number, h: number, dark: boolean, text: string) => void
> = {
  circle: (ctx, r, w, h, dark) => {
    ctx.lineCap = 'round';
    ctx.strokeStyle = dark ? 'rgba(235, 228, 216, 0.12)' : 'rgba(110, 100, 92, 0.14)';
    ctx.lineWidth = h * 0.16;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      const a0 = r.next() * Math.PI * 2;
      ctx.ellipse(0, 0, w * 0.4, h * 0.36, 0, a0, a0 + 1.6 + r.next());
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(196, 70, 60, 0.18)';
    ctx.lineWidth = Math.max(1.5, h * 0.025);
    ctx.beginPath();
    const a1 = r.next() * Math.PI * 2;
    ctx.ellipse(0, 0, w * 0.42, h * 0.38, 0, a1, a1 + 0.9);
    ctx.stroke();
  },
  note: (ctx, _r, w, h, dark) => {
    const s = Math.min(w * 0.62, h * 0.95);
    ctx.strokeStyle = dark ? 'rgba(230, 220, 200, 0.12)' : 'rgba(120, 100, 70, 0.14)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-s / 2, -s / 2, s, s);
    ctx.fillStyle = dark ? 'rgba(230, 210, 160, 0.2)' : 'rgba(150, 120, 60, 0.24)';
    ctx.fillRect(-s / 2, -s / 2, s, s * 0.16);
    ctx.fillStyle = dark ? 'rgba(230, 220, 200, 0.25)' : 'rgba(90, 70, 40, 0.3)';
    for (let i = 0; i < 14; i++) {
      ctx.beginPath();
      ctx.arc(
        -s / 2 + (((i * 37) % 100) / 100) * s,
        -s / 2 + (((i * 53) % 16) / 100) * s,
        0.9,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
  },
  rain: (ctx, r, w, h, dark) => {
    for (let i = 0; i < 4; i++) {
      const x = (r.next() - 0.5) * w * 0.6;
      const y = (r.next() - 0.5) * h * 0.5;
      const rad = h * (0.14 + r.next() * 0.16);
      for (let k = 0; k < 2; k++) {
        blob(ctx, r, x, y, rad * (1 - k * 0.22), 0.2);
        ctx.strokeStyle = dark ? 'rgba(225, 205, 160, 0.22)' : 'rgba(140, 98, 44, 0.34)';
        ctx.lineWidth = Math.max(1, h * 0.01);
        ctx.stroke();
      }
      ctx.fillStyle = dark ? 'rgba(225, 205, 160, 0.05)' : 'rgba(140, 98, 44, 0.06)';
      ctx.fill();
    }
  },
  tape: (ctx, r, w, h) => {
    const tw = w * 0.86;
    const th = h * 0.3;
    ctx.rotate(r.signed() * 0.2);
    ctx.fillStyle = 'rgba(200, 152, 60, 0.24)';
    ctx.fillRect(-tw / 2, -th / 2, tw, th);
    ctx.strokeStyle = 'rgba(160, 108, 34, 0.3)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-tw / 2, -th / 2, tw, th);
  },
  ink: (ctx, r, _w, h) => {
    for (let i = 0; i < 3; i++) {
      const rad = h * (0.3 + i * 0.1);
      const g = ctx.createRadialGradient(0, 0, rad * 0.2, 0, 0, rad);
      g.addColorStop(0, `rgba(70, 82, 150, ${0.16 - i * 0.03})`);
      g.addColorStop(1, 'rgba(70, 82, 150, 0)');
      ctx.fillStyle = g;
      blob(ctx, r, (r.next() - 0.5) * h * 0.2, (r.next() - 0.5) * h * 0.2, rad, 0.25);
      ctx.fill();
    }
  },
  burn: (ctx, r, _w, h) => {
    const rad = h * 0.3;
    ctx.fillStyle = 'rgba(128, 122, 116, 0.45)';
    blob(ctx, r, 0, 0, rad * 1.22, 0.2);
    ctx.fill();
    ctx.fillStyle = 'rgba(16, 12, 10, 0.86)';
    blob(ctx, r, 0, 0, rad, 0.26);
    ctx.fill();
    ctx.strokeStyle = 'rgba(16, 12, 10, 0.6)';
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 5; i++) {
      const a = r.next() * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
      ctx.lineTo(Math.cos(a + 0.2) * rad * 1.45, Math.sin(a + 0.2) * rad * 1.45);
      ctx.stroke();
    }
  },
};

/** 畫這一邊的記號（記號那一邊）或痕跡（另一邊）；dark＝深色的紙 */
export function drawCrossMarks(ctx: Ctx, d: Doc, side: Side, dark: boolean, at?: CardAt): void {
  for (const m of markSpots(d, side, at)) {
    const text = d.marks.list[m.place]?.text ?? '';
    const r = rndOf(d, m.place, m.source ? 'mark' : 'trace');
    ctx.save();
    ctx.translate(m.x, m.y);
    ctx.rotate(m.rot);
    (m.source ? DRAW : TRACE)[m.kind](ctx, r, m.w, m.h, dark, text);
    ctx.restore();
  }
}
