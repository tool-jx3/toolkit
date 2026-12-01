/**
 * 村鎮的建築：依用途分房間、擺家具、開門窗、屋外的擺設，可以有二樓。
 * 規則與數值照 eugea-map-maker 的 generators/buildings.ts（MIT），改寫成本站的資料結構：
 * 每棟建築有自己的「區域座標」——u 沿著臨街的那一面（0…w）、v 從街道往裡面（0…d）；
 * Frame 把區域座標換成世界座標，Furnisher 在區域座標裡擺家具（不重疊）。
 */
import { EDGE, type EdgeType, type LevelGrid } from './level';
import { PROP_DEFS } from './props';
import type { Rng } from './rng';
import type { BuildingKind, FloorId, PlanProp, PropKind } from './types';

export interface Building {
  x: number;
  y: number;
  /** 沿街的寬 */
  w: number;
  /** 深度 */
  d: number;
  /** 臨街的那一面：0＝北、1＝東、2＝南、3＝西 */
  front: 0 | 1 | 2 | 3;
  kind: BuildingKind;
  floors: 1 | 2;
}

/** 區域座標的房間（格，上界不含） */
interface Room {
  u0: number;
  v0: number;
  u1: number;
  v1: number;
}

type Face = readonly [number, number];
const TO_STREET: Face = [0, -1];
const TO_BACK: Face = [0, 1];
const TO_RIGHT: Face = [1, 0];
const TO_LEFT: Face = [-1, 0];

type Side = 'front' | 'back' | 'left' | 'right';

/** 區域座標 ↔ 世界座標 */
export class Frame {
  constructor(
    readonly b: Building,
    readonly g: LevelGrid,
  ) {}
  get horiz(): boolean {
    return this.b.front === 0 || this.b.front === 2;
  }
  /** 世界座標的寬、高 */
  get bw(): number {
    return this.horiz ? this.b.w : this.b.d;
  }
  get bh(): number {
    return this.horiz ? this.b.d : this.b.w;
  }
  /** 區域的格子 (u, v) → 世界的格子 */
  cell(u: number, v: number): [number, number] {
    const { x, y, front } = this.b;
    if (front === 0) return [x + u, y + v];
    if (front === 2) return [x + u, y + this.bh - 1 - v];
    if (front === 1) return [x + this.bw - 1 - v, y + u];
    return [x + v, y + u];
  }
  /** 區域的點 → 世界的點 */
  pt(u: number, v: number): [number, number] {
    const { x, y, front } = this.b;
    if (front === 0) return [x + u, y + v];
    if (front === 2) return [x + u, y + this.bh - v];
    if (front === 1) return [x + this.bw - v, y + u];
    return [x + v, y + u];
  }
  /** 把擺設的正面（朝下＝0°）轉到區域方向 f 的角度 */
  rot(f: Face): number {
    const [x0, y0] = this.pt(0, 0);
    const [x1, y1] = this.pt(f[0], f[1]);
    const a = Math.round((Math.atan2(-(x1 - x0), y1 - y0) * 180) / Math.PI);
    return ((a % 360) + 360) % 360;
  }
  /** 深度 v－1 與 v 之間、位置 u 的邊（v＝0 是臨街的牆、v＝d 是後牆） */
  depthEdge(u: number, v: number, t: EdgeType): void {
    const { x, y, front } = this.b;
    if (front === 0) this.g.setH(x + u, y + v, t);
    else if (front === 2) this.g.setH(x + u, y + this.bh - v, t);
    else if (front === 1) this.g.setV(x + this.bw - v, y + u, t);
    else this.g.setV(x + v, y + u, t);
  }
  /** u－1 與 u 之間、深度 v 的邊（u＝0 左牆、u＝w 右牆） */
  sideEdge(u: number, v: number, t: EdgeType): void {
    const { x, y, front } = this.b;
    if (front === 0) this.g.setV(x + u, y + v, t);
    else if (front === 2) this.g.setV(x + u, y + this.bh - 1 - v, t);
    else if (front === 1) this.g.setH(x + this.bw - 1 - v, y + u, t);
    else this.g.setH(x + v, y + u, t);
  }
  floor(r: Room, f: FloorId): void {
    for (let v = r.v0; v < r.v1; v++)
      for (let u = r.u0; u < r.u1; u++) {
        const [cx, cy] = this.cell(u, v);
        this.g.setFloor(cx, cy, f);
      }
  }
  /** 深度 v 的隔間牆（u0…u1），door 那一格開門（< 0 不開） */
  wallAcross(v: number, u0: number, u1: number, door: number): void {
    for (let u = u0; u < u1; u++) this.depthEdge(u, v, u === door ? EDGE.DOOR : EDGE.WALL);
  }
  /** 位置 u 的隔間牆（v0…v1），door 那一格開門 */
  wallAlong(u: number, v0: number, v1: number, door: number): void {
    for (let v = v0; v < v1; v++) this.sideEdge(u, v, v === door ? EDGE.DOOR : EDGE.WALL);
  }
}

/** 在區域座標裡擺家具，記住佔用的範圍，不重疊 */
class Furnisher {
  private used: Room[] = [];
  constructor(
    readonly f: Frame,
    readonly rng: Rng,
    readonly out: PlanProp[],
    readonly density: number,
  ) {}

  reserve(r: Room): void {
    this.used.push(r);
  }

  private free(r: Room): boolean {
    const e = 0.02;
    if (r.u0 < -e || r.v0 < -e || r.u1 > this.f.b.w + e || r.v1 > this.f.b.d + e) return false;
    return !this.used.some(
      (o) => r.u0 < o.u1 - e && o.u0 < r.u1 - e && r.v0 < o.v1 - e && o.v0 < r.v1 - e,
    );
  }

  /** 中心 (cu, cv)、正面朝 face；放不下（重疊）時 null，force 時照放 */
  put(
    kind: PropKind,
    cu: number,
    cv: number,
    face: Face,
    size?: { w: number; h: number },
    force = false,
  ): PlanProp | null {
    const w = size?.w ?? PROP_DEFS[kind].w;
    const h = size?.h ?? PROP_DEFS[kind].h;
    /* 正面朝 ±v 時，擺設的寬沿著 u */
    const along = face[1] !== 0;
    const lw = along ? w : h;
    const lh = along ? h : w;
    const r = { u0: cu - lw / 2, v0: cv - lh / 2, u1: cu + lw / 2, v1: cv + lh / 2 };
    if (!force && !this.free(r)) return null;
    this.used.push(r);
    const [x, y] = this.f.pt(cu, cv);
    const p: PlanProp = { kind, x: round3(x), y: round3(y), w, h, rot: this.f.rot(face) };
    this.out.push(p);
    return p;
  }

  /** 背靠房間的一面牆，沿著牆的位置 t（0…1） */
  wall(
    kind: PropKind,
    room: Room,
    side: Side,
    t: number,
    size?: { w: number; h: number },
  ): PlanProp | null {
    const w = size?.w ?? PROP_DEFS[kind].w;
    const h = size?.h ?? PROP_DEFS[kind].h;
    const gap = 0.04;
    if (side === 'back' || side === 'front') {
      const span = room.u1 - room.u0 - w;
      if (span < 0) return null;
      const cu = room.u0 + w / 2 + span * t;
      return side === 'back'
        ? this.put(kind, cu, room.v1 - h / 2 - gap, TO_STREET, { w, h })
        : this.put(kind, cu, room.v0 + h / 2 + gap, TO_BACK, { w, h });
    }
    const span = room.v1 - room.v0 - w;
    if (span < 0) return null;
    const cv = room.v0 + w / 2 + span * t;
    return side === 'left'
      ? this.put(kind, room.u0 + h / 2 + gap, cv, TO_RIGHT, { w, h })
      : this.put(kind, room.u1 - h / 2 - gap, cv, TO_LEFT, { w, h });
  }

  /** 沿著幾面牆試幾個位置，放得下就停 */
  wallAny(
    kind: PropKind,
    room: Room,
    sides: Side[],
    size?: { w: number; h: number },
  ): PlanProp | null {
    for (const side of this.rng.shuffle([...sides]))
      for (const t of this.rng.shuffle([0.5, 0.2, 0.8, 0, 1, 0.35, 0.65])) {
        const p = this.wall(kind, room, side, t, size);
        if (p) return p;
      }
    return null;
  }

  /** 角落堆一點雜物（木桶、木箱、麻袋），數量 × 擺設密度 */
  clutter(room: Room, n: number, kinds: PropKind[] = ['barrel', 'crate', 'sacks']): void {
    for (let k = 0; k < Math.round(n * this.density); k++) {
      const kind = this.rng.pick(kinds);
      const corner = this.rng.int(0, 3);
      const cu = corner % 2 ? room.u1 - 0.5 : room.u0 + 0.5;
      const cv = corner < 2 ? room.v1 - 0.5 : room.v0 + 0.5;
      for (let d = 0; d < 3; d++) {
        const du = (corner % 2 ? -1 : 1) * d * this.rng.float(0.8, 1);
        const dv = (corner < 2 ? -1 : 1) * (d === 0 ? 0 : this.rng.float(0, 0.9));
        if (this.put(kind, cu + du, cv + dv, TO_STREET, { w: 0.9, h: 0.9 })) break;
      }
    }
  }

  /** 桌子＋四周的椅子（或兩條長凳），有時加一個燭台 */
  tableSet(cu: number, cv: number, long: boolean, benches: boolean): boolean {
    const tw = long ? 3 : 2;
    const th = 1;
    if (
      !this.free({
        u0: cu - tw / 2 - 0.8,
        v0: cv - th / 2 - 0.8,
        u1: cu + tw / 2 + 0.8,
        v1: cv + th / 2 + 0.8,
      })
    )
      return false;
    this.put('table', cu, cv, TO_STREET, { w: tw, h: th }, true);
    if (benches) {
      this.put('bench', cu, cv - th / 2 - 0.35, TO_BACK, { w: tw, h: 0.55 }, true);
      this.put('bench', cu, cv + th / 2 + 0.35, TO_STREET, { w: tw, h: 0.55 }, true);
    } else {
      for (let k = 0; k < tw; k++) {
        const u = cu - tw / 2 + 0.5 + k;
        this.put('chair', u, cv - th / 2 - 0.35, TO_BACK, { w: 0.7, h: 0.7 }, true);
        this.put('chair', u, cv + th / 2 + 0.35, TO_STREET, { w: 0.7, h: 0.7 }, true);
      }
    }
    if (this.rng.chance(0.6))
      this.put(
        'candelabra',
        cu + this.rng.float(-0.4, 0.4),
        cv,
        TO_STREET,
        { w: 0.45, h: 0.45 },
        true,
      );
    return true;
  }

  /** 離 (cu, cv) 最近、放得下的地方擺一組桌椅；長桌放不下時改短桌 */
  tableNear(room: Room, cu: number, cv: number, long: boolean, benches: boolean): boolean {
    const spots: [number, number][] = [];
    for (let v = room.v0 + 1.4; v <= room.v1 - 1.4; v += 0.5)
      for (let u = room.u0 + 1.6; u <= room.u1 - 1.6; u += 0.5) spots.push([u, v]);
    spots.sort((a, b) => Math.hypot(a[0] - cu, a[1] - cv) - Math.hypot(b[0] - cu, b[1] - cv));
    for (const [u, v] of spots) if (this.tableSet(u, v, long, benches)) return true;
    if (long) return this.tableNear(room, cu, cv, false, benches);
    return false;
  }

  /** 圓桌（椅子畫在圖章裡） */
  roundTable(cu: number, cv: number): boolean {
    if (!this.free({ u0: cu - 1.1, v0: cv - 1.1, u1: cu + 1.1, v1: cv + 1.1 })) return false;
    this.put('tableRound', cu, cv, TO_STREET, { w: 2, h: 2 }, true);
    return true;
  }
}

const round3 = (v: number) => Math.round(v * 1000) / 1000;

/* ---------- 各種建築的隔間與擺設 ---------- */

interface Ctx {
  f: Frame;
  fu: Furnisher;
  rng: Rng;
  b: Building;
  /** 大門的位置（u） */
  du: number;
  /** 樓梯（二樓放在同一個地方） */
  stairs: { u: number; v: number; face: Face } | null;
}

/** 樓梯：房間後面的角落，靠側牆 */
function placeStairs(c: Ctx, room: Room): void {
  const left = c.rng.chance(0.5);
  const u = left ? room.u0 + 0.5 : room.u1 - 0.5;
  const v = room.v1 - 1;
  if (c.fu.put('stairs', u, v, TO_STREET, { w: 1, h: 2 })) c.stairs = { u, v, face: TO_STREET };
}

function bedroom(c: Ctx, room: Room, double: boolean): void {
  const { fu, rng } = c;
  const bed = double
    ? fu.wall('bedDouble', room, 'back', rng.float(0.2, 0.8), { w: 2, h: 2 })
    : fu.wall('bed', room, 'back', rng.float(0.1, 0.9), { w: 1, h: 2 });
  if (!bed) fu.wallAny('bed', room, ['left', 'right'], { w: 1, h: 2 });
  if (!double && room.u1 - room.u0 >= 4)
    fu.wall('bed', room, 'back', rng.chance(0.5) ? 0 : 1, { w: 1, h: 2 });
  fu.wallAny('wardrobe', room, ['left', 'right', 'front'], { w: 1.4, h: 0.65 });
  fu.wallAny('chest', room, ['back', 'left', 'right'], { w: 0.9, h: 0.9 });
  if (rng.chance(0.5))
    fu.put('rug', (room.u0 + room.u1) / 2, (room.v0 + room.v1) / 2, TO_STREET, { w: 1.6, h: 1.2 });
}

/** 民宅：前面是起居室（壁爐、餐桌、架子），後面是臥室（寬的話另隔一間儲藏室） */
function house(c: Ctx): void {
  const { f, fu, rng, b } = c;
  const sv = b.d >= 6 ? Math.ceil(b.d * 0.55) : b.d;
  const hall: Room = { u0: 0, v0: 0, u1: b.w, v1: sv };
  f.floor({ u0: 0, v0: 0, u1: b.w, v1: b.d }, 'wood');
  fu.reserve({ u0: c.du - 0.1, v0: 0, u1: c.du + 1.1, v1: 1.3 });
  const hearthLeft = rng.chance(0.5);
  fu.wall('fireplace', hall, hearthLeft ? 'left' : 'right', 0.5, { w: 2, h: 0.9 });
  if (b.floors > 1) placeStairs(c, hall);
  fu.tableNear(
    hall,
    b.w / 2 + (hearthLeft ? 0.4 : -0.4),
    Math.max(1.6, sv / 2),
    b.w >= 7,
    rng.chance(0.5),
  );
  fu.wallAny('shelf', hall, ['back', hearthLeft ? 'right' : 'left'], { w: 1.6, h: 0.45 });
  fu.wallAny(rng.pick<PropKind>(['worktable', 'cauldron']), hall, ['front', 'back']);
  fu.clutter(hall, 2);
  if (sv >= b.d) return;
  const back: Room = { u0: 0, v0: sv, u1: b.w, v1: b.d };
  if (b.w >= 8) {
    const su = Math.floor(b.w / 2);
    f.wallAcross(sv, 0, b.w, rng.int(1, su - 2));
    f.wallAlong(su, sv, b.d, rng.int(sv, b.d - 1));
    bedroom(c, { u0: 0, v0: sv, u1: su, v1: b.d }, rng.chance(0.5));
    const pantry: Room = { u0: su, v0: sv, u1: b.w, v1: b.d };
    fu.wallAny('shelf', pantry, ['back', 'right'], { w: 1.6, h: 0.45 });
    fu.clutter(pantry, 4, ['barrel', 'sacks', 'crate', 'sacks']);
  } else {
    f.wallAcross(sv, 0, b.w, rng.int(1, b.w - 2));
    bedroom(c, back, b.w >= 6);
  }
}

/** 酒館：大廳（吧台、凳子、壁爐、桌椅、地毯）、後面是廚房與倉庫；一定有二樓 */
function tavern(c: Ctx): void {
  const { f, fu, rng, b } = c;
  const kd = Math.min(3, Math.max(2, Math.floor(b.d * 0.33)));
  const sv = b.d - kd;
  const hall: Room = { u0: 0, v0: 0, u1: b.w, v1: sv };
  f.floor(hall, 'wood');
  const kw = Math.ceil(b.w * 0.55);
  const kitchen: Room = { u0: 0, v0: sv, u1: kw, v1: b.d };
  const store: Room = { u0: kw, v0: sv, u1: b.w, v1: b.d };
  f.floor(kitchen, 'tiles');
  f.floor(store, 'wood');
  const counterLen = Math.min(5, b.w - 4);
  /* 吧台沿著後面的隔間牆、靠倉庫那一側 */
  const cu0 = b.w - 1 - counterLen;
  f.wallAcross(sv, 0, b.w, Math.max(1, Math.min(kw - 2, Math.floor(kw / 2))));
  f.wallAlong(kw, sv, b.d, sv + Math.floor(kd / 2));
  fu.reserve({ u0: c.du - 0.1, v0: 0, u1: c.du + 1.1, v1: 1.6 });
  fu.put('counter', cu0 + counterLen / 2, sv - 1.5, TO_STREET, { w: counterLen, h: 0.8 });
  fu.put('shelf', cu0 + counterLen / 2, sv - 0.3, TO_STREET, {
    w: Math.min(counterLen, 3),
    h: 0.45,
  });
  fu.put('cask', cu0 + counterLen - 0.7, sv - 0.6, TO_STREET, { w: 1.2, h: 0.75 });
  fu.reserve({ u0: cu0, v0: sv - 1.1, u1: cu0 + counterLen, v1: sv });
  for (let k = 0; k < counterLen - 0.5; k += 1)
    fu.put('stool', cu0 + 0.5 + k, sv - 2.35, TO_BACK, { w: 0.5, h: 0.5 });
  const hearthLeft = cu0 > 2;
  if (b.floors > 1) {
    /* 樓梯靠臨街的牆、在大門的另一側 */
    const left = c.du > b.w / 2;
    const u = left ? 1 : b.w - 1;
    for (const v of [0.6, 1.1, 1.6]) {
      const face = left ? TO_RIGHT : TO_LEFT;
      if (fu.put('stairs', u, v, face, { w: 1, h: 2 })) {
        c.stairs = { u, v, face };
        break;
      }
    }
  }
  fu.wall('fireplace', hall, hearthLeft ? 'left' : 'right', 0.35, { w: 2, h: 0.9 });
  const spots: [number, number][] = [];
  for (let v = 1.6; v < sv - 2.6; v += 2.6)
    for (let u = 1.7; u < b.w - 1.5; u += 2.8) spots.push([u, v]);
  for (const [u, v] of rng.shuffle(spots)) {
    if (rng.chance(0.15)) continue;
    const ok = rng.chance(0.55)
      ? fu.roundTable(u, v)
      : fu.tableSet(u, v, rng.chance(0.4), rng.chance(0.5));
    if (!ok) fu.roundTable(u + 0.3, v + 0.3);
  }
  if (rng.chance(0.7)) fu.put('rug', b.w / 2, sv / 2, TO_STREET, { w: Math.min(3, b.w / 3), h: 2 });
  fu.wallAny('candelabra', hall, ['left', 'right'], { w: 0.45, h: 0.45 });
  fu.wall('oven', kitchen, 'back', 0, { w: 1.4, h: 1.4 });
  fu.wall('worktable', kitchen, 'back', 0.85, { w: 1.8, h: 0.85 });
  fu.wallAny('cauldron', kitchen, ['left', 'back'], { w: 0.9, h: 0.9 });
  fu.wallAny('shelf', kitchen, ['left', 'front'], { w: 1.6, h: 0.45 });
  fu.clutter(kitchen, 2, ['barrel', 'sacks']);
  fu.wallAny('cask', store, ['back', 'right'], { w: 1.2, h: 0.75 });
  fu.clutter(store, 5, ['barrel', 'barrel', 'crate', 'sacks']);
}

/** 鐵匠鋪：臨街的工坊（石地板、兩扇門、鍛爐、鐵砧、淬火的水桶、武器架、工作台），後面是住處 */
function smithy(c: Ctx): void {
  const { f, fu, rng, b } = c;
  const sv = b.d >= 6 ? b.d - 2 : b.d;
  const shop: Room = { u0: 0, v0: 0, u1: b.w, v1: sv };
  f.floor(shop, 'stone');
  f.depthEdge(Math.min(b.w - 2, c.du + 1), 0, EDGE.DOOR);
  fu.reserve({ u0: c.du - 0.1, v0: 0, u1: c.du + 2.1, v1: 1.4 });
  const fl = rng.chance(0.5);
  if (!fu.wall('forge', shop, fl ? 'left' : 'right', 0.7, { w: 1.5, h: 1.5 }))
    fu.wall('forge', shop, 'back', 0.2, { w: 1.5, h: 1.5 });
  fu.put('anvil', b.w / 2 + (fl ? -0.6 : 0.6), Math.max(1.8, sv / 2), TO_STREET, { w: 1, h: 0.7 });
  fu.put('barrel', b.w / 2 + (fl ? -1.8 : 1.8), Math.max(1.8, sv / 2) + 0.6, TO_STREET, {
    w: 0.8,
    h: 0.8,
  });
  fu.wallAny('weaponRack', shop, ['back', fl ? 'right' : 'left'], { w: 1.6, h: 0.5 });
  fu.wallAny('workbench', shop, ['back', fl ? 'right' : 'left'], { w: 1.8, h: 0.85 });
  fu.clutter(shop, 2, ['sacks', 'crate', 'barrel']);
  if (sv >= b.d) return;
  const home: Room = { u0: 0, v0: sv, u1: b.w, v1: b.d };
  f.floor(home, 'wood');
  f.wallAcross(sv, 0, b.w, fl ? b.w - 2 : 1);
  if (!fu.wall('bed', home, 'back', fl ? 0.1 : 0.9, { w: 1, h: 2 }))
    fu.wallAny('bed', home, ['left', 'right'], { w: 1, h: 2 });
  fu.wallAny('chest', home, ['back', 'left', 'right'], { w: 0.9, h: 0.9 });
  fu.wallAny('table', home, ['back'], { w: 1.6, h: 0.8 });
}

/** 商店：櫃台橫在店裡、沿牆的層架；後面是倉庫或臥室 */
function shop(c: Ctx): void {
  const { f, fu, rng, b } = c;
  const sv = b.d >= 6 ? Math.ceil(b.d * 0.6) : b.d;
  const room: Room = { u0: 0, v0: 0, u1: b.w, v1: sv };
  f.floor(room, 'wood');
  fu.reserve({ u0: c.du - 0.1, v0: 0, u1: c.du + 1.1, v1: 1.4 });
  const cl = Math.max(2, b.w - 3);
  fu.put('counter', b.w / 2 + (c.du < b.w / 2 ? 0.7 : -0.7), sv - 1.6, TO_STREET, {
    w: cl,
    h: 0.75,
  });
  fu.wall('shelf', room, 'back', 0.5, { w: Math.min(3, b.w - 1), h: 0.45 });
  fu.wall('shelf', room, 'left', 0.25, { w: 1.6, h: 0.45 });
  fu.wall('shelf', room, 'right', 0.25, { w: 1.6, h: 0.45 });
  for (const t of [0.2, 0.8])
    if (rng.chance(0.7))
      fu.wall(rng.pick<PropKind>(['crate', 'sacks', 'barrel']), room, 'front', t, {
        w: 0.9,
        h: 0.9,
      });
  if (b.floors > 1) placeStairs(c, room);
  if (sv >= b.d) return;
  const store: Room = { u0: 0, v0: sv, u1: b.w, v1: b.d };
  f.floor(store, 'wood');
  f.wallAcross(sv, 0, b.w, rng.int(1, b.w - 2));
  if (b.floors > 1 || rng.chance(0.5)) {
    fu.wallAny('shelf', store, ['back', 'left', 'right'], { w: 1.6, h: 0.45 });
    fu.clutter(store, 6, ['crate', 'crate', 'sacks', 'barrel']);
  } else bedroom(c, store, false);
}

/** 禮拜堂：石地板、中間鋪地毯的走道通到祭壇，兩側長椅，燭台、雕像、講經台 */
function chapel(c: Ctx): void {
  const { f, fu, b } = c;
  f.floor({ u0: 0, v0: 0, u1: b.w, v1: b.d }, 'stone');
  const mid = b.w / 2;
  c.du = Math.floor(mid - 0.5);
  for (let v = 0; v < b.d - 2; v++) {
    const [x, y] = f.cell(Math.floor(mid - 0.5), v);
    f.g.setFloor(x, y, 'carpet');
    if (b.w % 2 === 0) {
      const [x2, y2] = f.cell(Math.floor(mid), v);
      f.g.setFloor(x2, y2, 'carpet');
    }
  }
  fu.reserve({ u0: mid - 0.9, v0: 0, u1: mid + 0.9, v1: b.d - 2.4 });
  fu.put('altar', mid, b.d - 1.3, TO_STREET, { w: 2, h: 1 });
  for (const s of [-1, 1])
    fu.put('candelabra', mid + s * 1.5, b.d - 1.3, TO_STREET, { w: 0.5, h: 0.5 });
  if (b.w >= 7)
    for (const s of [-1, 1])
      fu.put('statue', mid + s * (b.w / 2 - 0.7), b.d - 0.7, TO_STREET, { w: 1, h: 1 });
  fu.put('lectern', mid + 1.6, b.d - 2.7, TO_LEFT, { w: 0.7, h: 0.7 });
  const pw = Math.max(1.5, mid - 1.2);
  for (let v = 1.6; v < b.d - 3.2; v += 1.3)
    for (const s of [-1, 1]) fu.put('pew', mid + s * (pw / 2 + 0.9), v, TO_BACK, { w: pw, h: 0.7 });
}

/** 穀倉：泥地、兩扇門、沿側牆的畜欄（柵欄＋乾草）、水槽、乾草堆、推車、梯子 */
function barn(c: Ctx): void {
  const { f, fu, rng, b } = c;
  const all: Room = { u0: 0, v0: 0, u1: b.w, v1: b.d };
  f.floor(all, 'dirt');
  f.depthEdge(Math.min(b.w - 2, c.du + 1), 0, EDGE.DOOR);
  fu.reserve({ u0: c.du - 0.1, v0: 0, u1: c.du + 2.1, v1: b.d - 2.5 });
  const left = c.du > b.w / 2;
  const su = left ? 0 : b.w;
  for (let v = 1; v < b.d - 1; v += 2) {
    const cu = left ? su + 1.1 : su - 1.1;
    fu.put('fence', cu, v + 1, TO_STREET, { w: 2, h: 0.3 });
    if (rng.chance(0.5)) fu.put('haystack', cu, v + 0.5, TO_STREET, { w: 0.8, h: 0.8 });
  }
  fu.wallAny('trough', all, [left ? 'left' : 'right', 'back'], { w: 1.8, h: 0.55 });
  for (let k = 0; k < 4; k++)
    fu.wallAny('haystack', all, ['back', left ? 'right' : 'left'], { w: 1, h: 1 });
  fu.put('cart', b.w / 2, b.d / 2, TO_STREET, { w: 1.6, h: 2.4 });
  fu.wallAny('ladder', all, ['back'], { w: 0.6, h: 1 });
  fu.clutter(all, 3, ['sacks', 'barrel']);
}

/** 倉庫：一排排的貨物，中間留走道，側牆的層架 */
function warehouse(c: Ctx): void {
  const { f, fu, rng, b } = c;
  const all: Room = { u0: 0, v0: 0, u1: b.w, v1: b.d };
  f.floor(all, 'wood');
  f.depthEdge(Math.min(b.w - 2, c.du + 1), 0, EDGE.DOOR);
  fu.reserve({ u0: c.du - 0.1, v0: 0, u1: c.du + 2.1, v1: b.d - 1 });
  for (let v = 1; v < b.d - 0.5; v += 1)
    for (let u = 0.5; u < b.w; u += 1) {
      if (Math.abs(u - (c.du + 1)) < 1.5) continue;
      if (rng.chance(0.55 * fu.density + 0.2))
        fu.put(rng.pick<PropKind>(['crate', 'crate', 'barrel', 'sacks']), u, v, TO_STREET, {
          w: 0.9,
          h: 0.9,
        });
    }
  fu.wallAny('shelf', all, ['left', 'right'], { w: 1.8, h: 0.45 });
}

/* ---------- 二樓 ---------- */

/** 二樓：樓梯在一樓同一個位置；酒館是走廊＋一排客房，民宅、商店是樓梯口＋一或兩間臥室 */
function upperFloor(c: Ctx): void {
  const { f, fu, rng, b } = c;
  f.floor({ u0: 0, v0: 0, u1: b.w, v1: b.d }, 'wood');
  if (c.stairs) fu.put('stairs', c.stairs.u, c.stairs.v, c.stairs.face, { w: 1, h: 2 }, true);
  const su = c.stairs?.u ?? 0.5;
  if (b.kind === 'tavern' && b.w >= 6) {
    const left = su < b.w / 2;
    const cw = 2;
    const wu = left ? cw : b.w - cw;
    fu.reserve(
      left ? { u0: 0, v0: 0, u1: cw, v1: b.d } : { u0: b.w - cw, v0: 0, u1: b.w, v1: b.d },
    );
    const n = Math.max(2, Math.floor(b.d / 3));
    const rh = b.d / n;
    for (let k = 0; k < n; k++) {
      const v0 = Math.round(k * rh);
      const v1 = Math.round((k + 1) * rh);
      if (k > 0) f.wallAcross(v0, left ? cw : 0, left ? b.w : b.w - cw, -1);
      for (let v = v0; v < v1; v++)
        f.sideEdge(wu, v, v === v0 + Math.floor((v1 - v0) / 2) ? EDGE.DOOR : EDGE.WALL);
      const room: Room = left ? { u0: cw, v0, u1: b.w, v1 } : { u0: 0, v0, u1: b.w - cw, v1 };
      if (!fu.wall('bed', room, left ? 'right' : 'left', rng.float(0, 1), { w: 1, h: 2 }))
        fu.wallAny('bed', room, ['front', 'back'], { w: 1, h: 2 });
      if (room.u1 - room.u0 >= 5) fu.wallAny('bed', room, ['front', 'back'], { w: 1, h: 2 });
      fu.wallAny('chest', room, ['front', 'back', left ? 'right' : 'left'], { w: 0.8, h: 0.8 });
      fu.wallAny(rng.chance(0.5) ? 'wardrobe' : 'desk', room, ['front', 'back'], {
        w: 1.3,
        h: 0.65,
      });
      if (rng.chance(0.6)) fu.wallAny('candelabra', room, ['front', 'back'], { w: 0.4, h: 0.4 });
    }
    return;
  }
  const split = b.w >= 7;
  const landing = Math.min(b.w - 3, 2);
  const stairsLeft = su < b.w / 2;
  const lu0 = stairsLeft ? 0 : b.w - landing;
  const lu1 = lu0 + landing;
  fu.reserve({ u0: lu0, v0: 0, u1: lu1, v1: b.d });
  const rest: Room = stairsLeft
    ? { u0: lu1, v0: 0, u1: b.w, v1: b.d }
    : { u0: 0, v0: 0, u1: lu0, v1: b.d };
  const wu = stairsLeft ? lu1 : lu0;
  if (split && rest.u1 - rest.u0 >= 4 && b.d >= 5) {
    const mv = Math.floor(b.d / 2);
    f.wallAcross(mv, rest.u0, rest.u1, -1);
    const da = Math.floor(mv / 2);
    const db = mv + Math.floor((b.d - mv) / 2);
    for (let v = 0; v < b.d; v++) f.sideEdge(wu, v, v === da || v === db ? EDGE.DOOR : EDGE.WALL);
    bedroom(c, { ...rest, v1: mv }, false);
    bedroom(c, { ...rest, v0: mv }, true);
  } else {
    f.wallAlong(wu, 0, b.d, Math.floor(b.d / 2));
    bedroom(c, rest, true);
    fu.wallAny('desk', rest, ['front', 'left', 'right'], { w: 1.5, h: 0.8 });
  }
}

/* ---------- 屋外 ---------- */

/** 屋外的擺設；put 由呼叫端決定能不能放（村鎮的佔用格） */
export type OutsidePut = (
  kind: PropKind,
  x: number,
  y: number,
  rot: number,
  size?: { w?: number; h?: number },
) => boolean;

function outside(c: Ctx, put: OutsidePut): void {
  const { f, rng, b } = c;
  const at = (
    u: number,
    v: number,
    kind: PropKind,
    face: Face,
    size?: { w?: number; h?: number },
  ) => {
    const [x, y] = f.pt(u, v);
    return put(kind, x, y, f.rot(face), size);
  };
  const side = rng.chance(0.5) ? -0.7 : b.w + 0.7;
  const sideFace: Face = side < 0 ? TO_RIGHT : TO_LEFT;
  switch (b.kind) {
    case 'house':
      if (rng.chance(0.6))
        at(b.w / 2, b.d + 1.6, 'garden', TO_STREET, { w: Math.min(4, b.w - 1), h: 2 });
      if (rng.chance(0.6)) at(side, b.d / 2, 'woodpile', sideFace, { w: 1.4, h: 0.7 });
      if (rng.chance(0.5)) at(c.du + 1.8, -0.5, 'plantPot', TO_STREET, { w: 0.5, h: 0.5 });
      if (rng.chance(0.35)) at(side, b.d - 0.8, 'barrel', sideFace, { w: 0.8, h: 0.8 });
      break;
    case 'tavern':
      at(c.du + 1.8, -0.55, 'signpost', TO_STREET, { w: 0.8, h: 0.8 });
      at(side, b.d / 2 - 1, 'trough', sideFace, { w: 1.8, h: 0.55 });
      at(side, b.d / 2 + 1.2, 'barrel', sideFace, { w: 0.8, h: 0.8 });
      if (rng.chance(0.6)) at(side + (side < 0 ? -1.2 : 1.2), b.d - 1.5, 'cart', TO_STREET);
      break;
    case 'smithy':
      at(side, b.d / 2, 'woodpile', sideFace, { w: 1.4, h: 0.7 });
      at(side, b.d - 0.8, 'barrel', sideFace, { w: 0.8, h: 0.8 });
      if (rng.chance(0.5)) at(side + (side < 0 ? -1.3 : 1.3), 1.2, 'cart', TO_STREET);
      break;
    case 'shop':
      for (const du of [-1.5, 1.8])
        if (rng.chance(0.6))
          at(c.du + du, -0.5, rng.pick<PropKind>(['crate', 'sacks', 'plantPot']), TO_STREET, {
            w: 0.8,
            h: 0.8,
          });
      break;
    case 'chapel': {
      /* 旁邊的小墓地 */
      const s = side < 0 ? -1 : 1;
      for (let k = 0; k < 6; k++)
        at(
          s < 0 ? -1.2 - (k % 2) * 1.4 : b.w + 1.2 + (k % 2) * 1.4,
          1.5 + Math.floor(k / 2) * 1.5,
          'gravestone',
          TO_STREET,
          { w: 0.9, h: 0.45 },
        );
      break;
    }
    case 'barn':
      at(b.w / 2, b.d + 1.2, 'trough', TO_STREET, { w: 1.8, h: 0.55 });
      at(side, 1.5, 'haystack', sideFace);
      at(side, b.d - 1.5, 'haystack', sideFace);
      break;
    case 'warehouse':
      at(side, 1.5, 'crate', sideFace, { w: 0.9, h: 0.9 });
      at(side, 2.5, 'barrel', sideFace, { w: 0.8, h: 0.8 });
      if (rng.chance(0.6)) at(side + (side < 0 ? -1.3 : 1.3), b.d / 2, 'cart', TO_STREET);
      break;
  }
}

/* ---------- 建造 ---------- */

export interface BuiltBuilding {
  /** 大門（臨街那一面的格子，世界座標） */
  door: { x: number; y: number };
  /** 名稱的位置 */
  center: [number, number];
  ctx: Ctx;
}

const LAYOUTS: Record<BuildingKind, (c: Ctx) => void> = {
  house,
  tavern,
  smithy,
  shop,
  chapel,
  barn,
  warehouse,
};

/**
 * 蓋一樓：窗、隔間、家具（擺設密度 0…1；0 時只鋪地板）、大門（最後開，蓋掉窗）、偶爾的後門、屋外的擺設。
 * 家具放進 grid.props。
 */
export function buildGround(
  g: LevelGrid,
  b: Building,
  rng: Rng,
  density: number,
  put: OutsidePut | null,
): BuiltBuilding {
  const f = new Frame(b, g);
  const fu = new Furnisher(f, rng, g.props, Math.max(0.2, density));
  const c: Ctx = { f, fu, rng, b, du: rng.int(1, Math.max(1, b.w - 3)), stairs: null };
  if (b.kind === 'chapel') c.du = Math.floor(b.w / 2 - 0.5);
  /* 窗：外牆每隔一格（兩端不開），後牆、側牆依機率 */
  const win = (n: number, k: number) => n > 2 && k > 0 && k < n - 1 && k % 2 === 1;
  for (let u = 0; u < b.w; u++) {
    if (win(b.w, u)) f.depthEdge(u, 0, EDGE.WINDOW);
    if (win(b.w, u) && rng.chance(0.6)) f.depthEdge(u, b.d, EDGE.WINDOW);
  }
  for (let v = 0; v < b.d; v++)
    if (win(b.d, v) && rng.chance(0.7)) {
      f.sideEdge(0, v, EDGE.WINDOW);
      f.sideEdge(b.w, v, EDGE.WINDOW);
    }
  if (density > 0) LAYOUTS[b.kind](c);
  else f.floor({ u0: 0, v0: 0, u1: b.w, v1: b.d }, b.kind === 'barn' ? 'dirt' : 'wood');
  f.depthEdge(c.du, 0, EDGE.DOOR);
  if (b.d >= 6 && b.kind !== 'chapel' && rng.chance(0.35))
    f.depthEdge(rng.int(1, b.w - 2), b.d, EDGE.DOOR);
  if (put) outside(c, put);
  const [dx, dy] = f.cell(c.du, 0);
  const [cx, cy] = f.pt(b.w / 2, Math.min(b.d / 2, 2.2));
  return { door: { x: dx, y: dy }, center: [cx, cy], ctx: c };
}

/** 蓋二樓（另一個 LevelGrid，同一個區域座標）：窗、樓梯、房間 */
export function buildUpper(g: LevelGrid, built: BuiltBuilding, rng: Rng, density: number): void {
  const old = built.ctx;
  const f = new Frame(old.b, g);
  const c: Ctx = { ...old, f, fu: new Furnisher(f, rng, g.props, Math.max(0.2, density)), rng };
  const b = old.b;
  for (let u = 0; u < b.w; u++) if (u % 2 === 1 && u < b.w - 1) f.depthEdge(u, 0, EDGE.WINDOW);
  for (let v = 1; v < b.d - 1; v += 2) {
    f.sideEdge(0, v, EDGE.WINDOW);
    f.sideEdge(b.w, v, EDGE.WINDOW);
  }
  upperFloor(c);
}
