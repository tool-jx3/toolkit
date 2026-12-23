import {
  asArray,
  asBool,
  asHex,
  asInt,
  asOneOf,
  asRecord,
  asText,
  createDocTool,
} from '@/core/storage';
import { EMBLEM_IDS, type EmblemId } from '@/core/vector/emblems';
import { createRandom } from '@/core/vector/kit';

export const uid = (): string => Math.random().toString(36).slice(2, 10);
export const STYLES = [
  'block',
  'bubble',
  'tag',
  'spray',
  'drip',
  'stencil',
  'scratch',
  'poster',
] as const;
export type StyleId = (typeof STYLES)[number];
export const DOODLES = [
  'crown',
  'heart',
  'star',
  'arrow',
  'smile',
  'eye',
  'cross',
  'bolt',
  'spiral',
  'target',
  'tally',
  'ghost',
  'splat',
] as const;
export type DoodleId = (typeof DOODLES)[number];
export const WALLS = ['brick', 'concrete', 'shutter', 'train', 'wood', 'tile', 'plaster'] as const;
export type WallId = (typeof WALLS)[number];
export const LIGHTS = ['day', 'lamp', 'night', 'torch'] as const;
export type LightId = (typeof LIGHTS)[number];
export const FONTS = [
  'auto',
  'Noto Sans TC',
  'Huninn',
  'Iansui',
  'LXGW WenKai TC',
  'Dela Gothic One',
  'Reggae One',
  'Mochiy Pop One',
  'Yusei Magic',
  'Permanent Marker',
  'Creepster',
] as const;
export type FontId = (typeof FONTS)[number];

export interface Mark {
  id: string;
  kind: 'word' | 'doodle' | 'emblem';
  text: string;
  doodle: DoodleId;
  emblem: EmblemId;
  style: StyleId;
  font: FontId;
  /** 主色、第二色、線的顏色 */
  colors: [string, string, string];
  /** 字高（px） */
  size: number;
  /** 中心 % */
  x: number;
  y: number;
  /** 度 */
  tilt: number;
  /** 往下流 % */
  drips: number;
}
export interface WallDoc {
  title: string;
  wall: WallId;
  wallColor: string;
  width: number;
  height: number;
  marks: Mark[];
  /** 背景的舊塗鴉有多滿 */
  noise: number;
  /** 舊塗鴉寫什麼（一行一個；空的用內建的） */
  words: string;
  /** 褪色與剝落 */
  wear: number;
  light: LightId;
  seed: number;
  clue: string;
  clueColor: string;
  /** 玩家看的那一張也把暗號塗成另一個顏色 */
  clueTint: boolean;
}
export const MAX_MARKS = 40;
export const WALL_COLOR: Record<WallId, string> = {
  brick: '#8a4a3a',
  concrete: '#8f8d88',
  shutter: '#7f8a90',
  train: '#a9b0b4',
  wood: '#7b5b3f',
  tile: '#c9cfc8',
  plaster: '#cbbf9f',
};
/** 噴漆的配色：主色、第二色、線 */
export const PAINTS: readonly (readonly [string, string, string])[] = [
  ['#ff3d7f', '#ffd23f', '#17131d'],
  ['#21c7e8', '#3454d1', '#0d1020'],
  ['#9be22d', '#1f9e5a', '#10160f'],
  ['#ffffff', '#c9d3dc', '#15151a'],
  ['#ff8a1f', '#e8272b', '#1b0d0b'],
  ['#b26bff', '#5a2ad1', '#140d22'],
  ['#ffe14d', '#ff9d1f', '#211408'],
  ['#1b1b20', '#4a4a55', '#f2f2f2'],
  ['#ff6fb5', '#7de3ff', '#241233'],
  ['#d7dde2', '#6e7a86', '#0c0d10'],
  ['#d3121e', '#6e0a12', '#160506'],
];
const mark = (p: Partial<Mark> & Pick<Mark, 'kind'>, paint = 0): Mark => ({
  id: uid(),
  text: '',
  doodle: 'crown',
  emblem: 'raven',
  style: 'tag',
  font: 'auto',
  colors: [...PAINTS[paint % PAINTS.length]!],
  size: 90,
  x: 50,
  y: 50,
  tilt: 0,
  drips: 20,
  ...p,
});
export const newWord = (n: number): Mark =>
  mark(
    {
      kind: 'word',
      text: '新的字',
      style: STYLES[n % STYLES.length]!,
      x: 30 + ((n * 17) % 45),
      y: 30 + ((n * 23) % 45),
    },
    n,
  );

export const initialDoc = (): WallDoc => {
  const d: WallDoc = {
    title: '',
    wall: 'brick',
    wallColor: WALL_COLOR.brick,
    width: 1600,
    height: 900,
    marks: [],
    noise: 45,
    words: '',
    wear: 25,
    light: 'day',
    seed: 3,
    clue: '',
    clueColor: '#ff2436',
    clueTint: true,
  };
  applyScene(d, SCENES[0]!);
  return d;
};

const asMark = (raw: unknown, i: number): Mark => {
  const r = asRecord(raw);
  const c = asArray(r.colors);
  const p = PAINTS[i % PAINTS.length]!;
  return {
    id: asText(r.id, '', 40) || uid(),
    kind: asOneOf(r.kind, ['word', 'doodle', 'emblem'] as const, 'word'),
    text: asText(r.text, '', 24).replace(/\n/g, ' '),
    doodle: asOneOf(r.doodle, DOODLES, 'crown'),
    emblem: asOneOf(r.emblem, EMBLEM_IDS, 'raven'),
    style: asOneOf(r.style, STYLES, 'tag'),
    font: asOneOf(r.font, FONTS, 'auto'),
    colors: [asHex(c[0], p[0]), asHex(c[1], p[1]), asHex(c[2], p[2])],
    size: asInt(r.size, 90, 20, 700),
    x: asInt(r.x, 50, 0, 100),
    y: asInt(r.y, 50, 0, 100),
    tilt: asInt(r.tilt, 0, -180, 180),
    drips: asInt(r.drips, 20, 0, 100),
  };
};
export function normalize(raw: unknown): WallDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const seen = new Set<string>();
  return {
    title: asText(d.title, f.title, 40),
    wall: asOneOf(d.wall, WALLS, f.wall),
    wallColor: asHex(d.wallColor, f.wallColor),
    width: asInt(d.width, f.width, 400, 2560),
    height: asInt(d.height, f.height, 300, 2560),
    marks: Array.isArray(d.marks)
      ? d.marks.slice(0, MAX_MARKS).map((m, i) => {
          const v = asMark(m, i);
          if (seen.has(v.id)) v.id = uid();
          seen.add(v.id);
          return v;
        })
      : f.marks,
    noise: asInt(d.noise, f.noise, 0, 100),
    words: asText(d.words, f.words, 600),
    wear: asInt(d.wear, f.wear, 0, 100),
    light: asOneOf(d.light, LIGHTS, f.light),
    seed: asInt(d.seed, f.seed, 1, 999_999),
    clue: asText(d.clue, f.clue, 24),
    clueColor: asHex(d.clueColor, f.clueColor),
    clueTint: asBool(d.clueTint, f.clueTint),
  };
}

export interface Scene {
  id: string;
  name: string;
  patch: Partial<Omit<WallDoc, 'marks'>> & { wall: WallId };
  marks: (Partial<Mark> & Pick<Mark, 'kind'> & { paint?: number })[];
}
export const SCENES: readonly Scene[] = [
  {
    id: 'alley',
    name: '後巷',
    patch: { wall: 'brick', noise: 45 },
    marks: [
      { kind: 'word', text: '夜行', style: 'block', size: 330, x: 50, y: 52, tilt: -4, paint: 0 },
      { kind: 'word', text: 'NOX', style: 'bubble', size: 140, x: 16, y: 26, tilt: -9, paint: 1 },
      { kind: 'word', text: 'RAVEN', style: 'tag', size: 110, x: 82, y: 24, tilt: -8, paint: 3 },
      { kind: 'doodle', doodle: 'crown', size: 100, x: 50, y: 17, tilt: 6, paint: 6 },
      {
        kind: 'word',
        text: '你在看我嗎',
        style: 'spray',
        size: 66,
        x: 83,
        y: 78,
        tilt: -3,
        paint: 7,
      },
    ],
  },
  {
    id: 'turf',
    name: '幫派的地盤',
    patch: { wall: 'shutter', noise: 30, light: 'lamp' },
    marks: [
      { kind: 'word', text: '黑犬組', style: 'stencil', size: 230, x: 50, y: 44, paint: 7 },
      { kind: 'emblem', emblem: 'wolf', size: 230, x: 17, y: 46, paint: 7 },
      {
        kind: 'word',
        text: '越線者死',
        style: 'drip',
        size: 120,
        x: 60,
        y: 78,
        tilt: -2,
        paint: 10,
        drips: 80,
      },
      { kind: 'doodle', doodle: 'cross', size: 190, x: 85, y: 40, tilt: 8, paint: 10 },
    ],
  },
  {
    id: 'hidden',
    name: '藏了暗號的牆',
    patch: { wall: 'concrete', noise: 65, clue: '地下三樓', clueColor: '#ff2436' },
    marks: [
      {
        kind: 'word',
        text: '天地不仁',
        style: 'block',
        size: 190,
        x: 30,
        y: 30,
        tilt: -5,
        paint: 1,
      },
      { kind: 'word', text: '下雨了', style: 'bubble', size: 160, x: 76, y: 32, tilt: 6, paint: 8 },
      {
        kind: 'word',
        text: '再三考慮',
        style: 'spray',
        size: 110,
        x: 26,
        y: 72,
        tilt: -3,
        paint: 3,
      },
      { kind: 'word', text: '空中樓閣', style: 'tag', size: 130, x: 70, y: 72, tilt: -7, paint: 2 },
    ],
  },
  {
    id: 'cult',
    name: '教團的記號',
    patch: { wall: 'plaster', noise: 8, light: 'torch', wear: 55 },
    marks: [
      { kind: 'emblem', emblem: 'eye', size: 380, x: 50, y: 42, paint: 10 },
      {
        kind: 'word',
        text: '祂醒著',
        style: 'drip',
        size: 130,
        x: 50,
        y: 84,
        paint: 10,
        drips: 90,
      },
      { kind: 'doodle', doodle: 'tally', size: 120, x: 14, y: 30, paint: 7 },
      { kind: 'doodle', doodle: 'spiral', size: 190, x: 86, y: 34, paint: 7 },
      {
        kind: 'word',
        text: '不要看',
        style: 'scratch',
        size: 80,
        x: 84,
        y: 70,
        tilt: -10,
        paint: 7,
      },
    ],
  },
  {
    id: 'train',
    name: '電車車廂',
    patch: { wall: 'train', noise: 10, wear: 10 },
    marks: [
      { kind: 'word', text: 'ORBIT', style: 'block', size: 270, x: 46, y: 52, tilt: -3, paint: 8 },
      { kind: 'word', text: 'KAZE', style: 'bubble', size: 125, x: 86, y: 68, tilt: 6, paint: 2 },
      { kind: 'doodle', doodle: 'star', size: 110, x: 9, y: 70, paint: 6 },
      { kind: 'doodle', doodle: 'arrow', size: 150, x: 88, y: 40, tilt: -12, paint: 0 },
    ],
  },
  {
    id: 'magical',
    name: '魔法少女的應援牆',
    patch: { wall: 'tile', noise: 22, wear: 5 },
    marks: [
      {
        kind: 'word',
        text: '最喜歡妳',
        style: 'bubble',
        size: 230,
        x: 50,
        y: 46,
        tilt: -4,
        paint: 8,
      },
      { kind: 'doodle', doodle: 'heart', size: 190, x: 13, y: 34, tilt: -10, paint: 0 },
      { kind: 'doodle', doodle: 'star', size: 140, x: 87, y: 26, tilt: 10, paint: 6 },
      { kind: 'word', text: '加油！', style: 'tag', size: 120, x: 82, y: 76, tilt: -6, paint: 5 },
      { kind: 'doodle', doodle: 'smile', size: 130, x: 16, y: 76, paint: 6 },
    ],
  },
  {
    id: 'wanted',
    name: '貼滿告示的木牆',
    patch: { wall: 'wood', noise: 12, wear: 45, light: 'torch' },
    marks: [
      { kind: 'word', text: '尋人', style: 'poster', size: 170, x: 25, y: 40, tilt: -4, paint: 6 },
      { kind: 'word', text: '懸賞', style: 'poster', size: 210, x: 56, y: 46, tilt: 3, paint: 4 },
      {
        kind: 'word',
        text: '他們都沒回來',
        style: 'scratch',
        size: 90,
        x: 74,
        y: 80,
        tilt: -3,
        paint: 3,
      },
      { kind: 'doodle', doodle: 'cross', size: 230, x: 25, y: 42, tilt: 4, paint: 10 },
    ],
  },
  {
    id: 'empty',
    name: '從空牆開始',
    patch: { wall: 'concrete', noise: 0, wear: 30 },
    marks: [{ kind: 'word', text: '在此', style: 'spray', size: 200, x: 50, y: 50, paint: 7 }],
  },
];
export function applyScene(d: WallDoc, s: Scene) {
  Object.assign(d, {
    noise: 30,
    wear: 25,
    light: 'day',
    clue: '',
    clueColor: '#ff2436',
    clueTint: true,
    ...s.patch,
    wallColor: WALL_COLOR[s.patch.wall],
    marks: s.marks.map(({ paint = 0, ...m }) => mark(m, paint)),
  } satisfies Partial<WallDoc>);
}
/** 換位置：大的先放中間，其他往空的地方塞 */
export function arrange(d: WallDoc, seed: number) {
  const r = createRandom(`arrange-${seed}`);
  const box = (m: Mark, x: number, y: number) => {
    const chars =
      m.kind === 'word'
        ? Array.from(m.text).reduce((a, c) => a + (c.charCodeAt(0) < 256 ? 0.62 : 1), 0)
        : 1;
    const w = m.size * Math.max(1, chars) * 1.1;
    const h = m.size * (m.style === 'poster' ? 1.9 : 1.15);
    return { x: (x / 100) * d.width - w / 2, y: (y / 100) * d.height - h / 2, w, h };
  };
  const placed: ReturnType<typeof box>[] = [];
  for (const m of [...d.marks].sort((a, b) => b.size * b.text.length - a.size * a.text.length)) {
    let best = { x: 50, y: 50, cost: Number.POSITIVE_INFINITY };
    for (let i = 0; i < 90; i++) {
      const [x, y] = placed.length
        ? [r.range(8, 92), r.range(12, 88)]
        : [r.range(40, 60), r.range(44, 58)];
      const b = box(m, x, y);
      let cost = 0;
      for (const p of placed) {
        const w = Math.min(b.x + b.w, p.x + p.w) - Math.max(b.x, p.x);
        const h = Math.min(b.y + b.h, p.y + p.h) - Math.max(b.y, p.y);
        if (w > 0 && h > 0) cost += w * h;
      }
      const out =
        Math.max(0, -b.x) +
        Math.max(0, b.x + b.w - d.width) +
        Math.max(0, -b.y) +
        Math.max(0, b.y + b.h - d.height);
      cost += out * m.size * 2;
      if (cost < best.cost) best = { x, y, cost };
    }
    m.x = Math.round(best.x);
    m.y = Math.round(best.y);
    m.tilt = Math.round(r.range(-12, 8));
    placed.push(box(m, m.x, m.y));
  }
}
/** 暗號的每個字落在哪一個塗鴉的第幾個字；找不到的列在 missing */
export function clueSpots(d: Pick<WallDoc, 'clue' | 'marks'>): {
  spots: Map<string, number[]>;
  missing: string[];
} {
  const spots = new Map<string, number[]>();
  const missing: string[] = [];
  const used = new Set<string>();
  for (const c of Array.from(d.clue.replace(/\s/g, ''))) {
    let found = false;
    for (const m of d.marks) {
      if (m.kind !== 'word') continue;
      const i = Array.from(m.text).findIndex(
        (t, k) => t.toLowerCase() === c.toLowerCase() && !used.has(`${m.id}-${k}`),
      );
      if (i < 0) continue;
      used.add(`${m.id}-${i}`);
      spots.set(m.id, [...(spots.get(m.id) ?? []), i]);
      found = true;
      break;
    }
    if (!found) missing.push(c);
  }
  return { spots, missing };
}
export const tool = createDocTool({ id: 'graffiti-wall', initial: initialDoc, normalize });
