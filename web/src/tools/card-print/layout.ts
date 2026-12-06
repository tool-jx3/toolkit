/**
 * 卡牌的版面（規格 3.2～3.4）：一頁放幾欄幾列、每一格的位置、正面與背面的變換、裁切線與角落標記、
 * 一張卡的圖怎麼放進卡片（填滿／完整／拉伸、轉向、出血）。純計算，預覽與 PDF 共用。
 *
 * 座標：
 * - 紙面：mm，原點在紙的左上角、y 向下。
 * - 卡面：mm，原點在成品（裁切後）的左上角、y 向下；成品＝(0, 0, w, h)，含出血＝(-b, -b, w + 2b, h + 2b)。
 * - 圖片：px，原點在圖的左上角。
 */
import { apply, chain, invert, type Mat, type Rect, round, scale, translate } from './geometry';
import type { BleedFill, CardsSettings, Duplex, Fit } from './model';

/* ---------- 每頁的格子 ---------- */

export interface Grid {
  /** 紙的寬高（mm） */
  pageW: number;
  pageH: number;
  cols: number;
  rows: number;
  /** 卡片在紙上轉 90 度（橫放） */
  turned: boolean;
  /** 一格（含出血）的寬高（紙面的方向） */
  cellW: number;
  cellH: number;
  /** 成品在紙面上的寬高 */
  trimW: number;
  trimH: number;
  bleed: number;
  gap: number;
  /** 整組格子的左上角與大小 */
  ox: number;
  oy: number;
  gw: number;
  gh: number;
  /** 這個方向最多放得下幾欄幾列 */
  maxCols: number;
  maxRows: number;
}

/** 一個方向放得下幾格：(可用 + 間距) ÷ (一格 + 間距) */
export function fitCount(avail: number, cell: number, gap: number): number {
  if (!(cell > 0) || avail < cell - 1e-9) return 0;
  return Math.floor((avail + gap) / (cell + gap) + 1e-9);
}

function gridWith(s: CardsSettings, pageW: number, pageH: number, turned: boolean): Grid {
  const trimW = turned ? s.h : s.w;
  const trimH = turned ? s.w : s.h;
  const cellW = trimW + 2 * s.bleed;
  const cellH = trimH + 2 * s.bleed;
  const maxCols = fitCount(pageW - 2 * s.margin, cellW, s.gap);
  const maxRows = fitCount(pageH - 2 * s.margin, cellH, s.gap);
  const cols = s.autoGrid ? maxCols : Math.min(s.cols, maxCols);
  const rows = s.autoGrid ? maxRows : Math.min(s.rows, maxRows);
  const gw = cols > 0 ? cols * cellW + (cols - 1) * s.gap : 0;
  const gh = rows > 0 ? rows * cellH + (rows - 1) * s.gap : 0;
  return {
    pageW,
    pageH,
    cols,
    rows,
    turned,
    cellW,
    cellH,
    trimW,
    trimH,
    bleed: s.bleed,
    gap: s.gap,
    ox: (pageW - gw) / 2,
    oy: (pageH - gh) / 2,
    gw,
    gh,
    maxCols,
    maxRows,
  };
}

/**
 * 這個設定的格子：卡片方向「自動」時直放、橫放取放得多的（一樣多時直放）。放不下任何一張時 null。
 * 自訂欄列時不超過放得下的數量。
 */
export function cardGrid(s: CardsSettings, page: { w: number; h: number }): Grid | null {
  const up = gridWith(s, page.w, page.h, false);
  const side = gridWith(s, page.w, page.h, true);
  const count = (g: Grid) => g.maxCols * g.maxRows;
  const g =
    s.turn === 'upright' ? up : s.turn === 'sideways' ? side : count(side) > count(up) ? side : up;
  return g.cols > 0 && g.rows > 0 ? g : null;
}

export const perPage = (g: Grid): number => g.cols * g.rows;

/** 第 i 格（列優先：左到右、上到下）含出血的範圍（紙面） */
export function slotRect(g: Grid, i: number): Rect {
  const c = i % g.cols;
  const r = Math.floor(i / g.cols);
  return {
    x: g.ox + c * (g.cellW + g.gap),
    y: g.oy + r * (g.cellH + g.gap),
    w: g.cellW,
    h: g.cellH,
  };
}

/**
 * 第 i 格的正面：卡面 → 紙面。直放時平移；橫放時卡片順時針轉 90 度（卡片的上方朝紙的右邊）。
 * w、h 是卡片的成品寬高（卡面的方向）。
 */
export function frontMatrix(g: Grid, i: number, _w: number, h: number): Mat {
  const r = slotRect(g, i);
  const b = g.bleed;
  if (!g.turned) return translate(r.x + b, r.y + b);
  /* 卡面 (x, y) → 紙面 (r.x + b + h − y, r.y + b + x) */
  return [0, 1, -1, 0, r.x + b + h, r.y + b];
}

/**
 * 背面頁的對應：從正面看的紙面位置 → 背面頁的座標。翻頁的軸平行紙的長邊（長邊翻）或短邊（短邊翻）：
 * 軸是直的時左右鏡射，軸是橫的時上下鏡射。偏移校正（從正面看背面往右 dx、往下 dy）先反向移回去再鏡射。
 */
export function backPageMatrix(
  pageW: number,
  pageH: number,
  duplex: Exclude<Duplex, 'front'>,
  offsetX = 0,
  offsetY = 0,
): Mat {
  const portrait = pageH >= pageW;
  /* 直的紙長邊是直的；橫的紙長邊是橫的 */
  const verticalAxis = duplex === 'long' ? portrait : !portrait;
  const mirror: Mat = verticalAxis ? [-1, 0, 0, 1, pageW, 0] : [1, 0, 0, -1, 0, pageH];
  return chain(mirror, translate(-offsetX, -offsetY));
}

/**
 * 第 i 格的背面：背面的卡面 → 背面頁。卡片左右翻過來看背面時背面是正的
 * （背面的卡面 (x, y) ＝ 正面的卡面 (w − x, y)），短邊翻（或橫的紙長邊翻）時背面因此轉 180 度。
 */
export function backMatrix(g: Grid, i: number, w: number, h: number, page: Mat): Mat {
  return chain(page, frontMatrix(g, i, w, h), [-1, 0, 0, 1, w, 0]);
}

/* ---------- 頁 ---------- */

export interface SheetPlan {
  /** 每一格放的卡（cards 的索引；空格 null） */
  slots: (number | null)[];
}

/** 依張數展開、每 perPage 張一頁 */
export function sheetPlans(cards: readonly { count: number }[], per: number): SheetPlan[] {
  if (per < 1) return [];
  const seq: number[] = [];
  cards.forEach((c, i) => {
    for (let k = 0; k < c.count; k++) seq.push(i);
  });
  const out: SheetPlan[] = [];
  for (let start = 0; start < seq.length; start += per) {
    const slots: (number | null)[] = seq.slice(start, start + per);
    while (slots.length < per) slots.push(null);
    out.push({ slots });
  }
  return out;
}

/* ---------- 裁切線與標記 ---------- */

export interface Segment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  kind: 'mark' | 'line' | 'corner';
}

/** 頁邊短線：離格子 1 mm、長 5 mm（照 rpg-cards） */
export const EDGE_MARK_OFFSET = 1;
export const EDGE_MARK_LENGTH = 5;
/** 角落標記的長度上限 */
export const CORNER_MARK_LENGTH = 3;
/** 太短（mm）的線不畫 */
const MIN_SEGMENT = 0.3;

function uniq(values: number[]): number[] {
  const out: number[] = [];
  for (const v of values.sort((a, b) => a - b))
    if (!out.length || Math.abs(out[out.length - 1] - v) > 1e-6) out.push(v);
  return out;
}

/** 每一條裁切線的位置（紙面；直線的 x、橫線的 y） */
export function trimLines(g: Grid): { xs: number[]; ys: number[] } {
  const xs: number[] = [];
  const ys: number[] = [];
  for (let c = 0; c < g.cols; c++) {
    const x = g.ox + c * (g.cellW + g.gap) + g.bleed;
    xs.push(x, x + g.trimW);
  }
  for (let r = 0; r < g.rows; r++) {
    const y = g.oy + r * (g.cellH + g.gap) + g.bleed;
    ys.push(y, y + g.trimH);
  }
  return { xs: uniq(xs), ys: uniq(ys) };
}

function seg(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  kind: Segment['kind'],
): Segment | null {
  return Math.hypot(x2 - x1, y2 - y1) >= MIN_SEGMENT
    ? { x1: round(x1), y1: round(y1), x2: round(x2), y2: round(y2), kind }
    : null;
}

/** 裁切線：頁邊短線（格子外、對準每一條裁切線）或整條（穿過整張紙） */
export function cutLineSegments(g: Grid, mode: CardsSettings['cutLines']): Segment[] {
  if (mode === 'none') return [];
  const { xs, ys } = trimLines(g);
  const out: (Segment | null)[] = [];
  if (mode === 'full') {
    for (const x of xs) out.push(seg(x, 0, x, g.pageH, 'line'));
    for (const y of ys) out.push(seg(0, y, g.pageW, y, 'line'));
  } else {
    const top = g.oy - EDGE_MARK_OFFSET;
    const bottom = g.oy + g.gh + EDGE_MARK_OFFSET;
    const left = g.ox - EDGE_MARK_OFFSET;
    const right = g.ox + g.gw + EDGE_MARK_OFFSET;
    /* 格子貼著紙邊、沒有地方畫的那一邊不畫 */
    for (const x of xs) {
      if (top > 0) out.push(seg(x, Math.max(0, top - EDGE_MARK_LENGTH), x, top, 'mark'));
      if (bottom < g.pageH)
        out.push(seg(x, bottom, x, Math.min(g.pageH, bottom + EDGE_MARK_LENGTH), 'mark'));
    }
    for (const y of ys) {
      if (left > 0) out.push(seg(Math.max(0, left - EDGE_MARK_LENGTH), y, left, y, 'mark'));
      if (right < g.pageW)
        out.push(seg(right, y, Math.min(g.pageW, right + EDGE_MARK_LENGTH), y, 'mark'));
    }
  }
  return out.filter((s): s is Segment => !!s);
}

/**
 * 角落標記：每張卡的成品四角往外畫兩條短線。長度最多 3 mm，而且不超出這張卡自己的範圍
 * （出血＋間距的一半；格子外側的邊可以畫到紙邊），不會畫進旁邊那張卡的成品範圍。
 */
export function cornerSegments(g: Grid, occupied: readonly number[]): Segment[] {
  const out: (Segment | null)[] = [];
  const inner = g.bleed + g.gap / 2;
  for (const i of occupied) {
    const c = i % g.cols;
    const r = Math.floor(i / g.cols);
    const rect = slotRect(g, i);
    const x0 = rect.x + g.bleed;
    const y0 = rect.y + g.bleed;
    const x1 = x0 + g.trimW;
    const y1 = y0 + g.trimH;
    const L = Math.min(CORNER_MARK_LENGTH, c === 0 ? x0 : inner);
    const R = Math.min(CORNER_MARK_LENGTH, c === g.cols - 1 ? g.pageW - x1 : inner);
    const T = Math.min(CORNER_MARK_LENGTH, r === 0 ? y0 : inner);
    const B = Math.min(CORNER_MARK_LENGTH, r === g.rows - 1 ? g.pageH - y1 : inner);
    out.push(
      seg(x0 - L, y0, x0, y0, 'corner'),
      seg(x0, y0 - T, x0, y0, 'corner'),
      seg(x1, y0, x1 + R, y0, 'corner'),
      seg(x1, y0 - T, x1, y0, 'corner'),
      seg(x0 - L, y1, x0, y1, 'corner'),
      seg(x0, y1, x0, y1 + B, 'corner'),
      seg(x1, y1, x1 + R, y1, 'corner'),
      seg(x1, y1, x1, y1 + B, 'corner'),
    );
  }
  return out.filter((s): s is Segment => !!s);
}

/** 一頁的標記（正面用；背面用 transformSegments 對應過去） */
export function sheetSegments(
  g: Grid,
  s: Pick<CardsSettings, 'cutLines' | 'cornerMarks'>,
  occupied: readonly number[],
): Segment[] {
  return [...cutLineSegments(g, s.cutLines), ...(s.cornerMarks ? cornerSegments(g, occupied) : [])];
}

export function transformSegments(list: readonly Segment[], m: Mat): Segment[] {
  return list.map((sg) => {
    const [x1, y1] = apply(m, sg.x1, sg.y1);
    const [x2, y2] = apply(m, sg.x2, sg.y2);
    return { x1: round(x1), y1: round(y1), x2: round(x2), y2: round(y2), kind: sg.kind };
  });
}

/* ---------- 一張卡的圖 ---------- */

/**
 * 畫一張圖（或圖的一條邊）：
 * - `src`：圖片上取的範圍（px）；整張圖時是 (0, 0, 寬, 高)。
 * - `matrix`：src 的單位正方形 (0～1, 0～1；左上原點) → 卡面（mm）。
 * - `clip`：卡面上的裁切範圍。
 */
export interface FaceOp {
  src: Rect;
  matrix: Mat;
  clip: Rect;
}

export interface FaceOptions {
  /** 卡片成品寬高（mm） */
  w: number;
  h: number;
  bleed: number;
  fit: Fit;
  bleedFill: BleedFill;
  autoRotate: boolean;
}

/** 圖片和卡片的方向不同（一個橫、一個直）時轉 90 度 */
export function shouldRotate(
  iw: number,
  ih: number,
  o: Pick<FaceOptions, 'w' | 'h' | 'autoRotate'>,
) {
  if (!o.autoRotate || iw === ih || o.w === o.h) return false;
  return iw > ih !== o.w > o.h;
}

/** 圖片 px → 卡面 mm（轉向、縮放、置中）與圖在卡面上的範圍 */
export function imagePlacement(
  iw: number,
  ih: number,
  o: FaceOptions,
): { matrix: Mat; box: Rect; target: Rect; rotated: boolean } {
  const b = o.bleed;
  const target: Rect =
    o.bleedFill === 'included' && b > 0
      ? { x: -b, y: -b, w: o.w + 2 * b, h: o.h + 2 * b }
      : { x: 0, y: 0, w: o.w, h: o.h };
  const rotated = shouldRotate(iw, ih, o);
  const rw = rotated ? ih : iw;
  const rh = rotated ? iw : ih;
  let sx = target.w / rw;
  let sy = target.h / rh;
  if (o.fit === 'cover') sx = sy = Math.max(sx, sy);
  else if (o.fit === 'contain') sx = sy = Math.min(sx, sy);
  const bw = rw * sx;
  const bh = rh * sy;
  const box: Rect = {
    x: target.x + (target.w - bw) / 2,
    y: target.y + (target.h - bh) / 2,
    w: bw,
    h: bh,
  };
  /* 順時針轉 90 度：(u, v) → (ih − v, u) */
  const rot: Mat = rotated ? [0, 1, -1, 0, ih, 0] : [1, 0, 0, 1, 0, 0];
  return { matrix: chain(translate(box.x, box.y), scale(sx, sy), rot), box, target, rotated };
}

/** 單位正方形 → 圖片上的 src 範圍 */
const unitToSrc = (r: Rect): Mat => [r.w, 0, 0, r.h, r.x, r.y];

const EPS = 1e-6;

/**
 * 一面的畫法（卡面座標）。出血是「延伸邊緣」時：圖放進成品範圍，圖碰到成品邊的那幾邊，
 * 把圖在那條邊上最外側的一排像素拉長，蓋滿出血（四個角用角上的那一個像素）。
 */
export function facePlan(iw: number, ih: number, o: FaceOptions): FaceOp[] {
  const p = imagePlacement(iw, ih, o);
  const full: Rect = { x: 0, y: 0, w: iw, h: ih };
  const ops: FaceOp[] = [{ src: full, matrix: chain(p.matrix, unitToSrc(full)), clip: p.target }];
  const b = o.bleed;
  if (o.bleedFill !== 'extend' || !(b > 0)) return ops;

  /* 看得到的部分（卡面）與它在圖上的範圍（px，取整數像素） */
  const vis = {
    x: Math.max(p.box.x, 0),
    y: Math.max(p.box.y, 0),
    r: Math.min(p.box.x + p.box.w, o.w),
    b: Math.min(p.box.y + p.box.h, o.h),
  };
  if (!(vis.r > vis.x && vis.b > vis.y)) return ops;
  const inv = invert(p.matrix);
  const [u0, v0] = apply(inv, vis.x, vis.y);
  const [u1, v1] = apply(inv, vis.r, vis.b);
  const px = {
    x: Math.max(0, Math.floor(Math.min(u0, u1) + EPS)),
    y: Math.max(0, Math.floor(Math.min(v0, v1) + EPS)),
    r: Math.min(iw, Math.ceil(Math.max(u0, u1) - EPS)),
    b: Math.min(ih, Math.ceil(Math.max(v0, v1) - EPS)),
  };
  if (!(px.r > px.x && px.b > px.y)) return ops;

  /** 卡面上的一點落在圖的哪一排、哪一行像素 */
  const pixelAt = (x: number, y: number): { u: number; v: number } => {
    const [u, v] = apply(inv, x, y);
    return {
      u: Math.min(px.r - 1, Math.max(px.x, Math.floor(u))),
      v: Math.min(px.b - 1, Math.max(px.y, Math.floor(v))),
    };
  };

  const touches = {
    left: vis.x <= EPS,
    right: vis.r >= o.w - EPS,
    top: vis.y <= EPS,
    bottom: vis.b >= o.h - EPS,
  };

  /**
   * 一條邊：卡面上沿著這條邊的線段 (ax, ay)→(bx, by)，往外的方向 (nx, ny)。
   * 取這條邊在圖上對應的那一排（或一行）像素，沿邊的方向照原本的位置，往外拉長成出血的寬度。
   */
  const edge = (
    ax: number,
    ay: number,
    bx: number,
    by: number,
    nx: number,
    ny: number,
    clip: Rect,
  ) => {
    /* 沿邊往內一點點，找出在圖上的像素 */
    const inX = -nx * 1e-4;
    const inY = -ny * 1e-4;
    const pa = pixelAt(ax + inX, ay + inY);
    const pb = pixelAt(bx + inX, by + inY);
    const along = pa.u === pb.u ? 'v' : 'u';
    const src: Rect =
      along === 'v'
        ? { x: pa.u, y: px.y, w: 1, h: px.b - px.y }
        : { x: px.x, y: pa.v, w: px.r - px.x, h: 1 };
    /* 單位正方形：沿邊的那一軸照 p.matrix 放；厚度那一軸放到往外的出血 */
    const start =
      along === 'v' ? apply(p.matrix, src.x + 0.5, src.y) : apply(p.matrix, src.x, src.y + 0.5);
    const end =
      along === 'v'
        ? apply(p.matrix, src.x + 0.5, src.y + src.h)
        : apply(p.matrix, src.x + src.w, src.y + 0.5);
    /* 起點投影到成品的邊上 */
    const origin: [number, number] = nx !== 0 ? [ax, start[1]] : [start[0], ay];
    const dAlong: [number, number] = nx !== 0 ? [0, end[1] - start[1]] : [end[0] - start[0], 0];
    const dOut: [number, number] = [nx * b, ny * b];
    const m: Mat =
      along === 'v'
        ? [dOut[0], dOut[1], dAlong[0], dAlong[1], origin[0], origin[1]]
        : [dAlong[0], dAlong[1], dOut[0], dOut[1], origin[0], origin[1]];
    ops.push({ src, matrix: m, clip });
  };

  const h = vis.b - vis.y;
  const w = vis.r - vis.x;
  if (touches.left) edge(0, vis.y, 0, vis.b, -1, 0, { x: -b, y: vis.y, w: b, h });
  if (touches.right) edge(o.w, vis.y, o.w, vis.b, 1, 0, { x: o.w, y: vis.y, w: b, h });
  if (touches.top) edge(vis.x, 0, vis.r, 0, 0, -1, { x: vis.x, y: -b, w, h: b });
  if (touches.bottom) edge(vis.x, o.h, vis.r, o.h, 0, 1, { x: vis.x, y: o.h, w, h: b });

  /* 四個角：角上的那一個像素 */
  const corner = (cx: number, cy: number, nx: number, ny: number) => {
    const pp = pixelAt(cx - nx * 1e-4, cy - ny * 1e-4);
    ops.push({
      src: { x: pp.u, y: pp.v, w: 1, h: 1 },
      matrix: [nx * b, 0, 0, ny * b, cx, cy],
      clip: { x: nx < 0 ? cx - b : cx, y: ny < 0 ? cy - b : cy, w: b, h: b },
    });
  };
  if (touches.left && touches.top) corner(0, 0, -1, -1);
  if (touches.right && touches.top) corner(o.w, 0, 1, -1);
  if (touches.left && touches.bottom) corner(0, o.h, -1, 1);
  if (touches.right && touches.bottom) corner(o.w, o.h, 1, 1);
  return ops;
}

export const faceOptions = (s: CardsSettings): FaceOptions => ({
  w: s.w,
  h: s.h,
  bleed: s.bleed,
  fit: s.fit,
  bleedFill: s.bleedFill,
  autoRotate: s.autoRotate,
});
