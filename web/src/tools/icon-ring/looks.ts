/** 內建外框的樣子：配色、圖案、排法與範本 */

import type { Shape } from '@/core/vector';
import { createRandom } from '@/core/vector/kit';
import { type Colors, deep, MOTIFS, type MotifId, motif, motifName } from '@/core/vector/motifs';
import { propName } from '@/core/vector/papercutCatalog';
import { type PropId, propShapes } from '@/core/vector/papercuts';
import { BAND_IDS, type BandId } from './bands';

/* ---------- 圖案：可愛相框的小圖案，加上剪紙裡看得出輪廓的 ---------- */
const CUTS = [
  'skull',
  'raven',
  'moth',
  'spider',
  'eye',
  'mask',
  'mask2',
  'brokenHeart',
  'scissors',
  'feather',
  'pen',
  'pocketWatch',
  'gearA',
  'hourglass',
  'sword',
  'chalice',
  'scales',
  'flame',
  'lightning',
  'moonFace',
  'sunFace',
  'planet',
  'comet',
  'card',
  'tulip',
  'mushroom',
  'fish',
  'shell',
  'jellyfish',
  'anchor',
  'crane',
  'balloon',
  'lolly',
  'teacup',
  'syringe',
] as const satisfies readonly PropId[];
export type OrnamentId = 'none' | MotifId | `cut-${(typeof CUTS)[number]}`;
const cutOf = (id: OrnamentId): PropId | null =>
  id.startsWith('cut-') ? (id.slice(4) as PropId) : null;
/** 不含「沒有」 */
export const ORNAMENTS: readonly OrnamentId[] = [
  ...MOTIFS,
  ...CUTS.map((id): OrnamentId => `cut-${id}`),
];
export const ornamentName = (id: OrnamentId): string => {
  if (id === 'none') return '沒有';
  const cut = cutOf(id);
  if (cut === 'moonFace') return '睡著的月亮';
  return cut ? propName(cut) : motifName(id as MotifId);
};
export function ornament(
  id: OrnamentId,
  c: Colors,
  x: number,
  y: number,
  size: number,
  rotate = 0,
  mirror = false,
): Shape | null {
  if (id === 'none') return null;
  const cut = cutOf(id);
  if (!cut) return motif(id as MotifId, c, x, y, size, rotate, mirror);
  const ink = {
    a: c.main,
    b: c.accent,
    c: c.accent,
    p: c.sub,
    k: deep(c.main, 0.6),
  };
  return { type: 'group', x, y, scale: size / 100, rotate, mirror, items: propShapes(cut, ink) };
}

/* ---------- 選項 ---------- */
export const GROUNDS = { none: '沒有', solid: '蓋滿', fade: '往裡面淡掉' } as const;
export type GroundId = keyof typeof GROUNDS;
export const SPREADS = {
  none: '沒有',
  wreath: '滿滿一圈',
  spaced: '隔開 12 個',
  compass: '上下左右',
  bottom: '下面一叢',
  top: '上面一叢',
  sides: '左右各一叢',
  diagonal: '斜對角兩叢',
  crescent: '彎月形',
} as const;
export type SpreadId = keyof typeof SPREADS;
export const LABELS = { none: '沒有', top: '上面', bottom: '下面' } as const;
export type LabelId = keyof typeof LABELS;
export const FONTS = {
  sans: ['黑體', 'Noto Sans TC', 700],
  serif: ['明體', 'Noto Serif TC', 700],
  round: ['圓體', 'Huninn', 400],
  hand: ['手寫楷體', 'LXGW WenKai TC', 400],
} as const;
export type FontId = keyof typeof FONTS;
export const keysOf = <K extends string>(o: Record<K, unknown>): K[] => Object.keys(o) as K[];

export interface RingLook extends Colors {
  /** 底色 */
  groundColor: string;
  ground: GroundId;
  band: BandId;
  /** 環的寬度（圖的邊長是 1000） */
  width: number;
  /** 離圖邊多遠 */
  inset: number;
  spread: SpreadId;
  one: OrnamentId;
  two: OrnamentId;
  ornSize: number;
  leaves: boolean;
  /** 一叢、彎月的位置轉幾度 */
  turn: number;
  /** 往裡面飄的東西 */
  drift: OrnamentId;
  driftCount: number;
  /** 小亮點 0～100 */
  glitter: number;
}

type Palette = Colors & { groundColor: string };
const pal = (main: string, sub: string, accent: string, leaf: string, groundColor: string) => ({
  main,
  sub,
  accent,
  leaf,
  groundColor,
});
export const PALETTES: readonly (readonly [name: string, colors: Palette])[] = [
  ['夜薔薇', pal('#4a4550', '#cfc8d2', '#8d2f45', '#2f2c35', '#131118')],
  ['血月', pal('#a3203a', '#f0dcd6', '#e0a24a', '#3d2a30', '#1d0c12')],
  ['古董金', pal('#c39a4a', '#fbf1d6', '#8c2f39', '#8a915c', '#2c2118')],
  ['白銀', pal('#aeb6c4', '#f7f9fc', '#6f86b5', '#8fa39a', '#29303c')],
  ['星夜', pal('#7f97e0', '#eef1ff', '#f7d97a', '#8fc3c9', '#151b3d')],
  ['深海', pal('#2f7f9e', '#e2f6f7', '#f08a6c', '#4aa58c', '#0c2a3a')],
  ['森林', pal('#6f9160', '#f6f2dc', '#d98a4a', '#4f7a4c', '#1f2d20')],
  ['櫻花', pal('#f0a6bf', '#fff1f5', '#e8b84f', '#a9cb95', '#f9d9e3')],
  ['草莓牛奶', pal('#ee8fae', '#fff6f8', '#dd5f8b', '#a4cb9f', '#ffe1ea')],
  ['薰衣草', pal('#a78fdb', '#f6f1ff', '#7c64c4', '#9cc3ab', '#e6dcfa')],
  ['汽水', pal('#6fb3ea', '#f2faff', '#f79ab6', '#93d2be', '#d6edfc')],
  ['薄荷巧克力', pal('#72c2ab', '#f1fbf6', '#6b4636', '#5aa083', '#4a3128')],
  ['蜂蜜', pal('#eab84a', '#fffaea', '#d9773f', '#9fbe72', '#7a4a1f')],
  ['霓虹', pal('#ff4fa3', '#e9f7ff', '#37e6ff', '#9b7bff', '#120a26')],
  ['黃銅機械', pal('#a9793f', '#f1dfb8', '#4f8a8a', '#7b6a42', '#2a2019')],
  ['黑白', pal('#26262b', '#ffffff', '#8b8b95', '#55555e', '#ffffff')],
  ['翡翠', pal('#2f8f6b', '#eafaf0', '#e4c25a', '#5cae7f', '#0e2f27')],
  ['聖誕', pal('#c93a45', '#ffffff', '#e5bb4d', '#3c8a5a', '#1f4a35')],
];
const COLOR_KEYS = ['main', 'sub', 'accent', 'leaf', 'groundColor'] as const;
export const paletteOf = (d: Palette): string =>
  PALETTES.find(([, p]) => COLOR_KEYS.every((k) => p[k] === d[k]))?.[0] ?? 'custom';
export function applyPalette(d: Palette, name: string): void {
  const p = PALETTES.find(([n]) => n === name);
  if (p) Object.assign(d, p[1]);
}

const base: Omit<RingLook, keyof Palette> = {
  ground: 'none',
  band: 'line',
  width: 60,
  inset: 24,
  spread: 'none',
  one: 'rose',
  two: 'none',
  ornSize: 130,
  leaves: false,
  turn: 0,
  drift: 'none',
  driftCount: 8,
  glitter: 0,
};
const RAW: readonly (readonly [
  id: string,
  name: string,
  palette: string,
  look: Partial<RingLook>,
])[] = [
  [
    'night-rose',
    '夜薔薇',
    '夜薔薇',
    {
      ground: 'solid',
      band: 'gothic',
      width: 96,
      inset: 16,
      spread: 'diagonal',
      one: 'rose',
      two: 'cut-skull',
      ornSize: 176,
      leaves: true,
      drift: 'butterfly',
      driftCount: 9,
    },
  ],
  [
    'blood-moon',
    '血月荊棘',
    '血月',
    {
      band: 'thorn',
      width: 84,
      inset: 26,
      spread: 'bottom',
      one: 'rose',
      two: 'cut-moth',
      ornSize: 164,
      leaves: true,
      glitter: 20,
    },
  ],
  [
    'laurel',
    '古董金花環',
    '古董金',
    {
      band: 'vine',
      width: 78,
      inset: 34,
      spread: 'bottom',
      one: 'daisy',
      two: 'pearl',
      ornSize: 140,
      leaves: true,
    },
  ],
  [
    'cathedral',
    '教堂花窗',
    '古董金',
    {
      ground: 'solid',
      band: 'gothic',
      width: 104,
      inset: 8,
      spread: 'compass',
      one: 'gem',
      two: 'pearl',
      ornSize: 120,
    },
  ],
  [
    'silver',
    '白銀雙線',
    '白銀',
    {
      band: 'double',
      width: 62,
      inset: 22,
      spread: 'top',
      one: 'gem',
      two: 'sparkle',
      ornSize: 118,
    },
  ],
  [
    'starry',
    '星夜',
    '星夜',
    {
      ground: 'fade',
      band: 'triple',
      width: 58,
      inset: 26,
      spread: 'crescent',
      one: 'moon',
      two: 'sparkle',
      ornSize: 170,
      turn: -45,
      glitter: 80,
    },
  ],
  [
    'orbit',
    '繞行',
    '星夜',
    { ground: 'solid', band: 'magic', width: 104, inset: 10, spread: 'none' },
  ],
  [
    'tarot',
    '占星',
    '古董金',
    {
      ground: 'solid',
      band: 'rays',
      width: 116,
      inset: 6,
      spread: 'compass',
      one: 'cut-sunFace',
      two: 'cut-moonFace',
      ornSize: 132,
    },
  ],
  [
    'deep-sea',
    '深海',
    '深海',
    {
      band: 'sea',
      width: 118,
      inset: 0,
      spread: 'bottom',
      one: 'cut-shell',
      two: 'pearl',
      ornSize: 140,
      drift: 'cut-fish',
      driftCount: 6,
      turn: 0,
    },
  ],
  [
    'forest',
    '森林',
    '森林',
    {
      band: 'vine',
      width: 92,
      inset: 26,
      spread: 'crescent',
      one: 'cut-mushroom',
      two: 'clover',
      ornSize: 150,
      leaves: true,
      turn: 0,
    },
  ],
  [
    'sakura',
    '櫻花',
    '櫻花',
    {
      band: 'line',
      width: 50,
      inset: 34,
      spread: 'crescent',
      one: 'sakura',
      two: 'none',
      ornSize: 150,
      turn: 45,
      drift: 'sakura',
      driftCount: 10,
    },
  ],
  [
    'strawberry',
    '草莓蕾絲',
    '草莓牛奶',
    {
      band: 'lace',
      width: 106,
      inset: 0,
      spread: 'compass',
      one: 'strawberry',
      two: 'bow',
      ornSize: 122,
    },
  ],
  [
    'bow',
    '大蝴蝶結',
    '草莓牛奶',
    { band: 'pearls', width: 52, inset: 26, spread: 'top', one: 'bow', two: 'heart', ornSize: 210 },
  ],
  [
    'lavender',
    '羽翼',
    '薰衣草',
    {
      band: 'double',
      width: 56,
      inset: 26,
      spread: 'sides',
      one: 'wing',
      two: 'sparkle',
      ornSize: 170,
      glitter: 30,
    },
  ],
  [
    'soda',
    '汽水貓',
    '汽水',
    { band: 'ribbon', width: 72, inset: 14, spread: 'top', one: 'cat', two: 'paw', ornSize: 170 },
  ],
  [
    'mint',
    '薄荷巧克力',
    '薄荷巧克力',
    {
      band: 'solid',
      width: 78,
      inset: 12,
      spread: 'spaced',
      one: 'star',
      two: 'pearl',
      ornSize: 88,
    },
  ],
  ['neon', '霓虹', '霓虹', { band: 'neon', width: 74, inset: 34, spread: 'none' }],
  ['hud', '科技', '霓虹', { band: 'tech', width: 98, inset: 14, spread: 'none' }],
  [
    'steampunk',
    '蒸汽機械',
    '黃銅機械',
    {
      band: 'gear',
      width: 88,
      inset: 6,
      spread: 'diagonal',
      one: 'cut-gearA',
      two: 'cut-pocketWatch',
      ornSize: 190,
    },
  ],
  ['clock', '停擺的鐘', '黃銅機械', { band: 'clock', width: 106, inset: 8, spread: 'none' }],
  [
    'pirate',
    '海盜繩索',
    '黃銅機械',
    {
      band: 'rope',
      width: 62,
      inset: 26,
      spread: 'bottom',
      one: 'cut-anchor',
      two: 'cut-shell',
      ornSize: 176,
    },
  ],
  [
    'chain',
    '鎖鏈',
    '黑白',
    {
      band: 'chain',
      width: 64,
      inset: 26,
      spread: 'bottom',
      one: 'cut-skull',
      two: 'key',
      ornSize: 170,
    },
  ],
  ['ink', '墨筆', '黑白', { band: 'ink', width: 92, inset: 8, spread: 'none' }],
  ['fire', '火焰', '血月', { band: 'flame', width: 122, inset: 0, spread: 'none' }],
  [
    'theater',
    '假面劇場',
    '血月',
    {
      ground: 'solid',
      band: 'ribbon',
      width: 66,
      inset: 22,
      spread: 'compass',
      one: 'cut-mask',
      two: 'cut-card',
      ornSize: 138,
    },
  ],
  [
    'jade',
    '翡翠紙鶴',
    '翡翠',
    {
      band: 'triple',
      width: 60,
      inset: 24,
      spread: 'diagonal',
      one: 'cut-crane',
      two: 'sakura',
      ornSize: 150,
      glitter: 20,
    },
  ],
  [
    'holiday',
    '聖誕花圈',
    '聖誕',
    {
      band: 'vine',
      width: 70,
      inset: 40,
      spread: 'wreath',
      one: 'snow',
      two: 'pearl',
      ornSize: 104,
      leaves: true,
    },
  ],
  [
    'black-lace',
    '黑蕾絲',
    '夜薔薇',
    {
      main: '#9a8fa3',
      sub: '#2a2530',
      band: 'lace',
      width: 118,
      inset: 0,
      spread: 'bottom',
      one: 'butterfly',
      two: 'gem',
      ornSize: 160,
    },
  ],
];
export const PRESETS: readonly { id: string; name: string; look: RingLook }[] = RAW.map(
  ([id, name, palette, look]) => ({
    id,
    name,
    look: { ...PALETTES.find(([n]) => n === palette)![1], ...base, ...look },
  }),
);
export const presetOf = (d: RingLook): string =>
  PRESETS.find((p) => keysOf(p.look).every((k) => p.look[k] === d[k]))?.id ?? '';
export const applyPreset = (d: RingLook, id: string): void => {
  const p = PRESETS.find((v) => v.id === id);
  if (p) Object.assign(d, p.look);
};

/** 隨機配一個：圖案最多三種 */
export function shuffled(seed: number): RingLook {
  const r = createRandom(`icon-ring-${seed}`);
  const spread = r.pick(keysOf(SPREADS));
  const ground = r.pick(['none', 'none', 'solid', 'fade'] as const);
  const many = spread === 'wreath' || spread === 'spaced' || spread === 'compass';
  return {
    ...r.pick(PALETTES)[1],
    ground,
    band: r.pick(BAND_IDS.slice(1)),
    width: r.int(54, 112),
    inset: r.int(4, 30),
    spread,
    one: r.pick(ORNAMENTS),
    two: r.pick(ORNAMENTS),
    ornSize: many ? r.int(90, 130) : r.int(130, 190),
    leaves: r.next() < 0.4,
    turn: r.pick([0, 0, 45, -45]),
    drift:
      r.next() < 0.35
        ? r.pick(['butterfly', 'sakura', 'sparkle', 'cut-feather', 'heart'] as const)
        : 'none',
    driftCount: r.int(5, 12),
    glitter: r.next() < 0.4 ? r.int(15, 70) : 0,
  };
}
