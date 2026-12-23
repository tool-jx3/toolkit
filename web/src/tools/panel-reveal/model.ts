import { type AssetImageRef, createAssetStore } from '@/core/assets';
import { withPolish } from '@/core/polish';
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
import { type AlphaGrid, CUTS, type Cut, cutPolys, type Panel, panelsOf } from './cuts';

export const TOOL_ID = 'panel-reveal';
export const assets = createAssetStore(TOOL_ID);
export const COVERS = ['card', 'stripe', 'metal', 'paper', 'shade', 'mosaic'] as const;
export type Cover = (typeof COVERS)[number];
export const MARKS = ['number', 'question', 'none'] as const;
export type Mark = (typeof MARKS)[number];
export const FX = ['fade', 'flip', 'fall', 'fly', 'burst'] as const;
export type Fx = (typeof FX)[number];
export const ORDERS = ['number', 'random', 'centre', 'back'] as const;
export type Order = (typeof ORDERS)[number];
export const MAX_PANELS = 120;
export const MAX_LINES = 12;
export interface CutLine {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}
export interface Slip {
  /** 打開的條件，蓋住時看得到 */
  cond: string;
  /** 打開後的話 */
  note: string;
}
export interface PanelDoc {
  title: string;
  intro: string;
  image: AssetImageRef | null;
  /** 只切有圖的部分（去背的立繪） */
  alpha: boolean;
  cut: Cut;
  cols: number;
  rows: number;
  count: number;
  angle: number;
  seed: number;
  lines: CutLine[];
  cover: Cover;
  color: string;
  edge: string;
  edgeWidth: number;
  mark: Mark;
  slips: Slip[];
  /** 主持人的預覽裡已經打開的 */
  opened: number[];
  order: Order;
  fx: Fx;
  pace: number;
  hold: number;
}
export const newLine = (): CutLine => ({
  id: crypto.randomUUID(),
  x1: 0,
  y1: 300,
  x2: 1000,
  y2: 700,
});
export const newSlip = (): Slip => ({ cond: '', note: '' });
export const initialDoc = (): PanelDoc => ({
  title: '廢墟裡有什麼',
  intro: '點一塊打開來看。',
  image: null,
  alpha: false,
  cut: 'grid',
  cols: 4,
  rows: 3,
  count: 12,
  angle: 20,
  seed: 3,
  lines: [
    { id: 'a', x1: 0, y1: 250, x2: 1000, y2: 480 },
    { id: 'b', x1: 380, y1: 0, x2: 620, y2: 1000 },
    { id: 'c', x1: 0, y1: 820, x2: 1000, y2: 560 },
  ],
  cover: 'card',
  color: '#2c3a4f',
  edge: '#e6d9b8',
  edgeWidth: 6,
  mark: 'number',
  slips: [
    { cond: '【偵查】成功', note: '塔的窗戶有光。' },
    { cond: '問過村長', note: '' },
    { cond: '', note: '今天是滿月。' },
  ],
  opened: [1, 6, 7],
  order: 'number',
  fx: 'flip',
  pace: 0.35,
  hold: 1.5,
});
const at = (v: unknown, f: number) => asNumber(v, f, 0, 1000);
export function normalize(raw: unknown): PanelDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  return {
    title: asText(d.title, f.title, 40),
    intro: asText(d.intro, f.intro, 300),
    image: asImageRef(d.image),
    alpha: asBool(d.alpha, f.alpha),
    cut: asOneOf(d.cut, CUTS, f.cut),
    cols: asInt(d.cols, f.cols, 1, 10),
    rows: asInt(d.rows, f.rows, 1, 10),
    count: asInt(d.count, f.count, 2, 60),
    angle: asNumber(d.angle, f.angle, 0, 180),
    seed: asInt(d.seed, f.seed, 1, 99999),
    lines: Array.isArray(d.lines)
      ? d.lines.slice(0, MAX_LINES).map((v, i) => {
          const l = asRecord(v);
          return {
            id: asText(l.id, `l${i}`, 60),
            x1: at(l.x1, 0),
            y1: at(l.y1, 300),
            x2: at(l.x2, 1000),
            y2: at(l.y2, 700),
          };
        })
      : f.lines,
    cover: asOneOf(d.cover, COVERS, f.cover),
    color: asHex(d.color, f.color),
    edge: asHex(d.edge, f.edge),
    edgeWidth: asNumber(d.edgeWidth, f.edgeWidth, 1, 30),
    mark: asOneOf(d.mark, MARKS, f.mark),
    slips: Array.isArray(d.slips)
      ? d.slips.slice(0, MAX_PANELS).map((v) => {
          const s = asRecord(v);
          return { cond: asText(s.cond, '', 60), note: asText(s.note, '', 300) };
        })
      : f.slips,
    opened: [
      ...new Set(
        asArray(d.opened).filter(
          (v): v is number =>
            Number.isInteger(v) && (v as number) >= 0 && (v as number) < MAX_PANELS,
        ),
      ),
    ],
    order: asOneOf(d.order, ORDERS, f.order),
    fx: asOneOf(d.fx, FX, f.fx),
    pace: asNumber(d.pace, f.pace, 0.05, 2),
    hold: asNumber(d.hold, f.hold, 0.2, 10),
  };
}
export const tool = createDocTool(
  withPolish<PanelDoc>({ id: TOOL_ID, initial: initialDoc, normalize }),
);
export const imageIds = (d: PanelDoc) => [d.image?.id];

/** 圖的大小：長邊 1600（沒有放圖時是 1600×1000） */
export function sizeOf(d: Pick<PanelDoc, 'image'>): { w: number; h: number } {
  if (!d.image) return { w: 1600, h: 1000 };
  const k = 1600 / Math.max(d.image.width, d.image.height);
  return {
    w: Math.max(40, Math.round(d.image.width * k)),
    h: Math.max(40, Math.round(d.image.height * k)),
  };
}
export function panels(d: PanelDoc, grid: AlphaGrid | null): Panel[] {
  const { w, h } = sizeOf(d);
  return panelsOf(w, h, cutPolys(w, h, d), d.alpha ? grid : null).slice(0, MAX_PANELS);
}
