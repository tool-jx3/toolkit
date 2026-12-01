/**
 * 建築的配置器：照 blueprints.ts 的資料表蓋一棟建築——開窗、開門、切房間、鋪地板、照房間的用途擺家具、屋外的擺設，
 * 以及二樓。家具在建築自己的區域座標裡擺（不重疊），最後換成世界座標寫進樓層（storey.ts）。
 */
import {
  BLUEPRINTS,
  type Blueprint,
  type Box,
  type Facing,
  type Fixture,
  ROOM_KITS,
  type RoomUse,
  type Scene,
  type WallSide,
  YARDS,
  type YardScene,
  type Zone,
} from './blueprints';
import type { Dice } from './dice';
import { STAMPS } from './props';
import { type Pt, xy } from './shapes';
import { type Line, MARK, type Mark, type StoreyGrid } from './storey';
import type { BuildingKind, FloorId, PlanProp, PropKind } from './types';

/** 一棟建築的位置：外框左上 (x, y)、沿街的寬 w、深 d、臨街的一面（0 北、1 東、2 南、3 西） */
export interface Lot {
  x: number;
  y: number;
  w: number;
  d: number;
  front: 0 | 1 | 2 | 3;
  kind: BuildingKind;
  upper: boolean;
}

/** 世界座標的外框（寬、高） */
export const lotExtent = (lot: Lot): { w: number; h: number } =>
  lot.front % 2 === 0 ? { w: lot.w, h: lot.d } : { w: lot.d, h: lot.w };

/* ---------- 區域座標 ↔ 世界座標 ---------- */

const DIRECTION: Readonly<Record<Facing, Pt>> = {
  street: xy(0, -1),
  back: xy(0, 1),
  right: xy(1, 0),
  left: xy(-1, 0),
};

/** 區域座標系：世界的點＝原點＋ex × x＋ey × y */
class Plot {
  readonly origin: Pt;
  readonly ex: Pt;
  readonly ey: Pt;

  constructor(lot: Lot) {
    const { w, h } = lotExtent(lot);
    const frames: Record<Lot['front'], [Pt, Pt, Pt]> = {
      0: [xy(lot.x, lot.y), xy(1, 0), xy(0, 1)],
      1: [xy(lot.x + w, lot.y), xy(0, 1), xy(-1, 0)],
      2: [xy(lot.x, lot.y + h), xy(1, 0), xy(0, -1)],
      3: [xy(lot.x, lot.y), xy(0, 1), xy(1, 0)],
    };
    [this.origin, this.ex, this.ey] = frames[lot.front];
  }

  world(lx: number, ly: number): Pt {
    return xy(
      this.origin.x + this.ex.x * lx + this.ey.x * ly,
      this.origin.y + this.ex.y * lx + this.ey.y * ly,
    );
  }

  /** 區域的格子 → 世界的格子 */
  cellOf(cx: number, cy: number): Pt {
    const c = this.world(cx + 0.5, cy + 0.5);
    return xy(Math.floor(c.x), Math.floor(c.y));
  }

  /** 擺設的正面（朝下＝0°）轉向 facing 時的角度 */
  angle(facing: Facing): number {
    const v = DIRECTION[facing];
    const wx = this.ex.x * v.x + this.ey.x * v.y;
    const wy = this.ex.y * v.x + this.ey.y * v.y;
    const deg = Math.round((Math.atan2(-wx, wy) * 180) / Math.PI);
    return (deg + 360) % 360;
  }

  /** 區域座標的一段單位格線（從 a 到 b）在世界裡是哪一條 */
  seam(a: Pt, b: Pt): { line: Line; x: number; y: number } {
    const p = this.world(a.x, a.y);
    const q = this.world(b.x, b.y);
    return Math.abs(p.y - q.y) < 1e-9
      ? { line: 'h', x: Math.round(Math.min(p.x, q.x)), y: Math.round(p.y) }
      : { line: 'v', x: Math.round(p.x), y: Math.round(Math.min(p.y, q.y)) };
  }
}

/** 一棟建築正在蓋的狀態 */
class Site {
  readonly plot: Plot;
  stairs: { x: number; y: number; face: Facing } | null = null;
  private readonly held: Box[] = [];

  constructor(
    readonly lot: Lot,
    readonly grid: StoreyGrid,
    readonly scene: Scene,
  ) {
    this.plot = new Plot(lot);
  }

  /* ----- 地板與格線 ----- */

  pave(box: Box, floor: FloorId): void {
    for (let cy = box.y0; cy < box.y1; cy++)
      for (let cx = box.x0; cx < box.x1; cx++) {
        const c = this.plot.cellOf(cx, cy);
        this.grid.pave(c.x, c.y, floor);
      }
  }

  /** 深度 y 那一條橫的格線、第 x 格 */
  markAcross(x: number, y: number, m: Mark): void {
    const at = this.plot.seam(xy(x, y), xy(x + 1, y));
    this.grid.mark(at.line, at.x, at.y, m);
  }

  /** x 那一條直的格線、第 y 格 */
  markAlong(x: number, y: number, m: Mark): void {
    const at = this.plot.seam(xy(x, y), xy(x, y + 1));
    this.grid.mark(at.line, at.x, at.y, m);
  }

  /* ----- 擺設 ----- */

  hold(box: Box): void {
    this.held.push(box);
  }

  private vacant(box: Box): boolean {
    const slack = 0.02;
    const { w, d } = this.scene;
    if (box.x0 < -slack || box.y0 < -slack || box.x1 > w + slack || box.y1 > d + slack)
      return false;
    return this.held.every(
      (o) =>
        box.x1 <= o.x0 + slack ||
        o.x1 <= box.x0 + slack ||
        box.y1 <= o.y0 + slack ||
        o.y1 <= box.y0 + slack,
    );
  }

  /** 中心 (cx, cy)、正面朝 face；重疊時不放（force 照放） */
  setDown(
    item: PropKind,
    cx: number,
    cy: number,
    face: Facing,
    size?: readonly [number, number],
    force = false,
  ) {
    const [w, h] = size ?? [STAMPS[item].w, STAMPS[item].h];
    const sideways = face === 'left' || face === 'right';
    const spanX = sideways ? h : w;
    const spanY = sideways ? w : h;
    const box = { x0: cx - spanX / 2, y0: cy - spanY / 2, x1: cx + spanX / 2, y1: cy + spanY / 2 };
    if (!force && !this.vacant(box)) return null;
    this.held.push(box);
    const c = this.plot.world(cx, cy);
    const prop: PlanProp = {
      kind: item,
      x: Math.round(c.x * 1000) / 1000,
      y: Math.round(c.y * 1000) / 1000,
      w,
      h,
      rot: this.plot.angle(face),
    };
    this.grid.items.push(prop);
    return prop;
  }

  /** 背靠房間的某一面牆，沿牆的位置 t（0…1） */
  onWall(
    item: PropKind,
    room: Box,
    wall: 'front' | 'rear' | 'left' | 'right',
    t: number,
    size?: readonly [number, number],
  ) {
    const [w, h] = size ?? [STAMPS[item].w, STAMPS[item].h];
    const lateral = wall === 'front' || wall === 'rear';
    const slack = (lateral ? room.x1 - room.x0 : room.y1 - room.y0) - w;
    if (slack < 0) return null;
    const along = (lateral ? room.x0 : room.y0) + w / 2 + slack * t;
    const inset = h / 2 + 0.04;
    if (wall === 'rear') return this.setDown(item, along, room.y1 - inset, 'street', [w, h]);
    if (wall === 'front') return this.setDown(item, along, room.y0 + inset, 'back', [w, h]);
    if (wall === 'left') return this.setDown(item, room.x0 + inset, along, 'right', [w, h]);
    return this.setDown(item, room.x1 - inset, along, 'left', [w, h]);
  }

  /** 幾面牆（打亂）× 幾個位置，第一個放得下的 */
  anyWall(
    item: PropKind,
    room: Box,
    walls: readonly ('front' | 'rear' | 'left' | 'right')[],
    size?: readonly [number, number],
  ) {
    const dice = this.scene.dice;
    for (const wall of dice.shuffled([...walls]))
      for (const t of dice.shuffled([0.5, 0.2, 0.8, 0, 1, 0.35, 0.65])) {
        const got = this.onWall(item, room, wall, t, size);
        if (got) return got;
      }
    return null;
  }

  /** 角落的雜物（0.9 × 0.9）：數量 × 密度，每件最多試三個位置 */
  heap(room: Box, count: number, kinds: readonly PropKind[]): void {
    const dice = this.scene.dice;
    const total = Math.round(count * this.scene.density);
    for (let n = 0; n < total; n++) {
      const kind = dice.choose(kinds);
      const corner = dice.roll(0, 3);
      const rightSide = corner % 2 === 1;
      const frontSide = corner >= 2;
      const baseX = rightSide ? room.x1 - 0.5 : room.x0 + 0.5;
      const baseY = frontSide ? room.y0 + 0.5 : room.y1 - 0.5;
      for (let attempt = 0; attempt < 3; attempt++) {
        const dx = attempt === 0 ? 0 : attempt * dice.span(0.8, 1);
        const dy = attempt === 0 ? 0 : dice.span(0, 0.9);
        const x = baseX + (rightSide ? -dx : dx);
        const y = baseY + (frontSide ? dy : -dy);
        if (this.setDown(kind, x, y, 'street', [0.9, 0.9])) break;
      }
    }
  }

  /** 一組桌椅（桌子 2 或 3 × 1；兩側各一條長凳，或每格一張椅子；60% 一個燭台） */
  dining(cx: number, cy: number, long: boolean, benches: boolean): boolean {
    const tw = long ? 3 : 2;
    if (!this.vacant({ x0: cx - tw / 2 - 0.8, y0: cy - 1.3, x1: cx + tw / 2 + 0.8, y1: cy + 1.3 }))
      return false;
    this.setDown('table', cx, cy, 'street', [tw, 1], true);
    const near = cy - 0.85;
    const far = cy + 0.85;
    if (benches) {
      this.setDown('bench', cx, near, 'back', [tw, 0.55], true);
      this.setDown('bench', cx, far, 'street', [tw, 0.55], true);
    } else
      for (let k = 0; k < tw; k++) {
        const x = cx - tw / 2 + 0.5 + k;
        this.setDown('chair', x, near, 'back', [0.7, 0.7], true);
        this.setDown('chair', x, far, 'street', [0.7, 0.7], true);
      }
    if (this.scene.dice.odds(0.6))
      this.setDown(
        'candles',
        cx + this.scene.dice.span(-0.4, 0.4),
        cy,
        'street',
        [0.45, 0.45],
        true,
      );
    return true;
  }

  /** 離 (cx, cy) 最近、放得下的地方擺一組桌椅（每 0.5 格一個候選，離牆至少 1.6／1.4 格）；長桌放不下改短桌 */
  diningNear(room: Box, cx: number, cy: number, long: boolean, benches: boolean): boolean {
    const spots: Pt[] = [];
    for (let y = room.y0 + 1.4; y <= room.y1 - 1.4; y += 0.5)
      for (let x = room.x0 + 1.6; x <= room.x1 - 1.6; x += 0.5) spots.push(xy(x, y));
    const away = (p: Pt) => Math.hypot(p.x - cx, p.y - cy);
    spots.sort((p, q) => away(p) - away(q));
    if (spots.some((p) => this.dining(p.x, p.y, long, benches))) return true;
    return long ? this.diningNear(room, cx, cy, false, benches) : false;
  }

  /** 圓桌（2 × 2，椅子畫在圖章裡） */
  roundSetting(cx: number, cy: number): boolean {
    if (!this.vacant({ x0: cx - 1.1, y0: cy - 1.1, x1: cx + 1.1, y1: cy + 1.1 })) return false;
    this.setDown('round-table', cx, cy, 'street', [2, 2], true);
    return true;
  }

  /** 臥室：雙人床或單人床（寬 4 格以上的單人房再一張）、衣櫃、寶箱、一半的機率有地毯 */
  restArea(room: Box, double: boolean): void {
    const dice = this.scene.dice;
    const first = double
      ? this.onWall('double-bed', room, 'rear', dice.span(0.2, 0.8), [2, 2])
      : this.onWall('bed', room, 'rear', dice.span(0.1, 0.9), [1, 2]);
    if (!first) this.anyWall('bed', room, ['left', 'right'], [1, 2]);
    if (!double && room.x1 - room.x0 >= 4)
      this.onWall('bed', room, 'rear', dice.odds(0.5) ? 0 : 1, [1, 2]);
    this.anyWall('wardrobe', room, ['left', 'right', 'front'], [1.4, 0.65]);
    this.anyWall('chest', room, ['rear', 'left', 'right'], [0.9, 0.9]);
    if (dice.odds(0.5))
      this.setDown('rug', (room.x0 + room.x1) / 2, (room.y0 + room.y1) / 2, 'street', [1.6, 1.2]);
  }
}

/* ---------- 固定的配置 ---------- */

const PATTERNS: Record<
  Extract<Fixture, { put: 'pattern' }>['name'],
  (site: Site, room: Box) => void
> = {
  /** 吧台：沿著大廳後面的牆、靠倉庫那一側；後面是層架與酒桶，前面每格一張凳子 */
  bar(site, room) {
    const { w } = site.scene;
    const back = room.y1;
    const len = Math.min(5, w - 4);
    const start = w - 1 - len;
    const mid = start + len / 2;
    site.setDown('bar', mid, back - 1.5, 'street', [len, 0.8]);
    site.setDown('shelf', mid, back - 0.3, 'street', [Math.min(len, 3), 0.45]);
    site.setDown('keg', start + len - 0.7, back - 0.6, 'street', [1.2, 0.75]);
    site.hold({ x0: start, y0: back - 1.1, x1: start + len, y1: back });
    for (let k = 0; k + 0.5 < len; k++)
      site.setDown('stool', start + 0.5 + k, back - 2.35, 'back', [0.5, 0.5]);
  },
  /** 桌子：每 2.8 × 2.6 格一個位置（打亂），15% 空著；圓桌 55%，否則桌椅（40% 長桌、一半長凳）；放不下改圓桌 */
  tables(site, room) {
    const { dice, w } = site.scene;
    const spots: Pt[] = [];
    for (let y = room.y0 + 1.6; y < room.y1 - 2.6; y += 2.6)
      for (let x = 1.7; x < w - 1.5; x += 2.8) spots.push(xy(x, y));
    for (const p of dice.shuffled(spots)) {
      if (dice.odds(0.15)) continue;
      const done = dice.odds(0.55)
        ? site.roundSetting(p.x, p.y)
        : site.dining(p.x, p.y, dice.odds(0.4), dice.odds(0.5));
      if (!done) site.roundSetting(p.x + 0.3, p.y + 0.3);
    }
  },
  /** 樓梯靠臨街的牆、在大門的另一側（酒館） */
  'front-stairs'(site) {
    const { w, door } = site.scene;
    const onLeft = door > w / 2;
    const face: Facing = onLeft ? 'right' : 'left';
    const x = onLeft ? 1 : w - 1;
    for (const y of [0.6, 1.1, 1.6])
      if (site.setDown('stairs', x, y, face, [1, 2])) {
        site.stairs = { x, y, face };
        return;
      }
  },
  /** 樓梯在房間後面的角落、靠側牆 */
  'corner-stairs'(site, room) {
    const onLeft = site.scene.dice.odds(0.5);
    const x = onLeft ? room.x0 + 0.5 : room.x1 - 0.5;
    const y = room.y1 - 1;
    if (site.setDown('stairs', x, y, 'street', [1, 2])) site.stairs = { x, y, face: 'street' };
  },
  /** 禮拜堂的走道：大門到祭壇前 2 格鋪地毯（寬是偶數時兩格寬） */
  aisle(site) {
    const { w, d } = site.scene;
    const mid = w / 2;
    const cols = w % 2 === 0 ? [Math.floor(mid - 0.5), Math.floor(mid)] : [Math.floor(mid - 0.5)];
    for (const cx of cols) site.pave({ x0: cx, y0: 0, x1: cx + 1, y1: d - 2 }, 'carpet');
    site.hold({ x0: mid - 0.9, y0: 0, x1: mid + 0.9, y1: d - 2.4 });
  },
  /** 長椅：走道兩側，每 1.3 格一排，正面朝祭壇 */
  benches(site) {
    const { w, d } = site.scene;
    const mid = w / 2;
    const len = Math.max(1.5, mid - 1.2);
    for (let y = 1.6; y < d - 3.2; y += 1.3)
      for (const side of [-1, 1])
        site.setDown('pew', mid + side * (len / 2 + 0.9), y, 'back', [len, 0.7]);
  },
  /** 畜欄：慣用側的牆，每 2 格一道柵欄，一半的機率有乾草 */
  stalls(site) {
    const { w, d, dice, hand } = site.scene;
    const x = hand === 'left' ? 1.1 : w - 1.1;
    for (let y = 1; y < d - 1; y += 2) {
      site.setDown('fence', x, y + 1, 'street', [2, 0.3]);
      if (dice.odds(0.5)) site.setDown('hay', x, y + 0.5, 'street', [0.8, 0.8]);
    }
  },
  /** 倉庫的貨：每格（大門前留走道）55% × 密度＋20% 一件 */
  goods(site) {
    const { w, d, dice, door, density } = site.scene;
    for (let y = 1; y < d - 0.5; y++)
      for (let x = 0.5; x < w; x++) {
        if (Math.abs(x - (door + 1)) < 1.5) continue;
        if (dice.odds(0.55 * density + 0.2))
          site.setDown(
            dice.choose<PropKind>(['crate', 'crate', 'barrel', 'sacks']),
            x,
            y,
            'street',
            [0.9, 0.9],
          );
      }
  },
};

/* ---------- 照表執行 ---------- */

function sideOf(scene: Scene, wall: WallSide): 'front' | 'rear' | 'left' | 'right' {
  if (wall === 'hand') return scene.hand;
  if (wall === 'offhand') return scene.hand === 'left' ? 'right' : 'left';
  return wall;
}

function runFixture(site: Site, room: Box, f: Fixture): void {
  const scene = { ...site.scene, room };
  const dice = scene.dice;
  switch (f.put) {
    case 'wall': {
      if (f.when && !f.when(scene)) return;
      if (f.odds !== undefined && !dice.odds(f.odds)) return;
      const item = typeof f.item === 'string' ? f.item : dice.choose(f.item as readonly PropKind[]);
      const size = typeof f.size === 'function' ? f.size(scene) : f.size;
      const walls = f.on.map((w) => sideOf(scene, w));
      let got: PlanProp | null;
      if (f.at === undefined) got = site.anyWall(item, room, walls, size);
      else {
        const t = typeof f.at === 'number' ? f.at : dice.span(f.at[0], f.at[1]);
        got = site.onWall(item, room, walls[0] ?? 'rear', t, size);
      }
      if (!got && f.orElse) runFixture(site, room, f.orElse);
      return;
    }
    case 'spot': {
      if (f.when && !f.when(scene)) return;
      if (f.odds !== undefined && !dice.odds(f.odds)) return;
      const value = (n: number | ((s: Scene) => number)) => (typeof n === 'number' ? n : n(scene));
      const size = typeof f.size === 'function' ? f.size(scene) : f.size;
      site.setDown(f.item, value(f.x), value(f.y), f.face, size);
      return;
    }
    case 'heap':
      site.heap(room, f.count, f.items ?? ['barrel', 'crate', 'sacks']);
      return;
    case 'dining': {
      const x = typeof f.x === 'number' ? f.x : f.x(scene);
      const y = typeof f.y === 'number' ? f.y : f.y(scene);
      site.diningNear(room, x, y, f.long(scene), dice.odds(f.benches));
      return;
    }
    case 'pattern':
      if (!f.when || f.when(scene)) PATTERNS[f.name](site, room);
      return;
    case 'bedroom':
      site.restArea(room, typeof f.double === 'boolean' ? f.double : f.double(scene));
      return;
  }
}

interface Chamber {
  box: Box;
  use: RoomUse;
  double: boolean;
}

/** 照隔間的表切房間：鋪各自的地板、畫隔間牆與門，回傳房間（依序） */
function divide(site: Site, zone: Zone, box: Box): Chamber[] {
  const scene = { ...site.scene, room: box };
  if ('use' in zone) {
    const use = typeof zone.use === 'string' ? zone.use : zone.use(scene);
    if (zone.floor) site.pave(box, zone.floor);
    const double =
      zone.double === undefined
        ? false
        : typeof zone.double === 'boolean'
          ? zone.double
          : zone.double(scene);
    return [{ box, use, double }];
  }
  if (zone.when && !zone.when(scene))
    return zone.otherwise ? divide(site, zone.otherwise, box) : [];
  if (zone.cut === 'depth') {
    const at = box.y0 + zone.at(box.y1 - box.y0);
    const door = zone.door(scene, box.x0, box.x1);
    for (let x = box.x0; x < box.x1; x++)
      site.markAcross(x, at, x === door ? MARK.door : MARK.wall);
    return [
      ...divide(site, zone.first, { ...box, y1: at }),
      ...divide(site, zone.second, { ...box, y0: at }),
    ];
  }
  const at = box.x0 + zone.at(box.x1 - box.x0);
  const door = zone.door(scene, box.y0, box.y1);
  for (let y = box.y0; y < box.y1; y++) site.markAlong(at, y, y === door ? MARK.door : MARK.wall);
  return [
    ...divide(site, zone.first, { ...box, x1: at }),
    ...divide(site, zone.second, { ...box, x0: at }),
  ];
}

/** 屋外的擺設要放到世界座標：由呼叫端決定能不能放 */
export type YardDrop = (
  kind: PropKind,
  at: Pt,
  rot: number,
  size?: readonly [number, number],
) => boolean;

export interface Raised {
  /** 大門那一格（世界座標，臨街的那一格） */
  door: Pt;
  /** 名稱的位置 */
  label: Pt;
  /** 一樓的蓋法（二樓沿用：樓梯、區域座標） */
  site: Site;
}

function handOf(bp: Blueprint, lot: Lot, door: number, dice: Dice): 'left' | 'right' {
  if (bp.handedness === 'bar') return lot.w - 1 - Math.min(5, lot.w - 4) > 2 ? 'left' : 'right';
  if (bp.handedness === 'far-from-door') return door > lot.w / 2 ? 'left' : 'right';
  return dice.odds(0.5) ? 'left' : 'right';
}

/** 外牆上的窗：臨街一面每隔一格（兩端不開），後牆同樣的位置 60%，兩側的牆每隔一格 70% */
function glaze(site: Site, dice: Dice): void {
  const { w, d } = site.lot;
  const pane = (len: number, k: number) => len > 2 && k > 0 && k < len - 1 && k % 2 === 1;
  for (let x = 0; x < w; x++) {
    if (!pane(w, x)) continue;
    site.markAcross(x, 0, MARK.window);
    if (dice.odds(0.6)) site.markAcross(x, d, MARK.window);
  }
  for (let y = 0; y < d; y++) {
    if (!pane(d, y) || !dice.odds(0.7)) continue;
    site.markAlong(0, y, MARK.window);
    site.markAlong(w, y, MARK.window);
  }
}

/** 屋外：先決定在左或右邊（flank），再照表放 */
function dressYard(site: Site, dice: Dice, drop: YardDrop): void {
  const { w, d } = site.lot;
  const flank = dice.odds(0.5) ? -0.7 : w + 0.7;
  const out = flank < 0 ? -1 : 1;
  const ys: YardScene = { w, d, door: site.scene.door, flank, out };
  const inward: Facing = out < 0 ? 'right' : 'left';
  for (const y of YARDS[site.lot.kind]) {
    if (y.odds !== undefined && !dice.odds(y.odds)) continue;
    const kind = typeof y.item === 'string' ? y.item : dice.choose(y.item as readonly PropKind[]);
    const size = typeof y.size === 'function' ? y.size(ys) : y.size;
    const at = site.plot.world(y.x(ys), y.y(ys));
    drop(kind, at, site.plot.angle(y.face === 'street' ? 'street' : inward), size);
  }
}

/**
 * 蓋一樓：窗、（擺設密度 > 0 時）隔間與家具、大門（最後開，蓋掉窗）、偶爾的後門、屋外的擺設。
 */
export function raiseGround(
  grid: StoreyGrid,
  lot: Lot,
  dice: Dice,
  density: number,
  drop: YardDrop | null,
): Raised {
  const bp = BLUEPRINTS[lot.kind];
  const door = bp.centeredDoor ? Math.floor(lot.w / 2 - 0.5) : dice.roll(1, Math.max(1, lot.w - 3));
  const scene: Scene = {
    w: lot.w,
    d: lot.d,
    room: { x0: 0, y0: 0, x1: lot.w, y1: lot.d },
    hand: 'left',
    door,
    upper: lot.upper,
    density: Math.max(0.2, density),
    dice,
  };
  const site = new Site(lot, grid, scene);
  glaze(site, dice);
  scene.hand = handOf(bp, lot, door, dice);
  const whole: Box = { x0: 0, y0: 0, x1: lot.w, y1: lot.d };
  if (density > 0) {
    site.pave(whole, bp.floor);
    if (bp.lane.width > 0)
      site.hold({
        x0: door - 0.1,
        y0: 0,
        x1: door - 0.1 + bp.lane.width,
        y1: bp.lane.depth(lot.d),
      });
    for (const room of divide(site, bp.rooms, whole)) {
      if (room.use === 'bedroom') site.restArea(room.box, room.double);
      else for (const f of ROOM_KITS[room.use]) runFixture(site, room.box, f);
    }
    if (bp.doubleDoor) site.markAcross(Math.min(lot.w - 2, door + 1), 0, MARK.door);
  } else site.pave(whole, lot.kind === 'barn' ? 'dirt' : 'wood');
  site.markAcross(door, 0, MARK.door);
  if (lot.d >= 6 && !bp.noRearDoor && dice.odds(0.35))
    site.markAcross(dice.roll(1, lot.w - 2), lot.d, MARK.door);
  if (drop) dressYard(site, dice, drop);
  return {
    door: site.plot.cellOf(door, 0),
    label: site.plot.world(lot.w / 2, Math.min(lot.d / 2, 2.2)),
    site,
  };
}

/* ---------- 二樓 ---------- */

/** 酒館的客房：樓梯那一側 2 格寬的走廊，其餘隔成深 ÷ 3 間（每間 1～2 張床、寶箱、衣櫃或書桌、60% 燭台） */
function guestRooms(site: Site): void {
  const { w, d, dice } = site.scene;
  const corridorLeft = (site.stairs?.x ?? 0.5) < w / 2;
  const hall = 2;
  const wallX = corridorLeft ? hall : w - hall;
  site.hold(
    corridorLeft ? { x0: 0, y0: 0, x1: hall, y1: d } : { x0: w - hall, y0: 0, x1: w, y1: d },
  );
  const count = Math.max(2, Math.floor(d / 3));
  const outer = corridorLeft ? 'right' : 'left';
  for (let k = 0; k < count; k++) {
    const top = Math.round((k * d) / count);
    const bottom = Math.round(((k + 1) * d) / count);
    const room: Box = corridorLeft
      ? { x0: hall, y0: top, x1: w, y1: bottom }
      : { x0: 0, y0: top, x1: w - hall, y1: bottom };
    if (k > 0) for (let x = room.x0; x < room.x1; x++) site.markAcross(x, top, MARK.wall);
    const doorY = top + Math.floor((bottom - top) / 2);
    for (let y = top; y < bottom; y++)
      site.markAlong(wallX, y, y === doorY ? MARK.door : MARK.wall);
    if (!site.onWall('bed', room, outer, dice.unit(), [1, 2]))
      site.anyWall('bed', room, ['front', 'rear'], [1, 2]);
    if (room.x1 - room.x0 >= 5) site.anyWall('bed', room, ['front', 'rear'], [1, 2]);
    site.anyWall('chest', room, ['front', 'rear', outer], [0.8, 0.8]);
    site.anyWall(dice.odds(0.5) ? 'wardrobe' : 'desk', room, ['front', 'rear'], [1.3, 0.65]);
    if (dice.odds(0.6)) site.anyWall('candles', room, ['front', 'rear'], [0.4, 0.4]);
  }
}

/** 民宅式：樓梯口 2 格；夠大時兩間臥室（單人＋雙人），否則一間臥室（雙人）加書桌 */
function homeRooms(site: Site): void {
  const { w, d } = site.scene;
  const landing = Math.min(w - 3, 2);
  const stairsLeft = (site.stairs?.x ?? 0.5) < w / 2;
  const landFrom = stairsLeft ? 0 : w - landing;
  site.hold({ x0: landFrom, y0: 0, x1: landFrom + landing, y1: d });
  const rest: Box = stairsLeft
    ? { x0: landFrom + landing, y0: 0, x1: w, y1: d }
    : { x0: 0, y0: 0, x1: landFrom, y1: d };
  const wallX = stairsLeft ? landFrom + landing : landFrom;
  if (w >= 7 && rest.x1 - rest.x0 >= 4 && d >= 5) {
    const mid = Math.floor(d / 2);
    for (let x = rest.x0; x < rest.x1; x++) site.markAcross(x, mid, MARK.wall);
    const doors = [Math.floor(mid / 2), mid + Math.floor((d - mid) / 2)];
    for (let y = 0; y < d; y++) site.markAlong(wallX, y, doors.includes(y) ? MARK.door : MARK.wall);
    site.restArea({ ...rest, y1: mid }, false);
    site.restArea({ ...rest, y0: mid }, true);
    return;
  }
  for (let y = 0; y < d; y++)
    site.markAlong(wallX, y, y === Math.floor(d / 2) ? MARK.door : MARK.wall);
  site.restArea(rest, true);
  site.anyWall('desk', rest, ['front', 'left', 'right'], [1.5, 0.8]);
}

/** 蓋二樓（另一個樓層、同一個區域座標）：窗、整層木地板、樓梯在同一個位置、房間 */
export function raiseUpper(grid: StoreyGrid, below: Raised, dice: Dice, density: number): void {
  const lot = below.site.lot;
  const scene: Scene = { ...below.site.scene, dice, density: Math.max(0.2, density) };
  const site = new Site(lot, grid, scene);
  site.stairs = below.site.stairs;
  for (let x = 1; x < lot.w - 1; x += 2) site.markAcross(x, 0, MARK.window);
  for (let y = 1; y < lot.d - 1; y += 2) {
    site.markAlong(0, y, MARK.window);
    site.markAlong(lot.w, y, MARK.window);
  }
  site.pave({ x0: 0, y0: 0, x1: lot.w, y1: lot.d }, 'wood');
  if (site.stairs)
    site.setDown('stairs', site.stairs.x, site.stairs.y, site.stairs.face, [1, 2], true);
  if (BLUEPRINTS[lot.kind].upstairs === 'inn' && lot.w >= 6) guestRooms(site);
  else homeRooms(site);
}
