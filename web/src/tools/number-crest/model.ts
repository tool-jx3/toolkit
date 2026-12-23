import { withPolish } from '@/core/polish';
import {
  asBool,
  asHex,
  asInt,
  asNumber,
  asOneOf,
  asRecord,
  asText,
  createDocTool,
} from '@/core/storage';
import { FOLDS, type Fold, toDigits } from './walk';

export const TOOL_ID = 'number-crest';
export const STYLES = ['line', 'ribbon', 'petal', 'bead'] as const;
export type Style = (typeof STYLES)[number];
export const FRAMES = [
  'none',
  'ring',
  'double',
  'thick',
  'snow',
  'hex',
  'octagon',
  'diamond',
  'square',
  'rope',
  'shield',
] as const;
export type Frame = (typeof FRAMES)[number];
export const CORES = ['none', 'dot', 'ring', 'flower', 'star'] as const;
export type Core = (typeof CORES)[number];
export const MAX_LIST = 40;
export interface CrestDoc {
  number: string;
  title: string;
  fold: Fold;
  style: Style;
  frame: Frame;
  /** 正中間的圖案（只是裝飾） */
  core: Core;
  weight: number;
  round: number;
  ink: string;
  paper: string;
  clear: boolean;
  /** 紋章反白：外框裡面塗滿 */
  invert: boolean;
  caption: boolean;
  list: string;
  questions: number;
  seed: number;
}
export const initialDoc = (): CrestDoc => ({
  number: '739184620517',
  title: '霧原家的家徽',
  fold: 'd6',
  style: 'ribbon',
  frame: 'double',
  core: 'flower',
  weight: 22,
  round: 60,
  ink: '#1d2436',
  paper: '#f4efe3',
  clear: false,
  invert: false,
  caption: true,
  list: ['102396', '102397', '120396', '409618', '777123', '314159', '505076', '918273'].join('\n'),
  questions: 4,
  seed: 5,
});
export function normalize(raw: unknown): CrestDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  return {
    number: asText(d.number, f.number, 40),
    title: asText(d.title, f.title, 40),
    fold: asOneOf(d.fold, FOLDS, f.fold),
    style: asOneOf(d.style, STYLES, f.style),
    frame: asOneOf(d.frame, FRAMES, f.frame),
    core: asOneOf(d.core, CORES, f.core),
    weight: asNumber(d.weight, f.weight, 8, 60),
    round: asNumber(d.round, f.round, 0, 100),
    ink: asHex(d.ink, f.ink),
    paper: asHex(d.paper, f.paper),
    clear: asBool(d.clear, f.clear),
    invert: asBool(d.invert, f.invert),
    caption: asBool(d.caption, f.caption),
    list: asText(d.list, f.list, 2000),
    questions: asInt(d.questions, f.questions, 1, 6),
    seed: asInt(d.seed, f.seed, 1, 99999),
  };
}
export const tool = createDocTool(
  withPolish<CrestDoc>({ id: TOOL_ID, initial: initialDoc, normalize }),
);
export const listOf = (d: Pick<CrestDoc, 'list'>): string[] =>
  d.list
    .split(/\n/)
    .map((v) => v.trim())
    .filter((v) => toDigits(v))
    .slice(0, MAX_LIST);
