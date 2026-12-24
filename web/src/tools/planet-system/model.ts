/** 恆星系探索的資料：規格 docs/refactor/specs/planet-system.md */
import { type AssetImageRef, createAssetStore } from '@/core/assets';
import type { FontValue } from '@/core/fonts';
import {
  asArray,
  asBool,
  asHex,
  asInt,
  asNumber,
  asOneOf,
  asRecord,
  asText,
  createDocTool,
} from '@/core/storage';
import { asImageRef } from '@/ui/DocImage';
import { AU_RE, MM_RE, monthOf, SUN_RE, starLight, starMass, worldMass, yearOf } from './physics';
import { SAMPLES } from './samples';
import type { Backdrop, RingLook, Scale, SkyBody, SkySystem, StarKind, WorldLook } from './sky';
import {
  densityOf,
  RING,
  STAR_KINDS,
  STAR_START,
  WORLD_LOOK,
  WORLDS,
  type WorldKind,
} from './worlds';

export const TOOL_ID = 'planet-system';

export interface StarDoc {
  id: string;
  name: string;
  kind: StarKind;
  /** 太陽的倍數 */
  size: number;
  mass: number;
  temp: number;
  /** 空的是照溫度 */
  tint: string;
  activity: number;
  /** 自轉一圈幾天 */
  spin: number;
  tilt: number;
  note: string;
}
export interface SpotDoc {
  id: string;
  name: string;
  lat: number;
  lon: number;
  color: string;
}
export const BODY_TYPES = ['world', 'belt', 'comet'] as const;
export type BodyType = (typeof BODY_TYPES)[number];
export interface BodyDoc {
  id: string;
  name: string;
  type: BodyType;
  /** 衛星：繞著哪一顆行星；空的是繞著恆星 */
  host: string;
  kind: WorldKind;
  /** 地球的倍數 */
  size: number;
  /** 天文單位；衛星用 far（一千公里） */
  au: number;
  far: number;
  e: number;
  inc: number;
  phase: number;
  /** 自己指定一圈幾天；0 是照距離算 */
  year: number;
  tilt: number;
  /** 自轉一圈幾小時 */
  hours: number;
  locked: boolean;
  /** 反著轉 */
  back: boolean;
  look: WorldLook;
  ring: RingLook | null;
  map: AssetImageRef | null;
  spots: SpotDoc[];
  note: string;
  /** 只有自己看得到，玩家的網頁裡沒有 */
  secret: boolean;
  width: number;
  amount: number;
  tail: number;
  color: string;
}
export const ASPECTS = ['16:9', '4:3', '1:1', '3:4', '9:16'] as const;
export type Aspect = (typeof ASPECTS)[number];
export const aspectOf = (a: Aspect): number => {
  const [w, h] = a.split(':').map(Number);
  return w / h;
};
export const MOVES = ['time', 'around', 'spin', 'visit', 'tour'] as const;
export type Move = (typeof MOVES)[number];
export interface SystemDoc {
  title: string;
  intro: string;
  stars: StarDoc[];
  /** 恆星之間的距離（天文單位） */
  gap: number;
  bodies: BodyDoc[];
  backdrop: Backdrop;
  scale: Scale;
  orbits: boolean;
  names: boolean;
  fill: number;
  font: FontValue;
  nameSize: number;
  aspect: Aspect;
  move: Move;
  seconds: number;
  /** 動畫「時間往前」走幾天 */
  days: number;
  play: { facts: boolean; ground: boolean; accent: string };
}

export const MAX_STARS = 3;
export const MAX_BODIES = 40;
export const MAX_SPOTS = 20;
const FONT: FontValue = { source: 'google', family: 'Noto Sans TC', weight: 500 };

export const newId = (prefix: string): string =>
  `${prefix}${Date.now().toString(36)}${Math.floor(Math.random() * 46656).toString(36)}`;
export const newSeed = (): number => 1 + Math.floor(Math.random() * 9999);

export const starOf = (kind: StarKind, over: Partial<StarDoc> = {}): StarDoc => {
  const s = STAR_START[kind];
  const size = over.size ?? s.size;
  return {
    id: 'sun',
    name: '',
    kind,
    size,
    mass: Number(starMass(kind, size).toPrecision(3)),
    temp: s.temp,
    tint: '',
    activity: s.activity,
    spin: 25,
    tilt: 7,
    note: '',
    ...over,
  };
};
export const bodyOf = (kind: WorldKind, over: Partial<BodyDoc> = {}): BodyDoc => ({
  id: 'b',
  name: '',
  type: 'world',
  host: '',
  kind,
  size: 1,
  au: 1,
  far: 384,
  e: 0.02,
  inc: 0,
  phase: 0,
  year: 0,
  tilt: 15,
  hours: 24,
  locked: false,
  back: false,
  ring: null,
  map: null,
  spots: [],
  note: '',
  secret: false,
  width: 25,
  amount: 50,
  tail: 80,
  color: '#7fa0d8',
  ...over,
  look: { ...WORLD_LOOK[kind], colors: [...WORLD_LOOK[kind].colors], ...over.look },
});

export const initialDoc = (): SystemDoc => normalizeDoc(SAMPLES[0].data);

const lookOf = (raw: unknown, base: WorldLook): WorldLook => {
  const r = asRecord(raw);
  const n = (k: keyof WorldLook) => asNumber(r[k], base[k] as number, 0, 100);
  const colors = asArray(r.colors);
  return {
    family: asOneOf(
      r.family,
      ['land', 'gas', 'crack', 'lava', 'city', 'gem', 'vein', 'eye'] as const,
      base.family,
    ),
    seed: asInt(r.seed, base.seed, 1, 99999),
    colors: base.colors.map((c, i) => asHex(colors[i], c)),
    sea: n('sea'),
    ice: n('ice'),
    wet: n('wet'),
    relief: n('relief'),
    land: n('land'),
    craters: n('craters'),
    clouds: n('clouds'),
    cloudColor: asHex(r.cloudColor, base.cloudColor),
    air: n('air'),
    airColor: asHex(r.airColor, base.airColor),
    lights: n('lights'),
    lightColor: asHex(r.lightColor, base.lightColor),
    glow: n('glow'),
    glowColor: asHex(r.glowColor, base.glowColor),
    bands: n('bands'),
    storms: n('storms'),
    mapSea: asBool(r.mapSea, base.mapSea),
  };
};
const ringOf = (raw: unknown): RingLook | null => {
  if (!raw || typeof raw !== 'object') return null;
  const r = asRecord(raw);
  const inner = asNumber(r.inner, RING.inner, 1.1, 5);
  return {
    inner,
    outer: Math.max(inner + 0.1, asNumber(r.outer, RING.outer, 1.2, 8)),
    density: asNumber(r.density, RING.density, 5, 100),
    color: asHex(r.color, RING.color),
    color2: asHex(r.color2, RING.color2),
    seed: asInt(r.seed, RING.seed, 1, 99999),
  };
};
/** 編號重複、缺少，或和別的東西撞名時補新的 */
const unique = (seen: Set<string>, id: string, prefix: string): string => {
  let v = id === 'all' ? '' : id;
  for (let n = 1; !v || seen.has(v); n++) v = `${prefix}${n}`;
  seen.add(v);
  return v;
};

export function normalizeDoc(raw: unknown): SystemDoc {
  const r = asRecord(raw);
  const seen = new Set<string>();
  const stars = asArray(r.stars)
    .slice(0, MAX_STARS)
    .map((v): StarDoc => {
      const s = asRecord(v);
      const kind = asOneOf(s.kind, STAR_KINDS, 'star');
      const base = starOf(kind, { size: asNumber(s.size, STAR_START[kind].size, 0.00001, 1000) });
      return {
        id: unique(seen, asText(s.id, '', 40), 's'),
        name: asText(s.name, '', 20),
        kind: base.kind,
        size: base.size,
        mass: asNumber(s.mass, base.mass, 0.05, 1000),
        temp: asNumber(s.temp, base.temp, 1500, 40000),
        tint: typeof s.tint === 'string' && s.tint ? asHex(s.tint, '') : '',
        activity: asNumber(s.activity, base.activity, 0, 100),
        spin: asNumber(s.spin, base.spin, 0.5, 100),
        tilt: asNumber(s.tilt, base.tilt, 0, 180),
        note: asText(s.note, '', 600),
      };
    });
  if (!stars.length) stars.push(starOf('star', { name: '太陽', id: unique(seen, 'sun', 's') }));
  const bodies = asArray(r.bodies)
    .slice(0, MAX_BODIES)
    .map((v): BodyDoc => {
      const b = asRecord(v);
      const base = bodyOf(asOneOf(b.kind, WORLDS, 'earth'));
      const n = (k: keyof BodyDoc, min: number, max: number) =>
        asNumber(b[k], base[k] as number, min, max);
      const spotIds = new Set<string>();
      return {
        id: unique(seen, asText(b.id, '', 40), 'b'),
        name: asText(b.name, '', 20),
        type: asOneOf(b.type, BODY_TYPES, 'world'),
        host: asText(b.host, '', 40),
        kind: base.kind,
        size: n('size', 0.001, 30),
        au: n('au', 0.005, 1000),
        far: n('far', 5, 100000),
        e: n('e', 0, 0.98),
        inc: n('inc', 0, 180),
        phase: n('phase', 0, 360),
        year: n('year', 0, 1e7),
        tilt: n('tilt', 0, 180),
        hours: n('hours', 0.5, 100000),
        locked: asBool(b.locked, false),
        back: asBool(b.back, false),
        look: lookOf(b.look, base.look),
        ring: ringOf(b.ring),
        map: asImageRef(b.map),
        spots: asArray(b.spots)
          .slice(0, MAX_SPOTS)
          .map((q): SpotDoc => {
            const s = asRecord(q);
            return {
              id: unique(spotIds, asText(s.id, '', 40), 'p'),
              name: asText(s.name, '', 20),
              lat: asNumber(s.lat, 0, -90, 90),
              lon: asNumber(s.lon, 0, -180, 180),
              color: asHex(s.color, '#ffd27a'),
            };
          }),
        note: asText(b.note, '', 600),
        secret: asBool(b.secret, false),
        width: n('width', 4, 80),
        amount: n('amount', 5, 100),
        tail: n('tail', 0, 100),
        color: asHex(b.color, base.color),
      };
    });
  /* 只有行星可以有衛星 */
  const planets = new Set(bodies.filter((b) => b.type === 'world' && !b.host).map((b) => b.id));
  for (const b of bodies) if (b.type !== 'world' || !planets.has(b.host)) b.host = '';
  const back = asRecord(r.backdrop);
  const play = asRecord(r.play);
  const font = asRecord(r.font);
  return {
    title: asText(r.title, '我的恆星系', 40),
    intro: asText(r.intro, '', 400),
    stars,
    gap: asNumber(r.gap, 0.15, 0.01, 20),
    bodies,
    backdrop: {
      seed: asInt(back.seed, 4, 1, 99999),
      stars: asNumber(back.stars, 60, 0, 100),
      galaxy: asNumber(back.galaxy, 60, 0, 100),
      nebula: asNumber(back.nebula, 30, 0, 100),
      colorA: asHex(back.colorA, '#7a2f6a'),
      colorB: asHex(back.colorB, '#1f4f8a'),
    },
    scale: asOneOf(r.scale, ['show', 'real'] as const, 'show'),
    orbits: asBool(r.orbits, true),
    names: asBool(r.names, true),
    fill: asNumber(r.fill, 10, 0, 100),
    font:
      typeof font.family === 'string' && typeof font.source === 'string'
        ? ({ ...FONT, ...font } as FontValue)
        : FONT,
    nameSize: asNumber(r.nameSize, 100, 50, 250),
    aspect: asOneOf(r.aspect, ASPECTS, '16:9'),
    move: asOneOf(r.move, MOVES, 'around'),
    seconds: asNumber(r.seconds, 8, 2, 60),
    days: asNumber(r.days, 60, 1, 100000),
    play: {
      facts: asBool(play.facts, true),
      ground: asBool(play.ground, true),
      accent: asHex(play.accent, '#2f5fb8'),
    },
  };
}

export const tool = createDocTool<SystemDoc>({
  id: TOOL_ID,
  initial: initialDoc,
  normalize: normalizeDoc,
});
export const assets = createAssetStore(TOOL_ID);
export const mapIds = (d: SystemDoc): string[] =>
  d.bodies.flatMap((b) => (b.map ? [b.map.id] : []));

/* ---------- 換成引擎要的 ---------- */

export const lightOf = (d: Pick<SystemDoc, 'stars'>): number =>
  d.stars.reduce((n, s) => n + starLight(s.kind, s.size, s.temp), 0);
export const massOf = (d: Pick<SystemDoc, 'stars'>): number =>
  d.stars.reduce((n, s) => n + s.mass, 0);
/** 一圈幾天 */
export function periodOf(d: Pick<SystemDoc, 'stars' | 'bodies'>, b: BodyDoc): number {
  if (b.year > 0) return b.year;
  const host = b.host ? d.bodies.find((x) => x.id === b.host) : undefined;
  return host
    ? monthOf(b.far, worldMass(densityOf(host.kind), host.size))
    : yearOf(b.au, massOf(d));
}
const LINE = { star: '#ffcf8a', world: '#7f9fe0', comet: '#7fd0d8', belt: '#b8a48c' };
/** forPlayers：拿掉「只有自己看得到」的 */
export function systemOf(
  d: Pick<SystemDoc, 'stars' | 'gap' | 'bodies' | 'backdrop'>,
  forPlayers = false,
): SkySystem {
  const many = d.stars.length;
  const heavy = d.stars.slice(0, 2).reduce((n, s) => n + s.mass, 0);
  const flat = { e: 0, inc: 0, node: 0, peri: 0 };
  const stars = d.stars.map((s, i): SkyBody => {
    /* 前兩顆互相繞；第三顆在外面繞它們 */
    const a =
      many === 1
        ? 0
        : i === 2
          ? d.gap * 3.2
          : d.gap * (1 - s.mass / Math.max(1e-6, heavy)) || d.gap / 2;
    return {
      ...flat,
      id: s.id,
      name: s.name,
      type: 'star',
      parent: '',
      re: s.size * SUN_RE,
      a: a * AU_RE,
      phase: i === 1 ? 180 : i === 2 ? 90 : 0,
      inc: i === 2 ? 12 : 0,
      period: many === 1 ? 0 : yearOf(i === 2 ? d.gap * 3.2 : d.gap, i === 2 ? massOf(d) : heavy),
      tilt: s.tilt,
      spin: s.spin,
      color: LINE.star,
      star: {
        kind: s.kind,
        temp: s.temp,
        tint: s.tint,
        activity: s.activity,
        power: starLight(s.kind, s.size, s.temp),
      },
    };
  });
  const hidden = new Set(forPlayers ? d.bodies.filter((b) => b.secret).map((b) => b.id) : []);
  const single = many === 1 ? d.stars[0].id : '';
  const bodies = ordered(d.bodies)
    .filter((b) => !hidden.has(b.id) && !hidden.has(b.host))
    .map((b, i): SkyBody => {
      const period = periodOf(d, b);
      const spin = b.locked ? 0 : (b.hours / 24) * (b.back ? -1 : 1);
      return {
        id: b.id,
        name: b.name,
        type: b.type,
        parent: b.host || single,
        re: b.type === 'belt' ? 0.001 : b.size,
        a: b.host ? b.far * MM_RE : b.au * AU_RE,
        e: b.e,
        inc: b.inc,
        node: (i * 73) % 360,
        peri: (i * 41) % 360,
        phase: b.phase,
        period,
        tilt: b.tilt,
        spin,
        color: b.type === 'belt' ? b.look.colors[1] : b.color,
        ...(b.type === 'belt'
          ? { belt: { width: b.width, amount: b.amount, seed: b.look.seed } }
          : {
              look: b.look,
              ring: b.ring,
              spots: b.spots.map(({ name, lat, lon, color }) => ({ name, lat, lon, color })),
            }),
        ...(b.type === 'comet' ? { tail: b.tail } : null),
      };
    });
  return { bodies: [...stars, ...bodies], backdrop: d.backdrop };
}

/** 清單的順序：由裡到外，衛星跟在行星後面 */
export function ordered(bodies: readonly BodyDoc[]): BodyDoc[] {
  const tops = bodies.filter((b) => !b.host).sort((a, b) => a.au - b.au);
  return tops.flatMap((p) => [
    p,
    ...bodies.filter((m) => m.host === p.id).sort((a, b) => a.far - b.far),
  ]);
}
