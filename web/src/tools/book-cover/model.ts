import { type AssetImageRef, createAssetStore } from '@/core/assets';
import { withPolish } from '@/core/polish';
import { asHex, asInt, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';
import { EMBLEM_IDS, type EmblemId } from '@/core/vector/emblems';
import { asImageRef } from '@/ui/DocImage';
import { PRESETS } from './strings';

export const TOOL_ID = 'book-cover';
export const KINDS = ['tome', 'novel', 'journal', 'kids', 'magazine', 'notebook'] as const;
export type Kind = (typeof KINDS)[number];
/** 每一種書要填的字（也是換種類時各自的範例） */
export interface BookText {
  title: string;
  sub: string;
  author: string;
  publisher: string;
  /** 書腰、目錄、標題列、期數…（每種用法不同，看 strings.ts 的 FIELDS） */
  extra: string;
  blurb: string;
}
export interface BookDoc extends BookText {
  kind: Kind;
  color: string;
  accent: string;
  emblem: EmblemId;
  image: AssetImageRef | null;
  /** 書脊的厚度（圖上的 px） */
  thick: number;
  wear: number;
  seed: number;
}
export const initialDoc = (): BookDoc => ({ kind: 'tome', ...PRESETS.tome, image: null, seed: 1 });
export function normalize(raw: unknown): BookDoc {
  const d = asRecord(raw);
  const kind = asOneOf(d.kind, KINDS, 'tome');
  const f = PRESETS[kind];
  return {
    kind,
    title: asText(d.title, f.title, 40),
    sub: asText(d.sub, f.sub, 60),
    author: asText(d.author, f.author, 40),
    publisher: asText(d.publisher, f.publisher, 40),
    extra: asText(d.extra, f.extra, 300),
    blurb: asText(d.blurb, f.blurb, 400),
    color: asHex(d.color, f.color),
    accent: asHex(d.accent, f.accent),
    emblem: asOneOf(d.emblem, EMBLEM_IDS, f.emblem),
    image: asImageRef(d.image),
    thick: asInt(d.thick, f.thick, 24, 260),
    wear: asInt(d.wear, f.wear, 0, 100),
    seed: asInt(d.seed, 1, 1, 99999),
  };
}
export const tool = createDocTool(
  withPolish<BookDoc>({ id: TOOL_ID, initial: initialDoc, normalize }),
);
export const assets = createAssetStore(TOOL_ID);
export const imageIds = (d: BookDoc) => [d.image?.id];
/** 換種類：還沒改過的欄位換成新種類的範例，改過的留著 */
export function changeKind(d: BookDoc, kind: Kind): void {
  const [from, to] = [PRESETS[d.kind], PRESETS[kind]];
  const texts = ['title', 'sub', 'author', 'publisher', 'extra', 'blurb'] as const;
  for (const k of texts) if (d[k] === from[k]) d[k] = to[k];
  Object.assign(d, { kind, color: to.color, accent: to.accent, thick: to.thick, wear: to.wear });
  if (d.emblem === from.emblem) d.emblem = to.emblem;
}
