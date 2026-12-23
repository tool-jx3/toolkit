/** 手勢（規格 3.5） */
import type { Fingers } from './skeleton';

const make = (
  thumb: number,
  index: number,
  middle: number,
  ring: number,
  pinky: number,
  spread = 20,
  hook = 0,
): Fingers => ({ thumb, index, middle, ring, pinky, spread, hook });

export const HANDS = {
  relax: make(15, 22, 28, 32, 36, 15),
  open: make(-15, 2, 0, 2, 4, 80),
  flat: make(20, 0, 0, 0, 0, 0),
  fist: make(100, 100, 100, 100, 100, 0),
  grip: make(92, 80, 80, 80, 80, 0),
  loose: make(60, 48, 52, 56, 60, 5),
  point: make(90, 0, 98, 100, 100, 0),
  trigger: make(80, 34, 86, 88, 90, 0),
  peace: make(100, 0, 0, 100, 100, 75),
  three: make(100, 0, 0, 0, 100, 60),
  four: make(100, 0, 0, 0, 0, 70),
  one: make(100, 0, 100, 100, 100, 0),
  thumb: make(-100, 98, 100, 100, 100, 0),
  gun: make(-90, 0, 0, 100, 100, 0),
  rock: make(100, 0, 100, 100, 0, 30),
  call: make(-90, 100, 100, 100, 0, 30),
  ok: make(62, 58, 12, 6, 2, 60),
  pinch: make(66, 62, 66, 72, 78, 10),
  heart: make(40, 66, 98, 100, 100, 0),
  claw: make(-10, 40, 40, 40, 40, 90, 100),
  cup: make(35, 40, 40, 42, 44, 10),
  seal: make(80, 0, 0, 96, 98, 0),
  snap: make(80, 45, 66, 90, 96, 10),
} as const satisfies Record<string, Fingers>;
export type HandShape = keyof typeof HANDS;
export const HAND_SHAPES = Object.keys(HANDS) as HandShape[];
export const hand = (s: HandShape): Fingers => ({ ...HANDS[s] });
/** 現在的手指剛好是哪一種手勢；自己調過的是 null */
export const shapeOf = (f: Fingers): HandShape | null =>
  HAND_SHAPES.find((s) =>
    (Object.keys(HANDS[s]) as (keyof Fingers)[]).every((k) => HANDS[s][k] === f[k]),
  ) ?? null;
