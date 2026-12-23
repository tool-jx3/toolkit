/** 文字裝飾產生器的存檔：現在這一個（可以復原）；收藏與最近複製另外存 */
import { asBool, asInt, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';
import { cleanArt } from '@/core/textart';
import { createTextShelf } from '@/ui/TextShelf';
import { MOTIFS } from './motifs';
import { KINDS, LETTERS, LIMITS, MAX_TEXT, type Recipe, render } from './rules';

export const TOOL_ID = 'text-deco';
export const MAX_ART = 1200;
export const PAGE = 10;
export const MAX_COUNT = 80;

/** 一個裝飾：排好的文字與它的設定。文字可以自己改，所以兩個都存 */
export interface Piece {
  recipe: Recipe;
  art: string;
}
export interface DecoDoc extends Piece {
  /** 清單從第幾個開始 */
  from: number;
}
export const initialRecipe = (): Recipe => ({
  kind: 'banner',
  motif: 'star',
  text: '第一幕',
  letters: 'plain',
  spaced: false,
  width: 14,
  rows: 5,
  density: 3,
  emoji: false,
  common: false,
  seed: 1,
});
export const pieceOf = (recipe: Recipe): Piece => ({ recipe, art: render(recipe) });
export const initialDoc = (): DecoDoc => ({ ...pieceOf(initialRecipe()), from: 1 });
const SEEDS = 1e9;
export function asRecipe(raw: unknown): Recipe {
  const o = asRecord(raw);
  const d = initialRecipe();
  return {
    kind: asOneOf(o.kind, KINDS, d.kind),
    motif: asOneOf(o.motif, MOTIFS, d.motif),
    text: asText(o.text, d.text, MAX_TEXT),
    letters: asOneOf(o.letters, LETTERS, d.letters),
    spaced: asBool(o.spaced, d.spaced),
    width: asInt(o.width, d.width, ...LIMITS.width),
    rows: asInt(o.rows, d.rows, ...LIMITS.rows),
    density: asInt(o.density, d.density, ...LIMITS.density),
    emoji: asBool(o.emoji, d.emoji),
    common: asBool(o.common, d.common),
    seed: asInt(o.seed, d.seed, 0, SEEDS),
  };
}
export function asPiece(raw: unknown): Piece {
  const o = asRecord(raw);
  const recipe = asRecipe(o.recipe);
  const art = cleanArt(typeof o.art === 'string' ? o.art : '', MAX_ART, 12);
  return { recipe, art: art || render(recipe) };
}
export const tool = createDocTool<DecoDoc>({
  id: TOOL_ID,
  initial: initialDoc,
  normalize: (raw) => ({ ...asPiece(raw), from: asInt(asRecord(raw).from, 1, 0, SEEDS) }),
});
/** 改設定，文字跟著重排 */
export const setRecipe = (over: Partial<Recipe>): void =>
  tool.edit((d) => {
    Object.assign(d.recipe, over);
    d.art = render(d.recipe);
  });
export const pick = (p: Piece): void =>
  tool.edit((d) => {
    d.recipe = p.recipe;
    d.art = p.art;
  });
export const { shelf, useCopy, Actions, Panel } = createTextShelf<Piece>({
  id: `${TOOL_ID}:shelf`,
  fileName: '文字裝飾收藏.txt',
  textOf: (p) => p.art,
  asItem: asPiece,
  fromText: (t) => ({ recipe: initialRecipe(), art: cleanArt(t, MAX_ART, 12) }),
});
