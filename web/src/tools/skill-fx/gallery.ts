/** 挑特效的清單：順序就是縮圖大圖（thumbs.webp）裡的順序，改了要重拍（scripts/skill-fx-thumbs.mjs） */
import { spanOf } from './cast';
import {
  COMBOS,
  type FxSpell,
  KINDS,
  marksOf,
  PARTS,
  partOf,
  SHOWS,
  SKILLS,
  spellOf,
} from './catalog';
import { comboSpell, partSpell } from './fit';
import { fromCombo, fromPart, fromShow } from './model';
import { MOTION_LABEL } from './strings';

export type Shelf = 'show' | 'skill' | 'combo' | 'part';
export interface Sample {
  shelf: Shelf;
  id: string;
  name: string;
  /** 零件的分類 */
  kind?: string;
  note?: string;
  /** 搜尋用的字 */
  words: string;
  spell: () => FxSpell;
  /** 整個換上去的內容 */
  wear: () => ReturnType<typeof fromPart>;
  /** 縮圖：從第幾秒播到第幾秒，停在哪裡 */
  play: readonly [from: number, to: number, still: number];
}
/** 每一份只解開一次 */
function once<T>(make: () => T): () => T {
  let value: T | undefined;
  return () => {
    value ??= make();
    return value;
  };
}
const kindName = new Map(KINDS.map((k) => [k.id, k.name]));
const motionsOf = (rows: readonly object[]) =>
  [
    ...new Set(
      (rows as { motion: keyof typeof MOTION_LABEL }[]).map((l) => MOTION_LABEL[l.motion]),
    ),
  ].join(' ');
export const SAMPLES: readonly Sample[] = [
  ...SHOWS.map(
    (s): Sample => ({
      shelf: 'show',
      id: s.id,
      name: s.name,
      words: `${s.name} 精選 ${motionsOf(s.layers)}`,
      spell: once(() => spellOf(s)),
      wear: () => fromShow(s),
      play: [0, s.duration, s.duration * 0.45],
    }),
  ),
  ...SKILLS.map((s): Sample => {
    /* 招式的縮圖只播命中的那一段，靠近一點看 */
    const [from, to] = spanOf(marksOf(s)!, 'hit');
    return {
      shelf: 'skill',
      id: s.id,
      name: s.name,
      note: s.note,
      words: `${s.name} 招式 ${s.note ?? ''}`,
      spell: once(() => ({ ...spellOf(s), span: 330, focus: 24 })),
      wear: () => fromShow(s),
      play: [from, to, from + (to - from) * 0.27],
    };
  }),
  ...COMBOS.map((c): Sample => {
    const parts = c.items.map(([id]) => partOf(id));
    const spell = once(() => comboSpell(c));
    return {
      shelf: 'combo',
      id: c.id,
      name: c.name,
      words: `${c.name} 組合 ${parts.map((p) => p.name).join(' ')}`,
      note: parts.map((p) => p.name).join('、'),
      spell,
      wear: () => fromCombo(c),
      play: [0, Math.max(...parts.map((p) => p.duration)), c.at],
    };
  }),
  ...PARTS.map(
    (p): Sample => ({
      shelf: 'part',
      id: p.id,
      name: p.name,
      kind: kindName.get(p.kind) ?? p.kind,
      words: `${p.name} ${kindName.get(p.kind) ?? ''} ${motionsOf(p.layers)}`,
      spell: once(() => partSpell(p)),
      wear: () => fromPart(p),
      play: [0, p.duration, p.at],
    }),
  ),
];
export const SHEET_COLUMNS = 10;
export const SHEET_ROWS = Math.ceil(SAMPLES.length / SHEET_COLUMNS);
