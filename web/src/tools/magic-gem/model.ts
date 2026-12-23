import { asBool, asHex, asInt, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';
import { CHARM_IDS, type CharmId } from '@/core/vector/charms';

export const TOOL_ID = 'magic-gem';
export const CUTS = ['egg', 'round', 'heart', 'star', 'drop', 'diamond', 'hex'] as const;
export type Cut = (typeof CUTS)[number];
export const FRAMES = ['ring', 'wings', 'crown', 'claw', 'ribbon', 'vine'] as const;
export type FrameId = (typeof FRAMES)[number];
export const METALS = ['gold', 'silver', 'rose', 'black'] as const;
export type Metal = (typeof METALS)[number];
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
  };
}
export const tool = createDocTool<GemDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
/** 每一階的混濁程度 */
export const stageLevels = (n: number): number[] =>
  Array.from({ length: n }, (_, i) => Math.round((100 * i) / (n - 1)));
