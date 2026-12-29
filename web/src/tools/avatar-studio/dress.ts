/** 穿衣服：照順序做好每一件，被蓋住的皮膚與裡面的布拿掉，才不會穿出來。 */
import { Triangle, Vector3 } from 'three';
import type { Side } from '@/core/doll/skeleton';
import { buildTree, nearest } from '@/tools/hair-strands/solve/bvh';
import type { AnimeFace } from './anime/face';
import { type AnimeBody, animeBody } from './anime/person';
import type { Sizes } from './anime/sizes';
import { drapeOf } from './bend';
import { type BodyMesh, type Figure, makeBody } from './body';
import { type Cloth, type Covers, type Garment, Tailor } from './cloth';
import { makeKit } from './kit';
import type { Geo } from './mesh';
import { rawOf } from './pieces/now';
import {
  coverTree,
  type Flesh,
  fleshOf,
  hidden,
  shoed,
  type WearOrder,
  type WornPiece,
  wearPiece,
} from './pieces/wear';
import { type RealOrder, realBody } from './real/person';
import { B, best, binder, only, type Rig, rigOf, type Skin, skinOf, type Weights } from './rig';
import { vroidBody } from './vroid/person';
import type { VroidBody } from './vroid/sizes';
import {
  bootTop,
  isSkirt,
  makeBottom,
  makeGloves,
  makeOuter,
  makeShoes,
  makeSocks,
  makeSuit,
  makeTop,
  makeWaist,
  type Outfit,
  reachOf,
  tieOf,
} from './wear';

export type Slot =
  | 'suit'
  | 'socks'
  | 'shoes'
  | 'top'
  | 'bottom'
  | 'outer'
  | 'gloves'
  | 'waist'
  | 'kit'
  | 'tie';
export interface Dressed {
  slot: Slot;
  parts: Cloth[];
}
export interface SkinPiece {
  id: string;
  geo: Geo;
  skin: Skin;
}
/** 要做的東西：身材、穿什麼；anime＝用載入的人體，值是它的尺寸 */
export interface Order {
  body: Figure;
  outfit: Outfit;
  anime?: Sizes | null;
  /** 寫實人體 */
  real?: RealOrder | null;
  /** VRoid 素體 */
  vroid?: VroidBody | null;
  /** 載入的服裝檔 */
  own?: readonly WearOrder[];
}
export interface Wardrobe {
  /** 實際做出來的身材（載入的人體會換成量到的） */
  body: Figure;
  face?: AnimeFace;
  skin: SkinPiece[];
  clothes: Dressed[];
  /** 載入的衣服 */
  own: WornPiece[];
  /** 載入的鞋子鞋底有多厚（公分）：要站高一點才不會踩進地裡 */
  sole: number;
}

/** 三個點都蓋住的三角形拿掉 */
interface Left {
  geo: Geo;
  skin: Skin;
  sway?: Float32Array;
}
function cull(
  geo: Geo,
  skin: Skin,
  covers: readonly Covers[],
  sway?: Float32Array,
  under?: Uint8Array | null,
): Left {
  if (!covers.length && !under) return { geo, skin, sway };
  const n = geo.position.length / 3;
  const hide = under ? under.slice() : new Uint8Array(n);
  const p = geo.position;
  for (let i = 0; i < n; i++) {
    if (hide[i]) continue;
    const [x, y, z] = [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]] as [number, number, number];
    for (const c of covers)
      if (c(x, y, z)) {
        hide[i] = 1;
        break;
      }
  }
  const index: number[] = [];
  for (let i = 0; i < geo.index.length; i += 3) {
    const [a, b, c] = [geo.index[i], geo.index[i + 1], geo.index[i + 2]] as [
      number,
      number,
      number,
    ];
    if (hide[a] && hide[b] && hide[c]) continue;
    index.push(a, b, c);
  }
  if (index.length === geo.index.length) return { geo, skin, sway };
  return compact({ ...geo, index: Uint32Array.from(index) }, skin, sway);
}
/** 沒有用到的點丟掉 */
function compact(geo: Geo, skin: Skin, sway?: Float32Array): Left {
  const n = geo.position.length / 3;
  const map = new Int32Array(n).fill(-1);
  const list: number[] = [];
  const index = new Uint32Array(geo.index.length);
  for (let i = 0; i < geo.index.length; i++) {
    const v = geo.index[i] as number;
    if ((map[v] as number) < 0) {
      map[v] = list.length;
      list.push(v);
    }
    index[i] = map[v] as number;
  }
  const pick = (a: Float32Array, w: number) => {
    const o = new Float32Array(list.length * w);
    list.forEach((v, i) => {
      for (let j = 0; j < w; j++) o[i * w + j] = a[v * w + j] as number;
    });
    return o;
  };
  const bones = new Uint8Array(list.length * 4);
  list.forEach((v, i) => {
    for (let j = 0; j < 4; j++) bones[i * 4 + j] = skin.bones[v * 4 + j] as number;
  });
  return {
    geo: {
      position: pick(geo.position, 3),
      normal: pick(geo.normal, 3),
      uv: pick(geo.uv, 2),
      index,
      ...(geo.tangent ? { tangent: pick(geo.tangent, 4) } : {}),
      ...(geo.shade ? { shade: pick(geo.shade, 4) } : {}),
    },
    skin: { bones, weights: pick(skin.weights, 4) },
    ...(sway ? { sway: pick(sway, 1) } : {}),
  };
}

const bodies = new Map<string, { rig: Rig; mesh: BodyMesh; pieces: SkinPiece[] }>();
function bodyOf(fig: Figure, coarse: boolean) {
  const key = JSON.stringify([fig, coarse]);
  const hit = bodies.get(key);
  if (hit) return hit;
  const rig = rigOf(fig);
  const mesh = makeBody(rig, fig, coarse);
  const bind = binder(rig);
  const pieces: SkinPiece[] = [
    { id: 'body', geo: mesh.body, skin: skinOf(mesh.body.position, bind.body) },
  ];
  for (const s of ['L', 'R'] as Side[]) {
    pieces.push({
      id: `hand${s}`,
      geo: mesh.hands[s],
      skin: skinOf(mesh.hands[s].position, (x, y, z) => bind.hand(s, x, y, z)),
    });
    pieces.push({
      id: `foot${s}`,
      geo: mesh.feet[s],
      skin: skinOf(mesh.feet[s].position, (x, y, z) => bind.leg(s, x, y, z)),
    });
  }
  const out = { rig, mesh, pieces };
  if (bodies.size > 3) bodies.clear();
  bodies.set(key, out);
  return out;
}

/** 載入的人體：皮膚直接用它的 */
const loadedBody = ({ figure, body, hands }: AnimeBody) => ({
  rig: rigOf(figure),
  mesh: { hands },
  pieces: [{ id: 'body', ...body }] as SkinPiece[],
});
/** 載入的衣服照著推開的身體：皮膚與貼身的東西 */
const fleshes = new WeakMap<readonly SkinPiece[], { key: string; flesh: Flesh }>();
function fleshFor(pieces: readonly SkinPiece[], tight: readonly Cloth[], key: string): Flesh {
  const hit = fleshes.get(pieces);
  if (hit?.key === key) return hit.flesh;
  const flesh = fleshOf([...pieces, ...tight]);
  fleshes.set(pieces, { key, flesh });
  return flesh;
}
/** 腿的正面在哪裡（每 4 公分量一次） */
function thighFront(pieces: readonly SkinPiece[]): (y: number) => number {
  const most: number[] = [];
  for (const { geo, skin } of pieces)
    for (let i = 0; i < geo.position.length; i += 3) {
      if (!LEGS.has(skin.bones[(i / 3) * 4] as number)) continue;
      const k = Math.max(0, Math.floor((geo.position[i + 1] as number) / 4));
      most[k] = Math.max(most[k] ?? -99, geo.position[i + 2] as number);
    }
  const at = (k: number) => most[Math.min(most.length - 1, Math.max(0, k))] ?? 99;
  return (y) => {
    const s = y / 4 - 0.5;
    const k = Math.floor(s);
    return at(k) + (at(k + 1) - at(k)) * (s - k);
  };
}
/** 貼在皮膚上的東西：照最近的那一片皮膚動。切得比皮膚細時，彎起來才不會被皮膚戳破 */
function rideOn(geo: Geo, skin: Skin): (x: number, y: number, z: number) => Weights {
  const tree = buildTree(geo.position, geo.index);
  return (x, y, z) => {
    const hit = nearest(tree, x, y, z, 6);
    if (!hit) return only(B.chest);
    const three = [0, 1, 2].map((k) => tree.tri[hit.face * 3 + k] as number);
    const [a, b, c] = three.map((v) => new Vector3().fromArray(geo.position, v * 3));
    const part = Triangle.getBarycoord(
      new Vector3(hit.x, hit.y, hit.z),
      a as Vector3,
      b as Vector3,
      c as Vector3,
      new Vector3(),
    );
    const share = part?.toArray() ?? [1, 0, 0];
    return best(
      three.flatMap((v, i) =>
        [0, 1, 2, 3].map((k): Weights[number] => [
          skin.bones[v * 4 + k] as number,
          (skin.weights[v * 4 + k] as number) * (share[i] as number),
        ]),
      ),
    );
  };
}
const LEGS = new Set([B.thighL, B.thighR, B.shinL, B.shinR]);
export function dressUp(order: Order, coarse = false): Wardrobe {
  const o = order.outfit;
  const own = order.real
    ? realBody(order.real)
    : order.vroid
      ? vroidBody(order.vroid)
      : order.anime
        ? animeBody(order.anime)
        : null;
  /* 打底的衣服貼著它的皮膚做 */
  const bare = !!own && (!!order.real || !!order.vroid);
  const fig = own?.figure ?? order.body;
  const { rig, mesh, pieces } = own ? loadedBody(own) : bodyOf(fig, coarse);
  const tailor = (slot: Slot) => new Tailor(rig, fig, slot, coarse);
  const joined = o.bottom.joined && o.top.on;
  const list: { slot: Slot; garment: Garment }[] = [];
  /* 動漫人體身上已經畫了內衣 */
  if (!own || bare)
    list.push({
      slot: 'suit',
      garment: makeSuit(
        tailor('suit'),
        bare ? own?.body.geo : undefined,
        own?.arms && {
          arms: own.arms,
          strap: own.strap ?? 0,
          bind: rideOn(own.body.geo, own.body.skin),
        },
      ),
    });
  list.push({ slot: 'socks', garment: makeSocks(tailor('socks'), o.socks) });
  list.push({ slot: 'shoes', garment: makeShoes(tailor('shoes'), o.shoes) });
  list.push({ slot: 'gloves', garment: makeGloves(tailor('gloves'), o.gloves, mesh.hands) });
  const top = o.top.on ? makeTop(tailor('top'), o.top, 'none', joined) : null;
  const tuck = o.top.tuck || joined;
  const loose = top?.loose ?? 0.3;
  /* 上衣放外面時，下半身要在它裡面 */
  const bottom =
    o.bottom.kind === 'none'
      ? null
      : makeBottom(tailor('bottom'), o.bottom, tuck ? loose : Math.max(0, loose - 1.6));
  const topItem = top ? [{ slot: 'top' as Slot, garment: top.garment }] : [];
  const bottomItem = bottom ? [{ slot: 'bottom' as Slot, garment: bottom.garment }] : [];
  list.push(...(tuck ? [...topItem, ...bottomItem] : [...bottomItem, ...topItem]));
  const waistLoose = Math.max(loose, bottom && tuck ? bottom.loose + 0.4 : 0);
  if (o.waist !== 'none')
    list.push({
      slot: 'waist',
      garment: makeWaist(
        tailor('waist'),
        o.waist,
        waistLoose,
        joined || !bottom ? rig.m.rest.hips.y + 14 : bottom.waist,
        bottom ? reachOf(bottom.garment.parts) : undefined,
      ),
    });
  if (o.tie !== 'none') {
    const t = tailor('tie');
    const f = top?.body.field ?? tailor('tie').trunk(0.3).f;
    /* 有領子時，領結放在領子外面 */
    const lift = o.top.collar === 'sailor' ? 0.9 : o.top.collar === 'none' ? 0 : 0.6;
    tieOf(t, o.tie, (x, y, z) => f(x, y, z) - lift, top ? o.top.neck : 'crew');
    list.push({ slot: 'tie', garment: t.out });
  }
  const layers = (slots: readonly Slot[]) => [
    ...pieces,
    ...list.filter((v) => slots.includes(v.slot)).flatMap((v) => v.garment.parts),
  ];
  const kit = (part: 'arm' | 'leg', slots: readonly Slot[]) => {
    if (!o.kit.length) return;
    const garment = makeKit(tailor('kit'), part, o.kit, layers(slots), o.outer.kind === 'drop');
    if (garment.parts.length) list.push({ slot: 'kit', garment });
  };
  kit('leg', isSkirt(o.bottom.kind) ? ['socks', 'shoes'] : ['socks', 'shoes', 'bottom']);
  if (o.outer.kind !== 'none')
    list.push({
      slot: 'outer',
      garment: makeOuter(
        tailor('outer'),
        o.outer,
        Math.max(loose, waistLoose * 0.8),
        o.bottom.kind,
      ),
    });

  kit('arm', ['top', 'gloves', 'outer']);

  /* 紮進去的上衣：腰以下整片拿掉，寬鬆的衣服才不會蓋到褲子外面 */
  const extra: Partial<Record<Slot, Covers>> = {};
  if (bottom && tuck) {
    const y0 = bottom.waist - 1.4;
    const wide = 24 + loose;
    extra.top = (x, y) => y < y0 && Math.abs(x) < wide;
  }
  /* 褲管塞進長靴 */
  const boot = bootTop(tailor('shoes'), o.shoes);
  if (boot !== null && ['pants', 'slim', 'bloomer', 'sarouel'].includes(o.bottom.kind)) {
    extra.bottom = (_x, y) => y < boot - 1.2;
    if (bottom)
      bottom.garment.covers = bottom.garment.covers.map(
        (c) => (x, y, z) => y > boot - 2.6 && c(x, y, z),
      );
  }

  /* 載入的衣服穿在最外面 */
  const tight = list.filter((v) => ['suit', 'socks', 'gloves'].includes(v.slot));
  const loaded = (order.own ?? []).flatMap((w, i) => {
    const raw = rawOf(w.file);
    if (!raw) return [];
    const flesh = fleshFor(
      pieces,
      tight.flatMap((v) => v.garment.parts),
      `${o.socks},${o.gloves}`,
    );
    return wearPiece(raw, rig, w, flesh, i).map((piece) => ({
      piece,
      raw: raw.parts.find((p) => p.id === piece.part) as (typeof raw.parts)[number],
    }));
  });
  const tree = loaded.length ? coverTree(loaded) : null;
  const { armL, armR } = rig.m.rest;
  const arms = [armL, armR].map((p): [number, number, number] => [p.x, p.y, p.z]);
  const under = (g: Geo) => tree && hidden(g, tree, undefined, undefined, undefined, arms);
  const foot = new Set([B.footL, B.footR, B.toeL, B.toeR]);
  /* 載入的鞋子裡面的腳不畫 */
  const inShoe = (order.own ?? []).flatMap((w) => {
    const raw = rawOf(w.file);
    return (raw && shoed(raw, rig, w)) || [];
  });
  const underShoe = ({ geo, skin }: { geo: Geo; skin: Skin }) => {
    const out = under(geo);
    if (!out || !inShoe.length) return out;
    for (let i = 0; i < out.length; i++) {
      let w = 0;
      for (let k = i * 4; k < i * 4 + 4; k++)
        if (foot.has(skin.bones[k] as number)) w += skin.weights[k] as number;
      if (w < 0.4) continue;
      const [x, y, z] = [0, 1, 2].map((k) => geo.position[i * 3 + k] as number);
      if (inShoe.some((f) => f(x as number, y as number, z as number))) out[i] = 1;
    }
    return out;
  };
  let sole = 0;
  for (const { piece } of loaded)
    for (let i = 0; i < piece.sway.length; i++)
      if (foot.has(piece.skin.bones[i * 4] as number))
        sole = Math.max(sole, -(piece.geo.position[i * 3 + 1] as number));

  /* 寬的裙子：抬腿時前面的布貼到大腿上（貼身的本來就跟著腿） */
  const lap =
    isSkirt(o.bottom.kind) && !['tight', 'mermaid'].includes(o.bottom.kind)
      ? thighFront(pieces)
      : null;
  const drape = (geo: Geo) =>
    lap && { drape: drapeOf(geo.position, lap, rig.m.rest.thighL.y, rig.m.rest.shinL.y) };

  const all = list.flatMap((v) => v.garment.covers);
  const skin = pieces.flatMap((p) => {
    const c = cull(p.geo, p.skin, all, undefined, underShoe(p));
    return c.geo.index.length ? [{ id: p.id, geo: c.geo, skin: c.skin }] : [];
  });
  const clothes = list.map(({ slot, garment }, i): Dressed => {
    const above = list
      .slice(i + 1)
      .flatMap((v) => (v.slot === 'gloves' && slot !== 'suit' ? [] : v.garment.covers));
    const own = extra[slot];
    if (own) above.push(own);
    return {
      slot,
      parts: garment.parts.flatMap((p) => {
        const c = cull(p.geo, p.skin, above, p.sway, under(p.geo));
        return c.geo.index.length
          ? [
              {
                ...p,
                geo: c.geo,
                skin: c.skin,
                ...(c.sway ? { sway: c.sway } : {}),
                ...(slot === 'bottom' ? drape(c.geo) : null),
              },
            ]
          : [];
      }),
    };
  });
  return {
    body: fig,
    ...(own ? { face: own.face } : {}),
    skin,
    clothes,
    own: loaded.map((v) => v.piece),
    sole: Math.min(12, sole),
  };
}
