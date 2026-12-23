/** 一個特效的設定（配方）：同樣的配方、同樣的格子，畫出來永遠一樣。變化與抽卡參考 koukaniFX（852wa，Apache-2.0） */
import { COMPOSED } from './composed';
import { drawFlame, FLAME_BURN, FLAME_FROM } from './flame';
import {
  BASE_LOOK,
  type EffectId,
  isFlame,
  isLoop,
  isWipe,
  KINDS,
  type KindInfo,
  WIPE_FRAMES,
  WIPE_LOOK,
  WIPES,
  type WipeInfo,
} from './kinds';
import { clamp, each, floor, lerp, min, noise01, type Rand, round } from './math';
import { brightest, Choreo, END_IDS, FORM_IDS, MOVE_IDS, type Motion } from './motion';
import { DUOS, PALETTE_IDS, PALETTES, type PaletteId, toRgb } from './palettes';
import type { Picture } from './renderer';
import { Scene } from './scene';
import { LOOK_KEYS, type Look, type Rgb, SIGNED } from './types';
import { drawWipe, gapOf, HOLDS, holdSpan, WAYS, type WipePath } from './wipe';

export const FPS = 24;
export const FLOWS = ['normal', 'windup', 'burst', 'reverse', 'return', 'stutter'] as const;
export type Flow = (typeof FLOWS)[number];

export interface Recipe {
  effect: EffectId;
  seed: number;
  /** 固定的演法第幾種；null＝用 motion */
  variant: number | null;
  motion: Motion;
  wipe: WipePath;
  flow: Flow;
  /** 一次放幾個 */
  repeat: number;
  /** 一張圖停幾格；0＝先快後慢（1 → 2 → 3） */
  step: number;
  frames: number;
  /** 顏色分幾階 */
  shades: number;
  impact: boolean;
  colors: string[];
  duo: { front: string; back: string; ink: number; fill: boolean } | null;
  look: Look;
}
const infoOf = (id: EffectId) => (isWipe(id) ? null : (KINDS[id] as KindInfo));
const wipeOf = (id: EffectId) => (isWipe(id) ? (WIPES[id] as WipeInfo) : null);
/** 轉場有幾種來法、幾種退法 */
export const pathCounts = (id: EffectId): readonly [enter: number, leave: number] =>
  isFlame(id) ? [FLAME_FROM.length, FLAME_BURN.length] : [WAYS.length, WAYS.length];
/** 沒有改過的時候多長 */
const lengthOf = (id: EffectId): number => infoOf(id)?.frames ?? wipeOf(id)?.frames ?? WIPE_FRAMES;
export const palettesOf = (id: EffectId): readonly PaletteId[] =>
  isWipe(id) ? WIPES[id].palettes : KINDS[id].palettes;

export function preset(effect: EffectId): Recipe {
  const info = infoOf(effect);
  return {
    effect,
    seed: isWipe(effect) ? WIPES[effect].seed : KINDS[effect].seed,
    variant: 0,
    motion: { form: info?.forms[0] ?? 'point', move: info?.moves[0] ?? 'fly', end: 'fade' },
    wipe: { enter: wipeOf(effect)?.path?.[0] ?? 0, leave: wipeOf(effect)?.path?.[1] ?? 0, hold: 1 },
    flow: 'normal',
    repeat: 1,
    step: info ? 0 : 2,
    frames: lengthOf(effect),
    shades: 4,
    impact: false,
    colors: [...PALETTES[palettesOf(effect)[0]!].colors],
    duo: null,
    look: {
      ...BASE_LOOK,
      ...(isWipe(effect) ? { ...WIPE_LOOK, ...WIPES[effect].look } : KINDS[effect].look),
    },
  };
}

/** 第 frame 格要畫第幾格：手繪動畫一張圖會停兩三格 */
export function heldFrame(frame: number, r: Pick<Recipe, 'step' | 'frames' | 'effect'>): number {
  if (r.step) return frame - (frame % r.step);
  if (isLoop(r.effect)) return frame - (frame % 2);
  const ones = min(6, round(r.frames * 0.16));
  const twos = ones + 2 * round(r.frames * 0.22);
  if (frame < ones) return frame;
  if (frame < twos) return ones + ((frame - ones) >> 1) * 2;
  return twos + floor((frame - twos) / 3) * 3;
}
const FLOW: Record<Flow, (t: number) => number> = {
  normal: (t) => t,
  windup: (t) => (t < 0.35 ? (t / 0.35) * 0.045 : 0.045 + (0.955 * (t - 0.35)) / 0.65),
  burst: (t) => t ** 0.6,
  reverse: (t) => 1 - t,
  return: (t) => 0.8 * (1 - Math.abs(2 * t - 1)),
  stutter: (t) => clamp(floor(t * 7) / 6.2),
};
/** 循環的和轉場不能改時間的快慢 */
const flowOf = (r: Recipe): Flow => (isLoop(r.effect) || isWipe(r.effect) ? 'normal' : r.flow);

/** 轉場整個蓋住的那幾格（含頭尾）；不是轉場就是 null */
export function coveredFrames(r: Recipe): [first: number, last: number] | null {
  if (!isWipe(r.effect)) return null;
  const [from, to] = holdSpan(r.wipe.hold, gapOf(r.step, r.frames));
  const list = Array.from({ length: r.frames }, (_, f) => f).filter((f) => {
    const t = heldFrame(f, r) / (r.frames - 1);
    return t >= from && t <= to;
  });
  return list.length ? [list[0]!, list.at(-1)!] : null;
}

const WHITE: Rgb = [1, 1, 1];
const BLACK: Rgb = [0, 0, 0];
function tonesOf(r: Recipe): Rgb[] {
  /* 兩色：前幾階塗滿，其他留空 */
  if (r.duo) {
    const { ink } = r.duo;
    return [0, 1, 2, 3, 9, 1, 2, 3].map((i) => (i < ink ? WHITE : BLACK));
  }
  const c = [...r.colors];
  if (r.shades < 4) {
    c[3] = c[2]!;
    c[7] = c[6]!;
  }
  if (r.shades < 3) {
    c[0] = c[1]!;
    c[5] = c[6]!;
  }
  return c.map(toRgb);
}

export interface Place {
  x: number;
  y: number;
  scale: number;
}
/** 第 frame 格的圖形。place 的座標：高度是 -1～1 */
export function compose(
  r: Recipe,
  frame: number,
  aspect: number,
  place: Place = { x: 0, y: 0, scale: 1 },
): Picture {
  const loop = isLoop(r.effect);
  const held = heldFrame(frame, r);
  const raw = held / (loop ? r.frames : Math.max(1, r.frames - 1));
  const flow = flowOf(r);
  const t = FLOW[flow](raw);
  const tones = tonesOf(r);
  const layers: Scene['layers'] = [];
  /* 直的、方的畫面把特效縮小一點，兩邊才不會被切掉 */
  const fit = isWipe(r.effect) ? 1 : clamp(aspect / 1.25, 0.3, 1);
  const info = infoOf(r.effect);

  const play = (at: Place, q: number, rand: Rand, count: number, index: number) => {
    const scene = new Scene(
      { look: r.look, t: q, loop, aspect, ...at, scale: at.scale * fit },
      tones,
      layers,
    );
    const shot = { t: q, frame: count, look: r.look, rand, scene };
    if (isFlame(r.effect)) drawFlame(shot, r.effect, r.wipe, gapOf(r.step, r.frames));
    else if (isWipe(r.effect)) drawWipe(shot, r.effect, r.wipe, gapOf(r.step, r.frames));
    else if (r.variant === null)
      COMPOSED[r.effect](
        shot,
        new Choreo(r.motion, { t: q, look: r.look, rand, loop, minSpeed: info?.minSpeed }),
        FORM_IDS.indexOf(r.motion.form) + index,
      );
    /* 一次放好幾個時，每一個換一種演法 */ else
      info!.act(shot, (r.variant + index) % info!.variants.length);
  };
  const n = isWipe(r.effect) ? 1 : r.repeat;
  if (n === 1) play(place, t, (i, use) => noise01(r.seed, i, use), held, 0);
  else
    each(n, (c) => {
      const h = (use: number) => noise01(r.seed, c, 900 + use);
      const delay = loop ? 0 : (c * 0.32) / (n - 1);
      const q = loop
        ? (t + h(1)) % 1
        : clamp(flow === 'reverse' ? t * 1.32 - delay : (t - delay) / 0.68);
      if (!loop && t < delay) return;
      play(
        {
          scale: place.scale * lerp(0.5, 0.72, h(2)),
          x:
            place.x +
            place.scale *
              fit *
              (((c + 0.5) / n - 0.5) * 1.5 * (c % 2 ? -1 : 1) * (n > 2 ? 1 : 0.8) +
                (h(3) - 0.5) * 0.25),
          y: place.y + place.scale * fit * (h(4) - 0.5) * 0.55,
        },
        q,
        (i, use) => noise01(r.seed + c * 131, i, use),
        held + c * 2,
        c,
      );
    });
  return {
    layers,
    tones,
    time: t,
    seed: r.seed,
    rough: r.look.rough,
    line: r.look.line,
    glow: r.look.glow,
    ...impactAt(r, frame, held),
    twoTone: r.duo
      ? { front: toRgb(r.duo.front), back: toRgb(r.duo.back), fill: r.duo.fill }
      : null,
  };
}
/** 衝擊格：最有力的那一刻反白兩格、反黑兩格，接著畫面晃十格 */
function impactAt(r: Recipe, frame: number, held: number): Pick<Picture, 'impact' | 'shake'> {
  const none = { impact: 0, shake: [0, 0] } as const;
  const info = infoOf(r.effect);
  if (!r.impact || !info || info.loop) return none;
  const goal = r.variant === null ? brightest(r.motion) + 0.02 : (info.peak ?? 0.02);
  const last = r.frames - 1;
  let at = 0;
  while (
    at < last &&
    (r.flow === 'reverse' ? FLOW.reverse(at / last) > goal + 0.12 : FLOW[r.flow](at / last) < goal)
  )
    at++;
  const since = frame - at;
  if (since < 0 || since >= 14) return none;
  if (since < 4) return { impact: since < 2 ? 1 : 2, shake: [0, 0] };
  const by = 0.02 * (1 - (since - 4) / 10);
  return {
    impact: 0,
    shake: [(noise01(r.seed, held, 800) - 0.5) * by, (noise01(r.seed, held, 801) - 0.5) * by * 1.6],
  };
}
/** 看得出是什麼特效的那一格（縮圖用） */
export function stillFrame(r: Recipe): number {
  const info = infoOf(r.effect);
  const goal = !info
    ? 0.13
    : r.variant === null
      ? clamp(brightest(r.motion) + 0.12, 0.35, 0.6)
      : info.still;
  const last = Math.max(1, r.frames - 1);
  const flow = FLOW[flowOf(r)];
  let best = 0;
  for (let f = 1; f <= last; f++)
    if (Math.abs(flow(f / last) - goal) < Math.abs(flow(best / last) - goal) - 1e-9) best = f;
  return best;
}
/** 這一格和別格是不是同一張圖（衝擊格每一格都不同） */
export const pictureKey = (r: Recipe, frame: number): number =>
  r.impact && !isLoop(r.effect) ? frame : heldFrame(frame, r);

/* ---------- 抽卡 ---------- */
export type Dice = () => number;
export const WILD = ['calm', 'normal', 'bold'] as const;
export type Wild = (typeof WILD)[number];
const pick = <T>(list: readonly T[], dice: Dice): T =>
  list[min(list.length - 1, floor(dice() * list.length))]!;
const around = (dice: Dice) => dice() + dice() - 1;
const shuffled = <T>(list: readonly T[], dice: Dice): T[] => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = floor(dice() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
};
/** n 種動作的組合，來處與軌跡盡量不重複；bold 時從全部裡挑，不然挑適合這種特效的 */
export function pickMotions(effect: EffectId, n: number, wild: Wild, dice: Dice): Motion[] {
  const info = infoOf(effect);
  const all = wild === 'bold' || !info;
  const forms = shuffled(all ? FORM_IDS : info.forms, dice);
  const moves = shuffled(all ? MOVE_IDS : info.moves, dice);
  const ends = shuffled(END_IDS, dice);
  return Array.from({ length: n }, (_, i) => ({
    form: forms[i % forms.length]!,
    /* 來處用完一輪之後錯開，才不會出現同樣的組合 */
    move: moves[(i + floor(i / forms.length)) % moves.length]!,
    end: ends[i % ends.length]!,
  }));
}
/** 調整可以動多少 */
const SWING: Partial<Record<keyof Look, number>> = {
  size: 0.16,
  line: 0.14,
  glow: 0.15,
  rough: 0.24,
};
const LEVEL: Record<Wild, number> = { calm: 0, normal: 1, bold: 2 };
const hundredth = (v: number) => Math.round(v * 100) / 100 || 0;

/** 重新抽一個：從這種特效的預設值出發 */
export function reroll(
  r: Recipe,
  o: { wild: Wild; dice: Dice; motion?: Motion; recolor?: boolean },
): Recipe {
  const { wild, dice } = o;
  const base = preset(r.effect);
  const info = infoOf(r.effect);
  const level = LEVEL[wild];
  const reach = [0.6, 1, 1.5][level]!;
  const look = { ...base.look };
  for (const k of LOOK_KEYS) {
    if (k === 'angle') {
      const by =
        r.effect === 'slash'
          ? 0.5
          : r.effect === 'flash' || (level === 2 && info?.free)
            ? 1
            : 0.035;
      look.angle = hundredth(clamp(base.look.angle + around(dice) * by * reach, -1, 1));
    } else if (SIGNED.has(k)) {
      /* 扭、拉長偶爾才出現；轉圈容易看起來像同一張圖在轉，不抽 */
      if (k !== 'spin' && dice() < [0, 0.18, 0.39][level]!)
        look[k] = hundredth(clamp(around(dice) * [0.2, 0.5, 0.95][level]!, -1, 1));
    } else if ((k === 'line' || k === 'glow') && !base.look[k]) look[k] = r.look[k];
    else look[k] = hundredth(clamp(base.look[k] + around(dice) * (SWING[k] ?? 0.42) * reach));
  }
  const composed = !isWipe(r.effect) && (o.motion !== undefined || dice() < 0.7);
  const length = info
    ? composed
      ? Math.max(30, info.frames * 1.15)
      : info.frames
    : lengthOf(r.effect);
  const frames = info?.loop
    ? composed
      ? Math.max(36, info.frames)
      : info.frames
    : round(length * (1 + around(dice) * [0.1, 0.25, 0.45][level]!));
  const next: Recipe = {
    ...r,
    seed: 1 + floor(dice() * 99998),
    variant: composed ? null : isWipe(r.effect) ? 0 : floor(dice() * info!.variants.length),
    motion: o.motion ?? pickMotions(r.effect, 1, wild, dice)[0]!,
    wipe: {
      enter: floor(dice() * pathCounts(r.effect)[0]),
      leave: floor(dice() * pathCounts(r.effect)[1]),
      hold: floor(dice() * HOLDS.length),
    },
    flow: level && dice() < 0.12 * level ? pick(['windup', 'burst'], dice) : 'normal',
    repeat: 1,
    frames: clamp(frames, MIN_FRAMES, MAX_FRAMES),
    look,
  };
  if (o.recolor && !r.duo)
    next.colors = [
      ...PALETTES[
        level === 2
          ? pick(PALETTE_IDS, dice)
          : palettesOf(r.effect)[floor(dice() * dice() * palettesOf(r.effect).length)]!
      ].colors,
    ];
  return next;
}
export const MIN_FRAMES = 8;
export const MAX_FRAMES = 96;
/** 和現在的差不多：數值小改；keepMotion 為 false 時動作也換一個地方 */
export function nudge(r: Recipe, o: { dice: Dice; motion?: Partial<Motion> }): Recipe {
  const { dice } = o;
  const look = { ...r.look };
  for (const k of LOOK_KEYS) {
    if (SIGNED.has(k)) {
      if (k === 'angle' || r.look[k])
        look[k] = hundredth(clamp(r.look[k] + around(dice) * (k === 'angle' ? 0.05 : 0.25), -1, 1));
    } else if (r.look[k] || (k !== 'line' && k !== 'glow'))
      look[k] = hundredth(clamp(r.look[k] + around(dice) * (SWING[k] ?? 0.42) * 0.35));
  }
  return { ...r, seed: 1 + floor(dice() * 99998), motion: { ...r.motion, ...o.motion }, look };
}
export const duoOf = (i: number) => ({ front: DUOS[i]![1] as string, back: DUOS[i]![2] as string });
