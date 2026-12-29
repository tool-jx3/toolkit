/** 角色 → 畫面上一塊一塊的模型（形狀、骨頭、顏色）。衣服與身體在背景做好（dress.ts），這裡做頭、頭髮、配件與上色。 */
import type { BufferGeometry, Texture } from 'three';
import type { Hold } from '@/core/doll/doc';
import { heldParts } from '@/core/doll/props';
import { gripAt, type Side, signOf } from '@/core/doll/skeleton';
import { type AnimeFace, faceWith } from './anime/face';
import { OWN_SKIN } from './anime/skin';
import { type Avatar, type ClothSlot, type Fabric, plainAvatar } from './avatar';
import { trunkHoops } from './body';
import { hexOf, mixHex, shadeOf, tint } from './color';
import type { Wardrobe } from './dress';
import { type Expression, eyePlace, faceLayers, type Ink, mouthPlace, NEUTRAL } from './face';
import {
  beastEars,
  earringParts,
  faceParts,
  type GearPart,
  glassesParts,
  haloParts,
  hatEdge,
  hatParts,
  hornParts,
  pateOf,
  pinParts,
  tailParts,
  trinketParts,
  wingParts,
} from './gear';
import { applyEdit, type HairMesh, hairMeshes, type Lock, lockSpot, swayAt, type V3 } from './hair';
import { CHIN_ROW, earGeo, type HeadModel, headFor, headModel } from './head';
import { type Geo, keep, outside, warp, withNormals } from './mesh';
import { fitHair } from './pieces/hair';
import { paintOf } from './pieces/looks';
import { looksOf, rawOf } from './pieces/now';
import { hairCard, irisReal, skinHex, skinTexture, whiteTexture } from './real/store';
import { B, only, type Rig, type Skin, skinOf, type Weights } from './rig';
import { colored, type Trinket, tied } from './salon';
import { put } from './shapes';
import type { Part } from './stage';
import { capGeo, strandsOf } from './strands';
import { fade, hairTexture, irisTexture, patternTexture, softDot } from './textures';
import type { Paint } from './toon';
import { VROID_HUE, vroidIris, vroidPicture, vroidSkin } from './vroid/store';
import { isSkirt, OUTERS } from './wear';

/** 頭往下移一點，脖子才不會太長（頭的座標） */
const DROP = 1.4;
export interface HeadSeat {
  at: V3;
  k: number;
}
export const seatOf = (rig: Rig): HeadSeat => {
  const { mold } = rig.body;
  if (mold) return { at: [...mold.head.at], k: mold.head.k };
  const k = rig.body.head / 100;
  const [x, y, z] = rig.at('head');
  return { at: [x, y - DROP * k, z], k };
};
const paints = new Map<string, Paint>();
/** 一樣的顏色用同一份，畫面才知道不用重做 */
function paint(p: Paint): Paint {
  const key = JSON.stringify({
    ...p,
    map: (p.map?.userData.key as string) ?? null,
    baked: (p.baked?.userData.key as string) ?? null,
  });
  const hit = paints.get(key);
  if (hit && hit.map === p.map && hit.baked === p.baked) return hit;
  if (paints.size > 600) paints.clear();
  paints.set(key, p);
  return p;
}
const skins = new WeakMap<Geo, Skin>();
const rigid = (g: Geo, bone: number): Skin => {
  const hit = skins.get(g);
  if (hit) return hit;
  const w = only(bone);
  const s = skinOf(g.position, () => w);
  skins.set(g, s);
  return s;
};
const onHead = (g: Geo, { at, k }: HeadSeat): Geo =>
  warp(g, (x, y, z) => [x * k + at[0], y * k + at[1], z * k + at[2]]);

/* ---------- 臉 ---------- */
/** 冒汗、生氣的記號浮在頭髮外面 */
const floating = (id: string, g: Geo): Geo =>
  id === 'anger'
    ? warp(g, (px, y, z) => [px + 1.6, y + 1.2, z + 4])
    : id === 'sweat'
      ? warp(g, (px, y, z) => [px - 1.8, y - 2.4, z + 3])
      : g;
/** aside：鏡頭在臉的哪一邊（−1～1），側面時眼睛和嘴巴要移一點；存檔用 0 */
export function headParts(
  a: Avatar,
  rig: Rig,
  x: Expression,
  loaded?: AnimeFace,
  aside = 0,
): Part[] {
  if (loaded) return loadedHead(a, rig, x, loaded);
  const h = headModel(a.head);
  const seat = seatOf(rig);
  const skin = paint({ color: a.hue.skin, stuff: 'skin' });
  const parts: Part[] = [];
  const add = (id: string, g: Geo, p: Paint) => {
    const w = onHead(g, seat);
    parts.push({ id, geo: w, skin: rigid(w, B.head), paint: p });
  };
  /* 下巴底下不描邊：那裡是凹的，描邊會露出來一塊黑 */
  const face = paint({ color: a.hue.skin, stuff: 'skin', receive: false, solid: true });
  const [front, under] = underChin(h);
  add('head', front, face);
  add(
    'chin',
    under,
    paint({ color: hexOf(shadeOf(a.hue.skin, 'skin')), stuff: 'skin', flat: true, cast: true }),
  );
  const animal = a.gear.ears.kind !== 'none';
  const ear = earGeo(h, animal ? 'none' : a.ear);
  if (ear) {
    add('ear', ear.skin, skin);
    add(
      'ear-in',
      ear.inner,
      paint({ color: mixHex(a.hue.skin, '#e2785e', 0.38), stuff: 'skin', line: 0 }),
    );
  }
  const inks = inkOf(a, x);
  for (const l of faceLayers(a.face, h, x, aside))
    add(
      l.id,
      floating(l.id, l.geo),
      paint({ stuff: 'skin', flat: true, order: l.order, ...inks[l.ink] }),
    );
  return parts;
}
/** 載入的人體的頭：五官是它的，臉紅、眼淚、傷疤這些照樣畫上去 */
const EXTRAS: ReadonlySet<Ink> = new Set<Ink>([
  'blush',
  'eyeshadow',
  'mark',
  'paint',
  'plaster',
  'gloom',
  'tear',
  'anger',
]);
/** 換顏色時，原本圖上多亮的地方當成選的那個顏色 */
const LEVEL: Record<string, number> = { iris: 0.66, lash: 0.3, lower: 0.42, brow: 0.6 };
export const loadedSkin = (a: Avatar, part: 'body' | 'head' | 'mouth'): Paint =>
  paint({
    color: a.loaded.ownSkin ? OWN_SKIN : a.hue.skin,
    stuff: 'skin',
    solid: part !== 'body',
    line: part === 'mouth' ? 0 : 1,
    anime: { part, tint: a.loaded.ownSkin ? '' : a.hue.skin, dye: null },
  });
/** 寫實人體的皮膚；圖還沒讀好時先用平均的顏色 */
function realSkin(a: Avatar): Paint {
  const { real, ownSkin } = a.loaded;
  const want = ownSkin ? '' : a.hue.skin;
  const map = skinTexture(real.sizes, want);
  const plain = want || skinHex(real.sizes);
  return paint({
    color: map ? '#ffffff' : plain,
    ink: plain,
    stuff: 'skin',
    soft: true,
    line: 0.5,
    ...(map ? { map } : {}),
  });
}
function realPaint(a: Avatar, name: string, x: Expression): Paint | null {
  const { real, ownEyes } = a.loaded;
  const card = (map: Texture | null, color: string, order: number): Paint | null =>
    map &&
    paint({ color, stuff: 'skin', soft: true, map, line: 0, order, double: true, cast: false });
  switch (name) {
    case 'white':
      return paint({ color: '#ffffff', stuff: 'skin', soft: true, line: 0, map: whiteTexture() });
    case 'iris':
      return paint({
        color: '#ffffff',
        stuff: 'skin',
        flat: true,
        soft: true,
        line: 0,
        map: ownEyes
          ? irisReal('#4a2f22', '#7a5236', x.pupil, x.shine)
          : irisReal(a.hue.eyeTop, a.hue.eyeLow, x.pupil, x.shine),
      });
    case 'teeth':
      return paint({ color: '#efe8de', stuff: 'skin', soft: true, line: 0 });
    case 'tongue':
      return paint({ color: '#b9595c', stuff: 'skin', soft: true, line: 0 });
    case 'lash':
      return card(hairCard(real.lash), a.hue.lash, 2);
    case 'brow':
      return card(hairCard(real.brow), a.hue.brow, 1);
    default:
      return realSkin(a);
  }
}
/** VRoid 素體：皮膚的圖還沒讀好時先用平均的顏色 */
function vroidPaint(a: Avatar, name: string, x: Expression): Paint | null {
  const { vroid, ownSkin, ownEyes } = a.loaded;
  const { sex } = vroid;
  const c = a.hue;
  const own = VROID_HUE[sex];
  /* 薄薄一片貼在臉上的：越大越前面 */
  const card = (part: string, order: number, color = '#ffffff'): Paint | null => {
    const map = vroidPicture(sex, part, true);
    const flat = { stuff: 'skin', flat: true, shared: true, line: 0, cast: false } as const;
    return map && paint({ ...flat, color, map, order, double: true });
  };
  const inside = (map: Texture | null, spare: string): Paint =>
    paint({
      color: map ? '#ffffff' : spare,
      stuff: 'skin',
      flat: true,
      shared: true,
      line: 0,
      ...(map ? { map } : {}),
    });
  switch (name) {
    case 'mouth':
    case 'teeth':
      return inside(vroidPicture(sex, 'mouth', false), '#a8434a');
    case 'white':
      return inside(vroidPicture(sex, 'white', false), '#ffffff');
    case 'iris': {
      if (ownEyes) return card('iris', 1);
      const left = [c.eyeTop, c.eyeLow] as const;
      const right = [c.oddTop || c.eyeTop, c.oddLow || c.eyeLow] as const;
      return paint({
        color: '#ffffff',
        stuff: 'skin',
        flat: true,
        shared: true,
        line: 0,
        cast: false,
        order: 1,
        double: true,
        map: vroidIris(sex, a.iris, right, left, x.pupil),
      });
    }
    case 'glint':
      return x.shine ? card('glint', 2) : null;
    case 'lash':
    case 'lower':
      return card(name, 3, ownEyes ? own.lash : c.lash);
    case 'brow':
      return card(name, 4, ownEyes ? own.brow : c.brow);
    default: {
      const want = ownSkin ? '' : c.skin;
      const map = vroidSkin(sex, name === 'head' ? 'face' : 'skin', want);
      const plain = want || own.skin;
      return paint({
        color: map ? '#ffffff' : plain,
        ink: plain,
        stuff: 'skin',
        shared: true,
        ...(name === 'head' ? { solid: true, receive: false } : {}),
        ...(map ? { map } : {}),
      });
    }
  }
}
const kindOf = (kind: Avatar['loaded']['kind']) => (a: Avatar) => a.loaded.kind === kind;
export const isReal = kindOf('real');
export const isVroid = kindOf('vroid');
export const isAnime = kindOf('anime');
function loadedHead(a: Avatar, rig: Rig, x: Expression, f: AnimeFace): Part[] {
  const geo = faceWith(f, x);
  const c = a.hue;
  const dyes: Partial<Record<string, readonly [string, string]>> = a.loaded.ownEyes
    ? {}
    : {
        iris: [c.eyeTop, c.eyeLow],
        lash: [c.lash, c.lash],
        lower: [c.lash, c.lash],
        brow: [c.brow, c.brow],
      };
  const animePaint = (name: string): Paint =>
    name === 'head' || name === 'mouth'
      ? loadedSkin(a, name)
      : paint({
          color: '#ffffff',
          stuff: 'skin',
          flat: true,
          anime: { part: 'eye', tint: '', dye: dyes[name] ?? null, level: LEVEL[name] ?? 0.5 },
        });
  const paintFor = isReal(a) ? realPaint : isVroid(a) ? vroidPaint : null;
  const out: Part[] = f.parts.flatMap(({ name, index }) => {
    const p = paintFor ? paintFor(a, name, x) : animePaint(name);
    return p ? [{ id: `own-${name}`, geo: { ...geo, index }, skin: f.skin, paint: p }] : [];
  });
  const head = headFor(a.head, rig.body.mold);
  const seat = seatOf(rig);
  /* 它的臉頰本來就有一點紅：只加表情的臉紅 */
  const inks = inkOf({ ...a, face: { ...a.face, blush: 0 } }, x);
  for (const l of faceLayers(a.face, head, x)) {
    if (!EXTRAS.has(l.ink)) continue;
    const w = onHead(floating(l.id, l.geo), seat);
    out.push({
      id: l.id,
      geo: w,
      skin: rigid(w, B.head),
      paint: paint({ stuff: 'skin', flat: true, order: l.order + 2, ...inks[l.ink] }),
    });
  }
  return out;
}
const chins = new WeakMap<HeadModel, [Geo, Geo]>();
function underChin(h: HeadModel): [Geo, Geo] {
  const hit = chins.get(h);
  if (hit) return hit;
  const { index } = h.geo;
  const cut = Math.round((index.length / 3) * CHIN_ROW) * 3;
  const out: [Geo, Geo] = [
    { ...h.geo, index: index.slice(0, cut) },
    { ...h.geo, index: index.slice(cut) },
  ];
  chins.set(h, out);
  return out;
}
function inkOf(a: Avatar, x: Expression): Record<Ink, Omit<Paint, 'stuff'>> {
  const c = a.hue;
  const iris = (top: string, low: string) => ({
    color: '#ffffff',
    map: irisTexture(a.iris, top, low, null, x.pupil),
    ...(x.shine && {
      gleam: a.gleam,
      baked: irisTexture(a.iris, top, low, a.gleam, x.pupil),
    }),
  });
  const blush = Math.min(1, a.face.blush / 100 + x.blush);
  return {
    white: { color: c.white },
    whiteShade: { color: '#9aa3c4', alpha: 0.55 },
    irisL: iris(c.eyeTop, c.eyeLow),
    irisR: iris(c.oddTop || c.eyeTop, c.oddLow || c.eyeLow),
    lash: { color: c.lash },
    crease: { color: mixHex(c.skin, '#7a3a30', 0.55) },
    brow: { color: c.brow },
    mouth: { color: mixHex(c.skin, '#5a1f24', 0.72) },
    mouthIn: { color: '#a8434a' },
    teeth: { color: '#ffffff' },
    tongue: { color: '#f08a8a' },
    lip: { color: c.lip, alpha: Math.min(0.95, 0.25 + a.face.lips / 140) },
    blush: { color: c.blush, alpha: Math.max(0.001, blush * 0.8), map: softDot() },
    eyeshadow: { color: c.lip, alpha: Math.max(0.001, a.face.shadow / 130), map: fade(1, 0) },
    nose: { color: mixHex(c.skin, '#c0563c', 0.42) },
    mark: { color: mixHex(c.skin, '#5a2a24', 0.7) },
    paint: { color: c.paint },
    plaster: { color: '#f2cf9e' },
    gloom: { color: '#3b4a80', alpha: 0.4, map: fade(0, 1) },
    tear: { color: '#a8dcff', alpha: 0.85 },
    anger: { color: '#d8232f' },
  };
}

/* ---------- 頭髮 ---------- */
/** 衣服有多厚：頭髮垂在外面要讓開多少 */
const padding = (a: Avatar): number => {
  const { top, outer } = a.outfit;
  const t = top.on ? 0.5 + top.fit * 0.026 : 0.2;
  const thick =
    outer.kind === 'none' ? 0 : ['cape', 'cloak'].includes(outer.kind) ? 5 : 2.2 + outer.fit * 0.02;
  const collar =
    ['hood', 'fur'].includes(top.collar) || ['hoodie', 'robe', 'cloak'].includes(outer.kind)
      ? 2.5
      : 0;
  return t + thick + collar;
};
export interface HairBuild {
  parts: Part[];
  /** 每一縷（改過之後）；座標是頭的 */
  locks: Lock[];
  meshes: (HairMesh & { id: string })[];
  seat: HeadSeat;
  head: HeadModel;
  /** 載入的頭髮是哪幾塊（存 VRM 時要會搖） */
  loose: Part[];
  /** 別在頭髮上的髮飾：跟著哪一縷的哪裡 */
  pinned: { part: Part; lock: string; t: number }[];
}
export function locksOf(a: Avatar, rig: Rig): Lock[] {
  const head = headFor(a.head, rig.body.mold);
  const { at, k } = seatOf(rig);
  const hoops = trunkHoops(rig, a.body);
  const pad = padding(a);
  const topY = (hoops.at(-1)?.[0] ?? 0) + 2;
  const shoulder = rig.place.armL.p;
  const arm = (a.body.limb / 100) * 5 + pad * 0.8;
  /* 頭髮不穿過身體：在軀幹裡面就往外推；肩膀上面往上抬 */
  const clear = (p: V3, gap: number): V3 => {
    const y = p[1] * k + at[1];
    if (y > topY + 3) return p;
    let i = 0;
    while (i < hoops.length - 2 && (hoops[i + 1]?.[0] ?? 0) < y) i++;
    const [m, n] = [hoops[i], hoops[i + 1]] as unknown as [number[], number[]];
    const t = Math.max(
      0,
      Math.min(1, (y - (m[0] as number)) / ((n[0] as number) - (m[0] as number))),
    );
    const mid = (j: number) => (m[j] as number) + ((n[j] as number) - (m[j] as number)) * t;
    const out = gap + pad;
    const [w, zf, zb] = [mid(1) + out, mid(2) + out, mid(3) - out];
    const x = p[0] * k + at[0];
    let z = p[2] * k + at[2];
    const c = (zf + zb) / 2;
    const d = (zf - zb) / 2;
    /* 往前或往後讓，不往旁邊推：頭髮才會順順地垂下來 */
    const u = Math.min(0.96, Math.abs(x) / w);
    if (Math.abs(x) < w * 1.02) {
      const need = d * Math.sqrt(1 - u * u);
      if (Math.abs(z - c) < need) z = c + (z > at[2] + 1.5 ? need : -need);
    }
    /* 垂在肩膀外側的：貼著手臂前面或後面過去 */
    const ax = Math.abs(x) - shoulder.x;
    if (Math.abs(ax) < arm + 1 && y < shoulder.y + arm * 0.6 && y > shoulder.y - 34) {
      const dz = z - shoulder.z;
      const need = Math.sqrt(Math.max(0, (arm + gap) ** 2 - ax * ax));
      if (Math.abs(dz) < need) z = shoulder.z + (dz >= 0.6 ? need : -need);
    }
    return [(x - at[0]) / k, p[1], (z - at[2]) / k];
  };
  const scene = { head, clear, mouth: mouthPlace(a.face, head) };
  const list = strandsOf(a.hair, scene);
  /* 帽子底下的頭髮壓扁 */
  const edge = hatEdge(a.gear.hat.kind);
  const press = (l: Lock): Lock | null => {
    if (!edge) return l;
    if (l.id.startsWith('ahoge')) return null;
    if (l.id.startsWith('beard')) return l;
    const c = head.center;
    return {
      ...l,
      path: l.path.map((p) => {
        const d: V3 = [p[0] - c[0], p[1] - c[1], p[2] - c[2]];
        const r = Math.hypot(...d) || 1;
        const th = Math.acos(Math.max(-1, Math.min(1, d[1] / r)));
        const back = d[2] < 0 ? 0.12 : -0.08;
        const lim = head.reach(...d) + 0.95 + Math.max(0, th - edge - back) * 14;
        return r > lim
          ? [c[0] + (d[0] / r) * lim, c[1] + (d[1] / r) * lim, c[2] + (d[2] / r) * lim]
          : p;
      }),
    };
  };
  const edit = (l: Lock): Lock[] => {
    const e = applyEdit(l, a.edits[l.id]);
    return e ? [e] : [];
  };
  /* 先改一縷一縷的，再整頭染，再綁；綁好之後的也可以再梳、再剪 */
  const cut = colored([...list, ...a.extra].flatMap(edit), a.dye, head, a.ties);
  const done = tied(cut, a.ties, a.hair, scene).flatMap((l) =>
    l.id.startsWith('tie:') ? edit(l) : [l],
  );
  return done.flatMap((l) => press(l) ?? []);
}
/** 載入的頭髮；檔案還沒打開就先用內建的 */
function loadedHair(a: Avatar, rig: Rig, head: HeadModel, seat: HeadSeat): Part[] {
  const own = a.own.hair;
  const raw = own && rawOf(own.file);
  const looks = own && looksOf(own.file);
  if (!own || !raw || !looks) return [];
  return fitHair(raw, own, head, seat, eyePlace(a.face, head).y, hangWeights(rig, seat)).flatMap(
    ({ part, geo, skin, sway }) => {
      const look = looks[part];
      if (!look) return [];
      return [
        {
          id: `hair-own-${part}`,
          geo,
          skin,
          sway,
          paint: paint(paintOf(look, own.dye ? a.hue.hair : '')),
        },
      ];
    },
  );
}
/** 髮根染多長：1% 是幾公分 */
const ROOT_CM = 0.4;
export function hairParts(a: Avatar, rig: Rig, none = false): HairBuild {
  const head = headFor(a.head, rig.body.mold);
  const seat = seatOf(rig);
  const loose = none ? [] : loadedHair(a, rig, head, seat);
  const bald = none || (loose.length > 0 && !a.own.hair?.both);
  /* 只染髮根：從髮根往下一小段是另一個顏色 */
  const root = a.dye.kind === 'root' ? a.dye.color : '';
  const map = hairTexture({ main: a.hue.hair, tip: a.hue.tip, from: a.hue.fade, root });
  /* 光圈的樣子：柔柔的一圈，或像手繪動畫一塊一塊的 */
  const shine: Pick<Paint, 'gloss' | 'halo'> = { gloss: (a.shine.power / 100) * 1.1 };
  if (a.shine.kind === 'cut')
    shine.halo = [seat.at[0], seat.at[1] + 8.2 * seat.k, seat.at[2] - 0.6 * seat.k, seat.k].map(
      (v) => Math.round(v * 100) / 100,
    ) as [number, number, number, number];
  const base = paint({ color: map ? '#ffffff' : a.hue.hair, stuff: 'hair', ...shine, map });
  /* 用漸層時底色是白的，描邊的顏色要另外給 */
  const main = map ? paint({ ...base, ink: a.hue.hair }) : base;
  const parts: Part[] = [];
  if (!bald) {
    const whole = capGeo(head, a.hair, rig.body.mold?.crest ? 0.35 : 0);
    const cover = (id: string, geo: Geo, color: string) => {
      const cap = onHead(geo, seat);
      parts.push({
        id,
        geo: cap,
        skin: rigid(cap, B.head),
        paint: paint({ color: tint(color, 0.93), stuff: 'hair', line: 0 }),
      });
    };
    if (a.dye.kind === 'half') {
      cover(
        'cap',
        keep(whole, (x) => x),
        a.hue.hair,
      );
      cover(
        'cap2',
        keep(whole, (x) => -x),
        a.dye.color,
      );
    } else cover('cap', whole, root || a.hue.hair);
  }
  /* 戴了載入的頭髮：鬍子還是用內建的 */
  const locks = none ? [] : locksOf(a, rig).filter((l) => !bald || l.id.startsWith('beard'));
  const meshes = hairMeshes(locks, head, root ? a.dye.amount * ROOT_CM : 0).map((m) => ({
    ...m,
    id: `hair-${m.color ?? 'main'}`,
  }));
  const hold = hangingSkin(rig, seat);
  for (const m of meshes) {
    const g = onHead(m.geo, seat);
    parts.push({
      id: m.id,
      geo: g,
      skin: hold(g),
      sway: m.sway,
      paint:
        m.color === null
          ? main
          : m.color.startsWith('band')
            ? paint({ color: m.color.slice(4) || a.hue.band, stuff: 'cloth' })
            : m.color === 'beard'
              ? paint({ color: a.hue.beard || a.hue.hair, stuff: 'hair', gloss: 0.4 })
              : paint({ color: m.color, stuff: 'hair', ...shine }),
    });
  }
  parts.push(...loose);
  const pinned = none ? [] : trinketsOn(a, rig, locks, head, seat);
  parts.push(...pinned.map((p) => p.part));
  return { parts, locks, meshes, seat, head, loose, pinned };
}
/** 髮飾在哪裡、朝哪邊（頭的座標） */
export function trinketSpot(
  t: Pick<Trinket, 'lock' | 't' | 'at' | 'out'>,
  locks: readonly Lock[],
  head: HeadModel,
): { p: V3; out: V3; lock: Lock | null } {
  const lock = locks.find((l) => l.id === t.lock) ?? null;
  if (!lock) return { p: t.at, out: Math.hypot(...t.out) > 0.1 ? t.out : [0, 0, -1], lock };
  const { p, out } = lockSpot(lock, [...head.center] as V3, t.t);
  const k = lock.thick * 0.4;
  return { p: [p[0] + out[0] * k, p[1] + out[1] * k, p[2] + out[2] * k], out, lock };
}
function trinketsOn(
  a: Avatar,
  rig: Rig,
  locks: readonly Lock[],
  head: HeadModel,
  seat: HeadSeat,
): HairBuild['pinned'] {
  const weights = hangWeights(rig, seat);
  return a.trinkets.flatMap((t) => {
    const { p, out, lock } = trinketSpot(t, locks, head);
    const [yaw, pitch] = [
      Math.atan2(out[0], out[2]),
      -Math.asin(Math.max(-1, Math.min(1, out[1]))),
    ];
    const [c, s] = [Math.cos((t.turn * Math.PI) / 180), Math.sin((t.turn * Math.PI) / 180)];
    const base = lock ? swayAt(lock, t.t) : 0;
    /* 整個髮飾是硬的：都跟著別的那一點 */
    const hold = weights(p[1] * seat.k + seat.at[1]);
    return trinketParts(t.kind, t.size / 100).map((g) => {
      const turn = (x: number, y: number, z: number): V3 => [x * c - y * s, x * s + y * c, z];
      const place = (): Geo => {
        if (!g.hang) return put(withNormals(warp(g.geo, turn)), p, yaw, pitch);
        /* 往下垂的不跟著轉，從轉過以後的那一點垂下來；頭頂上的順著頭斜一點，才不會垂進頭裡 */
        const [x, y, z] = turn(...g.hang);
        const [cp, sp] = [Math.cos(pitch), Math.sin(pitch)];
        const [y1, z1] = [y * cp - z * sp, y * sp + z * cp];
        const [cy, sy] = [Math.cos(yaw), Math.sin(yaw)];
        const from: V3 = [p[0] + x * cy + z1 * sy, p[1] + y1, p[2] - x * sy + z1 * cy];
        return put(g.geo, from, yaw, Math.min(0, pitch) * 0.8);
      };
      const geo = onHead(place(), seat);
      const n = geo.position.length / 3;
      return {
        lock: lock?.id ?? '',
        t: t.t,
        part: {
          id: `trinket:${t.id}:${g.id}`,
          geo,
          skin: skinOf(geo.position, () => hold),
          sway: Float32Array.from({ length: n }, (_, i) => base + (g.sway?.[i] ?? 0)),
          paint: gearPaint(g, t.a, t.b, a.hue.metal),
        },
      };
    });
  });
}
/** 很長的頭髮：脖子以下慢慢改成跟著身體，低頭、轉頭時才不會整片甩過去 */
const hangingSkin = (rig: Rig, seat: HeadSeat) => {
  const f = hangWeights(rig, seat);
  return (g: Geo): Skin => skinOf(g.position, (_x, y) => f(y));
};
export const hangWeights = (rig: Rig, seat: HeadSeat): ((y: number) => Weights) => {
  const y1 = seat.at[1] - 1;
  const y0 = rig.place.chest.p.y + 4;
  return (y) => {
    const t = Math.min(1, Math.max(0, (y1 - y) / (y1 - y0)));
    const k = t * t * (3 - 2 * t) * 0.85;
    if (k < 0.01) return only(B.head);
    const w = Math.min(1, Math.max(0, (rig.place.chest.p.y - y) / 26)) * 0.6;
    return [
      [B.head, 1 - k],
      [B.chest, k * (1 - w)],
      [B.hips, k * w],
    ];
  };
};

/* ---------- 配件 ---------- */
const gearPaint = (p: GearPart, a: string, b: string, metal: string): Paint =>
  paint({
    color: { a, b, metal, glass: '#dff1ff', dark: '#2f2c36', light: '#fbf8f2', shadow: '#5f8a55' }[
      p.tone
    ],
    stuff: p.stuff ?? (p.tone === 'metal' ? 'metal' : 'cloth'),
    double: p.double ?? true,
    line: p.line ?? 1,
    ...(p.glow ? { glow: p.glow, cast: false, receive: false } : {}),
    ...(p.alpha !== undefined && p.alpha < 1 ? { alpha: p.alpha } : {}),
    ...(p.flat ? { flat: true } : {}),
  });
export function gearParts(a: Avatar, rig: Rig): Part[] {
  const head = headFor(a.head, rig.body.mold);
  const seat = seatOf(rig);
  const g = a.gear;
  const pate = pateOf(head, 1.5 * (a.hair.volume / 100));
  const s = (k: keyof typeof g) => g[k].size / 100;
  const out: Part[] = [];
  const place = (slot: keyof typeof g, list: GearPart[]) => {
    const { a: main, b: second } = g[slot];
    list.forEach((p, i) => {
      const made = p.flat || p.alpha || p.aimed ? p.geo : outside(p.geo);
      const geo = p.bind && p.bind !== 'head' ? made : onHead(made, seat);
      out.push({
        id: `${slot}:${p.id}:${i}`,
        geo,
        skin: rigid(geo, B[p.bind ?? 'head']),
        ...(p.sway ? { sway: p.sway } : {}),
        paint: gearPaint(p, main, second, a.hue.metal),
      });
    });
  };
  place('hat', hatParts(g.hat.kind as never, pate, s('hat')));
  place('pin', pinParts(g.pin.kind as never, pate, s('pin')));
  place('glasses', glassesParts(g.glasses.kind as never, head, eyePlace(a.face, head)));
  place('mask', faceParts(g.mask.kind as never, head, mouthPlace(a.face, head).y));
  place('ears', beastEars(g.ears.kind as never, pate, s('ears')));
  place('horns', hornParts(g.horns.kind as never, pate, s('horns')));
  place('halo', haloParts(g.halo.kind as never, pate, s('halo')));
  place('earring', earringParts(g.earring.kind as never, head));
  const chest = rig.place.chest.p;
  const hips = rig.place.hips.p;
  const coat = a.outfit.outer.kind === 'none' ? 0 : 2.4;
  place(
    'wings',
    wingParts(
      g.wings.kind as never,
      [0, chest.y + 11, -9.5 * (a.body.chest / 100) - coat],
      s('wings'),
    ),
  );
  place(
    'tail',
    tailParts(g.tail.kind as never, [0, hips.y + 3, -10.5 * (a.body.hip / 100)], s('tail')),
  );
  return out;
}

/* ---------- 衣服 ---------- */
/** 內建整套服裝的緊身衣（貼著皮膚、包到胸口）是什麼顏色；沒有穿是空的 */
function bodysuit(a: Avatar, w: Wardrobe): string {
  const p = w.own.find(
    (v) =>
      rawOf(v.file)?.parts.find((r) => r.id === v.part)?.snug &&
      v.skin.bones.some((b, i) => i % 4 === 0 && b === B.chest),
  );
  if (!p) return '';
  return a.own.wear.find((v) => v.file === p.file)?.dye || looksOf(p.file)?.[p.part]?.mean || '';
}
export function wearParts(a: Avatar, w: Wardrobe): Part[] {
  const skin = w.face
    ? isReal(a)
      ? realSkin(a)
      : isVroid(a)
        ? (vroidPaint(a, 'skin', NEUTRAL) as Paint)
        : loadedSkin(a, 'body')
    : paint({ color: a.hue.skin, stuff: 'skin' });
  const out: Part[] = w.skin.map((p) => ({ ...p, paint: skin }));
  const joined = a.outfit.bottom.joined && a.outfit.top.on;
  /* 沒有自己選過顏色時：穿緊身衣的跟著緊身衣；穿裙子的當安全褲，和裙子同一個深色 */
  const auto = a.hue.suit === plainAvatar().hue.suit;
  const tight = auto ? bodysuit(a, w) : '';
  const under = tight
    ? tight
    : auto && isSkirt(a.outfit.bottom.kind)
      ? mixHex(a.cloth[joined ? 'top' : 'bottom'].main, '#23242c', 0.6)
      : a.hue.suit;
  for (const { slot, parts } of w.clothes) {
    const f: Fabric | null =
      slot === 'suit' ? null : a.cloth[(slot === 'bottom' && joined ? 'top' : slot) as ClothSlot];
    for (const p of parts) {
      const color = !f
        ? under
        : p.tone === 'metal'
          ? a.hue.metal
          : p.tone === 'sub'
            ? f.sub
            : p.tone === 'trim'
              ? f.trim
              : p.tone === 'skin'
                ? a.hue.skin
                : p.tone === 'inner'
                  ? a.hue.suit
                  : f.main;
      const map =
        f && p.print && p.tone === 'main' ? patternTexture(f.pattern, f.main, f.ink) : null;
      out.push({
        id: p.id,
        geo: p.geo,
        skin: p.skin,
        ...(p.sway ? { sway: p.sway } : {}),
        ...(p.drape ? { drape: p.drape } : {}),
        paint: paint({
          color: map ? '#ffffff' : color,
          ...(map ? { map, ink: color } : {}),
          stuff:
            p.tone === 'metal' || p.tone === 'plate'
              ? 'metal'
              : slot === 'shoes'
                ? 'leather'
                : 'cloth',
          double: p.double,
          line: p.line,
          ...(p.tone === 'plate'
            ? { gloss: 0.4 }
            : p.tone === 'metal' || slot === 'shoes'
              ? { gloss: 0.18 }
              : {}),
        }),
      });
    }
  }
  for (const p of w.own) {
    const look = looksOf(p.file)?.[p.part];
    if (!look) continue;
    const dye = a.own.wear.find((v) => v.file === p.file)?.dye ?? '';
    out.push({
      id: `own:${p.file}:${p.part}`,
      geo: p.geo,
      skin: p.skin,
      sway: p.sway,
      paint: paint(paintOf(look, dye)),
    });
  }
  return out;
}

/* ---------- 手上拿的 ---------- */
const plain = (g: BufferGeometry): Geo => {
  const n = g.getAttribute('position').count;
  const index = g.getIndex();
  return {
    position: Float32Array.from(g.getAttribute('position').array),
    normal: Float32Array.from(g.getAttribute('normal').array),
    uv: new Float32Array(n * 2),
    index: index ? Uint32Array.from(index.array) : Uint32Array.from({ length: n }, (_, i) => i),
  };
};
export function propParts(rig: Rig, held: Record<Side, Hold>, color: string): Part[] {
  const out: Part[] = [];
  const RAD = Math.PI / 180;
  for (const side of ['L', 'R'] as const) {
    const h = held[side];
    if (h.kind === 'none') continue;
    const s = signOf(side);
    const { p, q } = rig.place[`hand${side}`];
    const spin = (x: number, y: number, z: number, a: number) =>
      q.clone().set(x * Math.sin(a / 2), y * Math.sin(a / 2), z * Math.sin(a / 2), Math.cos(a / 2));
    /* 東西的 y 對到大拇指（+z）、z 對到手指（−y） */
    const turn = spin(1, 0, 0, Math.PI / 2)
      .multiply(spin(0, 0, 1, h.turn[2] * RAD * s))
      .multiply(spin(1, 0, 0, h.turn[0] * RAD))
      .multiply(spin(0, 1, 0, h.turn[1] * RAD * s));
    const size = h.size / 100;
    const grip = gripAt(side).multiplyScalar(rig.body.hand / 100);
    grip.add(p.clone().set(0, h.slide, 0).applyQuaternion(turn));
    heldParts(h.kind, s, h.pull / 100).forEach((v, i) => {
      const g = plain(v.geometry);
      v.geometry.dispose();
      const w = p.clone();
      const move = (x: number, y: number, z: number, at: boolean): V3 => {
        w.set(x, y, z);
        if (at) w.multiplyScalar(size);
        w.applyQuaternion(turn);
        if (at) w.add(grip);
        w.applyQuaternion(q);
        if (at) w.add(p);
        return [w.x, w.y, w.z];
      };
      const normal = new Float32Array(g.normal.length);
      for (let j = 0; j < normal.length; j += 3)
        normal.set(
          move(g.normal[j] as number, g.normal[j + 1] as number, g.normal[j + 2] as number, false),
          j,
        );
      const geo = { ...warp(g, (x, y, z) => move(x, y, z, true)), normal };
      out.push({
        id: `held:${side}:${i}`,
        geo,
        skin: rigid(geo, B[`hand${side}`]),
        paint: paint({
          color:
            v.shade > 0 ? mixHex(color, '#ffffff', 0.55) : v.shade < 0 ? tint(color, 0.6) : color,
          stuff: 'metal',
          double: true,
          gloss: 0.12,
        }),
      });
    });
  }
  return out;
}
export { OUTERS };
