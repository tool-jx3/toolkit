import { withPolish } from '@/core/polish';
import { asBool, asHex, asInt, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';
import { CHARM_IDS, type CharmId, METALS, type Metal } from '@/core/vector/charms';
import { createRandom } from '@/core/vector/kit';

export const TOOL_ID = 'magic-gem';
export const CUTS = ['egg', 'round', 'heart', 'star', 'drop', 'diamond', 'hex'] as const;
export type Cut = (typeof CUTS)[number];
export const FRAMES = ['ring', 'wings', 'crown', 'claw', 'ribbon', 'vine'] as const;
export type FrameId = (typeof FRAMES)[number];
/** 頭像的背景 */
export const SCENES = ['rays', 'sky', 'charms', 'lace', 'plain'] as const;
export type Scene = (typeof SCENES)[number];
export interface GemDoc {
  name: string;
  cut: Cut;
  color: string;
  /** 緞帶、小珠子的顏色 */
  sub: string;
  frame: FrameId;
  metal: Metal;
  charm: CharmId;
  /** 寶石裡面也放象徵 */
  inside: boolean;
  /** 上面的象徵 */
  top: boolean;
  /** 項鍊 */
  chain: boolean;
  glow: number;
  /** 混濁 0～100 */
  taint: number;
  /** 這個數值叫什麼（混濁、侵蝕、理智…） */
  gauge: string;
  /** 分成幾階（含 0 與 100） */
  stages: number;
  taintColor: string;
  /** 透明的底，或深色的底 */
  back: 'none' | 'dark' | 'velvet';
  seed: number;
  /** 頭像的背景、要不要圓框、要不要寫名字 */
  scene: Scene;
  ring: boolean;
  label: boolean;
}
export const BACKS = ['none', 'velvet', 'dark'] as const;
export const initialDoc = (): GemDoc => ({
  name: '史黛拉的寶石',
  cut: 'egg',
  color: '#ee5a98',
  sub: '#8b5fd6',
  frame: 'wings',
  metal: 'gold',
  charm: 'star',
  inside: false,
  top: true,
  chain: false,
  glow: 60,
  taint: 20,
  gauge: '混濁',
  stages: 6,
  taintColor: '#1a0b24',
  back: 'velvet',
  seed: 1,
  scene: 'rays',
  ring: true,
  label: false,
});
export function normalize(raw: unknown): GemDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  return {
    name: asText(d.name, f.name, 24),
    cut: asOneOf(d.cut, CUTS, f.cut),
    color: asHex(d.color, f.color),
    sub: asHex(d.sub, f.sub),
    frame: asOneOf(d.frame, FRAMES, f.frame),
    metal: asOneOf(d.metal, METALS, f.metal),
    charm: asOneOf(d.charm, CHARM_IDS, f.charm),
    inside: asBool(d.inside, f.inside),
    top: asBool(d.top, f.top),
    chain: asBool(d.chain, f.chain),
    glow: asInt(d.glow, f.glow, 0, 100),
    taint: asInt(d.taint, f.taint, 0, 100),
    gauge: asText(d.gauge, f.gauge, 8),
    stages: asInt(d.stages, f.stages, 2, 11),
    taintColor: asHex(d.taintColor, f.taintColor),
    back: asOneOf(d.back, BACKS, f.back),
    seed: asInt(d.seed, 1, 1, 9999),
    scene: asOneOf(d.scene, SCENES, f.scene),
    ring: asBool(d.ring, f.ring),
    label: asBool(d.label, f.label),
  };
}
export const tool = createDocTool(
  withPolish<GemDoc>({ id: TOOL_ID, initial: initialDoc, normalize }),
);
/** 每一階的混濁程度 */
export const stageLevels = (n: number): number[] =>
  Array.from({ length: n }, (_, i) => Math.round((100 * i) / (n - 1)));

/** 抽一顆：寶石的顏色配一個搭得起來的副色 */
const PAIRS: readonly (readonly [string, string])[] = [
  ['#ee5a98', '#8b5fd6'],
  ['#4a90e2', '#f2b8d0'],
  ['#f0b429', '#e8743b'],
  ['#e0413f', '#f6c453'],
  ['#8b5fd6', '#5fd0c5'],
  ['#3fb68b', '#f0d264'],
  ['#5fd0e8', '#ffffff'],
  ['#f28cc0', '#7fd6f2'],
  ['#c23b8f', '#2f3b78'],
  ['#6d7bd9', '#f3d36b'],
  ['#f58a5b', '#7a4fc0'],
  ['#9ad04e', '#e86aa6'],
  ['#d7dff0', '#8fa4d8'],
  ['#2b2f4a', '#c9a0f0'],
];
type Drawn = Pick<
  GemDoc,
  'cut' | 'color' | 'sub' | 'frame' | 'metal' | 'charm' | 'inside' | 'top' | 'seed' | 'scene'
>;
export function drawGem(seed: number): Drawn {
  const r = createRandom(`gem-${seed}`);
  const [color, sub] = r.pick(PAIRS);
  return {
    color,
    sub,
    cut: r.pick(CUTS),
    frame: r.pick(FRAMES),
    metal: r.pick(METALS),
    charm: r.pick(CHARM_IDS),
    inside: r.next() < 0.4,
    top: r.next() < 0.75,
    seed: r.int(1, 9999),
    scene: r.pick(SCENES.filter((v) => v !== 'plain')),
  };
}
