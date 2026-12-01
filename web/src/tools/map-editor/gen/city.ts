/**
 * 城市平面圖產生器（1 格＝5 m）。流程：鋪地面 → 城市的輪廓 → 河 → 從中心往外的主要道路 → 市場廣場 → 區與區界的街道 →
 * 到街道的距離 → 大教堂 → 城堡 → 沿街的房子 → 中庭 → 城牆與城門 → 橋 → 周圍的田、樹林、農家 → 名稱。
 * 規則與數字參考 eugea-map-maker 的城市產生器（MIT，見規格 3.7.3），程式照本站的資料結構寫。
 */
import { fbm2 } from '@/core/timeline/noise';
import { Dice } from './dice';
import { eachCell, Layer, Mask, withinGrid } from './field';
import { LANDMARK_TITLES, QUARTER_NAMES, TOWN_TITLES } from './names';
import { Occupancy } from './occupancy';
import type { CityOptions } from './params';
import { meander, type Pt, pointInRing, stampDistance, xy } from './shapes';
import {
  type GenPlan,
  type PlanLabel,
  type PlanLot,
  type PlanProp,
  type RoofKind,
  TERRAIN_SEQUENCE,
  type TerrainId,
  terrainCode,
} from './types';
import { type Bastion, onWall, openGateway, settleWall } from './walls';

export const CITY_METERS = 5;

/** 一個區：中心與名字 */
export interface Quarter {
  x: number;
  y: number;
  name: string;
}

const SCALE_FACTOR: Readonly<Record<CityOptions['scale'], number>> = {
  market: 0.5,
  town: 0.75,
  city: 1,
};

/** 產生中的城市 */
class Burg {
  readonly dice: Dice;
  readonly w: number;
  readonly h: number;
  readonly soil: Uint8Array;
  /** 路、水、建築 */
  readonly busy: Mask;
  /** 在城的輪廓裡 */
  readonly within: Mask;
  readonly rural: boolean;
  readonly factor: number;
  centre = xy(0, 0);
  radius = 0;
  outline: Pt[] = [];
  river: Layer | null = null;
  arteries: Pt[][] = [];
  /** 到主要道路的距離 */
  readonly arteryGap: Layer;
  /** 到最近的街道的步數（四鄰） */
  readonly frontage: Layer;
  quarters: Quarter[] = [];
  readonly occ: Occupancy;
  readonly lots: PlanLot[] = [];
  readonly props: PlanProp[] = [];
  readonly trees: PlanProp[] = [];
  readonly labels: PlanLabel[] = [];
  readonly gates: PlanProp[] = [];
  readonly walls: Bastion[] = [];
  readonly missing: string[] = [];

  constructor(readonly o: CityOptions) {
    this.dice = new Dice(o.seed || 'city');
    this.w = o.width;
    this.h = o.height;
    this.soil = new Uint8Array(this.w * this.h);
    this.busy = new Mask(this.w, this.h);
    this.within = new Mask(this.w, this.h);
    this.rural = o.scale === 'market';
    this.factor = SCALE_FACTOR[o.scale];
    this.arteryGap = new Layer(this.w, this.h, 1e9);
    this.frontage = new Layer(this.w, this.h, 1e9);
    this.occ = new Occupancy(this.w, this.h);
  }

  key(part: string): string {
    return `${this.o.seed}:${part}`;
  }

  soilAt(x: number, y: number): TerrainId | null {
    if (!withinGrid(this.arteryGap, x, y)) return null;
    return TERRAIN_SEQUENCE[(this.soil[y * this.w + x] as number) - 1] ?? null;
  }

  setSoil(x: number, y: number, t: TerrainId): void {
    if (withinGrid(this.arteryGap, x, y)) this.soil[y * this.w + x] = terrainCode(t);
  }

  wet(x: number, y: number): boolean {
    const t = this.soilAt(x, y);
    return t === 'water' || t === 'deep';
  }

  /** 鋪路（水上不鋪）並標成佔用 */
  street(x: number, y: number, t: TerrainId): void {
    if (this.wet(x, y)) return;
    this.setSoil(x, y, t);
    this.busy.flag(x, y);
  }

  inTown(x: number, y: number): boolean {
    return withinGrid(this.within, x, y) && this.within.test(x, y);
  }

  /** 一塊地：都在地圖裡（離邊一格）、都沒被佔用、都符合 allowed */
  fits(
    x0: number,
    y0: number,
    w: number,
    h: number,
    allowed: (x: number, y: number) => boolean,
  ): boolean {
    for (let y = y0; y < y0 + h; y++)
      for (let x = x0; x < x0 + w; x++) {
        if (x < 1 || y < 1 || x >= this.w - 1 || y >= this.h - 1) return false;
        if (this.busy.test(x, y) || !allowed(x, y)) return false;
      }
    return true;
  }

  /** 蓋一棟（只畫屋頂；四周留 0.05 格的縫） */
  raise(x0: number, y0: number, w: number, h: number, roof: RoofKind): void {
    this.busy.cover(x0, y0, w, h);
    this.lots.push({ x: x0 + 0.05, y: y0 + 0.05, w: w - 0.1, h: h - 0.1, roof });
  }
}

/** 屋頂：城塞都市 紅瓦 2、石板 1；其他 紅瓦 2、木瓦 1、茅草 1 */
function roofing(dice: Dice, grand: boolean): RoofKind {
  return grand
    ? dice.choose<RoofKind>(['tiles', 'tiles', 'slate'])
    : dice.choose<RoofKind>(['tiles', 'shingle', 'thatch', 'tiles']);
}

/* ---------- 地面、輪廓、河、道路 ---------- */

function layout(b: Burg): void {
  const { dice } = b;
  eachCell(b.arteryGap, (x, y) => {
    b.setSoil(
      x,
      y,
      fbm2(b.key('ground'), x * 0.05, y * 0.05, { octaves: 3 }) > 0.68 ? 'dirt' : 'grass',
    );
  });
  b.centre = xy(b.w * dice.span(0.45, 0.55), b.h * dice.span(0.45, 0.55));
  b.radius = Math.min(b.w, b.h) * 0.36 * b.factor;
  /* 14 個頂點的不規則圓（橫 × 1.15、縱 × 0.95） */
  const phase = (fbm2(b.key('outline'), 0.5, 0.5, { octaves: 1 }) - 0.5) * 6;
  b.outline = Array.from({ length: 14 }, (_, k) => {
    const angle = (k / 14) * Math.PI * 2 + dice.span(-0.12, 0.12);
    const reach = b.radius * dice.span(0.82, 1.12) * (1 + 0.15 * Math.cos(angle * 2 + phase));
    return xy(
      b.centre.x + Math.cos(angle) * reach * 1.15,
      b.centre.y + Math.sin(angle) * reach * 0.95,
    );
  });
  eachCell(b.within, (x, y) => {
    if (pointInRing(b.outline, xy(x + 0.5, y + 0.5))) b.within.flag(x, y);
  });
}

/** 河：直或橫穿過全圖；中線 0.8 格內深水、1.6 格內淺水，城外 2.3 格內沙岸 */
function riverbed(b: Burg): void {
  if (!b.o.hasRiver) return;
  const { dice, centre: c } = b;
  const vertical = dice.odds(0.5);
  const shift = dice.span(-0.15, 0.15);
  const course = vertical
    ? meander(
        dice,
        xy(c.x + shift * b.w, -2),
        xy(c.x + dice.span(-0.25, 0.25) * b.w, b.h + 2),
        8,
        4,
      )
    : meander(
        dice,
        xy(-2, c.y + shift * b.h),
        xy(b.w + 2, c.y + dice.span(-0.25, 0.25) * b.h),
        8,
        4,
      );
  const gap = new Layer(b.w, b.h, 1e9);
  stampDistance(gap, course, 6);
  b.river = gap;
  eachCell(gap, (x, y) => {
    const d = gap.read(x, y);
    if (d <= 1.6) {
      b.setSoil(x, y, d <= 0.8 ? 'deep' : 'water');
      b.busy.flag(x, y);
    } else if (d <= 2.3 && !b.inTown(x, y)) b.setSoil(x, y, 'sand');
  });
}

/** 主要道路：市集村 3 條、其他 3～4 條，從中心往外；城裡半寬 1.3（石板路，市集村泥土路）、城外 0.9 */
function arteries(b: Burg): void {
  const { dice, centre: c } = b;
  const count = b.rural ? 3 : dice.roll(3, 4);
  const start = dice.span(0, Math.PI * 2);
  const far = Math.max(b.w, b.h);
  for (let k = 0; k < count; k++) {
    const angle = start + (k / count) * Math.PI * 2 + dice.span(-0.3, 0.3);
    const end = xy(c.x + Math.cos(angle) * far, c.y + Math.sin(angle) * far);
    b.arteries.push(meander(dice, c, end, b.rural ? 5 : 3, 3));
  }
  /* 原作只算到 4 格（周圍的田因此幾乎放不下）；本站算到 16 格，4 格以內的值相同（D46） */
  for (const line of b.arteries) stampDistance(b.arteryGap, line, 16);
  eachCell(b.arteryGap, (x, y) => {
    const town = b.inTown(x, y);
    if (b.arteryGap.read(x, y) <= (town ? 1.3 : 0.9))
      b.street(x, y, town && !b.rural ? 'road' : 'path');
  });
}

/** 市場廣場：半徑 5（市集村 3）；噴泉 2 × 2（市集村井）、攤位 5 個（市集村 2，放不下不放） */
function marketSquare(b: Burg): void {
  const { dice, centre: c } = b;
  const r = b.rural ? 3 : 5;
  eachCell(b.within, (x, y) => {
    if (Math.hypot(x + 0.5 - c.x, y + 0.5 - c.y) < r) b.street(x, y, b.rural ? 'path' : 'road');
  });
  const big = !b.rural;
  b.occ.drop(b.props, big ? 'fountain' : 'well', c, 0, {
    size: big ? [2, 2] : [1, 1],
    force: true,
  });
  for (let k = 0; k < (big ? 5 : 2); k++) {
    const angle = dice.span(0, Math.PI * 2);
    const dist = dice.span(2, r - 1);
    const at = xy(c.x + Math.cos(angle) * dist, c.y + Math.sin(angle) * dist);
    b.occ.drop(b.props, 'stall', at, dice.roll(0, 3) * 90, { size: [1.4, 1.1] });
  }
}

/** 區：區的數量 × 規模（最少 4）個中心，在城裡、彼此至少 R × 0.28；每一格歸最近的中心（距離加雜訊）；區界是一格寬的石板路 */
function quarters(b: Burg): void {
  if (b.rural) return;
  const { dice, centre: c, radius: R } = b;
  const names = dice.shuffled([...QUARTER_NAMES]);
  const wanted = Math.max(4, Math.round(b.o.quarters * b.factor));
  for (let tries = 0; b.quarters.length < wanted && tries < 2000; tries++) {
    const angle = dice.span(0, Math.PI * 2);
    const reach = R * Math.sqrt(dice.unit()) * 0.95;
    const at = xy(c.x + Math.cos(angle) * reach * 1.15, c.y + Math.sin(angle) * reach * 0.95);
    if (!pointInRing(b.outline, at)) continue;
    if (b.quarters.some((q) => Math.hypot(q.x - at.x, q.y - at.y) < R * 0.28)) continue;
    const k = b.quarters.length;
    const round = Math.floor(k / names.length);
    const base = names[k % names.length] as string;
    b.quarters.push({ x: at.x, y: at.y, name: round ? `${base}${round + 1}` : base });
  }
  const owner = new Int16Array(b.w * b.h).fill(-1);
  eachCell(b.within, (x, y) => {
    if (!b.inTown(x, y)) return;
    const wobble = (fbm2(b.key('wards'), x * 0.15, y * 0.15, { octaves: 2 }) - 0.5) * 3;
    let best = -1;
    let bestGap = Number.POSITIVE_INFINITY;
    b.quarters.forEach((q, k) => {
      const gap = Math.hypot(q.x - x, q.y - y) + (k % 2 ? wobble : -wobble);
      if (gap < bestGap) {
        bestGap = gap;
        best = k;
      }
    });
    owner[y * b.w + x] = best;
  });
  const ownerAt = (x: number, y: number) => owner[y * b.w + x] as number;
  for (let y = 1; y < b.h - 1; y++)
    for (let x = 1; x < b.w - 1; x++) {
      const mine = ownerAt(x, y);
      if (mine >= 0 && (ownerAt(x + 1, y) !== mine || ownerAt(x, y + 1) !== mine))
        b.street(x, y, 'road');
    }
}

/** 每一格到最近的街道（路）的步數（四鄰的廣度優先） */
function measureFrontage(b: Burg): void {
  const queue: number[] = [];
  eachCell(b.frontage, (x, y) => {
    const t = b.soilAt(x, y);
    if (b.busy.test(x, y) && (t === 'road' || t === 'path')) {
      b.frontage.write(x, y, 0);
      queue.push(y * b.w + x);
    }
  });
  for (let head = 0; head < queue.length; head++) {
    const cell = queue[head] as number;
    const x = cell % b.w;
    const y = Math.floor(cell / b.w);
    const next = b.frontage.read(x, y) + 1;
    for (const [nx, ny] of [
      [x + 1, y],
      [x - 1, y],
      [x, y + 1],
      [x, y - 1],
    ] as const) {
      if (!withinGrid(b.frontage, nx, ny) || b.frontage.read(nx, ny) <= next) continue;
      b.frontage.write(nx, ny, next);
      queue.push(ny * b.w + nx);
    }
  }
}

/* ---------- 地標 ---------- */

/** 在 near 附近找一塊 w × h 的空地（範圍一圈圈放大，每圈試 40 次） */
function siteLandmark(b: Burg, w: number, h: number, near: Pt, title: string): boolean {
  const allowed = (x: number, y: number) => b.inTown(x, y) || b.rural;
  for (let ring = 0; ring < 25; ring++)
    for (let k = 0; k < 40; k++) {
      const x = Math.round(near.x + b.dice.span(-ring, ring) - w / 2);
      const y = Math.round(near.y + b.dice.span(-ring, ring) - h / 2);
      if (!b.fits(x, y, w, h, allowed)) continue;
      b.raise(x, y, w, h, 'slate');
      if (b.o.labels) b.labels.push({ x: x + w / 2, y: y + h + 0.8, text: title, size: 1.1 });
      return true;
    }
  return false;
}

/** 大教堂 5 × 9 在廣場旁（往隨機方向離中心 半徑＋5 格附近）；市集村是 3 × 5 的禮拜堂（廣場東邊） */
function church(b: Burg): void {
  const c = b.centre;
  if (b.rural) {
    if (!siteLandmark(b, 3, 5, xy(c.x + 6, c.y), LANDMARK_TITLES.chapel))
      b.missing.push(LANDMARK_TITLES.chapel);
    return;
  }
  const angle = b.dice.span(0, Math.PI * 2);
  const near = xy(c.x + Math.cos(angle) * 10, c.y + Math.sin(angle) * 10);
  if (!siteLandmark(b, 5, 9, near, LANDMARK_TITLES.cathedral))
    b.missing.push(LANDMARK_TITLES.cathedral);
}

/** 城堡：城的邊上 9 × 9 的岩地，四周 0.8 格的石牆與 4 座塔，中間 4 × 4 的主塔 */
function castle(b: Burg): void {
  if (!b.o.keep || b.rural) return;
  const { dice, centre: c, radius: R } = b;
  const size = 9;
  const angle = dice.span(0, Math.PI * 2);
  let x0 = Math.round(c.x + Math.cos(angle) * R * 0.75 - size / 2);
  let y0 = Math.round(c.y + Math.sin(angle) * R * 0.62 - size / 2);
  const any = () => true;
  let ok = b.fits(x0, y0, size, size, any);
  for (let ring = 1; ring < 14 && !ok; ring++)
    for (let k = 0; k < 16 && !ok; k++) {
      const nx = x0 + dice.roll(-ring, ring);
      const ny = y0 + dice.roll(-ring, ring);
      if (b.fits(nx, ny, size, size, any)) {
        x0 = nx;
        y0 = ny;
        ok = true;
      }
    }
  if (!ok) {
    b.missing.push(LANDMARK_TITLES.castle);
    return;
  }
  for (let y = y0; y < y0 + size; y++)
    for (let x = x0; x < x0 + size; x++) {
      b.busy.flag(x, y);
      b.setSoil(x, y, 'rocky');
    }
  const lo = 0.5;
  const hi = size - 0.5;
  b.walls.push({
    path: [xy(x0 + lo, y0 + lo), xy(x0 + hi, y0 + lo), xy(x0 + hi, y0 + hi), xy(x0 + lo, y0 + hi)],
    loop: true,
    style: 'stone',
    width: 0.8,
    towers: true,
    capped: [true, true],
  });
  b.lots.push({ x: x0 + size / 2 - 2, y: y0 + size / 2 - 2, w: 4, h: 4, roof: 'slate' });
  if (b.o.labels)
    b.labels.push({ x: x0 + size / 2, y: y0 + size + 1, text: LANDMARK_TITLES.castle, size: 1.1 });
}

/* ---------- 房子 ---------- */

/** 第二輪補空地的大小（依序試） */
const INFILL = [
  [2, 2],
  [2, 1],
  [1, 2],
] as const;

/** 沿街的房子：離街一格的格子（打亂），往街區裡延伸；第二輪補小塊；街區中間是中庭與小屋 */
function houses(b: Burg): void {
  const { dice } = b;
  const grand = b.o.scale === 'city';
  const allowed = (x: number, y: number) =>
    b.rural
      ? b.arteryGap.read(x, y) < 4.5 && Math.hypot(x - b.centre.x, y - b.centre.y) < b.radius * 1.6
      : b.inTown(x, y);
  const deepest = b.rural ? 2 : 3;
  const fronts: Pt[] = [];
  eachCell(b.frontage, (x, y) => {
    if (b.frontage.read(x, y) === 1 && allowed(x, y)) fronts.push(xy(x, y));
  });
  dice.shuffled(fronts);
  for (const f of fronts) {
    if (b.busy.test(f.x, f.y) || !dice.odds(0.5 + 0.5 * b.o.crowding)) continue;
    /* 街在哪一邊：房子往反方向延伸 */
    const onStreet = (x: number, y: number) => b.frontage.read(x, y) === 0;
    const grow = onStreet(f.x - 1, f.y)
      ? xy(1, 0)
      : onStreet(f.x + 1, f.y)
        ? xy(-1, 0)
        : onStreet(f.x, f.y - 1)
          ? xy(0, 1)
          : onStreet(f.x, f.y + 1)
            ? xy(0, -1)
            : null;
    if (!grow) continue;
    const facade = dice.roll(2, b.rural ? 2 : 3);
    const depth = dice.roll(deepest - (b.rural ? 0 : 1), deepest);
    const w = grow.x ? depth : facade;
    const h = grow.x ? facade : depth;
    const x0 = grow.x < 0 ? f.x - w + 1 : grow.x > 0 ? f.x : f.x - Math.floor(facade / 2);
    const y0 = grow.y < 0 ? f.y - h + 1 : grow.y > 0 ? f.y : f.y - Math.floor(facade / 2);
    if (b.fits(x0, y0, w, h, allowed)) b.raise(x0, y0, w, h, roofing(dice, grand));
  }
  for (const f of fronts) {
    if (b.busy.test(f.x, f.y)) continue;
    const fit = INFILL.find(([w, h]) => b.fits(f.x, f.y, w, h, allowed));
    if (fit) b.raise(f.x, f.y, fit[0], fit[1], roofing(dice, grand));
  }
  if (b.rural) return;
  eachCell(b.within, (x, y) => {
    if (b.busy.test(x, y) || !b.inTown(x, y)) return;
    if (b.frontage.read(x, y) >= 3) {
      b.setSoil(x, y, 'grass');
      if (dice.odds(0.04))
        b.occ.drop(b.trees, 'tree', xy(x + 0.5, y + 0.5), dice.roll(0, 23) * 15, {
          size: [1.3, 1.3],
        });
    } else if (dice.odds(0.3 * b.o.crowding) && b.fits(x, y, 2, 2, allowed))
      b.raise(x, y, 2, 2, roofing(dice, false));
  });
}

/* ---------- 城牆、橋、周圍 ---------- */

/** 城牆沿著輪廓（1 格、每個角一座塔），每條主要道路出城的地方開一座城門 */
function cityWalls(b: Burg): void {
  if (!b.o.walled || b.rural) return;
  let pieces: Bastion[] = [
    {
      path: b.outline.map((p) => xy(Math.round(p.x * 1000) / 1000, Math.round(p.y * 1000) / 1000)),
      loop: true,
      style: 'stone',
      width: 1,
      towers: true,
      capped: [true, true],
    },
  ];
  for (const line of b.arteries) {
    const k = line.findIndex((p, i) => {
      const q = line[i + 1];
      return !!q && pointInRing(b.outline, p) && !pointInRing(b.outline, q);
    });
    if (k < 0) continue;
    const p = line[k] as Pt;
    const q = line[k + 1] as Pt;
    const crossing = xy((p.x + q.x) / 2, (p.y + q.y) / 2);
    const piece = pieces.find((w) => onWall(w, crossing));
    const cut = piece && openGateway(piece, crossing);
    if (!piece || !cut) continue;
    pieces = pieces.flatMap((w) => (w === piece ? cut.pieces : [w]));
    b.gates.push(cut.gate);
  }
  b.walls.push(...pieces);
}

/** 橋：每條過河的主要道路一座（2.2 × 5），在路過河那幾段的平均位置 */
function bridges(b: Burg): void {
  const river = b.river;
  if (!river) return;
  for (const line of b.arteries) {
    const wet: Pt[] = [];
    let heading = 0;
    line.forEach((p, i) => {
      const q = line[i + 1];
      if (!q) return;
      const mid = xy((p.x + q.x) / 2, (p.y + q.y) / 2);
      const cx = Math.floor(mid.x);
      const cy = Math.floor(mid.y);
      if (!withinGrid(river, cx, cy) || river.read(cx, cy) > 1.8) return;
      wet.push(mid);
      heading = Math.atan2(q.y - p.y, q.x - p.x);
    });
    if (!wet.length) continue;
    const at = xy(
      wet.reduce((s, p) => s + p.x, 0) / wet.length,
      wet.reduce((s, p) => s + p.y, 0) / wet.length,
    );
    const rot = Math.round(((heading * 180) / Math.PI - 90 + 360) % 360);
    b.occ.drop(b.props, 'bridge', at, rot, { size: [2.2, 5], force: true });
  }
}

/** 周圍（城外、離中心 R × 1.15 以上，市集村 × 1.3）：田、樹林、農家 */
function countryside(b: Burg): void {
  const share = b.o.farmland;
  if (share <= 0) return;
  const { dice, centre: c } = b;
  const out = (x: number, y: number) =>
    !b.inTown(x, y) && Math.hypot(x - c.x, y - c.y) > b.radius * (b.rural ? 1.3 : 1.15);
  for (let k = 0; k < Math.round(120 * share); k++) {
    const x0 = dice.roll(1, b.w - 10);
    const y0 = dice.roll(1, b.h - 8);
    const fw = dice.roll(5, 10);
    const fh = dice.roll(4, 8);
    let ok = true;
    for (let y = y0; y < y0 + fh && ok; y++)
      for (let x = x0; x < x0 + fw && ok; x++)
        if (b.busy.test(x, y) || !out(x, y) || b.arteryGap.read(x, y) > 16) ok = false;
    if (!ok) continue;
    for (let y = y0; y < y0 + fh; y++)
      for (let x = x0; x < x0 + fw; x++) {
        b.setSoil(x, y, 'field');
        b.busy.flag(x, y);
      }
  }
  eachCell(b.busy, (x, y) => {
    if (b.busy.test(x, y) || !out(x, y)) return;
    if (fbm2(b.key('forest'), x * 0.07, y * 0.07, { octaves: 3 }) <= 0.66 - 0.1 * share) return;
    b.setSoil(x, y, 'forest');
    if (dice.odds(0.22)) {
      const kind = dice.odds(0.3) ? 'conifer' : 'tree';
      b.occ.drop(b.trees, kind, xy(x + 0.5, y + 0.5), dice.roll(0, 23) * 15, {
        size: [1.4, 1.4],
        force: true,
        keepFree: true,
      });
    }
  });
  for (let k = 0; k < Math.round(8 * share); k++) {
    const x = dice.roll(2, b.w - 4);
    const y = dice.roll(2, b.h - 4);
    if (out(x, y) && b.arteryGap.read(x, y) < 6 && b.fits(x, y, 2, 3, () => true))
      b.raise(x, y, 2, 3, 'thatch');
  }
}

/* ---------- 輸出 ---------- */

/** 產生城市；另外回傳每個區與城市的輪廓（測試用） */
export function planCity(o: CityOptions): GenPlan & { quarters: Quarter[]; outline: Pt[] } {
  const b = new Burg(o);
  const name = b.dice.choose(TOWN_TITLES);
  layout(b);
  riverbed(b);
  arteries(b);
  marketSquare(b);
  quarters(b);
  measureFrontage(b);
  church(b);
  castle(b);
  houses(b);
  cityWalls(b);
  bridges(b);
  countryside(b);
  if (o.labels) {
    b.labels.push({
      x: b.centre.x,
      y: Math.max(2, b.centre.y - b.radius - 3),
      text: name,
      size: 2.4,
    });
    for (const q of b.quarters)
      if (b.dice.odds(0.5)) b.labels.push({ x: q.x, y: q.y, text: q.name, size: 0.9 });
  }
  const grass = terrainCode('grass');
  return {
    kind: 'city',
    name,
    cols: b.w,
    rows: b.h,
    cellMeters: CITY_METERS,
    showGrid: false,
    base: 'grass',
    terrain: b.soil.map((v) => (v === grass ? 0 : v)),
    buildings: [],
    lots: b.lots,
    props: b.props,
    trees: b.trees,
    ramparts: b.walls.map(settleWall),
    gates: b.gates,
    labels: b.labels,
    roofs: false,
    missing: b.missing,
    quarters: b.quarters,
    outline: b.outline,
  };
}
