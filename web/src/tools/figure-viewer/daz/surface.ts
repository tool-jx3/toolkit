/**
 * DAZ 的材質 → 畫面要用的幾個數字與貼圖（規格 3.4）。純計算。
 * 舊的 3Delight 欄位（diffuse、specular…）與新的 Iray 欄位（Glossy Roughness…）都認得。
 */
import { type Json, list, num, obj, objs, parseRef, str } from './dson';

/** 一張貼圖；url 是素材庫裡的路徑 */
export interface Picture {
  url: string;
  /** 疊在上面的（刺青、妝）：不透明度、怎麼疊 */
  over: { url: string; alpha: number; blend: 'normal' | 'multiply' | 'add' }[];
}
export type SurfaceKind = 'plain' | 'skin' | 'hair' | 'glass';
export interface Surface {
  name: string;
  kind: SurfaceKind;
  /** 0～1，螢幕上看到的顏色 */
  color: [number, number, number];
  map: Picture | null;
  opacity: number;
  alphaMap: Picture | null;
  roughness: number;
  roughnessMap: Picture | null;
  metal: number;
  metalMap: Picture | null;
  /** 反光多強 0～1 */
  shine: number;
  normalMap: Picture | null;
  normal: number;
  bumpMap: Picture | null;
  /** 公分 */
  bump: number;
  glow: [number, number, number] | null;
  glowMap: Picture | null;
  /** 貼圖重複幾次、往旁邊移多少 */
  tile: [number, number];
  shift: [number, number];
  /** 指定用哪一組貼圖座標 */
  uv: string;
}
interface Channel {
  value: unknown;
  image: string;
  /** 指到 image_library 的 */
  ref: string;
}
export type Channels = Map<string, Channel>;

const NOT_CHANNELS = new Set([
  'id',
  'url',
  'name',
  'label',
  'type',
  'geometry',
  'groups',
  'extra',
  'uv_set',
  'source',
  'parent',
]);
/** 後面的蓋掉前面的：原始定義、場景裡改過的 */
export function channelsOf(...raws: Json[]): Channels {
  const out: Channels = new Map();
  const put = (key: string, holder: Json) => {
    const c = obj(holder.channel);
    const id = (str(c.id) || key).toLowerCase();
    const old = out.get(id);
    const value = c.current_value ?? c.value;
    const has = (k: string) => k in c || k in holder;
    const image = str(c.image_file) || str(holder.image_file);
    const ref = str(c.image) || str(holder.image);
    out.set(id, {
      value: value ?? old?.value,
      image: has('image_file') || has('image') ? image : (old?.image ?? ''),
      ref: has('image') || has('image_file') ? ref : (old?.ref ?? ''),
    });
  };
  for (const raw of raws) {
    for (const [key, v] of Object.entries(raw)) {
      if (!NOT_CHANNELS.has(key) && v && typeof v === 'object' && 'channel' in v)
        put(key, v as Json);
    }
    for (const e of objs(raw.extra)) for (const h of objs(e.channels)) put('', h);
  }
  return out;
}
export type ImageOf = (ref: string) => Picture | null;
/** image_library 的一張：可能疊了好幾層 */
export function pictureOf(raw: Json): Picture | null {
  const maps = objs(raw.map).filter((m) => m.active !== false && str(m.url));
  const base = maps[0];
  if (!base) return null;
  return {
    url: str(base.url),
    over: maps.slice(1, 9).map((m) => {
      const op = str(m.operation);
      return {
        url: str(m.url),
        alpha: Math.max(0, Math.min(1, num(m.transparency, 1))),
        blend: /multiply/.test(op) ? 'multiply' : /add|plus/.test(op) ? 'add' : 'normal',
      };
    }),
  };
}

const HAIR = /hair|scalp|brow|lash|beard|fur|strand|bangs|ponytail|braid/i;
const GLASS = /cornea|eye.?moisture|eye.?reflection|tear|glass|lens/i;
const SKIN =
  /^(?:(?:l|r)?(?:face|lips|ears?|torso|legs?|arms?|hands?|feet|foot|head|body|neck|nostrils?|fingernails|toenails|eyesocket|skin.*)|\d_skin\w*)$/i;

export function surfaceOf(name: string, c: Channels, imageOf: ImageOf, uv = ''): Surface {
  const first = (...keys: string[]) => {
    for (const k of keys) {
      const v = c.get(k);
      if (v) return v;
    }
    return undefined;
  };
  const number = (or: number, ...keys: string[]) => {
    const v = first(...keys)?.value;
    return typeof v === 'boolean' ? Number(v) : num(v, or);
  };
  const color = (or: [number, number, number], ...keys: string[]): [number, number, number] => {
    const v = first(...keys)?.value;
    if (typeof v === 'number') return [v, v, v];
    const l = list(v).map((x) => num(x, 1));
    return l.length >= 3 ? [l[0]!, l[1]!, l[2]!] : or;
  };
  const image = (...keys: string[]): Picture | null => {
    for (const k of keys) {
      const v = c.get(k);
      if (!v) continue;
      if (v.ref) {
        const p = imageOf(v.ref);
        if (p) return p;
      }
      if (v.image) return { url: v.image, over: [] };
    }
    return null;
  };
  const alphaMap = image('cutout opacity', 'transparency', 'opacity strength');
  const opacity = number(1, 'cutout opacity', 'transparency', 'opacity strength');
  const refract = number(0, 'refraction weight');
  const clear =
    (GLASS.test(name) &&
      (refract > 0.3 || opacity < 0.5 || /cornea|moisture|tear|reflection/i.test(name))) ||
    (refract > 0.6 && !alphaMap);
  const map = image('diffuse', 'diffuse color', 'base color');
  const kind: SurfaceKind = clear
    ? 'glass'
    : SKIN.test(name)
      ? 'skin'
      : HAIR.test(name)
        ? 'hair'
        : 'plain';
  const lobe = first('specular lobe 1 roughness', 'dual lobe specular roughness 1');
  const rough = lobe
    ? number(0.5, 'specular lobe 1 roughness', 'dual lobe specular roughness 1')
    : c.has('glossy roughness')
      ? number(0.5, 'glossy roughness')
      : c.has('roughness')
        ? number(0.5, 'roughness')
        : 1 - number(0.4, 'glossiness') * 0.6;
  const glow = color([0, 0, 0], 'emission color');
  const lit = number(1500, 'luminance') > 0 && glow.some((v) => v > 0.01);
  const bump = number(c.has('base bump') ? 0 : 1, 'base bump', 'bump strength', 'bump');
  const span =
    number(0.05, 'positive bump', 'bump_max') - number(-0.05, 'negative bump', 'bump_min');
  const tile = (key: string, old: string) => number(1, key, old) || 1;
  return {
    name,
    kind,
    color: color([1, 1, 1], 'diffuse', 'diffuse color', 'base color'),
    map,
    opacity,
    alphaMap,
    roughness: Math.max(0.04, Math.min(1, rough)),
    roughnessMap: image('glossy roughness', 'specular lobe 1 roughness', 'roughness'),
    metal: Math.max(0, Math.min(1, number(0, 'metallic weight', 'metallicity'))),
    metalMap: image('metallic weight', 'metallicity'),
    shine: Math.max(
      0,
      Math.min(
        1,
        Math.max(
          number(0, 'glossy layered weight', 'glossy weight', 'specular_strength'),
          number(0, 'dual lobe specular weight'),
        ),
      ),
    ),
    normalMap: image('normal map', 'normal'),
    normal: number(1, 'normal map', 'normal'),
    bumpMap: image('base bump', 'bump strength', 'bump'),
    bump: bump * Math.max(0, Math.min(1, span || 0.1)),
    glow: lit ? glow : null,
    glowMap: lit ? image('emission color') : null,
    tile: [tile('horizontal tiles', 'u_scale'), tile('vertical tiles', 'v_scale')],
    shift: [number(0, 'horizontal offset', 'u_offset'), number(0, 'vertical offset', 'v_offset')],
    uv,
  };
}
/** 材質檔可能用逐項的寫法：name://@selection#materials/Torso:?diffuse/image_file */
export function surfaceEdits(rows: readonly Json[]): Map<string, Json> {
  const out = new Map<string, Json>();
  for (const r of rows) {
    const ref = parseRef(str(r.url));
    const group = /^materials\/(.+)$/.exec(ref.id)?.[1];
    if (!group) continue;
    const parts = ref.prop.split('/');
    const last = parts.pop();
    const id = parts.at(-1);
    if (!id || !last) continue;
    const value = list(list(r.keys)[0])[1];
    const m = out.get(group) ?? { extra: [{ channels: [] }] };
    const channels = objs(m.extra)[0]!.channels as Json[];
    let h = channels.find((x) => obj(x.channel).id === id);
    if (!h) {
      h = { channel: { id } };
      channels.push(h);
    }
    const c = obj(h.channel);
    if (last === 'image_file' || last === 'image') c[last] = value ?? '';
    else if (last === 'value') c.value = value;
    out.set(group, m);
  }
  return out;
}

/** 哪些欄位決定哪些數字：材質檔只寫了一部分時，其餘的照原來的 */
const FROM: readonly [readonly (keyof Surface)[], readonly string[]][] = [
  [
    ['color', 'map'],
    ['diffuse', 'diffuse color', 'base color'],
  ],
  [
    ['opacity', 'alphaMap'],
    ['cutout opacity', 'transparency', 'opacity strength'],
  ],
  [
    ['roughness', 'roughnessMap'],
    [
      'glossy roughness',
      'specular lobe 1 roughness',
      'dual lobe specular roughness 1',
      'roughness',
      'glossiness',
    ],
  ],
  [
    ['metal', 'metalMap'],
    ['metallic weight', 'metallicity'],
  ],
  [['shine'], ['glossy layered weight', 'glossy weight', 'dual lobe specular weight']],
  [
    ['normal', 'normalMap'],
    ['normal map', 'normal'],
  ],
  [
    ['bump', 'bumpMap'],
    ['base bump', 'bump strength', 'bump'],
  ],
  [['glow', 'glowMap'], ['emission color']],
  [['tile'], ['horizontal tiles', 'vertical tiles', 'u_scale', 'v_scale']],
  [['shift'], ['horizontal offset', 'vertical offset', 'u_offset', 'v_offset']],
];
export type SurfaceChange = Partial<Surface> & { name: string };
export function changeOf(name: string, c: Channels, imageOf: ImageOf): SurfaceChange {
  const full = surfaceOf(name, c, imageOf);
  const out: SurfaceChange = { name };
  for (const [fields, keys] of FROM)
    if (keys.some((k) => c.has(k))) for (const f of fields) Object.assign(out, { [f]: full[f] });
  return out;
}
