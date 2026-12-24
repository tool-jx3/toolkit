import { ICON_SETS, iconCells, iconName, iconSetOf, isIcon } from '@/core/pixelicon/catalog';
import { PALETTES, rampFrom } from '@/core/pixelicon/colors';
import {
  type IconColors,
  RAMPS,
  type Ramp,
  type RampColors,
  recolor,
} from '@/core/pixelicon/ramps';
import { readCells, writeCells } from '@/core/pixelicon/raster';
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
  type DocTool,
} from '@/core/storage';

export const TOOL_ID = 'pixel-icon';
export const SHADOWS = ['none', 'hard', 'soft', 'floor'] as const;
export const PLATES = ['none', 'square', 'circle', 'scallop', 'shield', 'slot'] as const;
export const CORNERS = ['tl', 'tr', 'bl', 'br'] as const;
export const ANIMS = [
  'float',
  'bounce',
  'sway',
  'beat',
  'spin',
  'shake',
  'shine',
  'rainbow',
  'flash',
] as const;
export type Anim = (typeof ANIMS)[number];
export const LAYOUTS = ['plain', 'slots', 'cards', 'tile'] as const;
export const OWN_MAX = 80;
export const SHEET_MAX = 120;
export const NAME_MAX = 16;

/** 自己畫的（或改過的）圖示 */
export interface OwnIcon {
  id: string;
  name: string;
  cells: string;
}
export interface SheetItem {
  /** 圖示的 id，或 `own:` 開頭的自己畫的 */
  icon: string;
  count: number;
  /** 空著就用圖示的名字 */
  name: string;
}
export type Swap = Partial<Record<Ramp, Ramp>>;
export interface IconDoc {
  pick: string;
  group: string;
  palette: number;
  /** 改過的色系：本色一個顏色，其他三階自動算 */
  tweak: Partial<Record<Ramp, string>>;
  /** 外框的顏色；空的＝跟著配色 */
  ink: string;
  /** 只有這個圖示換掉的色系 */
  swaps: Record<string, Swap>;
  flip: boolean;
  ring: number;
  ringColor: string;
  shadow: (typeof SHADOWS)[number];
  shadowColor: string;
  plate: (typeof PLATES)[number];
  plateColor: string;
  badge: string;
  badgeColor: string;
  corner: (typeof CORNERS)[number];
  /** 四周再留幾格 */
  pad: number;
  /** 一格畫成幾個像素 */
  dot: number;
  anim: Anim;
  seconds: number;
  own: OwnIcon[];
  sheet: SheetItem[];
  layout: (typeof LAYOUTS)[number];
  columns: number;
  gap: number;
  sheetDot: number;
  sheetTitle: string;
  sheetBack: string;
  sheetClear: boolean;
  panelColor: string;
}
const START = [
  'shortcake',
  'bubbletea',
  'cat',
  'bunny',
  'sakura',
  'polaroid',
  'potion',
  'magicsword',
  'spellbook',
  'magnifier',
  'd20',
  'ghost',
];
export const initialDoc = (): IconDoc => ({
  pick: 'shortcake',
  group: 'food',
  palette: 0,
  tweak: {},
  ink: '',
  swaps: {},
  flip: false,
  ring: 0,
  ringColor: '#ffffff',
  shadow: 'none',
  shadowColor: '#43233f',
  plate: 'none',
  plateColor: '#ffd3e2',
  badge: '',
  badgeColor: '#f4546f',
  corner: 'br',
  pad: 2,
  dot: 10,
  anim: 'bounce',
  seconds: 1,
  own: [],
  sheet: START.map((icon) => ({ icon, count: 1, name: '' })),
  layout: 'slots',
  columns: 4,
  gap: 2,
  sheetDot: 5,
  sheetTitle: '',
  sheetBack: '#fdf1f5',
  sheetClear: true,
  panelColor: '#d9a878',
});
const isRamp = (v: unknown): v is Ramp => RAMPS.includes(v as Ramp);
export const isOwn = (pick: string): boolean => pick.startsWith('own:');

export function normalize(raw: unknown): IconDoc {
  const d = asRecord(raw);
  const b = initialDoc();
  const own: OwnIcon[] = [];
  for (const v of asArray(d.own).slice(0, OWN_MAX)) {
    const o = asRecord(v);
    if (typeof o.id !== 'string' || !/^own:[\w-]{1,20}$/.test(o.id) || !readCells(o.cells))
      continue;
    if (own.some((q) => q.id === o.id)) continue;
    own.push({ id: o.id, name: asText(o.name, '', NAME_MAX), cells: o.cells as string });
  }
  const known = (v: unknown): v is string =>
    typeof v === 'string' && (isIcon(v) || own.some((o) => o.id === v));
  const tweak: IconDoc['tweak'] = {};
  for (const [r, c] of Object.entries(asRecord(d.tweak)))
    if (isRamp(r) && asHex(c, '')) tweak[r] = asHex(c, '');
  const swaps: IconDoc['swaps'] = {};
  for (const [icon, list] of Object.entries(asRecord(d.swaps))) {
    if (!known(icon)) continue;
    const s: Swap = {};
    for (const [a, z] of Object.entries(asRecord(list))) if (isRamp(a) && isRamp(z)) s[a] = z;
    if (Object.keys(s).length) swaps[icon] = s;
  }
  const pick = known(d.pick) ? d.pick : b.pick;
  return {
    pick,
    group: asOneOf(
      d.group,
      ICON_SETS.map((s) => s.id),
      isOwn(pick) ? b.group : iconSetOf(pick),
    ),
    palette: asInt(d.palette, b.palette, 0, PALETTES.length - 1),
    tweak,
    ink: asHex(d.ink, ''),
    swaps,
    flip: asBool(d.flip, b.flip),
    ring: asInt(d.ring, b.ring, 0, 3),
    ringColor: asHex(d.ringColor, b.ringColor),
    shadow: asOneOf(d.shadow, SHADOWS, b.shadow),
    shadowColor: asHex(d.shadowColor, b.shadowColor),
    plate: asOneOf(d.plate, PLATES, b.plate),
    plateColor: asHex(d.plateColor, b.plateColor),
    badge: asText(d.badge, '', 3),
    badgeColor: asHex(d.badgeColor, b.badgeColor),
    corner: asOneOf(d.corner, CORNERS, b.corner),
    pad: asInt(d.pad, b.pad, 0, 16),
    dot: asInt(d.dot, b.dot, 1, 40),
    anim: asOneOf(d.anim, ANIMS, b.anim),
    seconds: asNumber(d.seconds, b.seconds, 0.4, 4),
    own,
    sheet: Array.isArray(d.sheet)
      ? d.sheet
          .map(asRecord)
          .filter((o) => known(o.icon))
          .slice(0, SHEET_MAX)
          .map((o) => ({
            icon: o.icon as string,
            count: asInt(o.count, 1, 0, 999),
            name: asText(o.name, '', NAME_MAX),
          }))
      : b.sheet,
    layout: asOneOf(d.layout, LAYOUTS, b.layout),
    columns: asInt(d.columns, b.columns, 1, 16),
    gap: asInt(d.gap, b.gap, 0, 20),
    sheetDot: asInt(d.sheetDot, b.sheetDot, 1, 16),
    sheetTitle: asText(d.sheetTitle, '', 30),
    sheetBack: asHex(d.sheetBack, b.sheetBack),
    sheetClear: asBool(d.sheetClear, b.sheetClear),
    panelColor: asHex(d.panelColor, b.panelColor),
  };
}
export const tool: DocTool<IconDoc> = createDocTool<IconDoc>({
  id: TOOL_ID,
  initial: initialDoc,
  normalize,
});

/* ---------- 讀出來 ---------- */

type Colorful = Pick<IconDoc, 'palette' | 'tweak' | 'ink'>;
/** 現在的配色：整組配色＋自己改過的 */
export function colorsOf(d: Colorful): IconColors {
  const base = PALETTES[d.palette]?.[1] ?? PALETTES[0]![1];
  const ink = d.ink || base.ink;
  const ramps: Record<Ramp, RampColors> = { ...base.ramps };
  for (const r of RAMPS) if (d.tweak[r]) ramps[r] = rampFrom(d.tweak[r], ink);
  return { ink, ramps };
}
const ownOf = (d: Pick<IconDoc, 'own'>, pick: string) => d.own.find((o) => o.id === pick);
/** 還沒換色系的格子 */
export const rawCells = (d: Pick<IconDoc, 'own'>, pick: string): Uint8Array =>
  (isOwn(pick) ? readCells(ownOf(d, pick)?.cells) : null) ?? iconCells(isOwn(pick) ? '' : pick);
export function cellsOf(d: Pick<IconDoc, 'own' | 'swaps'>, pick: string): Uint8Array {
  const cells = rawCells(d, pick);
  const swap = d.swaps[pick];
  return swap ? recolor(cells, swap) : cells;
}
export const nameOf = (d: Pick<IconDoc, 'own'>, pick: string): string =>
  isOwn(pick) ? ownOf(d, pick)?.name || '自己畫的' : iconName(pick);

/* ---------- 改 ---------- */

export function addOwn(d: IconDoc, cells: Uint8Array, name: string): boolean {
  if (d.own.length >= OWN_MAX) return false;
  let n = d.own.length + 1;
  while (d.own.some((o) => o.id === `own:${n}`)) n++;
  const id = `own:${n}`;
  d.own.push({ id, name: name.slice(0, NAME_MAX), cells: writeCells(cells) });
  d.pick = id;
  return true;
}
/** 改現在這一個的格子；站上附的圖示會先複製一份到「自己的」。放不下時回傳 false */
export function editCells(
  d: IconDoc,
  change: (cells: Uint8Array) => Uint8Array | undefined,
): boolean {
  const now = cellsOf(d, d.pick).slice();
  const next = change(now) ?? now;
  if (!isOwn(d.pick)) return addOwn(d, next, `${nameOf(d, d.pick)}（改）`);
  const o = ownOf(d, d.pick);
  if (!o) return false;
  o.cells = writeCells(next);
  delete d.swaps[d.pick];
  return true;
}
export function removeOwn(d: IconDoc, id: string): void {
  d.own = d.own.filter((o) => o.id !== id);
  d.sheet = d.sheet.filter((s) => s.icon !== id);
  delete d.swaps[id];
  if (d.pick === id) d.pick = d.own.at(-1)?.id ?? initialDoc().pick;
}
export function toggleSheet(d: IconDoc, icon: string): void {
  if (d.sheet.some((s) => s.icon === icon)) d.sheet = d.sheet.filter((s) => s.icon !== icon);
  else if (d.sheet.length < SHEET_MAX) d.sheet.push({ icon, count: 1, name: '' });
}
export function setSwap(d: IconDoc, from: Ramp, to: Ramp): void {
  const s: Swap = { ...d.swaps[d.pick] };
  if (from === to) delete s[from];
  else s[from] = to;
  if (Object.keys(s).length) d.swaps[d.pick] = s;
  else delete d.swaps[d.pick];
}
