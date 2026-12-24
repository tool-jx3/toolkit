import {
  asArray,
  asBool,
  asInt,
  asOneOf,
  asRecord,
  asText,
  createDocTool,
  type DocTool,
} from '@/core/storage';
import { createRandom } from '@/core/timeline/random';

export const TOOL_ID = 'photofit';
/** 滑桿：0～100，50 是普通 */
export const NUMS = [
  'faceW',
  'faceL',
  'jaw',
  'chin',
  'cheek',
  'skin',
  'age',
  'eyeSize',
  'eyeGap',
  'eyeTilt',
  'browH',
  'browTilt',
  'browThick',
  'noseL',
  'noseW',
  'mouthW',
  'lipT',
  'mouthCurve',
  'earSize',
  'hairTone',
  'neck',
] as const;
export type NumKey = (typeof NUMS)[number];
export const PARTS = {
  hair: [
    'bald',
    'buzz',
    'receding',
    'side',
    'center',
    'slick',
    'messy',
    'fringe',
    'bob',
    'long',
    'longpart',
    'wavy',
    'afro',
    'pony',
    'twin',
    'bun',
    'mohawk',
  ],
  eyes: ['almond', 'round', 'narrow', 'hooded', 'droopy', 'single', 'sleepy'],
  brows: ['natural', 'straight', 'arched', 'thin', 'bushy', 'joined'],
  nose: ['straight', 'button', 'hooked', 'broad', 'thin', 'broken'],
  mouth: ['plain', 'thin', 'full', 'bow', 'open', 'smirk'],
  beard: ['none', 'stubble', 'mustache', 'handlebar', 'goatee', 'chinstrap', 'full', 'long'],
  glasses: ['none', 'round', 'square', 'half', 'sun', 'patch', 'monocle'],
  hat: ['none', 'fedora', 'cap', 'beanie', 'hood', 'band'],
  cover: ['none', 'mask', 'scarf'],
  clothes: ['tee', 'shirt', 'suit', 'turtle', 'hoodie', 'coat'],
} as const;
export type PartKey = keyof typeof PARTS;
export const PART_KEYS = Object.keys(PARTS) as PartKey[];
export const MARKS = [
  'scarBrow',
  'scarCheek',
  'scarLip',
  'scarHead',
  'stitches',
  'burn',
  'moleEye',
  'moleMouth',
  'moleCheek',
  'freckles',
  'tattoo',
  'earring',
] as const;
export type Mark = (typeof MARKS)[number];
export type Face = Record<NumKey, number> & {
  -readonly [K in PartKey]: (typeof PARTS)[K][number];
} & {
  marks: Mark[];
};
export const STYLES = ['pencil', 'charcoal', 'ink', 'computer', 'strips'] as const;
export type Style = (typeof STYLES)[number];
export const MOODS = ['plain', 'afraid', 'fond'] as const;
export type Mood = (typeof MOODS)[number];
export interface Witness {
  name: string;
  /** 記得多準 0～100 */
  memory: number;
  mood: Mood;
  /** 證詞；空著就照他記得的樣子自動寫 */
  words: string;
}
export const SHEETS = ['police', 'wanted', 'missing'] as const;
export type SheetKind = (typeof SHEETS)[number];
export interface FitDoc {
  seed: number;
  face: Face;
  style: Style;
  sheet: SheetKind;
  /** 空著用樣式的 */
  heading: string;
  caseNo: string;
  who: string;
  info: string;
  note: string;
  sign: string;
  stamp: boolean;
  /** 舊舊的紙 */
  worn: boolean;
  witnesses: Witness[];
}
export const plainFace = (): Face => ({
  ...(Object.fromEntries(NUMS.map((k) => [k, 50])) as Record<NumKey, number>),
  hair: 'side',
  eyes: 'almond',
  brows: 'natural',
  nose: 'straight',
  mouth: 'plain',
  beard: 'none',
  glasses: 'none',
  hat: 'none',
  cover: 'none',
  clothes: 'coat',
  marks: [],
});
export const initialDoc = (): FitDoc => ({
  seed: 12,
  face: {
    ...plainFace(),
    faceL: 62,
    jaw: 60,
    cheek: 66,
    age: 46,
    skin: 30,
    eyeTilt: 58,
    eyeSize: 42,
    browTilt: 64,
    mouthCurve: 40,
    noseL: 60,
    hairTone: 78,
    hair: 'messy',
    eyes: 'hooded',
    nose: 'hooked',
    mouth: 'thin',
    beard: 'stubble',
    marks: ['scarBrow', 'moleMouth'],
  },
  style: 'pencil',
  sheet: 'police',
  heading: '',
  caseNo: '1224-07',
  who: '身分不明的男子',
  info: '身高：約 178 公分\n年齡：30～40 歲\n出沒地點：河岸舊倉庫\n最後目擊：週四 23:40',
  note: '左手一直插在口袋裡。如有線索請聯絡承辦人，請勿自行接近。',
  sign: '承辦 林',
  stamp: true,
  worn: true,
  witnesses: [
    { name: '便利商店店員', memory: 80, mood: 'plain', words: '' },
    { name: '夜跑的鄰居', memory: 45, mood: 'afraid', words: '' },
    { name: '酒館老闆娘', memory: 55, mood: 'fond', words: '' },
  ],
});
function readFace(raw: unknown): Face {
  const r = asRecord(raw);
  const b = plainFace();
  const out = { ...b };
  for (const k of NUMS) out[k] = asInt(r[k], b[k], 0, 100);
  for (const k of PART_KEYS)
    (out as Record<string, unknown>)[k] = asOneOf(r[k], PARTS[k] as readonly string[], b[k]);
  out.marks = MARKS.filter((m) => asArray(r.marks).includes(m));
  return out;
}
export function normalize(raw: unknown): FitDoc {
  const d = asRecord(raw);
  const b = initialDoc();
  const list = asArray(d.witnesses);
  return {
    seed: asInt(d.seed, b.seed, 1, 99999),
    face: d.face ? readFace(d.face) : b.face,
    style: asOneOf(d.style, STYLES, b.style),
    sheet: asOneOf(d.sheet, SHEETS, b.sheet),
    heading: asText(d.heading, '', 20),
    caseNo: asText(d.caseNo, b.caseNo, 24),
    who: asText(d.who, b.who, 30),
    info: asText(d.info, b.info, 400),
    note: asText(d.note, b.note, 300),
    sign: asText(d.sign, b.sign, 16),
    stamp: asBool(d.stamp, b.stamp),
    worn: asBool(d.worn, b.worn),
    witnesses: b.witnesses.map((w, i) => {
      const r = asRecord(list[i]);
      return {
        name: asText(r.name, list.length ? '' : w.name, 20),
        memory: asInt(r.memory, w.memory, 0, 100),
        mood: asOneOf(r.mood, MOODS, w.mood),
        words: asText(r.words, '', 300),
      };
    }),
  };
}
export const tool: DocTool<FitDoc> = createDocTool<FitDoc>({
  id: TOOL_ID,
  initial: initialDoc,
  normalize,
});

/* ---------- 隨機與目擊者 ---------- */
export function randomFace(seed: number): Face {
  const r = createRandom(`face-${seed}`);
  const f = plainFace();
  /* 兩個亂數平均：大多數接近普通，偶爾很極端 */
  for (const k of NUMS) f[k] = Math.round(((r.next() + r.next()) / 2) * 100);
  const pick = <T>(list: readonly T[]) => list[r.int(0, list.length - 1)]!;
  for (const k of ['hair', 'eyes', 'brows', 'nose', 'mouth', 'clothes'] as const)
    (f as Record<string, unknown>)[k] = pick(PARTS[k] as readonly string[]);
  if (r.next() < 0.42) f.beard = pick(PARTS.beard);
  if (r.next() < 0.28) f.glasses = pick(PARTS.glasses);
  if (r.next() < 0.18) f.hat = pick(PARTS.hat);
  if (r.next() < 0.05) f.cover = pick(PARTS.cover);
  const long = ['bob', 'long', 'longpart', 'wavy', 'pony', 'twin', 'bun'].includes(f.hair);
  if (long && r.next() < 0.85) f.beard = 'none';
  f.marks = MARKS.filter(() => r.next() < 0.1);
  return f;
}
/** 目擊者記得的樣子：記得越不準，滑桿偏得越多、零件越容易記錯；害怕的人會畫得比較兇 */
export function remember(face: Face, w: Pick<Witness, 'memory' | 'mood'>, seed: number): Face {
  const r = createRandom(`witness-${seed}`);
  const off = 1 - w.memory / 100;
  const f: Face = { ...face, marks: [...face.marks] };
  for (const k of NUMS) {
    const shift = r.signed() * off * 62;
    f[k] = Math.round(Math.min(100, Math.max(0, face[k] + shift)));
  }
  /* 帽子、眼鏡這種大的東西比較不會記錯 */
  const chance: Record<PartKey, number> = {
    hair: 0.45,
    eyes: 0.8,
    brows: 0.8,
    nose: 0.75,
    mouth: 0.75,
    beard: 0.4,
    glasses: 0.22,
    hat: 0.18,
    cover: 0.08,
    clothes: 0.6,
  };
  for (const k of PART_KEYS) {
    const [roll, at] = [r.next(), r.next()];
    if (roll >= off * chance[k]) continue;
    const others = (PARTS[k] as readonly string[]).filter((v) => v !== face[k]);
    (f as Record<string, unknown>)[k] = others[Math.floor(at * others.length)];
  }
  f.marks = MARKS.filter((m) => {
    const roll = r.next();
    return face.marks.includes(m) ? roll > off * 0.7 : roll < off * 0.08;
  });
  const lean = (k: NumKey, to: number, by: number) => {
    f[k] = Math.round(f[k] + (to - f[k]) * by);
  };
  if (w.mood === 'afraid') {
    lean('browTilt', 100, 0.6);
    lean('eyeTilt', 90, 0.4);
    lean('mouthCurve', 5, 0.5);
    lean('jaw', 90, 0.35);
    lean('browThick', 90, 0.35);
    lean('cheek', 90, 0.35);
  } else if (w.mood === 'fond') {
    lean('eyeSize', 90, 0.45);
    lean('mouthCurve', 80, 0.5);
    lean('age', 20, 0.45);
    lean('browTilt', 40, 0.4);
    lean('cheek', 35, 0.4);
    lean('noseW', 35, 0.3);
  }
  return f;
}
