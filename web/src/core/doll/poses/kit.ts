/** 姿勢庫的寫法與常用的手（規格 3.5）。座標怎麼寫看 solve.ts 開頭。 */

import {
  EMPTY,
  FIGURE_COLORS,
  type Figure,
  type Hold,
  newId,
  plainFigure,
  THING_COLOR,
  type Thing,
} from '../doc';
import { bondFrom } from '../edit';
import { type HandShape, hand } from '../hands';
import type { Held, Scenery } from '../props';
import { other, SIDES, type Side } from '../skeleton';
import { type ArmSpec, type PoseSpec, solvePose } from '../solve';

export const CATEGORIES = [
  'stand',
  'sit',
  'lie',
  'fight',
  'magic',
  'search',
  'move',
  'sport',
  'dance',
  'hero',
  'fashion',
  'hurt',
  'mood',
  'daily',
  'half',
  'duo',
  'group',
] as const;
export type Category = (typeof CATEGORIES)[number];

export interface Actor extends PoseSpec {
  x?: number;
  z?: number;
  turn?: number;
  hands?: HandShape | Partial<Record<Side, HandShape>>;
  held?: Partial<Record<Side, Held | ({ kind: Held } & Partial<Hold>)>>;
}
export interface Stand {
  kind: Scenery;
  x?: number;
  z?: number;
  turn?: number;
  size?: number;
  tall?: number;
  raise?: number;
}
export interface Entry {
  id: string;
  cat: Category;
  name: string;
  /** 給提示詞用的英文說明 */
  en: string;
  actors: Actor[];
  things?: Stand[];
  /** 最看得清楚的角度（左右） */
  yaw?: number;
  pitch?: number;
  /** 看上半身就好的 */
  crop?: 'knee' | 'half' | 'bust';
}
type Extra = Partial<Pick<Entry, 'things' | 'yaw' | 'pitch' | 'crop'>>;
/** 一個人的姿勢 */
export const one = (
  cat: Category,
  id: string,
  name: string,
  en: string,
  actor: Actor,
  extra: Extra = {},
): Entry => ({ id, cat, name, en, actors: [actor], ...extra });

/* ---------- 常用的手（照左手寫；右手用 r()） ---------- */

const m = (v?: [number, number, number]): [number, number, number] | undefined =>
  v && [-v[0], v[1], v[2]];
/** 左手的寫法換成右手 */
export const r = (a: ArmSpec): ArmSpec => ({
  ...a,
  at: m(a.at),
  elbow: m(a.elbow),
  dir: m(a.dir),
  thumb: m(a.thumb),
  palm: m(a.palm),
});
export const hang = (flex = 4, open = 9, elbow = 12): ArmSpec => ({ fk: [flex, open, 0, elbow] });
export const onHip: ArmSpec = {
  at: [16.6, 98, 2],
  by: 'hips',
  elbow: [1, 0.15, -0.35],
  dir: [-0.35, -0.42, 0.8],
  palm: [-1, 0, -0.25],
};
export const inPocket: ArmSpec = {
  at: [16.5, 86, 4],
  by: 'hips',
  elbow: [0.75, 0.2, -0.8],
  dir: [-0.12, -0.95, 0.25],
  palm: [-1, 0, 0],
};
export const behind: ArmSpec = {
  at: [3, 93, -14.5],
  by: 'hips',
  elbow: [1, 0, -0.5],
  dir: [-0.9, -0.3, 0],
  palm: [0, 0, -1],
};
/** 雙手抱胸：右手在外面 */
export const crossL: ArmSpec = {
  at: [-11, 119, 13.5],
  by: 'chest',
  elbow: [1, -0.6, 0.35],
  dir: [-0.95, 0.15, -0.2],
  palm: [0, 0, -1],
};
export const crossR: ArmSpec = {
  at: [11.5, 123, 17],
  by: 'chest',
  elbow: [-1, -0.7, 0.4],
  dir: [0.93, 0.25, -0.2],
  palm: [0, 0, -1],
};
/** 握著東西的另一隻手：離主手多遠（沿著握把） */
export const along = (far: number, elbow?: ArmSpec['elbow']): ArmSpec => ({
  at: [0, far, 0],
  by: 'prop',
  thumb: [0, 0, 1],
  elbow,
});

/* ---------- 換成人偶 ---------- */

const holdOf = (v: NonNullable<Actor['held']>[Side]): Hold =>
  !v ? { ...EMPTY } : typeof v === 'string' ? { ...EMPTY, kind: v } : { ...EMPTY, ...v };

/** 身材與顏色沿用原本的人；沒有的用預設 */
export function castEntry(e: Entry, keep: readonly Figure[] = []): Figure[] {
  return e.actors.map((a, i) => {
    const old = keep[i];
    const base = old ?? plainFigure(newId(`f${i}`), FIGURE_COLORS[i % FIGURE_COLORS.length]);
    const { joints, hip, lift } = solvePose(a);
    const shape = (s: Side): HandShape =>
      (typeof a.hands === 'string' ? a.hands : a.hands?.[s]) ?? (a.held?.[s] ? 'grip' : 'relax');
    const f: Figure = {
      id: base.id,
      pose: e.id,
      x: a.x ?? 0,
      z: a.z ?? 0,
      turn: a.turn ?? 0,
      lift,
      hip,
      joints,
      hands: { L: hand(shape('L')), R: hand(shape('R')) },
      held: { L: holdOf(a.held?.L), R: holdOf(a.held?.R) },
      bond: null,
      body: base.body,
      color: base.color,
      propColor: base.propColor,
    };
    const off = SIDES.find((s) => (a[s] ?? a.arms)?.by === 'prop');
    if (off) f.bond = bondFrom(f, other(off));
    return f;
  });
}
export const thingsOf = (e: Entry): Thing[] =>
  (e.things ?? []).map((t, i) => ({
    id: newId(`t${i}`),
    kind: t.kind,
    x: t.x ?? 0,
    z: t.z ?? 0,
    turn: t.turn ?? 0,
    size: t.size ?? 100,
    tall: t.tall ?? 100,
    raise: t.raise ?? 0,
    color: THING_COLOR,
  }));
