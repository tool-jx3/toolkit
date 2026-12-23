import { withPolish } from '@/core/polish';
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
import { CHARM_IDS, type CharmId } from '@/core/vector/charms';
import { createRandom } from '@/core/vector/kit';

export const TOOL_ID = 'mascot-maker';
export const BODIES = ['sit', 'bean', 'float', 'round'] as const;
export const EARS = ['cat', 'rabbit', 'fox', 'bear', 'lop', 'horn', 'leaf', 'none'] as const;
export const TAILS = ['cat', 'fox', 'puff', 'dragon', 'ribbon', 'none'] as const;
export const WINGS = ['none', 'feather', 'bat', 'fairy'] as const;
export const EYES = ['round', 'sparkle', 'button', 'slit'] as const;
export const PATTERNS = ['plain', 'belly', 'mask', 'spots', 'stripes', 'socks'] as const;
export const WEARS = ['ribbon', 'bell', 'scarf', 'cape', 'none'] as const;
export const HATS = ['none', 'crown', 'witch', 'flower', 'halo', 'bow'] as const;
export const MARKS = ['forehead', 'chest', 'none'] as const;
export const FACES = [
  'smile',
  'plain',
  'joy',
  'angry',
  'sad',
  'shock',
  'smug',
  'wink',
  'blank',
] as const;
export type FaceId = (typeof FACES)[number];
export interface MascotLook {
  body: (typeof BODIES)[number];
  ears: (typeof EARS)[number];
  tail: (typeof TAILS)[number];
  wings: (typeof WINGS)[number];
  eyes: (typeof EYES)[number];
  pattern: (typeof PATTERNS)[number];
  wear: (typeof WEARS)[number];
  hat: (typeof HATS)[number];
  mark: (typeof MARKS)[number];
  charm: CharmId;
  fur: string;
  second: string;
  accent: string;
  iris: string;
  /** 貼紙那樣的白邊 */
  outline: boolean;
}
export interface MascotDoc extends MascotLook {
  name: string;
  /** 語尾：句子最後加上去 */
  ending: string;
  lines: string[];
  face: FaceId;
  seed: number;
}
export const MAX_LINES = 5;
export const initialDoc = (): MascotDoc => ({
  body: 'sit',
  ears: 'fox',
  tail: 'fox',
  wings: 'feather',
  eyes: 'round',
  pattern: 'belly',
  wear: 'ribbon',
  hat: 'none',
  mark: 'forehead',
  charm: 'star',
  fur: '#fdf6f0',
  second: '#f7b8cd',
  accent: '#8b5fd6',
  iris: '#d6336c',
  outline: false,
  name: '莫菲',
  ending: '莫',
  lines: ['和我簽下契約吧！', '你有什麼願望？', '你沒問，所以我沒說。'],
  face: 'smile',
  seed: 1,
});
export function normalize(raw: unknown): MascotDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  return {
    body: asOneOf(d.body, BODIES, f.body),
    ears: asOneOf(d.ears, EARS, f.ears),
    tail: asOneOf(d.tail, TAILS, f.tail),
    wings: asOneOf(d.wings, WINGS, f.wings),
    eyes: asOneOf(d.eyes, EYES, f.eyes),
    pattern: asOneOf(d.pattern, PATTERNS, f.pattern),
    wear: asOneOf(d.wear, WEARS, f.wear),
    hat: asOneOf(d.hat, HATS, f.hat),
    mark: asOneOf(d.mark, MARKS, f.mark),
    charm: asOneOf(d.charm, CHARM_IDS, f.charm),
    fur: asHex(d.fur, f.fur),
    second: asHex(d.second, f.second),
    accent: asHex(d.accent, f.accent),
    iris: asHex(d.iris, f.iris),
    outline: asBool(d.outline, f.outline),
    name: asText(d.name, f.name, 16),
    ending: asText(d.ending, f.ending, 6),
    lines: Array.isArray(d.lines)
      ? asArray(d.lines)
          .slice(0, MAX_LINES)
          .map((v) => asText(v, '', 40))
      : f.lines,
    face: asOneOf(d.face, FACES, f.face),
    seed: asInt(d.seed, 1, 1, 99999),
  };
}
export const tool = createDocTool(
  withPolish<MascotDoc>({ id: TOOL_ID, initial: initialDoc, normalize }),
);

/** 毛色：毛、第二色、飾品、眼睛 */
export const COATS: readonly (readonly [string, string, string, string, string])[] = [
  ['白與粉紅', '#fdf6f0', '#f7b8cd', '#8b5fd6', '#d6336c'],
  ['黑貓', '#2f2a3d', '#6b5a8c', '#f2c14e', '#f0b429'],
  ['奶茶', '#f1d6b4', '#fff7ea', '#e2647d', '#6b4226'],
  ['薄荷', '#c9f0e1', '#ffffff', '#f58ba4', '#1c8f7a'],
  ['天空', '#cfe4fb', '#ffffff', '#f6c343', '#2f6fd6'],
  ['紫藤', '#d9c9f5', '#fff6fb', '#f2719f', '#7a3fd0'],
  ['蜜柑', '#ffc078', '#fff4e0', '#4fae8a', '#a34a12'],
  ['灰燼', '#b9bcc8', '#e9ebf2', '#c0392b', '#c0392b'],
];
export function shuffle(d: MascotDoc): void {
  d.seed = (d.seed % 99999) + 1;
  const r = createRandom(`mascot-${d.seed}`);
  d.body = r.pick(BODIES);
  d.ears = r.pick(EARS);
  d.tail = r.pick(TAILS);
  d.wings = r.pick(WINGS);
  d.eyes = r.pick(EYES);
  d.pattern = r.pick(PATTERNS);
  d.wear = r.pick(WEARS);
  d.hat = r.pick(HATS);
  d.mark = r.pick(MARKS);
  d.charm = r.pick(CHARM_IDS);
  [, d.fur, d.second, d.accent, d.iris] = r.pick(COATS);
}
