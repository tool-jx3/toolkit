import { type AssetImageRef, createAssetStore } from '@/core/assets';
import { asBool, asHex, asInt, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';
import { normalizeSecret, type Secret } from '@/core/vector/secret';
import { asImageRef } from '@/ui/DocImage';

export const TOOL_ID = 'overlay-cipher';
export const SHAPES = { wide: 1.6, square: 1, tall: 0.7 } as const;
export type SheetShape = keyof typeof SHAPES;
export interface OverlayDoc {
  secret: Secret;
  image: AssetImageRef | null;
  count: '2' | '3';
  shape: SheetShape;
  /** 長邊幾格 */
  cells: number;
  ink: string;
  /** 第一張紙的底；其他張都是透明的 */
  paper: string;
  /** 第一張也透明 */
  clear: boolean;
  /** 角落的記號 */
  marks: boolean;
  /** 每張紙下面的字，一行一張 */
  names: string;
  title: string;
  intro: string;
  done: string;
  seed: number;
}
export const initialDoc = (): OverlayDoc => ({
  secret: { kind: 'text', text: '別相信\n管家', emblem: 'key' },
  image: null,
  count: '2',
  shape: 'wide',
  cells: 110,
  ink: '#1b1b22',
  paper: '#f4efe0',
  clear: false,
  marks: true,
  names: '父親的那張\n母親的那張\n遺囑裡的那張',
  title: '兩張寫滿雜點的紙',
  intro: '兄妹各自收到一張透明的紙，上面只有密密麻麻的點。',
  done: '點和點對齊的一瞬間，字浮了出來。',
  seed: 1,
});
export function normalize(raw: unknown): OverlayDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  return {
    secret: normalizeSecret(d.secret, f.secret),
    image: asImageRef(d.image),
    count: asOneOf(d.count, ['2', '3'] as const, f.count),
    shape: asOneOf(d.shape, Object.keys(SHAPES) as SheetShape[], f.shape),
    cells: asInt(d.cells, f.cells, 40, 200),
    ink: asHex(d.ink, f.ink),
    paper: asHex(d.paper, f.paper),
    clear: asBool(d.clear, f.clear),
    marks: asBool(d.marks, f.marks),
    names: asText(d.names, f.names, 80),
    title: asText(d.title, f.title, 40),
    intro: asText(d.intro, f.intro, 300),
    done: asText(d.done, f.done, 300),
    seed: asInt(d.seed, 1, 1, 99999),
  };
}
export const tool = createDocTool<OverlayDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
export const assets = createAssetStore(TOOL_ID);
export const imageIds = (d: OverlayDoc) => [d.image?.id];
export const countOf = (d: Pick<OverlayDoc, 'count'>): 2 | 3 => (d.count === '3' ? 3 : 2);
/** 橫、直各幾格 */
export function gridOf(d: Pick<OverlayDoc, 'shape' | 'cells'>): [number, number] {
  const k = SHAPES[d.shape];
  return k >= 1 ? [d.cells, Math.round(d.cells / k)] : [Math.round(d.cells * k), d.cells];
}
export const nameOf = (d: Pick<OverlayDoc, 'names'>, i: number): string =>
  d.names.split('\n')[i]?.trim() || `第 ${i + 1} 張`;
