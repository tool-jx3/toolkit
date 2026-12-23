import {
  type Cel,
  coveredFrames,
  type Dice,
  duoOf,
  ECHOES,
  type EffectId,
  END_IDS,
  echo,
  effectName,
  FLAME_BURN,
  FLAME_FROM,
  FLOWS,
  FORM_IDS,
  FORMS,
  HOLDS,
  isFlame,
  isWipe,
  KIND_IDS,
  KINDS,
  LOOK_KEYS,
  type Look,
  loops,
  MAX_FRAMES,
  MAX_TOTAL,
  MIN_FRAMES,
  MOVE_IDS,
  MOVES,
  type Motion,
  nudge,
  pathCounts,
  pickMotions,
  preset,
  type Recipe,
  reroll,
  SIGNED,
  STAGINGS,
  stage,
  stillFrame,
  WAYS,
  WIPE_IDS,
  type Wild,
} from '@/core/sakugafx';
import type { Placement } from '@/core/scene';
import {
  asArray,
  asBool,
  asHex,
  asInt,
  asNumber,
  asOneOf,
  asRecord,
  createDocTool,
} from '@/core/storage';

export const TOOL_ID = 'sakuga-fx';
export const MAX_LAYERS = 6;
export const MAX_LAPS = 8;
export const MAX_START = 160;
export const MAX_REPEAT = 5;
export const EFFECT_IDS: readonly EffectId[] = [...KIND_IDS, ...WIPE_IDS];
export const SIZES = [
  '1280x720',
  '1920x1080',
  '960x540',
  '800x800',
  '400x400',
  '720x1280',
] as const;

export interface Layer extends Cel {
  id: number;
}
export interface SakugaDoc {
  /** 從最後面到最前面 */
  layers: Layer[];
  /** 整張只用兩色；front 是畫的顏色 */
  duo: { on: boolean; front: string; back: string; ink: number; fill: boolean };
  width: number;
  height: number;
}
export const MIN_SCALE = 0.1;
export const MAX_SCALE = 3;
const cel = (recipe: Recipe): Cel => ({ recipe, start: 0, x: 0, y: 0, scale: 1, laps: 1 });
export const withIds = (cels: readonly Cel[]): Layer[] => cels.map((c, i) => ({ ...c, id: i + 1 }));
export const initialDoc = (): SakugaDoc => ({
  layers: withIds([cel(preset('boom'))]),
  duo: { on: false, ...duoOf(0), ink: 2, fill: true },
  width: 1280,
  height: 720,
});

function readLook(raw: unknown, f: Look): Look {
  const d = asRecord(raw);
  const look = { ...f };
  for (const k of LOOK_KEYS) look[k] = asNumber(d[k], f[k], SIGNED.has(k) ? -1 : 0, 1);
  return look;
}
function readRecipe(raw: unknown): Recipe {
  const d = asRecord(raw);
  const effect = asOneOf(d.effect, EFFECT_IDS, 'boom');
  const f = preset(effect);
  const m = asRecord(d.motion);
  const w = asRecord(d.wipe);
  const colors = asArray(d.colors);
  const [enters, leaves] = pathCounts(effect);
  const last = isWipe(effect) ? 0 : KINDS[effect].variants.length - 1;
  return {
    effect,
    seed: asInt(d.seed, f.seed, 1, 99999),
    variant: d.variant === null && !isWipe(effect) ? null : asInt(d.variant, 0, 0, last),
    motion: {
      form: asOneOf(m.form, FORM_IDS, f.motion.form),
      move: asOneOf(m.move, MOVE_IDS, f.motion.move),
      end: asOneOf(m.end, END_IDS, f.motion.end),
    },
    wipe: {
      enter: asInt(w.enter, f.wipe.enter, 0, enters - 1),
      leave: asInt(w.leave, f.wipe.leave, 0, leaves - 1),
      hold: asInt(w.hold, 1, 0, HOLDS.length - 1),
    },
    flow: asOneOf(d.flow, FLOWS, 'normal'),
    repeat: asInt(d.repeat, 1, 1, MAX_REPEAT),
    step: asInt(d.step, f.step, 0, 4),
    frames: asInt(d.frames, f.frames, MIN_FRAMES, MAX_FRAMES),
    shades: asInt(d.shades, 4, 2, 4),
    impact: asBool(d.impact, false),
    colors: f.colors.map((c, i) => asHex(colors[i], c)),
    /* 兩色是整張的設定，畫的時候才放進去 */
    duo: null,
    look: readLook(d.look, f.look),
  };
}
export function normalize(raw: unknown): SakugaDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const duo = asRecord(d.duo);
  const layers = asArray(d.layers)
    .slice(0, MAX_LAYERS)
    .map((l, i): Layer => {
      const r = asRecord(l);
      return {
        id: i + 1,
        recipe: readRecipe(r.recipe),
        start: asInt(r.start, 0, 0, MAX_START),
        x: asNumber(r.x, 0, -4, 4),
        y: asNumber(r.y, 0, -4, 4),
        scale: asNumber(r.scale, 1, MIN_SCALE, MAX_SCALE),
        laps: asInt(r.laps, 1, 1, MAX_LAPS),
      };
    });
  return {
    layers: layers.length ? layers : f.layers,
    duo: {
      on: asBool(duo.on, false),
      front: asHex(duo.front, f.duo.front),
      back: asHex(duo.back, f.duo.back),
      ink: asInt(duo.ink, f.duo.ink, 1, 4),
      fill: asBool(duo.fill, f.duo.fill),
    },
    width: asInt(d.width, f.width, 64, 1920),
    height: asInt(d.height, f.height, 64, 1920),
  };
}
export const tool = createDocTool<SakugaDoc>({ id: TOOL_ID, initial: initialDoc, normalize });

/** 找不到時給最前面那一層（剛拿掉的時候） */
export const layerOf = (d: SakugaDoc, id: number): Layer =>
  d.layers.find((l) => l.id === id) ?? d.layers.at(-1)!;
export const inDuo = (r: Recipe, { on, ...duo }: SakugaDoc['duo']): Recipe =>
  on ? { ...r, duo } : r;
/** 真的要畫的圖層：兩色放進每一層 */
/** 預覽上的框：縮放 100% 時佔畫面高度的多少（放到最大時控點還在畫面裡） */
export const BOX = 0.25;
export function boxOf(l: Layer, width: number, height: number): Placement {
  const size = height * BOX * l.scale;
  return {
    cx: width / 2 + (l.x * height) / 2,
    cy: height / 2 - (l.y * height) / 2,
    width: size,
    height: size,
    rotation: -l.recipe.look.angle * 180,
  };
}
const fine = (v: number, lo: number, hi: number) =>
  Math.round(Math.min(hi, Math.max(lo, v)) * 1000) / 1000 || 0;
/** 把框的位置、大小、角度寫回這一層；特效的「方向」是逆時針、±1＝半圈 */
export function placeLayer(l: Layer, p: Placement, width: number, height: number): void {
  l.x = fine((p.cx - width / 2) / (height / 2), -4, 4);
  l.y = fine((height / 2 - p.cy) / (height / 2), -4, 4);
  l.scale = fine(p.width / (height * BOX), MIN_SCALE, MAX_SCALE);
  const turn = -p.rotation / 180;
  l.recipe.look.angle = fine(turn - 2 * Math.round(turn / 2), -1, 1);
}
export const celsOf = (d: Pick<SakugaDoc, 'layers' | 'duo'>): Cel[] =>
  d.layers.map((l) => ({ ...l, recipe: inDuo(l.recipe, d.duo) }));

export const titleOf = (layers: readonly Cel[]): string => {
  const names = [...new Set(layers.map((l) => effectName(l.recipe.effect)))];
  return names.length > 3 ? `${names.slice(0, 3).join('、')}等` : names.join('、');
};
/** 第一個轉場整個蓋住的那幾格（從 0 算、含頭尾） */
export function coverOf(layers: readonly Cel[]): [number, number] | null {
  const l = layers.find((v) => isWipe(v.recipe.effect));
  const c = l && coveredFrames(l.recipe);
  return c ? [c[0] + l.start, c[1] + l.start] : null;
}
const EXTRAS: ReadonlySet<EffectId> = new Set<EffectId>([
  'sparkle',
  'smoke',
  'flash',
  'lines',
  'splash',
  'quake',
  'dash',
]);
/** 縮圖停在哪一格：最大、最後出現的那一個最好看的時候 */
export function posterFrame(cels: readonly Cel[]): number {
  const main = cels.filter((c) => !EXTRAS.has(c.recipe.effect));
  let best = (main.length ? main : cels)[0]!;
  for (const c of main) if (c.scale >= best.scale - 0.1) best = c;
  return Math.min(MAX_TOTAL - 1, best.start + stillFrame(best.recipe));
}
/** 會快速閃爍的 */
const FLICKER: ReadonlySet<EffectId> = new Set(['bolt', 'plasma', 'flash', 'wipe-bolt', 'lines']);
export const flickers = (layers: readonly Cel[]): boolean =>
  layers.some((l) => l.recipe.impact || FLICKER.has(l.recipe.effect));
export { loops };

/** 換特效：回到那一種預設的樣子，位置與時間留著 */
export function setEffect(l: Layer, effect: EffectId): void {
  l.recipe = preset(effect);
}
export function addLayer(d: SakugaDoc, from?: Layer): number {
  const id = Math.max(...d.layers.map((l) => l.id)) + 1;
  const next: Layer = from
    ? { ...structuredClone(from), id }
    : { ...cel(preset('flash')), id, start: 0 };
  const at = from ? d.layers.findIndex((l) => l.id === from.id) + 1 : d.layers.length;
  d.layers.splice(at, 0, next);
  return id;
}

/* ---------- 抽候選 ---------- */
export const DRAWS = ['more', 'near', 'mix', 'echo', 'stage'] as const;
export type Draw = (typeof DRAWS)[number];
export interface Candidate {
  id: string;
  name: string;
  /** 只換目前這一層 */
  recipe?: Recipe;
  /** 整段換掉 */
  cels?: Cel[];
}
const motionName = (m: Motion) => `${FORMS[m.form].name}，${MOVES[m.move].name}`;
export function recipeName(r: Recipe): string {
  if (isFlame(r.effect)) return `${FLAME_FROM[r.wipe.enter]![0]}，${FLAME_BURN[r.wipe.leave]}`;
  if (isWipe(r.effect)) return `${WAYS[r.wipe.enter]}蓋住，${WAYS[r.wipe.leave]}退開`;
  return r.variant === null ? motionName(r.motion) : KINDS[r.effect].variants[r.variant]!;
}
const sample = <T>(list: readonly T[], n: number, dice: Dice): T[] => {
  const rest = [...list];
  return Array.from(
    { length: Math.min(n, rest.length) },
    () => rest.splice(Math.floor(dice() * rest.length), 1)[0]!,
  );
};
export const HAND = 8;
let round = 0;
export function deal(
  draw: Draw,
  recipe: Recipe,
  o: { wild: Wild; dice: Dice; recolor: boolean },
): Candidate[] {
  const { wild, dice, recolor } = o;
  round++;
  const id = (i: number) => `${round}-${i}`;
  const one = (r: Recipe, i: number, name = recipeName(r)): Candidate => ({
    id: id(i),
    name,
    recipe: r,
  });
  if (draw === 'stage')
    return sample([...STAGINGS.keys()], HAND, dice).map((k, i) => ({
      id: id(i),
      name: STAGINGS[k]!.name,
      cels: stage(k, { wild, dice }),
    }));
  if (draw === 'echo')
    return sample([...ECHOES.keys()], HAND, dice).map((k, i) => ({
      id: id(i),
      name: ECHOES[k]!.name,
      cels: echo(k, recipe, { wild, dice }),
    }));
  if (draw === 'mix')
    return sample(isWipe(recipe.effect) ? WIPE_IDS : KIND_IDS, HAND, dice).map((k, i) =>
      one(
        reroll({ ...preset(k), step: recipe.step }, { wild, dice, recolor: true }),
        i,
        effectName(k),
      ),
    );
  const motions = pickMotions(recipe.effect, HAND, wild, dice);
  if (draw === 'near')
    return motions.map((m, i) =>
      one(
        nudge(recipe, {
          dice,
          /* 一半只改數值，一半也換一個動作 */
          motion: recipe.variant === null && i % 2 ? { move: m.move } : undefined,
        }),
        i,
      ),
    );
  return motions.map((motion, i) =>
    one(reroll(recipe, { wild, dice, recolor, ...(i % 4 === 3 ? {} : { motion }) }), i),
  );
}
/** 固定的骰子：情境的縮圖每次打開都一樣 */
export function fixedDice(seed: number): Dice {
  let s = (seed * 48271) % 2147483647;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}
type Trio = NonNullable<Parameters<typeof stage>[1]['colors']>;
const trio = (lead: Trio['lead'], dust: Trio['dust'], flash: Trio['flash']): Trio => ({
  lead,
  dust,
  flash,
});
const SCENE_COLORS: Record<string, Trio> = {
  'charge-boom': trio('charm', 'charm', 'pastel'),
  thunder: trio('thunder', 'dust', 'thunder'),
  combo: trio('azure', 'azure', 'ice'),
  chain: trio('ember', 'dusk', 'ember'),
  spell: trio('abyss', 'ink', 'charm'),
  rush: trio('blood', 'dust', 'ink'),
  geyser: trio('water', 'dust', 'ice'),
  shatter: trio('ice', 'pastel', 'azure'),
  festival: trio('thunder', 'dust', 'pastel'),
  storm: trio('dust', 'dust', 'thunder'),
  discharge: trio('azure', 'water', 'azure'),
  'flame-thrust': trio('ember', 'dusk', 'thunder'),
};
/** 現成的演出：樣子固定，每次打開都一樣 */
export const SCENES = STAGINGS.map((s, i) => ({
  id: s.id,
  name: s.name,
  cels: stage(i, { wild: 'calm', dice: fixedDice(11 + i * 7), colors: SCENE_COLORS[s.id] }),
}));
