/** 誕生石登場的存檔：讀回來的資料整理成可以用的。規格 docs/refactor/specs/birthstone-roll.md */
import { createAssetStore } from '@/core/assets';
import type { FontValue } from '@/core/fonts';
import {
  asArray,
  asBool,
  asHex,
  asInt,
  asNumber,
  asOneOf,
  asRecord,
  asText,
  createDocTool,
} from '@/core/storage';
import { asImageRef } from '@/ui/DocImage';
import { CUTS } from './cuts';
import {
  ASPECTS,
  FONT,
  type GemDoc,
  gemFrom,
  lightFrom,
  MAX_GEMS,
  PLACES,
  type RollDoc,
  SPINS,
} from './doc';
import { LIGHTS } from './lights';
import { PAPERS, paperOf } from './papers';
import { ENTRIES } from './roll';
import { inkFor, LOOK, SAMPLES } from './samples';
import { MIXES, PATTERNS, STONES, type StoneLook } from './stones';

export * from './doc';
export const TOOL_ID = 'birthstone-roll';

export const initialDoc = (): RollDoc =>
  normalizeDoc((SAMPLES.find((s) => s.id === 'month-1') ?? SAMPLES[0])?.data());

const idsOf = (list: readonly { id: string }[]) => list.map((v) => v.id);
const STONE_IDS = idsOf(STONES);
const CUT_IDS = idsOf(CUTS);
const ENTRY_IDS = idsOf(ENTRIES);
const PAPER_IDS = idsOf(PAPERS);
const LIGHT_IDS = idsOf(LIGHTS);

const lookOf = (raw: unknown, b: StoneLook): StoneLook => {
  const r = asRecord(raw);
  const n = (k: keyof StoneLook, max = 100) => asNumber(r[k], b[k] as number, 0, max);
  return {
    color: asHex(r.color, b.color),
    color2: asHex(r.color2, b.color2),
    mix: asOneOf(r.mix, MIXES, b.mix),
    depth: n('depth', 200),
    bend: asNumber(r.bend, b.bend, 1.2, 2.5),
    fire: n('fire'),
    solid: n('solid'),
    vein: n('vein'),
    pattern: asOneOf(r.pattern, PATTERNS, b.pattern),
    milk: n('milk'),
    glow: n('glow'),
    glowColor: asHex(r.glowColor, b.glowColor),
    opal: n('opal'),
    film: n('film'),
    star: asOneOf(r.star, ['none', 'eye', 'six'] as const, b.star),
    dust: n('dust'),
  };
};
const fontOf = (raw: unknown): FontValue => {
  const f = asRecord(raw);
  return typeof f.family === 'string' && typeof f.source === 'string'
    ? ({ ...FONT, ...f } as FontValue)
    : FONT;
};

export function normalizeGem(raw: unknown, seen: Set<string>): GemDoc {
  const r = asRecord(raw);
  const stone = asOneOf(r.stone, STONE_IDS, 'garnet');
  let id = asText(r.id, '', 40);
  for (let n = 1; !id || seen.has(id); n++) id = `g${n}`;
  seen.add(id);
  const b = gemFrom({ id, stone });
  const n = (k: keyof GemDoc, min: number, max: number) => asNumber(r[k], b[k] as number, min, max);
  return {
    id,
    name: asText(r.name, b.name, 20),
    stone,
    cut: asOneOf(r.cut, CUT_IDS, b.cut),
    look: lookOf(r.look, b.look),
    size: n('size', 20, 180),
    x: n('x', -50, 50),
    y: n('y', -50, 50),
    turn: n('turn', -180, 180),
    entry: asOneOf(r.entry, ENTRY_IDS, b.entry),
    from: n('from', -360, 360),
    delay: n('delay', 0, 4),
    seed: asInt(r.seed, b.seed, 1, 99999),
  };
}
export function normalizeDoc(raw: unknown): RollDoc {
  const r = asRecord(raw);
  const seen = new Set<string>();
  const gems = asArray(r.gems)
    .slice(0, MAX_GEMS)
    .map((g) => normalizeGem(g, seen));
  if (!gems.length) gems.push(gemFrom({ id: 'g1', stone: 'garnet' }));
  const num = (o: Record<string, unknown>, k: string, v: number, min: number, max: number) =>
    asNumber(o[k], v, min, max);
  const paper = asRecord(r.paper);
  const kind = asOneOf(paper.kind, PAPER_IDS, 'plain');
  const light = asRecord(r.light);
  const l = lightFrom(asOneOf(light.kind, LIGHT_IDS, 'studio'));
  const look = asRecord(r.look);
  const text = asRecord(r.text);
  return {
    title: asText(r.title, '', 40),
    gems,
    enter: num(r, 'enter', 3.5, 1.5, 8),
    after: num(r, 'after', 10, 3, 20),
    spin: asOneOf(r.spin, SPINS, 'flip'),
    lift: num(r, 'lift', 12, 0, 100),
    tilt: num(r, 'tilt', 24, 0, 50),
    zoom: num(r, 'zoom', 100, 50, 180),
    paper: {
      kind,
      color: asHex(paper.color, paperOf(kind).color),
      ink: asHex(paper.ink, paperOf(kind).ink),
      strength: num(paper, 'strength', 85, 0, 100),
      grain: num(paper, 'grain', 55, 0, 100),
      seed: asInt(paper.seed, 3, 1, 99999),
      image: asImageRef(paper.image),
    },
    light: {
      kind: l.kind,
      from: num(light, 'from', l.from, -180, 180),
      alt: num(light, 'alt', l.alt, 15, 88),
      power: num(light, 'power', l.power, 20, 250),
      size: num(light, 'size', l.size, 0, 100),
      color: asHex(light.color, l.color),
      caustic: num(light, 'caustic', l.caustic, 0, 250),
      shadow: num(light, 'shadow', l.shadow, 0, 100),
    },
    look: {
      sparkle: num(look, 'sparkle', LOOK.sparkle, 0, 100),
      bloom: num(look, 'bloom', LOOK.bloom, 0, 100),
      contrast: num(look, 'contrast', LOOK.contrast, 0, 100),
      vivid: num(look, 'vivid', LOOK.vivid, 0, 200),
      vignette: num(look, 'vignette', LOOK.vignette, 0, 100),
    },
    text: {
      on: asBool(text.on, false),
      main: asText(text.main, '', 24),
      sub: asText(text.sub, '', 48),
      font: fontOf(text.font),
      color: asHex(text.color, inkFor(kind)),
      size: num(text, 'size', 100, 40, 200),
      place: asOneOf(text.place, PLACES, 'bottom'),
      line: asBool(text.line, true),
    },
    aspect: asOneOf(r.aspect, ASPECTS, '3:4'),
  };
}

export const tool = createDocTool<RollDoc>({
  id: TOOL_ID,
  initial: initialDoc,
  normalize: normalizeDoc,
});
export const assets = createAssetStore(TOOL_ID);
export const imageIds = (d: RollDoc): string[] => (d.paper.image ? [d.paper.image.id] : []);
