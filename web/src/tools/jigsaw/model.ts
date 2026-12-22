import type { AssetImageRef } from '@/core/assets';
import { createAssetStore } from '@/core/assets';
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
import { type CutOptions, LAYOUTS, TABS } from './cut';

export const TOOL_ID = 'jigsaw';
export const SOURCES = ['sample', 'image', 'text'] as const;
export const FONTS = ['serif', 'sans', 'mono'] as const;
export const IMAGE_MAX = 2400;

export interface JigsawDoc {
  source: (typeof SOURCES)[number];
  image: AssetImageRef | null;
  text: string;
  textSize: number;
  font: (typeof FONTS)[number];
  paper: string;
  ink: string;
  cut: Omit<CutOptions, 'width' | 'height'>;
  /** 先不給玩家的片（名稱） */
  missing: string[];
  rotate: boolean;
  guide: boolean;
  peek: boolean;
  title: string;
  intro: string;
  reveal: string;
  accent: string;
  /** 印出來的寬（公分；切線 SVG 用） */
  printWidth: number;
}

export const LIMITS = {
  cols: [2, 16],
  rows: [2, 12],
  jitter: [0, 100],
  tabSize: [60, 130],
  textSize: [28, 140],
  printWidth: [5, 100],
} as const;

export const initialDoc = (): JigsawDoc => ({
  source: 'sample',
  image: null,
  text: '貨物今晚到港。\n\n不要相信戴著綠色手套的人，\n他從來沒有去過倫敦。\n\n燒掉這封信。',
  textSize: 60,
  font: 'serif',
  paper: '#efe3c4',
  ink: '#33261a',
  cut: { cols: 6, rows: 4, layout: 'grid', tab: 'round', jitter: 40, tabSize: 100, seed: 1 },
  missing: [],
  rotate: false,
  guide: true,
  peek: false,
  title: '撕碎的海圖',
  intro: '碎片散落在船長室的地板上。',
  reveal: '拼好的海圖上，紅色的叉畫在燈塔西邊的礁石。',
  accent: '#e0a83a',
  printWidth: 20,
});

const cleanImage = (v: unknown): AssetImageRef | null => {
  const r = asRecord(v);
  return typeof r.id === 'string' && /^[\w-]{1,80}$/.test(r.id)
    ? {
        id: r.id,
        name: asText(r.name, '', 200),
        width: asInt(r.width, 1, 1, 20000),
        height: asInt(r.height, 1, 1, 20000),
      }
    : null;
};

export function normalizeDoc(raw: unknown): JigsawDoc {
  const d = asRecord(raw);
  const c = asRecord(d.cut);
  const f = initialDoc();
  const int = (v: unknown, k: keyof typeof LIMITS, fb: number) =>
    asInt(v, fb, LIMITS[k][0], LIMITS[k][1]);
  const image = cleanImage(d.image);
  const source = asOneOf(d.source, SOURCES, f.source);
  return {
    source: source === 'image' && !image ? 'sample' : source,
    image,
    text: asText(d.text, f.text, 600),
    textSize: int(d.textSize, 'textSize', f.textSize),
    font: asOneOf(d.font, FONTS, f.font),
    paper: asHex(d.paper, f.paper),
    ink: asHex(d.ink, f.ink),
    cut: {
      cols: int(c.cols, 'cols', f.cut.cols),
      rows: int(c.rows, 'rows', f.cut.rows),
      layout: asOneOf(c.layout, LAYOUTS, f.cut.layout),
      tab: asOneOf(c.tab, TABS, f.cut.tab),
      jitter: int(c.jitter, 'jitter', f.cut.jitter),
      tabSize: int(c.tabSize, 'tabSize', f.cut.tabSize),
      seed: asInt(c.seed, f.cut.seed, 0, 1e9),
    },
    missing: [
      ...new Set(
        asArray(d.missing).filter(
          (x): x is string => typeof x === 'string' && /^[A-Z]\d{1,3}$/.test(x),
        ),
      ),
    ].slice(0, 200),
    rotate: asBool(d.rotate, f.rotate),
    guide: asBool(d.guide, f.guide),
    peek: asBool(d.peek, f.peek),
    title: asText(d.title, f.title, 60),
    intro: asText(d.intro, f.intro, 300),
    reveal: asText(d.reveal, f.reveal, 600),
    accent: asHex(d.accent, f.accent),
    printWidth: int(d.printWidth, 'printWidth', f.printWidth),
  };
}

export const tool = createDocTool<JigsawDoc>({
  id: TOOL_ID,
  initial: initialDoc,
  normalize: normalizeDoc,
});
export const assets = createAssetStore(TOOL_ID);
