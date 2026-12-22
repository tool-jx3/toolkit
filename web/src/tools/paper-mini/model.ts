import { type AssetImageRef, createAssetStore } from '@/core/assets';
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
import { asImageRef } from '@/ui/DocImage';

export const TOOL_ID = 'paper-mini';
export const MAX_MINIS = 40;
export const BACKS = ['mirror', 'shadow', 'image', 'none'] as const;
export interface Mini {
  id: string;
  name: string;
  image: AssetImageRef | null;
  back: (typeof BACKS)[number];
  backImage: AssetImageRef | null;
  /** 立繪的高度（公釐） */
  height: number;
  copies: number;
}
export const PAPERS = {
  a4: { width: 210, height: 297 },
  a3: { width: 297, height: 420 },
  letter: { width: 215.9, height: 279.4 },
} as const;
export interface MiniDoc {
  minis: Mini[];
  paper: keyof typeof PAPERS;
  landscape: boolean;
  base: 'fold' | 'slot' | 'tent';
  /** 底座那一截多高（公釐） */
  baseSize: number;
  /** 紙棋子的底色 */
  paperColor: string;
  border: boolean;
  names: boolean;
  numbers: boolean;
  /** 紙邊留白（公釐） */
  margin: number;
}
export const uid = (): string => Math.random().toString(36).slice(2, 10);
export const newMini = (): Mini => ({
  id: uid(),
  name: '',
  image: null,
  back: 'mirror',
  backImage: null,
  height: 45,
  copies: 1,
});
export const initialDoc = (): MiniDoc => ({
  minis: [
    { ...newMini(), id: 'm1', name: '調查員', height: 45, copies: 2 },
    { ...newMini(), id: 'm2', name: '教徒', back: 'shadow', height: 45, copies: 4 },
    { ...newMini(), id: 'm3', name: '怪物', height: 70, copies: 1 },
  ],
  paper: 'a4',
  landscape: false,
  base: 'fold',
  baseSize: 10,
  paperColor: '#ffffff',
  border: true,
  names: true,
  numbers: true,
  margin: 10,
});
export function normalize(raw: unknown): MiniDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  if (!Array.isArray(d.minis)) return f;
  const seen = new Set<string>();
  return {
    minis: asArray(d.minis)
      .slice(0, MAX_MINIS)
      .map((v): Mini => {
        const m = asRecord(v);
        let id = asText(m.id, '', 40) || uid();
        if (seen.has(id)) id = uid();
        seen.add(id);
        return {
          id,
          name: asText(m.name, '', 16),
          image: asImageRef(m.image),
          back: asOneOf(m.back, BACKS, 'mirror'),
          backImage: asImageRef(m.backImage),
          height: asInt(m.height, 45, 15, 180),
          copies: asInt(m.copies, 1, 1, 50),
        };
      }),
    paper: asOneOf(d.paper, ['a4', 'a3', 'letter'] as const, f.paper),
    landscape: asBool(d.landscape, f.landscape),
    base: asOneOf(d.base, ['fold', 'slot', 'tent'] as const, f.base),
    baseSize: asInt(d.baseSize, f.baseSize, 5, 30),
    paperColor: asHex(d.paperColor, f.paperColor),
    border: asBool(d.border, f.border),
    names: asBool(d.names, f.names),
    numbers: asBool(d.numbers, f.numbers),
    margin: asInt(d.margin, f.margin, 5, 25),
  };
}
export const tool = createDocTool<MiniDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
export const assets = createAssetStore(TOOL_ID);
export const imageIds = (d: MiniDoc) => d.minis.flatMap((m) => [m.image?.id, m.backImage?.id]);
export const paperOf = (d: MiniDoc): { width: number; height: number } => {
  const p = PAPERS[d.paper];
  return d.landscape ? { width: p.height, height: p.width } : p;
};
