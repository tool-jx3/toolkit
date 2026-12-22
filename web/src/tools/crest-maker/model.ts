import type { FontValue } from '@/core/fonts';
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
import { EMBLEM_IDS, type EmblemId } from '@/core/vector/emblems';

export const TOOL_ID = 'crest-maker';
export const SHIELDS = [
  'heater',
  'french',
  'spanish',
  'swiss',
  'kite',
  'horse',
  'oval',
  'lozenge',
  'banner',
] as const;
export const METALS = ['or', 'argent'] as const;
export const COLOURS = ['gules', 'azure', 'sable', 'vert', 'purpure', 'tenne', 'sanguine'] as const;
export const FURS = ['ermine', 'vair'] as const;
export const SOLID = [...METALS, ...COLOURS] as const;
export const TINCTURES = [...SOLID, ...FURS] as const;
export type Tincture = (typeof TINCTURES)[number];
export type Solid = (typeof SOLID)[number];
export const PARTITIONS = [
  'plain',
  'perPale',
  'perFess',
  'perBend',
  'perBendSinister',
  'perChevron',
  'perSaltire',
  'quarterly',
  'gyronny',
  'paly',
  'barry',
  'bendy',
  'chequy',
  'lozengy',
] as const;
export type Partition = (typeof PARTITIONS)[number];
/** 有條數可以調的分割 */
export const STRIPED: readonly Partition[] = ['paly', 'barry', 'bendy', 'chequy', 'lozengy'];
export const ORDINARIES = [
  'none',
  'pale',
  'fess',
  'bend',
  'bendSinister',
  'chevron',
  'cross',
  'saltire',
  'chief',
  'base',
  'pile',
  'canton',
  'bordure',
  'orle',
] as const;
export type Ordinary = (typeof ORDINARIES)[number];
export const PLACES = [
  'center',
  'chief',
  'base',
  'dexter',
  'sinister',
  'canton',
  'q1',
  'q2',
  'q3',
  'q4',
  'around',
] as const;
export type Place = (typeof PLACES)[number];
export const PALETTES = ['classic', 'muted', 'bright'] as const;
export const CROWNS = ['none', 'coronet', 'imperial', 'mural'] as const;
export const SIDES = ['none', 'laurel', 'swords'] as const;

export interface ChargeDef {
  id: string;
  emblem: EmblemId;
  tincture: Solid;
  place: Place;
  count: number;
  /** % */
  size: number;
  mirror: boolean;
}
export interface CrestDoc {
  shield: (typeof SHIELDS)[number];
  partition: Partition;
  stripes: number;
  field: Tincture;
  field2: Tincture;
  ordinary: Ordinary;
  ordinaryTincture: Tincture;
  ordinaryWidth: number;
  charges: ChargeDef[];
  palette: (typeof PALETTES)[number];
  outline: number;
  shine: boolean;
  crown: (typeof CROWNS)[number];
  side: (typeof SIDES)[number];
  motto: string;
  mottoFont: FontValue;
  mottoColor: string;
  /** 隨機用的種子（按一次加一） */
  seed: number;
}
export const MAX_CHARGES = 4;
export const LIMITS = {
  stripes: [4, 12],
  ordinaryWidth: [40, 160],
  count: [1, 8],
  size: [40, 180],
  outline: [0, 12],
} as const;

let made = 0;
export const newCharge = (p: Partial<ChargeDef> = {}): ChargeDef => ({
  id: `c${Date.now().toString(36)}${(made++).toString(36)}`,
  emblem: 'star5',
  tincture: 'or',
  place: 'center',
  count: 1,
  size: 100,
  mirror: false,
  ...p,
});
const serif: FontValue = { source: 'google', family: 'Noto Serif TC', weight: 700 };

export const initialDoc = (): CrestDoc => ({
  shield: 'heater',
  partition: 'perPale',
  stripes: 6,
  field: 'azure',
  field2: 'sable',
  ordinary: 'chevron',
  ordinaryTincture: 'argent',
  ordinaryWidth: 80,
  charges: [{ ...newCharge({ emblem: 'raven', tincture: 'or', count: 3 }), id: 'c1' }],
  palette: 'classic',
  outline: 5,
  shine: true,
  crown: 'none',
  side: 'none',
  motto: '長夜將盡',
  mottoFont: serif,
  mottoColor: '#efe3c4',
  seed: 0,
});

export function normalize(raw: unknown): CrestDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const font = asRecord(d.mottoFont);
  const seen = new Set<string>();
  return {
    shield: asOneOf(d.shield, SHIELDS, f.shield),
    partition: asOneOf(d.partition, PARTITIONS, f.partition),
    stripes: asInt(d.stripes, f.stripes, ...LIMITS.stripes),
    field: asOneOf(d.field, TINCTURES, f.field),
    field2: asOneOf(d.field2, TINCTURES, f.field2),
    ordinary: asOneOf(d.ordinary, ORDINARIES, f.ordinary),
    ordinaryTincture: asOneOf(d.ordinaryTincture, TINCTURES, f.ordinaryTincture),
    ordinaryWidth: asInt(d.ordinaryWidth, f.ordinaryWidth, ...LIMITS.ordinaryWidth),
    charges: Array.isArray(d.charges)
      ? asArray(d.charges)
          .slice(0, MAX_CHARGES)
          .map((v) => {
            const r = asRecord(v);
            const n = newCharge();
            let id = asText(r.id, n.id, 40) || n.id;
            if (seen.has(id)) id = n.id;
            seen.add(id);
            return {
              id,
              emblem: asOneOf(r.emblem, EMBLEM_IDS, n.emblem),
              tincture: asOneOf(r.tincture, SOLID, n.tincture),
              place: asOneOf(r.place, PLACES, n.place),
              count: asInt(r.count, 1, ...LIMITS.count),
              size: asInt(r.size, 100, ...LIMITS.size),
              mirror: asBool(r.mirror, false),
            };
          })
      : f.charges,
    palette: asOneOf(d.palette, PALETTES, f.palette),
    outline: asInt(d.outline, f.outline, ...LIMITS.outline),
    shine: asBool(d.shine, f.shine),
    crown: asOneOf(d.crown, CROWNS, f.crown),
    side: asOneOf(d.side, SIDES, f.side),
    motto: asText(d.motto, f.motto, 40),
    mottoFont: {
      source: asOneOf(font.source, ['google', 'local', 'upload'] as const, serif.source),
      family: asText(font.family, serif.family, 200) || serif.family,
      weight: asInt(font.weight, serif.weight, 100, 900),
    },
    mottoColor: asHex(d.mottoColor, f.mottoColor),
    seed: asInt(d.seed, 0, 0, 999999),
  };
}

export const tool = createDocTool<CrestDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
