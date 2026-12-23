/** 演出：先發生什麼、接著發生什麼。把幾個特效排好時間、位置與顏色。段落的安排參考 koukaniFX（852wa，Apache-2.0）的 fx-cut.js */
import { isLoop, KINDS, type KindId, type KindInfo } from './kinds';
import { clamp, floor, min, round } from './math';
import type { Motion } from './motion';
import type { Cel } from './paint';
import { PALETTES, type PaletteId } from './palettes';
import { type Dice, pickMotions, preset, type Recipe, reroll, type Wild } from './recipe';

/** 主角、揚起來的煙塵與碎片、閃光：各用一種配色 */
type Role = 'lead' | 'dust' | 'flash';
interface Cue {
  /** 好幾種時抽一種 */
  kinds: readonly KindId[];
  at: number;
  x: number;
  y: number;
  scale: number;
  role: Role;
  /** 適合的固定演法 */
  variants?: readonly number[];
  angle?: number;
}
type Spot = readonly [at: number, x: number, y: number, scale: number];
const cue =
  (role: Role) =>
  (
    kinds: KindId | readonly KindId[],
    [at, x, y, scale]: Spot,
    variants?: readonly number[],
    angle?: number,
  ): Cue => ({
    kinds: typeof kinds === 'string' ? [kinds] : kinds,
    at,
    x,
    y,
    scale,
    role,
    variants,
    angle,
  });
const lead = cue('lead');
const dust = cue('dust');
const flash = cue('flash');

export const STAGINGS: readonly { id: string; name: string; cues: readonly Cue[] }[] = [
  {
    id: 'charge-boom',
    name: '集氣後大爆炸',
    cues: [
      lead('charge', [0, 0, 0, 0.8]),
      lead('boom', [22, 0, -0.1, 1.15], [0, 1, 2]),
      flash('flash', [21, 0, 0, 1.25], [0, 3]),
      dust('smoke', [40, 0, -0.35, 1.05], [0, 2, 3]),
    ],
  },
  {
    id: 'thunder',
    name: '落雷劈開地面',
    cues: [
      dust('quake', [5, 0, -0.1, 1]),
      lead('bolt', [0, 0, 0.12, 1.05], [0]),
      flash('flash', [4, 0, -0.55, 0.8], [0, 1]),
      dust('smoke', [14, 0, -0.5, 0.85], [0, 2]),
    ],
  },
  {
    id: 'combo',
    name: '兩刀再補最後一擊',
    cues: [
      lead('slash', [0, -0.35, 0.1, 0.75], [0, 1], 0.1),
      lead('slash', [9, 0.35, -0.05, 0.8], [1, 3], -0.2),
      lead('slash', [22, 0, 0, 1.3], [0, 2, 4], 0.05),
      flash('flash', [24, 0, 0, 1.1], [0, 1, 2]),
    ],
  },
  {
    id: 'chain',
    name: '越炸越大',
    cues: [
      lead('boom', [0, -0.95, 0.15, 0.5], [2, 0]),
      lead('boom', [8, 0.9, 0.25, 0.62], [2, 0]),
      lead('boom', [18, 0, -0.1, 1.15], [0, 1, 2]),
      flash('flash', [17, 0, 0, 1.2], [0, 3]),
    ],
  },
  {
    id: 'spell',
    name: '魔法陣放出法術',
    cues: [
      lead('magic', [0, 0, -0.12, 0.95]),
      lead(['pillar', 'beam', 'ice', 'water'], [24, 0, -0.05, 1]),
      flash('flash', [23, 0, -0.2, 0.9], [0, 3]),
      flash('sparkle', [30, 0, 0.1, 1]),
    ],
  },
  {
    id: 'rush',
    name: '衝上前斬擊',
    cues: [
      dust('dash', [0, -0.75, -0.4, 0.75]),
      flash('lines', [7, 0, 0, 1]),
      lead('slash', [9, 0.25, 0, 1.15], [0, 2, 3]),
      lead(['splash', 'flash', 'water'], [13, 0.4, 0, 0.85]),
    ],
  },
  {
    id: 'geyser',
    name: '從地底噴出來',
    cues: [
      dust('quake', [0, 0, -0.2, 0.7]),
      lead('pillar', [7, 0, 0, 1]),
      lead('water', [9, 0, -0.4, 1], [0, 1]),
      lead('splash', [14, 0, 0.1, 0.9]),
    ],
  },
  {
    id: 'shatter',
    name: '結冰後碎掉',
    cues: [
      lead('ice', [0, 0, -0.1, 1]),
      flash('flash', [27, 0, 0, 1], [0, 1, 3]),
      lead('splash', [28, 0, 0, 1.1]),
      flash('sparkle', [30, 0, 0.1, 1]),
    ],
  },
  {
    id: 'festival',
    name: '接連的煙火',
    cues: [
      lead('firework', [0, -0.8, 0.2, 0.6]),
      flash('firework', [11, 0.75, 0.3, 0.7]),
      lead('firework', [22, 0, 0.1, 1.1]),
      flash('sparkle', [30, 0, 0, 1.1]),
    ],
  },
  {
    id: 'storm',
    name: '龍捲風捲過來',
    cues: [
      dust('dash', [0, 0.5, -0.55, 0.8]),
      lead('tornado', [4, 0, 0, 1]),
      dust('smoke', [10, -0.2, -0.5, 0.85], [0, 3]),
      flash('bolt', [18, 0.1, 0.1, 0.8], [0, 1]),
    ],
  },
  {
    id: 'discharge',
    name: '蓄電後射出光束',
    cues: [
      lead('plasma', [0, -0.7, 0, 0.55]),
      lead('beam', [18, 0.1, 0, 1], [0]),
      flash('flash', [19, -0.7, 0, 0.7], [0, 3]),
      lead('boom', [34, 0.85, 0, 0.75], [2]),
    ],
  },
  {
    id: 'flame-thrust',
    name: '帶著火焰突刺',
    cues: [
      lead('fire', [0, -0.35, 0, 0.7], [2, 4]),
      lead('slash', [14, 0.1, 0, 1.2], [3, 0]),
      flash('flash', [17, 0.5, 0, 0.9], [0, 2]),
      dust('smoke', [22, 0.3, -0.2, 0.85], [2, 3]),
    ],
  },
];
/** 主角、煙塵、閃光的配色 */
const TRIOS: readonly Trio[] = [
  { lead: 'ember', dust: 'dusk', flash: 'ember' },
  { lead: 'ember', dust: 'dust', flash: 'thunder' },
  { lead: 'azure', dust: 'water', flash: 'azure' },
  { lead: 'water', dust: 'water', flash: 'ice' },
  { lead: 'charm', dust: 'charm', flash: 'pastel' },
  { lead: 'abyss', dust: 'ink', flash: 'charm' },
  { lead: 'thunder', dust: 'dust', flash: 'thunder' },
  { lead: 'venom', dust: 'leaf', flash: 'thunder' },
  { lead: 'ice', dust: 'pastel', flash: 'azure' },
  { lead: 'blood', dust: 'ink', flash: 'ember' },
  { lead: 'ink', dust: 'ink', flash: 'ink' },
  { lead: 'coral', dust: 'coral', flash: 'thunder' },
];
/** 同一種特效連放幾次的排法 */
export const ECHOES: readonly { id: string; name: string; spots: readonly Spot[] }[] = [
  {
    id: 'grow',
    name: '一個比一個大',
    spots: [
      [0, -0.9, -0.1, 0.45],
      [9, -0.15, 0.15, 0.7],
      [19, 0.6, -0.05, 1.1],
    ],
  },
  {
    id: 'sides',
    name: '左右先出，再到中間',
    spots: [
      [0, -0.95, 0.1, 0.6],
      [6, 0.95, 0.1, 0.6],
      [18, 0, -0.05, 1.2],
    ],
  },
  {
    id: 'after',
    name: '一個大的，後面跟著餘波',
    spots: [
      [0, 0, 0, 1.2],
      [14, -0.9, -0.2, 0.5],
      [19, 0.9, 0.2, 0.55],
      [25, 0.1, 0.5, 0.45],
    ],
  },
  {
    id: 'climb',
    name: '斜斜地往上',
    spots: [
      [0, -1.05, -0.5, 0.55],
      [7, -0.4, -0.15, 0.65],
      [14, 0.25, 0.2, 0.75],
      [21, 0.9, 0.5, 0.9],
    ],
  },
  {
    id: 'depth',
    name: '一遠一近',
    spots: [
      [0, 0.45, 0.3, 0.5],
      [8, -0.25, -0.1, 1.15],
    ],
  },
  {
    id: 'triangle',
    name: '三個包圍，最後在中間',
    spots: [
      [0, 0, 0.5, 0.6],
      [6, -0.8, -0.35, 0.6],
      [12, 0.8, -0.35, 0.6],
      [22, 0, 0, 1.05],
    ],
  },
  {
    id: 'chase',
    name: '一個追一個',
    spots: [
      [0, -0.7, 0, 0.8],
      [5, -0.1, 0.05, 0.8],
      [10, 0.5, 0, 0.8],
    ],
  },
  {
    id: 'double',
    name: '先小後大，同一個地方',
    spots: [
      [0, 0, 0, 0.7],
      [15, 0, 0, 1.35],
    ],
  },
];

const JITTER: Record<Wild, number> = { calm: 0.04, normal: 0.1, bold: 0.2 };
const PACE: Record<Wild, number> = { calm: 0.08, normal: 0.18, bold: 0.35 };
/** 用固定演法的機會 */
const PLAIN: Record<Wild, number> = { calm: 0.9, normal: 0.7, bold: 0.45 };
const pick = <T>(list: readonly T[], dice: Dice): T =>
  list[min(list.length - 1, floor(dice() * list.length))]!;
const around = (dice: Dice) => dice() + dice() - 1;
/** 取到小數兩位；|| 0 是不要留下 -0（存檔讀回來會變成 0） */
const hundredth = (v: number) => round(v * 100) / 100 || 0;
/** 疊在一起時不要變形：看不清楚在演什麼 */
const steady = (r: Recipe): Recipe => ({
  ...r,
  look: { ...r.look, size: preset(r.effect).look.size, twist: 0, stretch: 0, lift: 0 },
});
const spot = (
  recipe: Recipe,
  [at, x, y, scale]: Spot,
  o: { flip: number; jitter: number; dice: Dice; laps: number },
): Cel => ({
  recipe,
  start: Math.max(0, round(at)),
  x: hundredth(x * o.flip + (x ? around(o.dice) * o.jitter : 0)),
  y: hundredth(y + around(o.dice) * o.jitter * 0.5),
  scale: hundredth(scale * (1 + around(o.dice) * o.jitter)),
  laps: o.laps,
});

export interface StagingOptions {
  wild: Wild;
  dice: Dice;
}
type Trio = Readonly<Record<Role, PaletteId>>;
/** 第 i 種演出；左右、配色（沒有指定時）、演法每次都抽過。煙塵放在最後面 */
export function stage(
  i: number,
  { wild, dice, colors }: StagingOptions & { colors?: Trio },
): Cel[] {
  const { cues } = STAGINGS[i % STAGINGS.length]!;
  const trio = colors ?? pick(TRIOS, dice);
  const flip = dice() < 0.5 ? -1 : 1;
  const pace = 1 + around(dice) * PACE[wild];
  const made = cues.map((c) => {
    const kind = pick(c.kinds, dice);
    const info: KindInfo = KINDS[kind];
    const r = steady(reroll(preset(kind), { wild: wild === 'calm' ? wild : 'normal', dice }));
    r.colors = [...PALETTES[trio[c.role]].colors];
    r.flow = 'normal';
    if (kind !== 'slash' && kind !== 'flash') r.look.angle = 0;
    if (c.angle !== undefined)
      r.look.angle = hundredth(clamp(c.angle * flip + around(dice) * 0.06, -1, 1));
    if (kind === 'beam' && flip < 0) r.look.angle = 1;
    /* 循環的只用週期短的固定演法；變化小的時候都用固定演法，最看得懂 */
    const plain =
      c.variants ?? (info.loop || wild === 'calm' ? [...info.variants.keys()] : undefined);
    if (plain && (info.loop || dice() < PLAIN[wild])) {
      r.variant = pick(plain, dice);
      r.frames = info.frames;
    }
    return {
      role: c.role,
      cel: spot(r, [c.at * pace, c.x, c.y, c.scale], {
        flip,
        jitter: JITTER[wild],
        dice,
        laps: kind === 'lines' || kind === 'tornado' ? 2 : 1,
      }),
    };
  });
  return [...made.filter((m) => m.role === 'dust'), ...made.filter((m) => m.role !== 'dust')].map(
    (m) => m.cel,
  );
}
/** 同一種特效照第 i 種排法連放幾次：動作每次不同，顏色一樣 */
export function echo(i: number, recipe: Recipe, { wild, dice }: StagingOptions): Cel[] {
  const { spots } = ECHOES[i % ECHOES.length]!;
  const loop = isLoop(recipe.effect);
  const flip = dice() < 0.5 ? -1 : 1;
  const motions: Motion[] = pickMotions(recipe.effect, spots.length, wild, dice);
  return spots.map(([at, x, y, scale], k) => {
    const r = steady(
      reroll(recipe, { wild: wild === 'calm' ? wild : 'normal', dice, motion: motions[k] }),
    );
    r.flow = 'normal';
    if (loop) r.frames = preset(recipe.effect).frames;
    return spot(r, [at * (loop ? 1.4 : 1), x, y, scale], {
      flip,
      jitter: JITTER[wild],
      dice,
      laps: loop ? 2 : 1,
    });
  });
}
