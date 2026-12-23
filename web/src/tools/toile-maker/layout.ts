/**
 * 花紋怎麼排（純計算，不碰畫布）：主圖照排法放在格子上、藤蔓從旁邊繞過去、剩下的空位用枝葉由大到小塞滿。
 * 一塊花紋上下左右都接得起來；`mirror` 的左右再翻一次。長度單位：畫面短邊＝720、花紋大小 100%。
 */
import { findPrint, type PrintRole } from '@/core/artlib/prints';
import { createRandom, type Random, shuffled } from '@/core/vector/kit';
import type { LayoutId, ToileDoc, VineId } from './model';
import { usedParts } from './model';
import { rankOf, roleOf } from './parts';

/** 一張圖的外形：寬高（px）與粗略的不透明格子 */
export interface Shape {
  w: number;
  h: number;
  /** cols × rows，1＝有東西 */
  cols: number;
  rows: number;
  data: Uint8Array;
}
export type ShapeOf = (id: string) => Shape | undefined;

export interface Piece {
  art: string;
  /** 中心 */
  x: number;
  y: number;
  w: number;
  h: number;
  angle: number;
  flip: boolean;
  /** garnish 壓在主圖上面 */
  kind: 'major' | 'minor' | 'filler' | 'garnish';
  /** 畫框中間放的圖 */
  inside?: string;
}
export type Pt = readonly [number, number];
export interface Strand {
  kind: Exclude<VineId, 'none'>;
  /** 從頭到尾的點；結尾接到自己的下一塊 */
  points: Pt[];
  /** 比平常細（菱格的線、直條旁邊的線） */
  thin?: boolean;
}
export interface Plan {
  /** 重複的大小（mirror 時是翻完之後的） */
  w: number;
  h: number;
  /** 只排左半邊，右半邊翻過去 */
  mirror: boolean;
  strands: Strand[];
  pieces: Piece[];
  /** 菱格交叉的小花 */
  knots: Pt[];
}
export const COL = 330;
const CELL = 6;
const wrap = (v: number, n: number): number => ((v % n) + n) % n;

/** 不能轉太多的：長在地上的樹、草 */
const UPRIGHT = new Set(
  'palm isle rockplant poplar reeds bush wreath plume shellflower wisteria'
    .split(' ')
    .map((v) => `print:leaf-${v}`),
);
const isFly = (id: string) => /leaf-fly/.test(id);
/** 主圖在格子裡的比例 */
const ROLE_SIZE: Record<PrintRole | 'own', number> = {
  scene: 1.12,
  frame: 1.1,
  flower: 1,
  myth: 0.95,
  own: 1.1,
  oval: 0.92,
  beast: 0.9,
  bird: 0.85,
  orn: 0.95,
  solo: 0.85,
  filler: 0.85,
  drop: 1,
};

/** 哪裡已經有東西（左右可以不接） */
class Room {
  readonly cols: number;
  readonly rows: number;
  private readonly data: Uint8Array;
  constructor(
    readonly w: number,
    readonly h: number,
    readonly wrapX: boolean,
  ) {
    this.cols = Math.round(w / CELL);
    this.rows = Math.round(h / CELL);
    this.data = new Uint8Array(this.cols * this.rows);
  }
  private index(cx: number, cy: number): number {
    if (!this.wrapX && (cx < 0 || cx >= this.cols)) return -1;
    return wrap(cy, this.rows) * this.cols + wrap(cx, this.cols);
  }
  /** 圖蓋到的格子 */
  private *cells(p: Omit<Piece, 'kind'>, s: Shape): Generator<number> {
    const a = (p.angle * Math.PI) / 180;
    const cos = Math.cos(a);
    const sin = Math.sin(a);
    const rx = (Math.abs(cos) * p.w + Math.abs(sin) * p.h) / 2;
    const ry = (Math.abs(sin) * p.w + Math.abs(cos) * p.h) / 2;
    for (let cy = Math.floor((p.y - ry) / CELL); cy <= (p.y + ry) / CELL; cy++)
      for (let cx = Math.floor((p.x - rx) / CELL); cx <= (p.x + rx) / CELL; cx++) {
        const dx = (cx + 0.5) * CELL - p.x;
        const dy = (cy + 0.5) * CELL - p.y;
        let u = (dx * cos + dy * sin) / p.w + 0.5;
        const v = (dy * cos - dx * sin) / p.h + 0.5;
        if (p.flip) u = 1 - u;
        if (u < 0 || v < 0 || u >= 1 || v >= 1) continue;
        if (!s.data[Math.floor(v * s.rows) * s.cols + Math.floor(u * s.cols)]) continue;
        yield this.index(cx, cy);
      }
  }
  /** 重疊的比例（0～1）；超出左右的算 outside */
  overlap(p: Omit<Piece, 'kind'>, s: Shape, stop: number): number {
    let all = 0;
    let hit = 0;
    let out = 0;
    for (const i of this.cells(p, s)) {
      all++;
      if (i < 0) out++;
      else if (this.data[i]) hit++;
    }
    if (!all || out > all * 0.45) return 1;
    return hit / all > stop ? 1 : hit / all;
  }
  add(p: Omit<Piece, 'kind'>, s: Shape, gap: number): void {
    const g = Math.max(0, Math.round(gap / CELL));
    for (const i of [...this.cells(p, s)]) {
      if (i < 0) continue;
      const cx = i % this.cols;
      const cy = Math.floor(i / this.cols);
      for (let y = -g; y <= g; y++)
        for (let x = -g; x <= g; x++) {
          const j = this.index(cx + x, cy + y);
          if (j >= 0) this.data[j] = 1;
        }
    }
  }
  /** 沿著線留出位置 */
  addLine(points: readonly Pt[], radius: number): void {
    const g = Math.ceil(radius / CELL);
    for (const [x, y] of points)
      for (let dy = -g; dy <= g; dy++)
        for (let dx = -g; dx <= g; dx++) {
          if (dx * dx + dy * dy > g * g) continue;
          const j = this.index(Math.floor(x / CELL) + dx, Math.floor(y / CELL) + dy);
          if (j >= 0) this.data[j] = 1;
        }
  }
  get filled(): number {
    let n = 0;
    for (const v of this.data) n += v;
    return n / this.data.length;
  }
}

/** 放進 w × h 的框、面積差不多：瘦長的不會特別小 */
export function fitIn(aspect: number, w: number, h: number): [number, number] {
  let pw = Math.sqrt(w * h * 0.82 * aspect);
  pw = Math.min(pw, w, h * aspect);
  return [pw, pw / aspect];
}
/** 每一塊直的有幾列：主圖多就長一點，才看得到每一張 */
const rowsFor = (n: number, cols: number): number => Math.min(4, Math.max(2, Math.ceil(n / cols)));

type PlanDoc = Pick<ToileDoc, 'layout' | 'parts' | 'density' | 'vine' | 'seed'>;

export function makePlan(d: PlanDoc, shapeOf: ShapeOf): Plan | null {
  if (d.layout === 'none') return null;
  const r = createRandom(`toile-${d.seed}`);
  const parts = usedParts(d).filter((id) => shapeOf(id));
  const by = (rank: string) =>
    shuffled(
      parts.filter((id) => rankOf(id) === rank),
      r,
    );
  const minors = by('minor');
  const fillers = by('filler');
  let majors = by('major');
  let extra = minors;
  if (majors.length < 2) {
    majors = [...majors, ...minors];
    extra = [];
  }
  const drops = by('drop');
  if (!majors.length) majors = fillers.length ? fillers : drops;
  /* 圖都還沒下載好，或一張都沒挑 */
  if (!majors.length) return null;
  const maker = MAKERS[d.layout];
  return maker({ d, r, majors, minors: extra, all: minors, fillers, drops, shapeOf });
}

interface Bag {
  d: PlanDoc;
  r: Random;
  majors: string[];
  /** 主圖之間再排的 */
  minors: string[];
  /** 全部的小圖（放進畫框裡） */
  all: string[];
  fillers: string[];
  drops: string[];
  shapeOf: ShapeOf;
}
const aspectOf = (b: Bag, id: string): number => {
  const s = b.shapeOf(id)!;
  return s.w / s.h;
};
const cycle = (list: readonly string[], i: number): string => list[i % list.length]!;

/** 一張主圖；畫框另外挑一張放中間 */
function place(b: Bag, art: string, x: number, y: number, w: number, h: number): Piece {
  const q = ROLE_SIZE[roleOf(art)];
  const [pw, ph] = fitIn(aspectOf(b, art), w * q, h * q);
  const p: Piece = {
    art,
    x,
    y,
    w: pw,
    h: ph,
    angle: 0,
    flip: b.r.next() < 0.5 && roleOf(art) !== 'own',
    kind: 'major',
  };
  if (findPrint(art)?.window) {
    const pool = [...b.majors, ...b.all].filter((id) => !findPrint(id)?.window);
    if (pool.length) p.inside = b.r.pick(pool);
  }
  return p;
}
function strand(d: PlanDoc, points: Pt[], thin = false): Strand[] {
  return d.vine === 'none' ? [] : [{ kind: d.vine, points, thin }];
}
/** 直的波浪：amp 正的時候 y＝0 往右 */
function wave(x: number, amp: number, period: number, h: number, sharp = 1): Pt[] {
  const n = Math.max(16, Math.round(h / 8));
  return Array.from({ length: n + 1 }, (_, i) => {
    const y = (i / n) * h;
    const c = Math.cos((y / period) * Math.PI * 2);
    return [x + amp * Math.sign(c) * Math.abs(c) ** sharp, y] as const;
  });
}

/** 小圖與枝葉把空位塞滿 */
function fill(
  b: Bag,
  plan: Plan,
  innerW: number,
  { minorSize = 150, minorCount = 6, top = 165 } = {},
): Plan {
  const { d, r } = b;
  const room = new Room(innerW, plan.h, !plan.mirror);
  const dense = d.density / 100;
  const gap = 12 - dense * 8;
  for (const p of plan.pieces) room.add(p, b.shapeOf(p.art)!, gap);
  for (const s of plan.strands) room.addLine(s.points, s.thin ? 6 : s.kind === 'ribbon' ? 14 : 12);
  for (const k of plan.knots) room.addLine([k], 16);
  const attempt = (art: string, size: number, tries: number, stop: number, kind: Piece['kind']) => {
    const s = b.shapeOf(art)!;
    const a = s.w / s.h;
    const w = size * Math.sqrt(a);
    const turn =
      kind === 'minor'
        ? 0
        : UPRIGHT.has(art)
          ? 7
          : isFly(art)
            ? 45
            : roleOf(art) === 'drop'
              ? 20
              : 180;
    for (let t = 0; t < tries; t++) {
      const p: Piece = {
        art,
        x: r.range(0, innerW),
        y: r.range(0, plan.h),
        w,
        h: w / a,
        angle: Math.round(r.signed() * turn),
        flip: r.next() < 0.5,
        kind,
      };
      if (room.overlap(p, s, stop) > stop) continue;
      room.add(p, s, gap);
      plan.pieces.push(p);
      return true;
    }
    return false;
  };
  if (d.density === 0) return plan;
  /* 風景的底是切平的：左右下角各壓一枝葉子，看起來是從草叢裡長出來的 */
  const leafy = b.fillers.filter((id) => !UPRIGHT.has(id) && !isFly(id));
  if (leafy.length)
    for (const p of [...plan.pieces]) {
      if (roleOf(p.art) !== 'scene') continue;
      for (const side of [-1, 1]) {
        const art = r.pick(leafy);
        const s = b.shapeOf(art)!;
        const size = Math.sqrt(p.w * p.h) * r.range(0.34, 0.44);
        const w = size * Math.sqrt(s.w / s.h);
        const q: Piece = {
          art,
          x: p.x + side * p.w * r.range(0.36, 0.46),
          y: p.y + p.h * r.range(0.38, 0.46),
          w,
          h: (w * s.h) / s.w,
          angle: Math.round(r.signed() * 35),
          flip: side > 0,
          kind: 'garnish',
        };
        plan.pieces.push(q);
        room.add(q, s, gap);
      }
    }
  for (let i = 0; i < minorCount && b.minors.length; i++) {
    const art = cycle(b.minors, i);
    const size = minorSize * ROLE_SIZE[roleOf(art)];
    attempt(art, size, 160, 0.05, 'minor') || attempt(art, size * 0.78, 160, 0.06, 'minor');
  }
  const list = b.fillers.length ? b.fillers : [];
  if (!list.length) return plan;
  const end = 118 - dense * 82;
  let i = 0;
  for (let size = top; size >= end; size *= 0.86) {
    const area = innerW * plan.h * (1 - room.filled);
    const count = Math.ceil((area / (size * size)) * 1.6);
    let miss = 0;
    for (let n = 0; n < count && miss < 7; n++) {
      const art = cycle(list, i++);
      /* 蝴蝶很小、哪裡都塞得進去，不節制就滿地都是 */
      if (isFly(art) && (size > 90 || r.next() < 0.7)) continue;
      const s = isFly(art) ? 52 : size;
      if (attempt(art, s * r.range(0.9, 1.1), 34, 0.07, 'filler')) miss = 0;
      else miss++;
    }
  }
  return plan;
}
const blank = (w: number, h: number, mirror = false): Plan => ({
  w,
  h,
  mirror,
  strands: [],
  pieces: [],
  knots: [],
});

/** 兩欄錯開半格 */
function dropLayout(b: Bag, rowH: number, majors: string[], width = 1.02): Plan {
  const rows = rowsFor(majors.length, 2);
  const plan = blank(COL * 2, rows * rowH);
  for (let c = 0; c < 2; c++)
    for (let k = 0; k < rows; k++) {
      const y = (k + 0.5 + c * 0.5) * rowH;
      plan.pieces.push(
        place(b, cycle(majors, c * rows + k), (c + 0.5) * COL, y, COL * width, rowH * 0.74),
      );
    }
  /* 藤蔓繞過旁邊的主圖：左邊那欄的主圖在 y＝半格時往右推 */
  plan.strands.push(
    ...strand(b.d, wave(COL, -COL * 0.2, rowH, plan.h, 0.8)),
    ...strand(b.d, wave(0, COL * 0.2, rowH, plan.h, 0.8)),
  );
  return plan;
}

const MAKERS: Record<Exclude<LayoutId, 'none'>, (b: Bag) => Plan> = {
  drop: (b) => fill(b, dropLayout(b, 400, b.majors), COL * 2, { minorCount: 8 }),
  medallion: (b) => {
    /* 畫框優先；沒有挑畫框就用橢圓的小景當鏡框 */
    const frames = b.majors.filter((id) => findPrint(id)?.window);
    const ovals = b.all.filter((id) => roleOf(id) === 'oval');
    const main = frames.length ? [...frames, ...ovals] : ovals.length ? ovals : b.majors;
    const rest = [...b.majors, ...b.minors].filter((id) => !main.includes(id));
    const plan = dropLayout(b, 430, main, 0.98);
    return fill({ ...b, minors: rest }, plan, COL * 2, { minorSize: 145, minorCount: 8 });
  },
  stripe: (b) => {
    /* 兩條花綵、中間兩欄主圖 */
    const band = 104;
    const rows = rowsFor(b.majors.length, 2);
    const plan = blank(COL * 2, rows * 360);
    const drops = b.drops.filter((id) => aspectOf(b, id) < 0.5);
    const tall = drops.length ? drops : b.drops;
    for (let c = 0; c < 2; c++) {
      const x = c * COL;
      if (tall.length) {
        const art = cycle(tall, c);
        const a = aspectOf(b, art);
        const n = Math.max(1, Math.round((plan.h * a) / (band * 0.82)));
        const h = plan.h / n;
        for (let k = 0; k < n; k++)
          plan.pieces.push({
            art,
            x,
            y: (k + 0.5) * h,
            w: h * 0.985 * a,
            h: h * 0.985,
            angle: 0,
            flip: c === 1,
            kind: 'minor',
          });
      }
      for (const s of [-1, 1])
        plan.strands.push(...strand(b.d, wave(x + s * band * 0.62, 0, 360, plan.h), true));
      for (let k = 0; k < rows; k++)
        plan.pieces.push(
          place(
            b,
            cycle(b.majors, c * rows + k),
            x + COL / 2,
            (k + 0.5 + c * 0.5) * 360,
            COL - band * 1.32,
            235,
          ),
        );
    }
    return fill(b, plan, COL * 2, { minorSize: 115, minorCount: 6, top: 110 });
  },
  mirror: (b) => {
    const rows = rowsFor(b.majors.length, 2);
    const rowH = 420;
    const plan = blank(COL * 2, rows * rowH, true);
    for (let c = 0; c < 2; c++)
      for (let k = 0; k < rows; k++)
        plan.pieces.push(
          place(
            b,
            cycle(b.majors, c * rows + k),
            c * COL,
            (k + 0.5 + c * 0.5) * rowH,
            COL * 0.98,
            rowH * 0.72,
          ),
        );
    plan.strands.push(...strand(b.d, wave(COL / 2, COL * -0.19, rowH, plan.h, 0.8)));
    return fill(b, plan, COL, { minorSize: 135, minorCount: 5 });
  },
  damask: (b) => {
    const rows = Math.min(3, rowsFor(b.majors.length, 2));
    const rowH = 460;
    const plan = blank(COL * 2, rows * rowH, true);
    for (let c = 0; c < 2; c++)
      for (let k = 0; k < rows; k++)
        plan.pieces.push(
          place(
            b,
            cycle(b.majors, c * rows + k),
            c * COL,
            (k + (c ? 0 : 0.5)) * rowH,
            COL * 0.86,
            rowH * 0.56,
          ),
        );
    /* 碰到兩邊、合起來是一個一個尖拱形的格子 */
    plan.strands.push(...strand(b.d, wave(COL / 2, COL * -0.5, rowH, plan.h, 0.9)));
    return fill(b, plan, COL, { minorSize: 100, minorCount: 4, top: 100 });
  },
  lattice: (b) => {
    const cw = 220;
    const ch = 260;
    const all = [...b.majors, ...b.minors];
    const rows = Math.min(5, Math.max(2, Math.ceil(all.length / 6)));
    const plan = blank(cw * 3, ch * rows);
    let i = 0;
    for (let k = 0; k < rows; k++)
      for (let c = 0; c < 3; c++)
        for (const half of [0, 1]) {
          plan.pieces.push(
            place(
              b,
              cycle(all, i++),
              (c + half * 0.5) * cw,
              (k + half * 0.5) * ch,
              cw * 0.56,
              ch * 0.5,
            ),
          );
          plan.knots.push([(c + half * 0.5 + 0.5) * cw, (k + half * 0.5) * ch]);
        }
    /* 折線：每一條往右走半格、往下走半格再折回來 */
    for (let c = 0; c < 3; c++)
      for (const s of [0, 1]) {
        const pts: Pt[] = [];
        for (let k = 0; k < rows; k++)
          for (let t = 0; t < 2; t++)
            for (let q = 0; q < 12; q++) {
              const f = q / 12;
              const zig = t === 0 ? f : 1 - f;
              pts.push([
                (c + (s ? 1 - zig * 0.5 : zig * 0.5)) * cw + (s ? -cw / 2 : cw / 2),
                (k + (t + f) / 2) * ch,
              ]);
            }
        pts.push([pts[0]![0], plan.h]);
        plan.strands.push(...strand(b.d, pts, true));
      }
    return fill({ ...b, minors: [] }, plan, plan.w, { top: 66 });
  },
  allover: (b) => {
    const plan = blank(COL * 2, 980);
    const { r } = b;
    const list = [...b.majors, ...b.minors];
    const n = Math.min(12, Math.max(8, list.length));
    const room = new Room(plan.w, plan.h, true);
    for (let i = 0; i < n; i++) {
      const art = cycle(list, i);
      const s = b.shapeOf(art)!;
      for (let t = 0; t < 260; t++) {
        const size = (i < 4 ? 265 : 205) * (t > 130 ? 0.8 : 1);
        const p = place(b, art, r.range(0, plan.w), r.range(0, plan.h), size, size);
        if (roleOf(art) === 'flower') p.angle = Math.round(r.signed() * 40);
        if (room.overlap(p, s, 0.03) > 0.03) continue;
        room.add(p, s, 8);
        plan.pieces.push(p);
        break;
      }
    }
    return fill({ ...b, minors: [] }, plan, plan.w, { top: 175 });
  },
};
