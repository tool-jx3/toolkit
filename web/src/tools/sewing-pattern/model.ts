/** 文件：做給誰、什麼衣服、縫份、布料的樣子、紙張 */
import { FABRIC_IDS, type FabricId } from '@/core/cloth';
import { asBool, asHex, asNumber, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';
import {
  BASE,
  CAPE_NECKS,
  CHESTS,
  COLLARS,
  CUFFS,
  type Design,
  FITS,
  KINDS,
  LEGS,
  NECKS,
  NUMBER_KEYS,
  OPENS,
  RANGES,
  SKIRTS,
  SLEEVES,
  settle,
  WAISTS,
} from './design';
import { type Draft, draftOf } from './draft';
import type { Allow } from './finish';
import {
  DEFAULT_SIZE,
  isToy,
  MEASURES,
  type MeasureId,
  type Measures,
  rangeOf,
  SIZES,
  sizeOf,
  WHOS,
  type Who,
} from './sizes';

export const TOOL_ID = 'sewing-pattern';
export const PRINTS = ['solid', 'stripe', 'gingham', 'dots', 'plaid'] as const;
export type Print = (typeof PRINTS)[number];
export const PAPERS = ['A4', 'A3', 'Letter'] as const;
export type Paper = (typeof PAPERS)[number];

export interface SewDoc {
  name: string;
  who: Who;
  size: string;
  /** 自己改過的尺寸（公分） */
  own: Partial<Record<MeasureId, number>>;
  d: Design;
  allow: Allow;
  fabric: FabricId;
  color: string;
  print: Print;
  /** 花色的第二個顏色、多大（公分） */
  ink: string;
  repeat: number;
  /** 領子、袖口、腰頭用另一塊布 */
  two: boolean;
  trim: string;
  mannequin: boolean;
  paper: Paper;
  /** 布幅 */
  bolt: number;
  /** PDF 後面附縫製順序 */
  guide: boolean;
}
export const usualAllow = (who: Who): Allow =>
  isToy(who) ? { seam: 0.5, hem: 0.7 } : { seam: 1, hem: 2.5 };
export const initialDoc = (): SewDoc => ({
  name: '基本襯衫',
  who: 'woman',
  size: 'M',
  own: {},
  d: { ...BASE },
  allow: usualAllow('woman'),
  fabric: 'cotton',
  color: '#d5e0ec',
  print: 'solid',
  ink: '#5b7ea6',
  repeat: 2,
  two: false,
  trim: '#5b7ea6',
  mannequin: true,
  paper: 'A4',
  bolt: 110,
  guide: true,
});
function normalDesign(raw: unknown): Design {
  const d = asRecord(raw);
  const f = BASE;
  const out: Design = {
    ...f,
    kind: asOneOf(d.kind, KINDS, f.kind),
    neck: asOneOf(d.neck, NECKS, f.neck),
    collar: asOneOf(d.collar, COLLARS, f.collar),
    open: asOneOf(d.open, OPENS, f.open),
    chest: asOneOf(d.chest, CHESTS, f.chest),
    fit: asOneOf(d.fit, FITS, f.fit),
    skirt: asOneOf(d.skirt, SKIRTS, f.skirt),
    sleeve: asOneOf(d.sleeve, SLEEVES, f.sleeve),
    cuff: asOneOf(d.cuff, CUFFS, f.cuff),
    waist: asOneOf(d.waist, WAISTS, f.waist),
    legs: asOneOf(d.legs, LEGS, f.legs),
    capeNeck: asOneOf(d.capeNeck, CAPE_NECKS, f.capeNeck),
  };
  for (const k of NUMBER_KEYS) out[k] = asNumber(d[k], f[k], RANGES[k][0], RANGES[k][1]);
  return settle(out);
}
export function normalize(raw: unknown): SewDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const who = asOneOf(d.who, WHOS, f.who);
  const size = SIZES[who].some((s) => s.id === d.size) ? (d.size as string) : DEFAULT_SIZE[who];
  const o = asRecord(d.own);
  const own: SewDoc['own'] = {};
  for (const k of MEASURES) {
    if (typeof o[k] !== 'number' || !Number.isFinite(o[k])) continue;
    const [lo, hi] = rangeOf(who, size, k);
    own[k] = asNumber(o[k], sizeOf(who, size).m[k], lo, hi);
  }
  const a = asRecord(d.allow);
  const usual = usualAllow(who);
  return {
    name: asText(d.name, f.name, 40),
    who,
    size,
    own,
    d: normalDesign(d.d),
    allow: { seam: asNumber(a.seam, usual.seam, 0, 3), hem: asNumber(a.hem, usual.hem, 0, 6) },
    fabric: asOneOf(d.fabric, FABRIC_IDS, f.fabric),
    color: asHex(d.color, f.color),
    print: asOneOf(d.print, PRINTS, f.print),
    ink: asHex(d.ink, f.ink),
    repeat: asNumber(d.repeat, f.repeat, 0.2, 12),
    two: asBool(d.two, f.two),
    trim: asHex(d.trim, f.trim),
    mannequin: asBool(d.mannequin, f.mannequin),
    paper: asOneOf(d.paper, PAPERS, f.paper),
    bolt: asNumber(d.bolt, f.bolt, 30, 300),
    guide: asBool(d.guide, f.guide),
  };
}
export const tool = createDocTool<SewDoc>({ id: TOOL_ID, initial: initialDoc, normalize });

export const measuresOf = (d: Pick<SewDoc, 'who' | 'size' | 'own'>): Measures => ({
  ...sizeOf(d.who, d.size).m,
  ...d.own,
});
/** 同一份設定只算一次 */
let last: { key: string; draft: Draft } | null = null;
export const draftKey = (d: SewDoc): string => JSON.stringify([d.who, measuresOf(d), d.d]);
export function draftOfDoc(d: SewDoc): Draft {
  const key = draftKey(d);
  if (last?.key !== key) last = { key, draft: draftOf(d.d, d.who, measuresOf(d)) };
  return last.draft;
}
export const looseSize = (d: SewDoc): string => sizeOf(d.who, d.size).name;
