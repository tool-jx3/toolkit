/**
 * 村鎮產生器（1 格＝1.5 m）。流程：鋪地面 → 道路與廣場 → 河 → 橋 → 沿路找建築的位置 → 照 blueprints 蓋房子 →
 * 廣場的擺設 → 圍牆與門 → 街燈 → 圍起來的田 → 樹與草叢 → 二樓。
 * 規則與數字參考 eugea-map-maker 的村鎮產生器（MIT，見規格 3.7.2），程式照本站的資料結構寫。
 */
import { fbm2 } from '@/core/timeline/noise';
import { BLUEPRINTS } from './blueprints';
import { Dice } from './dice';
import { eachCell, Layer, Mask, withinGrid } from './field';
import { type Lot, lotExtent, type Raised, raiseGround, raiseUpper } from './furnish';
import { HOUSE_TITLES } from './names';
import { Occupancy } from './occupancy';
import type { VillageOptions } from './params';
import { meander, type Pt, segmentCross, stampDistance, xy } from './shapes';
import { readStorey, StoreyGrid } from './storey';
import {
  type BuildingKind,
  type GenPlan,
  type PlanBuilding,
  type PlanProp,
  type RoofKind,
  TERRAIN_SEQUENCE,
  type TerrainId,
  terrainCode,
} from './types';
import { type Bastion, onWall, openGateway, settleWall } from './walls';

export const VILLAGE_METERS = 1.5;

/** 河的寬（格） */
const RIVER_WIDTH = 3.2;
/** 有圍牆時建築離地圖邊至少幾格（圍牆在建築外 2.5 格、塔的半徑約 1 格） */
export const WALLED_MARGIN = 4;

interface Street {
  line: Pt[];
  width: number;
}

interface Building {
  lot: Lot;
  name: string;
  roof: RoofKind;
  raised?: Raised;
  firstItem: number;
  lastItem: number;
  yard: PlanProp[];
}

/** 產生中的村鎮 */
class Hamlet {
  readonly dice: Dice;
  readonly w: number;
  readonly h: number;
  /** 每一格的地形代碼 */
  readonly soil: Uint8Array;
  readonly pave: TerrainId;
  streets: Street[] = [];
  /** 到最近的路邊的距離（路上 ≤ 0） */
  readonly roadGap: Layer;
  river: Layer | null = null;
  plaza = xy(0, 0);
  readonly plazaRadius: number;
  /** 道路、水、建築與它們四周一格：建築與田不能放 */
  readonly keepOut: Mask;
  readonly occ: Occupancy;
  readonly floor: StoreyGrid;
  readonly attic: StoreyGrid;
  readonly buildings: Building[] = [];
  readonly outdoor: PlanProp[] = [];
  readonly greenery: PlanProp[] = [];
  readonly gates: PlanProp[] = [];
  readonly walls: Bastion[] = [];

  constructor(readonly o: VillageOptions) {
    this.dice = new Dice(o.seed || 'village');
    this.w = o.width;
    this.h = o.height;
    this.soil = new Uint8Array(this.w * this.h);
    this.pave = o.paved ? 'road' : 'path';
    this.roadGap = new Layer(this.w, this.h, 1e9);
    this.plazaRadius = o.paved ? 4.5 : 3.5;
    this.keepOut = new Mask(this.w, this.h);
    this.occ = new Occupancy(this.w, this.h);
    this.floor = new StoreyGrid(this.w, this.h);
    this.attic = new StoreyGrid(this.w, this.h);
  }

  soilAt(x: number, y: number): TerrainId | null {
    if (!withinGrid(this.roadGap, x, y)) return null;
    const code = this.soil[y * this.w + x] as number;
    return TERRAIN_SEQUENCE[code - 1] ?? null;
  }

  setSoil(x: number, y: number, t: TerrainId): void {
    if (withinGrid(this.roadGap, x, y)) this.soil[y * this.w + x] = terrainCode(t);
  }

  wet(x: number, y: number): boolean {
    const t = this.soilAt(x, y);
    return t === 'water' || t === 'deep';
  }

  /** 路寬：道路寬（城鎮 ＋0.5） */
  get mainWidth(): number {
    return Math.max(1, Math.min(4, this.o.street)) + (this.o.paved ? 0.5 : 0);
  }
}

/* ---------- 地面、道路、河 ---------- */

function sow(t: Hamlet): void {
  const key = `${t.o.seed}:ground`;
  eachCell(t.roadGap, (x, y) => {
    const patchy = !t.o.paved && fbm2(key, x * 0.08, y * 0.08, { octaves: 3 }) > 0.66;
    t.setSoil(x, y, patchy ? 'dirt' : 'grass');
  });
}

/** 城鎮：十字的大路＋2～4 條直的副路；村莊：一條橫貫的彎路＋往上或往下的支路（一半的機率兩邊都有） */
function layStreets(t: Hamlet): void {
  const { dice, w, h } = t;
  const main = t.mainWidth;
  t.plaza = xy(dice.span(0.38, 0.62) * w, dice.span(0.4, 0.6) * h);
  const c = t.plaza;
  if (t.o.paved) {
    t.streets.push({ line: [xy(-1, c.y), xy(w + 1, c.y)], width: main });
    t.streets.push({ line: [xy(c.x, -1), xy(c.x, h + 1)], width: main });
    const count = dice.roll(2, 4);
    for (let k = 0; k < count; k++) {
      const sign = dice.odds(0.5) ? -1 : 1;
      if (k % 2 === 0) {
        const y = c.y + sign * dice.span(9, 12);
        if (y <= 4 || y >= h - 4) continue;
        const from = dice.odds(0.5) ? -1 : c.x;
        const to = dice.odds(0.5) ? w + 1 : c.x;
        t.streets.push({ line: [xy(from, y), xy(to, y)], width: main - 0.5 });
      } else {
        const x = c.x + sign * dice.span(11, 15);
        if (x <= 4 || x >= w - 4) continue;
        const from = dice.odds(0.5) ? -1 : c.y;
        const to = dice.odds(0.5) ? h + 1 : c.y;
        t.streets.push({ line: [xy(x, from), xy(x, to)], width: main - 0.5 });
      }
    }
  } else {
    t.streets.push({
      line: meander(dice, xy(-1, c.y), xy(w + 1, c.y + dice.span(-3, 3)), 3),
      width: main,
    });
    const north = dice.odds(0.5);
    const branch = (up: boolean) =>
      t.streets.push({
        line: meander(dice, c, xy(c.x + dice.span(-6, 6), up ? -1 : h + 1), 3),
        width: main - 0.5,
      });
    branch(north);
    if (dice.odds(0.5)) branch(!north);
  }
  /* 到路邊的距離：每條路算到路邊外 6 格，廣場是圓 */
  for (const s of t.streets) {
    const one = new Layer(w, h, 1e9);
    stampDistance(one, s.line, s.width / 2 + 6);
    t.roadGap.merge(one, -s.width / 2);
  }
  eachCell(t.roadGap, (x, y) => {
    t.roadGap.lower(x, y, Math.hypot(x + 0.5 - c.x, y + 0.5 - c.y) - t.plazaRadius);
    if (t.roadGap.read(x, y) <= 0) t.setSoil(x, y, t.pave);
  });
}

/** 河：寬 3.2 格，從上到下（在寬的 12～25% 或 75～88%）；中線 0.6 格內深水、1.6 格內淺水、2.4 格內沙岸（路除外） */
function cutRiver(t: Hamlet): void {
  if (!t.o.hasRiver) return;
  const { dice, w, h } = t;
  const x = (dice.odds(0.5) ? dice.span(0.12, 0.25) : dice.span(0.75, 0.88)) * w;
  const layer = new Layer(w, h, 1e9);
  stampDistance(
    layer,
    meander(dice, xy(x, -1), xy(x + dice.span(-5, 5), h + 1), 4),
    RIVER_WIDTH / 2 + 2,
  );
  t.river = layer;
  const halfWidth = RIVER_WIDTH / 2;
  eachCell(layer, (cx, cy) => {
    const gap = layer.read(cx, cy);
    if (gap <= halfWidth - 1) t.setSoil(cx, cy, 'deep');
    else if (gap <= halfWidth) t.setSoil(cx, cy, 'water');
    else if (gap <= halfWidth + 0.8 && t.roadGap.read(cx, cy) > 0) t.setSoil(cx, cy, 'sand');
  });
}

/** 路與水佔掉的格子 */
function reserveGround(t: Hamlet): void {
  eachCell(t.roadGap, (x, y) => {
    if (t.roadGap.read(x, y) <= 0.3 || t.wet(x, y)) {
      t.keepOut.flag(x, y);
      t.occ.taken.flag(x, y);
    }
  });
}

/** 橋：每條路穿過河的那一段，取那一段的平均位置；長＝河寬＋2.4、寬＝路寬＋1，方向取 15° 的倍數 */
function spanBridges(t: Hamlet): void {
  const river = t.river;
  if (!river) return;
  for (const s of t.streets) {
    /* 沿路每 0.5 格取一點 */
    const samples: Pt[] = [];
    s.line.forEach((a, k) => {
      const b = s.line[k + 1];
      if (!b) return;
      const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) * 2);
      for (let i = 0; i < n; i++)
        samples.push(xy(a.x + ((b.x - a.x) * i) / n, a.y + ((b.y - a.y) * i) / n));
    });
    const wetRun: Pt[] = [];
    let heading = xy(0, 1);
    for (let i = 0; i + 1 < samples.length; i++) {
      const p = samples[i] as Pt;
      const inRiver = river.read(Math.floor(p.x), Math.floor(p.y)) <= RIVER_WIDTH / 2 + 0.2;
      if (!inRiver) {
        if (wetRun.length) break;
        continue;
      }
      wetRun.push(p);
      const q = samples[i + 1] as Pt;
      heading = xy(q.x - p.x, q.y - p.y);
    }
    if (!wetRun.length) continue;
    const mid = xy(
      wetRun.reduce((acc, p) => acc + p.x, 0) / wetRun.length,
      wetRun.reduce((acc, p) => acc + p.y, 0) / wetRun.length,
    );
    const deg = Math.round((Math.atan2(-heading.x, heading.y) * 180) / Math.PI / 15) * 15;
    t.occ.drop(t.outdoor, 'bridge', mid, ((deg % 360) + 360) % 360, {
      size: [s.width + 1, RIVER_WIDTH + 2.4],
      force: true,
      keepFree: true,
    });
  }
}

/* ---------- 建築 ---------- */

/** 沿著每條路每一格一個候選點（打亂），記下那一段是橫的還是直的 */
function roadsideSpots(t: Hamlet): { at: Pt; across: boolean }[] {
  const spots: { at: Pt; across: boolean }[] = [];
  for (const s of t.streets)
    s.line.forEach((a, k) => {
      const b = s.line[k + 1];
      if (!b) return;
      const n = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.y - a.y)));
      const across = Math.abs(b.x - a.x) >= Math.abs(b.y - a.y);
      for (let i = 0; i < n; i++)
        spots.push({ at: xy(a.x + ((b.x - a.x) * i) / n, a.y + ((b.y - a.y) * i) / n), across });
    });
  return t.dice.shuffled(spots);
}

function siteBuildings(t: Hamlet): void {
  const { dice, o } = t;
  const kinds = (Object.keys(BLUEPRINTS) as BuildingKind[]).map((k) => ({
    value: k,
    weight: o.paved ? BLUEPRINTS[k].weight.town : BLUEPRINTS[k].weight.village,
  }));
  const used = new Map<BuildingKind, number>();
  const margin = o.enclosure === 'none' ? 1 : WALLED_MARGIN;
  /* 建築與它四周一格不能碰到路、水、別的建築，也不能太靠地圖邊 */
  const roomy = (x: number, y: number, w: number, h: number) =>
    x >= margin &&
    y >= margin &&
    x + w <= t.w - margin &&
    y + h <= t.h - margin &&
    !t.keepOut.anyIn(x - 1, y - 1, w + 2, h + 2);
  for (const spot of roadsideSpots(t)) {
    if (t.buildings.length >= o.houses) break;
    let kind = dice.byWeight(kinds);
    const bp = BLUEPRINTS[kind];
    if ((used.get(kind) ?? 0) >= (o.paved ? bp.cap.town : bp.cap.village)) kind = 'house';
    const [w, d] = BLUEPRINTS[kind].size(o.paved, dice);
    const setback = t.mainWidth / 2 + (o.paved ? 1 : dice.roll(1, 2));
    for (const side of dice.shuffled([-1, 1])) {
      const upper =
        BLUEPRINTS[kind].floors === 'always' ||
        (BLUEPRINTS[kind].floors === 'share' && dice.odds(o.upstairs));
      let lot: Lot;
      if (spot.across) {
        const x = Math.round(spot.at.x - w / 2);
        lot =
          side < 0
            ? { x, y: Math.floor(spot.at.y - setback - d), w, d, front: 2, kind, upper }
            : { x, y: Math.ceil(spot.at.y + setback), w, d, front: 0, kind, upper };
      } else {
        const y = Math.round(spot.at.y - w / 2);
        lot =
          side < 0
            ? { x: Math.floor(spot.at.x - setback - d), y, w, d, front: 1, kind, upper }
            : { x: Math.ceil(spot.at.x + setback), y, w, d, front: 3, kind, upper };
      }
      const ext = lotExtent(lot);
      if (!roomy(lot.x, lot.y, ext.w, ext.h)) continue;
      used.set(kind, (used.get(kind) ?? 0) + 1);
      t.keepOut.cover(lot.x - 1, lot.y - 1, ext.w + 2, ext.h + 2);
      /* 建築的範圍不放戶外的擺設 */
      for (let y = lot.y; y < lot.y + ext.h; y++)
        for (let x = lot.x; x < lot.x + ext.w; x++) t.occ.taken.flag(x, y);
      t.buildings.push({
        lot,
        name: dice.choose(HOUSE_TITLES[kind]),
        roof: BLUEPRINTS[kind].roof(o.paved, dice),
        firstItem: 0,
        lastItem: 0,
        yard: [],
      });
      break;
    }
  }
}

const OUTWARD: Readonly<Record<Lot['front'], Pt>> = {
  0: xy(0, -1),
  1: xy(1, 0),
  2: xy(0, 1),
  3: xy(-1, 0),
};

/** 蓋房子、屋外的擺設，再從大門鋪一條小路到路上（最多 4 格） */
function raiseBuildings(t: Hamlet): void {
  for (const b of t.buildings) {
    b.firstItem = t.floor.items.length;
    b.raised = raiseGround(t.floor, b.lot, t.dice, t.o.furnishing, (kind, at, rot, size) =>
      Boolean(t.occ.drop(b.yard, kind, at, rot, size ? { size } : {})),
    );
    b.lastItem = t.floor.items.length;
    const step = OUTWARD[b.lot.front];
    for (let k = 1; k <= 4; k++) {
      const x = b.raised.door.x + step.x * k;
      const y = b.raised.door.y + step.y * k;
      if (!withinGrid(t.roadGap, x, y) || t.roadGap.read(x, y) <= 0) break;
      const now = t.soilAt(x, y);
      if (now === 'grass' || now === 'dirt') t.setSoil(x, y, t.pave);
      t.occ.taken.flag(x, y);
    }
  }
}

/* ---------- 戶外 ---------- */

/** 廣場：村莊是井、城鎮是噴泉加 4 個攤位；東南方一個路標 */
function dressPlaza(t: Hamlet): void {
  const c = t.plaza;
  const r = t.plazaRadius;
  const centre = t.o.paved
    ? xy(Math.floor(c.x) + 1, Math.floor(c.y) + 1)
    : xy(Math.floor(c.x) + 0.5, Math.floor(c.y) + 0.5);
  t.occ.drop(t.outdoor, t.o.paved ? 'fountain' : 'well', centre, 0, { force: true });
  if (t.o.paved)
    [45, 135, 225, 315].forEach((deg, k) => {
      const a = (deg * Math.PI) / 180;
      t.occ.drop(
        t.outdoor,
        'stall',
        xy(c.x + Math.cos(a) * (r - 1.3), c.y + Math.sin(a) * (r - 1.3)),
        k % 2 ? 90 : 0,
        {
          force: true,
        },
      );
    });
  t.occ.drop(t.outdoor, 'signpost', xy(c.x + r + 0.6, c.y + r * 0.5), 0, { force: true });
}

/** 圍牆：圍住所有建築（外接框往外 2.5 格），每條路穿過的地方開門（離角 3 格以上、門與門 5 格以上） */
function encircle(t: Hamlet): void {
  if (t.o.enclosure === 'none' || !t.buildings.length) return;
  let left = Number.POSITIVE_INFINITY;
  let top = Number.POSITIVE_INFINITY;
  let right = Number.NEGATIVE_INFINITY;
  let bottom = Number.NEGATIVE_INFINITY;
  for (const b of t.buildings) {
    const ext = lotExtent(b.lot);
    left = Math.min(left, b.lot.x);
    top = Math.min(top, b.lot.y);
    right = Math.max(right, b.lot.x + ext.w);
    bottom = Math.max(bottom, b.lot.y + ext.h);
  }
  const x0 = Math.max(1, left - 3) + 0.5;
  const y0 = Math.max(1, top - 3) + 0.5;
  const x1 = Math.min(t.w - 2, right + 2) + 0.5;
  const y1 = Math.min(t.h - 2, bottom + 2) + 0.5;
  const stone = t.o.enclosure === 'stone';
  const corners = [xy(x0, y0), xy(x1, y0), xy(x1, y1), xy(x0, y1)];
  let pieces: Bastion[] = [
    {
      path: corners,
      loop: true,
      style: stone ? 'stone' : 'palisade',
      width: stone ? 1 : 0.6,
      towers: true,
      capped: [true, true],
    },
  ];
  const openings: Pt[] = [];
  for (const s of t.streets)
    s.line.forEach((a, k) => {
      const b = s.line[k + 1];
      if (!b) return;
      corners.forEach((c, e) => {
        const hit = segmentCross(c, corners[(e + 1) % 4] as Pt, a, b);
        if (!hit) return;
        const nearCorner = Math.min(...corners.map((q) => Math.hypot(hit.x - q.x, hit.y - q.y)));
        if (nearCorner > 3 && openings.every((q) => Math.hypot(q.x - hit.x, q.y - hit.y) >= 5))
          openings.push(hit);
      });
    });
  for (const at of openings) {
    const piece = pieces.find((q) => onWall(q, at));
    const cut = piece && openGateway(piece, at);
    if (!piece || !cut) continue;
    pieces = pieces.flatMap((q) => (q === piece ? cut.pieces : [q]));
    t.gates.push(cut.gate);
  }
  t.walls.push(...pieces);
  /* 牆的路線上（前後一格）不放樹與田 */
  const barrier = (x: number, y: number) => {
    t.keepOut.flag(x, y);
    t.occ.taken.flag(x, y);
  };
  for (let x = Math.floor(x0) - 1; x <= Math.ceil(x1) + 1; x++)
    for (const edge of [y0, y1]) for (const dy of [-1, 0, 1]) barrier(x, Math.floor(edge) + dy);
  for (let y = Math.floor(y0) - 1; y <= Math.ceil(y1) + 1; y++)
    for (const edge of [x0, x1]) for (const dx of [-1, 0, 1]) barrier(Math.floor(edge) + dx, y);
}

/** 街燈：每扇大門依比例一盞（門外 0.8 格、旁邊 0.9 格）；城鎮另外沿路每 8 格一盞 */
function hangLanterns(t: Hamlet): void {
  if (t.o.lamps <= 0) return;
  for (const b of t.buildings) {
    if (!b.raised || !t.dice.odds(t.o.lamps)) continue;
    const out = OUTWARD[b.lot.front];
    const aside = b.lot.front % 2 === 0 ? xy(1, 0) : xy(0, 1);
    const d = b.raised.door;
    const at = xy(d.x + 0.5 + out.x * 0.8 + aside.x * 0.9, d.y + 0.5 + out.y * 0.8 + aside.y * 0.9);
    t.occ.drop(t.outdoor, 'lantern', at, 0, { force: true, keepFree: true });
  }
  if (!t.o.paved) return;
  for (const s of t.streets)
    s.line.forEach((a, k) => {
      const b = s.line[k + 1];
      if (!b) return;
      const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const dir = xy((b.x - a.x) / len, (b.y - a.y) / len);
      const off = s.width / 2 + 0.5;
      for (let along = 4; along < len; along += 8) {
        const at = xy(a.x + dir.x * along - dir.y * off, a.y + dir.y * along + dir.x * off);
        const cx = Math.floor(at.x);
        const cy = Math.floor(at.y);
        if (!withinGrid(t.roadGap, cx, cy) || t.floor.floorOf(cx, cy)) continue;
        if (t.river && t.river.read(cx, cy) < RIVER_WIDTH / 2 + 0.5) continue;
        t.occ.drop(t.outdoor, 'lantern', at, 0, { force: true, keepFree: true });
      }
    });
}

/** 圍起來的田（只有村莊）：比例 × 6 塊、最多試 200 次；柵欄每 2 格一段、留一個開口；一半的機率旁邊有乾草堆 */
function plantFields(t: Hamlet): void {
  if (t.o.paved) return;
  const { dice } = t;
  const wanted = Math.round(t.o.farmland * 6);
  let made = 0;
  for (let tries = 0; made < wanted && tries < 200; tries++) {
    const fw = dice.roll(5, 9);
    const fh = dice.roll(4, 7);
    const fx = dice.roll(1, t.w - fw - 2);
    const fy = dice.roll(1, t.h - fh - 2);
    let free = true;
    for (let y = fy - 2; y < fy + fh + 2 && free; y++)
      for (let x = fx - 2; x < fx + fw + 2 && free; x++) {
        if (!withinGrid(t.roadGap, x, y)) continue;
        if (
          t.keepOut.test(x, y) ||
          t.occ.taken.test(x, y) ||
          t.floor.floorOf(x, y) ||
          t.roadGap.read(x, y) < 1.5
        )
          free = false;
      }
    if (!free) continue;
    made++;
    for (let y = fy; y < fy + fh; y++)
      for (let x = fx; x < fx + fw; x++) {
        t.setSoil(x, y, 'field');
        t.keepOut.flag(x, y);
        t.occ.taken.flag(x, y);
      }
    /* 開口：0 上、1 右、2 下、3 左，在那一邊的第二段（左右兩邊在第一段） */
    const opening = dice.roll(0, 3);
    const fence = (at: Pt, rot: number) =>
      t.occ.drop(t.outdoor, 'fence', at, rot, { force: true, keepFree: true });
    for (let x = fx; x + 2 <= fx + fw; x += 2) {
      const gapHere = x === fx + 2;
      if (!(opening === 0 && gapHere)) fence(xy(x + 1, fy - 0.2), 0);
      if (!(opening === 2 && gapHere)) fence(xy(x + 1, fy + fh + 0.2), 0);
    }
    for (let y = fy; y + 2 <= fy + fh; y += 2) {
      const gapHere = y === fy;
      if (!(opening === 3 && gapHere)) fence(xy(fx - 0.2, y + 1), 90);
      if (!(opening === 1 && gapHere)) fence(xy(fx + fw + 0.2, y + 1), 90);
    }
    if (dice.odds(0.5)) t.occ.drop(t.outdoor, 'hay', xy(fx - 1.5, fy + 0.5), 0);
  }
}

/** 樹：空的草地每格的機率＝樹 × 12%（離地圖邊 4 格內）或 × 3%；另外樹 × 1.5% 是灌木或花叢 */
function scatterTrees(t: Hamlet): void {
  const { dice } = t;
  eachCell(t.roadGap, (x, y) => {
    if (
      t.occ.taken.test(x, y) ||
      t.keepOut.test(x, y) ||
      t.floor.floorOf(x, y) ||
      t.roadGap.read(x, y) < 1.5
    )
      return;
    const nearEdge = Math.min(x, y, t.w - 1 - x, t.h - 1 - y) < 4;
    const treeOdds = t.o.woods * (nearEdge ? 0.12 : 0.03);
    const roll = dice.unit();
    const centre = xy(x + 0.5, y + 0.5);
    if (roll < treeOdds) {
      const size = dice.span(1.6, 2.6);
      const kind = dice.odds(0.25) ? 'conifer' : 'tree';
      t.occ.drop(t.greenery, kind, centre, dice.roll(0, 23) * 15, {
        size: [size, size],
        force: true,
        keepFree: true,
      });
      t.occ.taken.flag(x, y);
    } else if (roll < treeOdds + 0.015 * t.o.woods) {
      t.occ.drop(t.greenery, dice.odds(0.6) ? 'shrub' : 'flowerbed', centre, 0);
    }
  });
}

/* ---------- 輸出 ---------- */

export function planVillage(o: VillageOptions): GenPlan {
  const t = new Hamlet(o);
  sow(t);
  layStreets(t);
  cutRiver(t);
  reserveGround(t);
  spanBridges(t);
  siteBuildings(t);
  raiseBuildings(t);
  dressPlaza(t);
  encircle(t);
  hangLanterns(t);
  plantFields(t);
  scatterTrees(t);
  const attic = new Map<Building, PlanProp[]>();
  for (const b of t.buildings) {
    if (!b.lot.upper || !b.raised) continue;
    const before = t.attic.items.length;
    raiseUpper(t.attic, b.raised, t.dice, o.furnishing);
    attic.set(b, t.attic.items.slice(before));
  }
  const buildings: PlanBuilding[] = t.buildings.map((b) => {
    const ext = lotExtent(b.lot);
    const area = { left: b.lot.x, top: b.lot.y, w: ext.w, h: ext.h };
    const upstairs = attic.get(b);
    const label = b.raised?.label ?? xy(b.lot.x + ext.w / 2, b.lot.y + ext.h / 2);
    return {
      kind: b.lot.kind,
      name: b.name,
      x: b.lot.x,
      y: b.lot.y,
      w: ext.w,
      h: ext.h,
      ground: readStorey(t.floor, area, t.floor.items.slice(b.firstItem, b.lastItem)),
      upper: upstairs ? readStorey(t.attic, area, upstairs) : null,
      yard: b.yard,
      roof: b.roof,
      label: { x: label.x, y: label.y },
    };
  });
  /* 底色是草地：草地記 0 */
  const grass = terrainCode('grass');
  const terrain = t.soil.map((v) => (v === grass ? 0 : v));
  return {
    kind: 'village',
    name: `${o.paved ? '城鎮' : '村莊'} ${o.seed}`.trim(),
    cols: t.w,
    rows: t.h,
    cellMeters: VILLAGE_METERS,
    showGrid: true,
    base: 'grass',
    terrain,
    buildings,
    lots: [],
    props: t.outdoor,
    trees: t.greenery,
    ramparts: t.walls.map(settleWall),
    gates: t.gates,
    labels: o.labels
      ? buildings.map((b) => ({ x: b.label.x, y: b.label.y, text: b.name, size: 0.6 }))
      : [],
    roofs: o.roofLayer,
    missing: [],
  };
}
