import { type AssetImageRef, createAssetStore } from '@/core/assets';
import type { FontValue } from '@/core/fonts';
import { type Polished, withPolish } from '@/core/polish';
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

export const TOOL_ID = 'holo-popup';

/** 面板的外框 */
export const FRAMES = [
  'cut',
  'window',
  'bracket',
  'tab',
  'double',
  'notch',
  'hex',
  'bars',
  'glass',
  'circuit',
  'warn',
  'scope',
] as const;
export type FrameId = (typeof FRAMES)[number];
/** 面板底的花紋 */
export const PATTERNS = ['none', 'grid', 'dots', 'plus', 'hex', 'lines', 'slant', 'rain'] as const;
export type PatternId = (typeof PATTERNS)[number];
/** 面板裡的圖：自己的，或現成的儀表 */
export const SLOTS = [
  'none',
  'image',
  'finger',
  'radar',
  'contour',
  'wave',
  'pulse',
  'body',
  'dna',
  'globe',
  'target',
  'matrix',
  'lock',
  'city',
] as const;
export type SlotId = (typeof SLOTS)[number];
export const RATIOS = ['auto', '3:4', '1:1', '4:3', '16:9', '9:16'] as const;
export type RatioId = (typeof RATIOS)[number];
/** 怎麼展開 */
export const OPENINGS = [
  'beam',
  'side',
  'scan',
  'frame',
  'blocks',
  'shutter',
  'glitch',
  'project',
  'iris',
  'zoom',
] as const;
export type OpeningId = (typeof OPENINGS)[number];
/** 打開之後 */
export const IDLES = ['none', 'sweep', 'flicker', 'breath', 'roll'] as const;
export type IdleId = (typeof IDLES)[number];
export const CLOSINGS = ['stay', 'back', 'off', 'glitch', 'fade'] as const;
export type ClosingId = (typeof CLOSINGS)[number];

export const MAX_PAGES = 24;
export const LIMITS = {
  name: 40,
  tag: 40,
  title: 40,
  rows: 400,
  body: 1200,
  buttons: 60,
  foot: 60,
};

export interface Page {
  id: string;
  /** 打字做面板，或整張放自己的圖 */
  kind: 'panel' | 'image';
  /** 檔名用；空的就用標題 */
  name: string;
  /** 整張的圖，或面板裡的那一格 */
  image: AssetImageRef | null;
  tag: string;
  title: string;
  slot: SlotId;
  /** 一行一筆「名稱：值」 */
  rows: string;
  body: string;
  /** 用｜隔開 */
  buttons: string;
  foot: string;
}
export interface Colors {
  main: string;
  sub: string;
  base: string;
  ink: string;
  alert: string;
}
export interface PopupDoc extends Polished {
  /** 範本的 id（只用來打勾） */
  preset: string;
  pages: Page[];
  current: number;

  frame: FrameId;
  pattern: PatternId;
  /** 花紋深淺，% */
  grain: number;
  colors: Colors;
  /** 底的不透明度，% */
  fill: number;
  /** 線與字發光多少，% */
  glow: number;
  width: number;
  ratio: RatioId;
  /** 字的大小，% */
  size: number;
  /** 四周留多寬給光暈，短邊的 % */
  margin: number;
  /** 面板裡自己的圖染成投影的顏色，% */
  tint: number;
  titleFont: FontValue;
  font: FontValue;
  codeFont: FontValue;

  opening: OpeningId;
  /** 打開後字一行一行打出來 */
  typing: boolean;
  idle: IdleId;
  closing: ClosingId;
  /** 倍速，% */
  speed: number;
  /** 打開後停多久，1/10 秒 */
  hold: number;
  /** 一直重播（當切入用） */
  repeat: boolean;
  /** 強度，% */
  glitch: number;
  split: number;
  scan: number;
  /** 打開後還留著的掃描線，% */
  keep: number;
  seed: number;
}

const google = (family: string, weight: number): FontValue => ({
  source: 'google',
  family,
  weight,
});
let next = 0;
export const newId = () => `p${Date.now().toString(36)}${(next++).toString(36)}`;
export const newPage = (patch: Partial<Page> = {}): Page => ({
  id: newId(),
  kind: 'panel',
  name: '',
  image: null,
  tag: '',
  title: '',
  slot: 'none',
  rows: '',
  body: '',
  buttons: '',
  foot: '',
  ...patch,
});
export const imagePage = (image: AssetImageRef): Page =>
  newPage({
    kind: 'image',
    image,
    name: image.name.replace(/\.[^.]*$/, '').slice(0, LIMITS.name),
  });
export const pageName = (p: Page, i: number): string =>
  p.name.trim() || (p.kind === 'panel' && p.title.trim()) || `第 ${i + 1} 張`;

export const base = (): PopupDoc => ({
  preset: 'cyan',
  pages: [
    newPage({
      tag: '緊急通報 07-A',
      title: '第七區已經封鎖',
      slot: 'contour',
      rows: '等級：紅色\n範圍：半徑 2 公里\n剩餘人員：4',
      body: '你收到的是**最後一封**外送訊號。\n研究所的隔離門會在 40 分鐘後永久關閉，在那之前，請找到還活著的人。\n\n!不要回應用你的聲音說話的東西。',
      buttons: '接受任務｜拒絕',
      foot: '訊號來源不明',
    }),
  ],
  current: 0,
  frame: 'cut',
  pattern: 'grid',
  grain: 100,
  colors: { main: '#27f3e4', sub: '#2f7dff', base: '#071425', ink: '#e8fbff', alert: '#ff4d73' },
  fill: 88,
  glow: 100,
  width: 640,
  ratio: 'auto',
  size: 100,
  margin: 5,
  tint: 0,
  titleFont: google('Noto Sans TC', 900),
  font: google('Noto Sans TC', 500),
  codeFont: google('Share Tech Mono', 400),
  opening: 'beam',
  typing: false,
  idle: 'none',
  closing: 'stay',
  speed: 100,
  hold: 15,
  repeat: false,
  glitch: 100,
  split: 100,
  scan: 100,
  keep: 0,
  seed: 1,
});

const asFont = (v: unknown, f: FontValue): FontValue => {
  const r = asRecord(v);
  const family = asText(r.family, '', 200).trim();
  if (!family) return f;
  return {
    source: asOneOf(r.source, ['google', 'local', 'upload'] as const, f.source),
    family,
    weight: asInt(r.weight, f.weight, 100, 900),
  };
};
function asPage(raw: unknown): Page {
  const r = asRecord(raw);
  return {
    id: asText(r.id, '', 40) || newId(),
    kind: asOneOf(r.kind, ['panel', 'image'] as const, 'panel'),
    name: asText(r.name, '', LIMITS.name),
    image: asImageRef(r.image),
    tag: asText(r.tag, '', LIMITS.tag),
    title: asText(r.title, '', LIMITS.title),
    slot: asOneOf(r.slot, SLOTS, 'none'),
    rows: asText(r.rows, '', LIMITS.rows),
    body: asText(r.body, '', LIMITS.body),
    buttons: asText(r.buttons, '', LIMITS.buttons),
    foot: asText(r.foot, '', LIMITS.foot),
  };
}
export function normalize(raw: unknown): PopupDoc {
  const d = asRecord(raw);
  const f = base();
  const c = asRecord(d.colors);
  const list = asArray(d.pages).slice(0, MAX_PAGES).map(asPage);
  const seen = new Set<string>();
  for (const p of list) {
    if (seen.has(p.id)) p.id = newId();
    seen.add(p.id);
  }
  const pages = list.length ? list : f.pages;
  return {
    preset: asText(d.preset, '', 40),
    pages,
    current: asInt(d.current, 0, 0, pages.length - 1),
    frame: asOneOf(d.frame, FRAMES, f.frame),
    pattern: asOneOf(d.pattern, PATTERNS, f.pattern),
    grain: asInt(d.grain, f.grain, 20, 400),
    colors: {
      main: asHex(c.main, f.colors.main),
      sub: asHex(c.sub, f.colors.sub),
      base: asHex(c.base, f.colors.base),
      ink: asHex(c.ink, f.colors.ink),
      alert: asHex(c.alert, f.colors.alert),
    },
    fill: asInt(d.fill, f.fill, 0, 100),
    glow: asInt(d.glow, f.glow, 0, 200),
    width: asInt(d.width, f.width, 240, 1200),
    ratio: asOneOf(d.ratio, RATIOS, f.ratio),
    size: asInt(d.size, f.size, 60, 180),
    margin: asInt(d.margin, f.margin, 0, 20),
    tint: asInt(d.tint, f.tint, 0, 100),
    titleFont: asFont(d.titleFont, f.titleFont),
    font: asFont(d.font, f.font),
    codeFont: asFont(d.codeFont, f.codeFont),
    opening: asOneOf(d.opening, OPENINGS, f.opening),
    typing: asBool(d.typing, f.typing),
    idle: asOneOf(d.idle, IDLES, f.idle),
    closing: asOneOf(d.closing, CLOSINGS, f.closing),
    speed: asInt(d.speed, f.speed, 25, 200),
    hold: asInt(d.hold, f.hold, 1, 100),
    repeat: asBool(d.repeat, f.repeat),
    glitch: asInt(d.glitch, f.glitch, 0, 200),
    split: asInt(d.split, f.split, 0, 200),
    scan: asInt(d.scan, f.scan, 0, 200),
    keep: asInt(d.keep, f.keep, 0, 100),
    seed: asInt(d.seed, 1, 1, 99999),
  };
}
export const tool = createDocTool<PopupDoc>(withPolish({ id: TOOL_ID, initial: base, normalize }));
export const assets = createAssetStore(TOOL_ID);
export const imageIds = (d: PopupDoc) => d.pages.map((p) => p.image?.id);
