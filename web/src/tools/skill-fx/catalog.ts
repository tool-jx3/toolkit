/** 現成的特效（資料參考 TsubuNova，MIT）：零件、組合、精選、招式與光紋 */
import type { AssetImageRef } from '@/core/assets';
import {
  type Key,
  type Layer,
  normalizeLayer,
  normalizeLook,
  type Spell,
  type Timed,
} from '@/core/spellfx';
import { asArray, asRecord } from '@/core/storage';
import raw from './catalog.json';
import {
  type Fit,
  type Marks,
  normalizeMarks,
  normalizeSound,
  PLAIN_FIT,
  type Sound,
} from './rules';

export interface FxLayer extends Layer {
  sound: Sound;
  /** 貼在曲面上的圖（光紋是 'pic' 時） */
  image: AssetImageRef | null;
}
export interface FxSpell extends Omit<Spell, 'layers'> {
  layers: FxLayer[];
}
interface RawPattern {
  name: string;
  code: string;
}
export interface Part {
  id: string;
  name: string;
  kind: string;
  /** 縮圖用的時間 */
  at: number;
  span: number;
  duration: number;
  /** 高度以零件自己的中心為 0 */
  layers: readonly object[];
}
export interface Combo {
  id: string;
  name: string;
  at: number;
  items: readonly (readonly [part: string, fit: Partial<Fit>])[];
}
export interface Show {
  id: string;
  name: string;
  note?: string;
  span: number;
  focus: number;
  duration: number;
  seed: number;
  loop: boolean;
  look: object;
  marks: Marks | null;
  layers: readonly object[];
}
const data = raw as unknown as {
  patterns: Record<string, RawPattern>;
  kinds: { id: string; name: string }[];
  parts: Part[];
  combos: Combo[];
  shows: Show[];
  skills: Show[];
};
export const PATTERNS = data.patterns;
export const PATTERN_IDS = Object.keys(PATTERNS);
export const KINDS = data.kinds;
export const PARTS = data.parts;
export const COMBOS = data.combos;
export const SHOWS = data.shows;
export const SKILLS = data.skills;
const partMap = new Map(PARTS.map((p) => [p.id, p]));
export const partOf = (id: string): Part => partMap.get(id)!;
const byCode = new Map(Object.entries(PATTERNS).map(([id, p]) => [p.code, id]));
export const patternOfCode = (code: string) => byCode.get(code.trim());
/** 石頭才用得好看的光紋 */
export const isStone = (id: string) => id.startsWith('stone');

/** 這一層的光紋算式；沒有就是 null（圖片另外給） */
export function codeOf(l: Pick<Timed, 'pattern' | 'code'>): string | null {
  if (l.pattern === 'own') return l.code || null;
  return Object.hasOwn(PATTERNS, l.pattern) ? PATTERNS[l.pattern]!.code : null;
}
/** 存起來的關鍵點是一列一列的陣列 */
const keysOf = (rows: unknown): Partial<Key>[] =>
  asArray(rows).map((row) => {
    const [channel, at, value, ease, ...handles] = row as [
      Key['channel'],
      number,
      number,
      Key['ease'],
      ...number[],
    ];
    return { channel, at, value, ease, handles: handles as Key['handles'] };
  });
export function unpack(rows: readonly object[], name = ''): FxLayer[] {
  return rows.map((row, i) => {
    const d = asRecord(row);
    const l = normalizeLayer({ ...d, keys: keysOf(d.keys) }, i + 1);
    return { ...l, name, sound: normalizeSound(d.sound), image: null };
  });
}
export const spellOf = (s: Show): FxSpell => ({
  seed: s.seed,
  duration: s.duration,
  focus: s.focus,
  span: s.span,
  look: normalizeLook(s.look),
  layers: unpack(s.layers),
});
export const marksOf = (s: Show): Marks | null => normalizeMarks(s.marks, s.duration);
export const fitOf = (fit: Partial<Fit>): Fit => ({ ...PLAIN_FIT, ...fit });
