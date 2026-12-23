import { type AssetImageRef, createAssetStore } from '@/core/assets';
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
import { EMBLEM_IDS, type EmblemId } from '@/core/vector/emblems';
import { asImageRef } from '@/ui/DocImage';
import {
  BACKDROPS,
  type BackdropId,
  BORDERS,
  BRACKETS,
  type BracketId,
  type Column,
  columnsOf,
  EDGES,
  type EdgeId,
  EFFECTS,
  FLAVORS,
  FOLIOS,
  type FolioId,
  HEADS,
  keysOf,
  LAYOUTS,
  type LayoutId,
  PAPERS,
  PARAMS,
  type PaperId,
  type TableLook,
  TINTS,
  TITLES,
  type TintId,
  type TitleId,
} from './parts';
import { THEMES } from './presets';
import { sampleEntries } from './sample';

export const TOOL_ID = 'rulebook-page';
export const MAX_ENTRIES = 24;
export const MAX_SKILLS = 40;
export const MAX_COLUMNS = 8;
export const MAX_STATS = 12;
export const SAMPLES = ['lamp', 'bone', 'bell', 'tide'] as const;
export type SampleId = (typeof SAMPLES)[number];

export interface Skill {
  id: string;
  name: string;
  /** 名稱前面的小字；空的就用全書的（技能） */
  kind: string;
  /** 欄位代號 → 內容 */
  values: Record<string, string>;
  effect: string;
  flavor: string;
}
export interface Stat {
  label: string;
  value: string;
}
/** 一行一個：「體力 9」「體力：9」 */
export const parseStats = (text: string): Stat[] =>
  text
    .split('\n')
    .map((v) => v.trim())
    .filter(Boolean)
    .slice(0, MAX_STATS)
    .map((v) => {
      const m = v.match(/^(.+?)(?:\s*[：:]\s*|\s+)(.*)$/);
      return m ? { label: m[1] ?? '', value: m[2] ?? '' } : { label: v, value: '' };
    });
export interface Entry {
  id: string;
  name: string;
  latin: string;
  /** 側邊與頁首的分類；空的就用全書的（職業） */
  category: string;
  tagline: string;
  introTitle: string;
  intro: string;
  /** 能力值，一行一個 */
  stats: string;
  skills: Skill[];
  image: AssetImageRef | null;
  /** 沒有放圖時用的範例立繪 */
  sample: SampleId | '';
  /** 立繪從原本的位置移多少（mm）、大小 % */
  px: number;
  py: number;
  scale: number;
  flip: boolean;
  /** 名字移多少（mm） */
  tx: number;
  ty: number;
  emblem: EmblemId | '';
  /** 空的＝照全書的版面 */
  layout: LayoutId | '';
}
export const COLOR_KEYS = ['paper', 'ink', 'main', 'onMain', 'soft', 'accent'] as const;
export type Colors = Record<(typeof COLOR_KEYS)[number], string>;
export interface Look {
  layout: LayoutId;
  title: TitleId;
  /** 名字的大小 %、斜幾度 */
  titleSize: number;
  tilt: number;
  table: TableLook;
  bracket: BracketId;
  /** 技能一排幾個；0＝照版面 */
  columns: number;
  /** 技能之間的空隙（字級的 %） */
  gap: number;
  backdrop: BackdropId;
  /** 背景圖樣的濃淡 % */
  strength: number;
  tint: TintId;
  /** 立繪的白邊、外面的影子（圖高的 ‰） */
  halo: number;
  glow: number;
  /** 後面的大紋章 */
  mark: boolean;
  edge: EdgeId;
  folio: FolioId;
  colors: Colors;
  fonts: { title: FontValue; head: FontValue; body: FontValue };
}
export interface RuleDoc {
  title: string;
  paper: PaperId;
  width: number;
  height: number;
  margin: number;
  /** 內文字級 pt、行高 % */
  size: number;
  leading: number;
  /** 技能放不下時先縮小字 */
  shrink: boolean;
  /** 左翻（橫書）或右翻 */
  bind: 'left' | 'right';
  first: number;
  /** 跨頁的前面補空白頁，讓兩頁攤開時在同一面 */
  pad: boolean;
  words: { skill: string; effect: string; intro: string; category: string };
  columns: Column[];
  look: Look;
  entries: Entry[];
}

export const uid = (): string => Math.random().toString(36).slice(2, 10);
export const makeSkill = (over: Partial<Skill> = {}): Skill => ({
  id: uid(),
  name: '新技能',
  kind: '',
  values: {},
  effect: '',
  flavor: '',
  ...over,
});
export const makeEntry = (over: Partial<Entry> = {}): Entry => ({
  id: uid(),
  name: '新職業',
  latin: '',
  category: '',
  tagline: '',
  introTitle: '',
  intro: '',
  stats: '',
  skills: [],
  image: null,
  sample: '',
  px: 0,
  py: 0,
  scale: 100,
  flip: false,
  tx: 0,
  ty: 0,
  emblem: '',
  layout: '',
  ...over,
});
export const copyEntry = (e: Entry): Entry => ({
  ...structuredClone(e),
  id: uid(),
  skills: e.skills.map((s) => ({ ...structuredClone(s), id: uid() })),
});

export const initialDoc = (): RuleDoc => ({
  title: '霧港職業手冊',
  paper: 'B5',
  width: 182,
  height: 257,
  margin: 14,
  size: 9,
  leading: 150,
  shrink: true,
  bind: 'left',
  first: 6,
  pad: true,
  words: { skill: '技能', effect: '效果', intro: '心得', category: '職業' },
  columns: columnsOf('tcr'),
  look: structuredClone(THEMES.doujin.look),
  entries: sampleEntries(),
});

const id = (v: unknown, i: number, used: Set<string>): string => {
  let x = typeof v === 'string' && /^[\w-]{1,24}$/.test(v) ? v : `n${i}`;
  while (used.has(x)) x = `${x.slice(0, 18)}-${used.size}`;
  used.add(x);
  return x;
};
function asFont(v: unknown, f: FontValue): FontValue {
  const r = asRecord(v);
  return typeof r.family === 'string' && r.family
    ? {
        source: asOneOf(r.source, ['google', 'local', 'upload'] as const, 'google'),
        family: r.family.slice(0, 120),
        weight: asInt(r.weight, 400, 100, 900),
      }
    : { ...f };
}
function asLook(v: unknown, f: Look): Look {
  const r = asRecord(v);
  const [t, c, n] = [asRecord(r.table), asRecord(r.colors), asRecord(r.fonts)];
  return {
    layout: asOneOf(r.layout, keysOf(LAYOUTS), f.layout),
    title: asOneOf(r.title, keysOf(TITLES), f.title),
    titleSize: asInt(r.titleSize, f.titleSize, 40, 200),
    tilt: asInt(r.tilt, f.tilt, -30, 30),
    table: {
      head: asOneOf(t.head, keysOf(HEADS), f.table.head),
      params: asOneOf(t.params, keysOf(PARAMS), f.table.params),
      effect: asOneOf(t.effect, keysOf(EFFECTS), f.table.effect),
      flavor: asOneOf(t.flavor, keysOf(FLAVORS), f.table.flavor),
      border: asOneOf(t.border, keysOf(BORDERS), f.table.border),
    },
    bracket: asOneOf(r.bracket, keysOf(BRACKETS), f.bracket),
    columns: asInt(r.columns, f.columns, 0, 3),
    gap: asInt(r.gap, f.gap, 0, 300),
    backdrop: asOneOf(r.backdrop, keysOf(BACKDROPS), f.backdrop),
    strength: asInt(r.strength, f.strength, 10, 200),
    tint: asOneOf(r.tint, keysOf(TINTS), f.tint),
    halo: asInt(r.halo, f.halo, 0, 40),
    glow: asInt(r.glow, f.glow, 0, 60),
    mark: asBool(r.mark, f.mark),
    edge: asOneOf(r.edge, keysOf(EDGES), f.edge),
    folio: asOneOf(r.folio, keysOf(FOLIOS), f.folio),
    colors: Object.fromEntries(
      COLOR_KEYS.map((k) => [k, asHex(c[k], f.colors[k])]),
    ) as unknown as Colors,
    fonts: {
      title: asFont(n.title, f.fonts.title),
      head: asFont(n.head, f.fonts.head),
      body: asFont(n.body, f.fonts.body),
    },
  };
}
function asEntry(v: unknown, i: number, used: Set<string>): Entry {
  const r = asRecord(v);
  const f = makeEntry();
  const skills = new Set<string>();
  return {
    id: id(r.id, i, used),
    name: asText(r.name, f.name, 24),
    latin: asText(r.latin, '', 40),
    category: asText(r.category, '', 12),
    tagline: asText(r.tagline, '', 60),
    introTitle: asText(r.introTitle, '', 30),
    intro: asText(r.intro, '', 3000),
    stats: asText(r.stats, '', 400),
    skills: asArray(r.skills)
      .slice(0, MAX_SKILLS)
      .map((x, k) => {
        const s = asRecord(x);
        return {
          id: id(s.id, k, skills),
          name: asText(s.name, '', 30),
          kind: asText(s.kind, '', 10),
          values: Object.fromEntries(
            Object.entries(asRecord(s.values))
              .filter(([key, val]) => /^[\w-]{1,24}$/.test(key) && typeof val === 'string')
              .slice(0, 24)
              .map(([key, val]) => [key, String(val).slice(0, 40)]),
          ),
          effect: asText(s.effect, '', 1200),
          flavor: asText(s.flavor, '', 600),
        };
      }),
    image: asImageRef(r.image),
    sample: asOneOf(r.sample, ['', ...SAMPLES] as const, ''),
    px: asNumber(r.px, 0, -300, 300),
    py: asNumber(r.py, 0, -300, 300),
    scale: asInt(r.scale, 100, 20, 400),
    flip: asBool(r.flip, false),
    tx: asNumber(r.tx, 0, -300, 300),
    ty: asNumber(r.ty, 0, -300, 300),
    emblem: asOneOf(r.emblem, ['', ...EMBLEM_IDS] as const, ''),
    layout: asOneOf(r.layout, ['', ...keysOf(LAYOUTS)] as const, ''),
  };
}
export function normalize(raw: unknown): RuleDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const words = asRecord(d.words);
  const used = new Set<string>();
  const cols = new Set<string>();
  return {
    title: asText(d.title, f.title, 40),
    paper: asOneOf(d.paper, keysOf(PAPERS), f.paper),
    width: asInt(d.width, f.width, 80, 420),
    height: asInt(d.height, f.height, 80, 420),
    margin: asInt(d.margin, f.margin, 5, 40),
    size: asNumber(d.size, f.size, 5, 16),
    leading: asInt(d.leading, f.leading, 110, 220),
    shrink: asBool(d.shrink, f.shrink),
    bind: asOneOf(d.bind, ['left', 'right'] as const, f.bind),
    first: asInt(d.first, f.first, 1, 999),
    pad: asBool(d.pad, f.pad),
    words: {
      skill: asText(words.skill, f.words.skill, 10),
      effect: asText(words.effect, f.words.effect, 6),
      intro: asText(words.intro, f.words.intro, 10),
      category: asText(words.category, f.words.category, 12),
    },
    columns: Array.isArray(d.columns)
      ? d.columns.slice(0, MAX_COLUMNS).map((x, i) => {
          const c = asRecord(x);
          return { id: id(c.id, i, cols), label: asText(c.label, '', 10) };
        })
      : f.columns,
    look: asLook(d.look, f.look),
    entries: Array.isArray(d.entries)
      ? d.entries.slice(0, MAX_ENTRIES).map((x, i) => asEntry(x, i, used))
      : f.entries,
  };
}

/** 紙的大小（mm） */
export function paperSize(d: Pick<RuleDoc, 'paper' | 'width' | 'height'>): {
  w: number;
  h: number;
} {
  const [, w, h] = PAPERS[d.paper];
  return d.paper === 'custom' ? { w: d.width, h: d.height } : { w, h };
}

export const tool = createDocTool<RuleDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
export const assets = createAssetStore(TOOL_ID);
export const imageIds = (d: RuleDoc) => d.entries.map((e) => e.image?.id);
