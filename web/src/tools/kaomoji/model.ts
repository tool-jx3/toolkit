/** 顏文字製作器的存檔：正在做的這一個（可以復原）、收藏與最近複製的（另外存，不跟著復原） */
import {
  asArray,
  asBool,
  asOneOf,
  asRecord,
  asText,
  createDocTool,
  createPreviewStore,
} from '@/core/storage';
import { isCommon } from '@/core/textart';
import { createTextShelf } from '@/ui/TextShelf';
import {
  CHEEKS,
  EARS,
  GENRES,
  type Genre,
  MOODS,
  type Mood,
  POSES,
  SAME_EYES,
  type SameEyes,
  SHELLS,
  TOPS,
} from './parts';
import { compose, type Face, type Head, MAX_TEXT, makeFace, makeHead, parse } from './rules';

export const TOOL_ID = 'kaomoji';

function asHead(raw: unknown, base: Head): Head {
  const h = asRecord(raw);
  const eyes = asArray(h.eyes);
  const keyOf = (list: readonly { key: string }[], v: unknown, spare: string) =>
    asOneOf(
      v,
      list.map((p) => p.key),
      spare,
    );
  return {
    shell: keyOf(SHELLS, h.shell, base.shell),
    ears: keyOf(EARS, h.ears, base.ears),
    top: asOneOf(
      h.top,
      TOPS.map((t) => t.text as string),
      base.top,
    ),
    cheeks: keyOf(CHEEKS, h.cheeks, base.cheeks),
    eyes: [asText(eyes[0], base.eyes[0], 8), asText(eyes[1], base.eyes[1], 8)],
    mouth: asText(h.mouth, base.mouth, 12),
    gap: asBool(h.gap, base.gap),
    pad: asBool(h.pad, base.pad),
    raw: typeof h.raw === 'string' ? asText(h.raw, '', MAX_TEXT) : null,
  };
}
export function asFace(raw: unknown): Face {
  const f = asRecord(raw);
  const d = makeFace();
  const deco = asText(f.deco, d.deco, 60);
  return {
    a: asHead(f.a, d.a),
    b: asHead(f.b, d.b),
    pose: asOneOf(
      f.pose,
      POSES.map((p) => p.id),
      d.pose,
    ),
    deco: deco.includes('%') ? deco : d.deco,
  };
}
export interface KaomojiDoc {
  face: Face;
}
export const initialDoc = (): KaomojiDoc => ({
  face: makeFace({
    a: makeHead({ ears: 'ᐢ', cheeks: '⸝⸝', eyes: ['•', '•'], mouth: 'ᴗ', gap: true }),
    pose: 'dice',
  }),
});
export const tool = createDocTool<KaomojiDoc>({
  id: TOOL_ID,
  initial: initialDoc,
  normalize: (raw) => {
    const d = asRecord(raw);
    return { face: d.face === undefined ? initialDoc().face : asFace(d.face) };
  },
});

export const pickFace = (f: Face): void =>
  tool.edit((d) => {
    d.face = f;
  });
/** 收藏與最近複製：另外一份存檔 */
export const { shelf, useCopy, Actions, Panel } = createTextShelf<Face>({
  id: `${TOOL_ID}:shelf`,
  fileName: '顏文字收藏.txt',
  textOf: compose,
  asItem: asFace,
  fromText: parse,
});

/** 「找一個」的條件（不列入復原） */
export interface Finder {
  genre: Genre;
  mood: Mood | 'all';
  common: boolean;
  /** 「只有五官」整批用的眼睛 */
  eyes: SameEyes | 'any';
  seed: number;
  count: number;
}
export const PAGE = 12;
export const MAX_COUNT = 96;
export const useFinder = createPreviewStore<Finder>(TOOL_ID, {
  genre: 'plain',
  mood: 'all',
  common: false,
  eyes: SAME_EYES[0],
  seed: 1,
  count: PAGE,
});
/** 存檔可能被改壞：用之前整理一次 */
export const asFinder = (d: Finder): Finder => {
  const eyes = asOneOf(d.eyes, ['any', ...SAME_EYES] as const, SAME_EYES[0]);
  return {
    genre: asOneOf(d.genre, GENRES, 'plain'),
    mood: asOneOf(d.mood, ['all', ...MOODS] as const, 'all'),
    common: d.common === true,
    eyes: d.common === true && !isCommon(eyes) ? SAME_EYES[0] : eyes,
    seed: Number.isSafeInteger(d.seed) ? d.seed : 1,
    count: Number.isSafeInteger(d.count) ? Math.min(MAX_COUNT, Math.max(PAGE, d.count)) : PAGE,
  };
};
