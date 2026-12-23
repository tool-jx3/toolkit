/** 新增元素的預設、選取與修改（清單、畫面、檢查器共用） */
import { EMBLEM_IDS } from '@/core/vector/emblems';
import {
  BOARD_SIZE,
  type BoardId,
  EL_MAX,
  type El,
  el,
  fixEl,
  type Kind,
  type LayerId,
  newId,
  type Part,
  type SetDoc,
  STYLES,
} from './model';
import { tool } from './themes';

/** 寬扁的小裝飾 */
const WIDE = new Set([
  'tris',
  'slashes',
  'chevrons',
  'xs',
  'ruler',
  'barcode',
  'wave',
  'divider',
  'hazard',
  'moons',
  'tape',
  'lacebar',
  'ribbon',
  'cubes',
  'planets',
]);
/** 橫的、但沒有那麼扁（比例，框寬 420） */
const BROAD: Record<string, number> = {
  scribble: 0.3,
  loops: 0.36,
  bubble: 0.5,
  ticket: 0.46,
  player: 0.4,
  staff: 0.42,
  comet: 0.6,
  postmark: 0.5,
  ink: 0.56,
  streams: 0.5,
  bow: 0.72,
  butterfly: 0.78,
  receipt: 1.7,
  capsule: 0.42,
  flask: 1.18,
  heartballoon: 1.3,
  starballoon: 1.3,
  candle: 1.5,
  tentacle: 1.2,
  tube: 1.6,
};
/** 本來就有自己的字，或放短的字才好看 */
const SHORT = new Set([
  'burst',
  'badge',
  'ribbon',
  'bubble',
  'ticket',
  'receipt',
  'player',
  'postmark',
]);
const PRESET: Record<Kind, Omit<Part, 'kind'>> = {
  photo: { src: 'p1', w: 760, h: 460 },
  item: { src: 'i1', w: 460, h: 460 },
  shape: { w: 380, h: 380 },
  screen: { src: 'p2', w: 900, h: 506, a: 1, b: 0, c: 3 },
  panels: { w: 1500, h: 340, gap: 40, size: 24 },
  person: { w: 300, h: 420, size: 24 },
  title: { w: 1000, h: 240, text: '{標題}', line: 4 },
  text: { w: 620, h: 140, text: '{短句}', size: 30 },
  hud: { w: 260, h: 260, text: '{英文}' },
  prop: { w: 260, h: 260 },
  emblem: { w: 240, h: 240, art: EMBLEM_IDS[0], line: 0 },
  net: { w: 760, h: 440, line: 2 },
  fall: { layer: 'front', amount: 40 },
  smoke: { layer: 'front', amount: 45 },
  wash: { layer: 'front', amount: 45 },
};
const FULL = new Set<Kind>(['fall', 'smoke', 'wash']);
/** 整個畫面大的：擋住其他東西，所以從清單選到才能在畫面上拖 */
export const isBig = (e: El, board: BoardId): boolean => {
  const [W, H] = BOARD_SIZE[board];
  return FULL.has(e.kind) || (e.w >= W * 0.82 && e.h >= H * 0.82);
};
/** 一個新的元素，放在畫面中間 */
export function makeEl(kind: Kind, style: string, board: BoardId, cast = 4): El {
  const [W, H] = BOARD_SIZE[board];
  const p = PRESET[kind];
  const k = board === 'cutin' ? 0.6 : 1;
  const wide = kind === 'hud' && WIDE.has(style);
  const ratio = kind === 'hud' || kind === 'prop' ? BROAD[style] : undefined;
  const base = wide ? 520 : ratio ? (ratio < 1 ? 420 : 300) : (p.w ?? 400);
  const w = FULL.has(kind) ? W : base * k;
  const h = FULL.has(kind) ? H : (wide ? 60 : ratio ? base * ratio : (p.h ?? 400)) * k;
  return fixEl(
    el({
      ...p,
      ...(kind === 'hud' && SHORT.has(style) ? { text: '' } : {}),
      kind,
      style: STYLES[kind].includes(style) ? style : STYLES[kind][0],
      id: newId(),
      count: cast,
      seed: 1 + Math.floor(Math.random() * 900),
      ...(kind === 'person' && style === 'cut'
        ? { w: 620 * k, h: 960 * k, look: 'color' }
        : { w, h }),
      x: W / 2,
      y: H / 2,
    } as Part),
  )!;
}
export const elsOf = (d: SetDoc): El[] => d.boards[d.board].els;
export const findEl = (d: SetDoc, id: string | null): El | undefined =>
  id === null ? undefined : elsOf(d).find((e) => e.id === id);

export function patchEl(id: string, next: Partial<El>): void {
  tool.edit((d) => {
    const list = elsOf(d);
    const i = list.findIndex((e) => e.id === id);
    const fixed = i < 0 ? null : fixEl({ ...list[i]!, ...next });
    if (fixed) list[i] = fixed;
  });
}
/** 加在同一層的最上面；滿了回傳 false */
export function addEl(e: El): boolean {
  if (elsOf(tool.now()).length >= EL_MAX) return false;
  tool.edit((d) => {
    elsOf(d).push(e);
  });
  return true;
}
export function removeEl(id: string): void {
  tool.edit((d) => {
    const b = d.boards[d.board];
    b.els = b.els.filter((e) => e.id !== id);
  });
}
/** 同一層裡的順序（後面的畫在上面） */
export function reorder(layer: LayerId, from: number, to: number): void {
  tool.edit((d) => {
    const b = d.boards[d.board];
    const mine = b.els.filter((e) => e.layer === layer);
    const [x] = mine.splice(from, 1);
    if (!x) return;
    mine.splice(to, 0, x);
    b.els = [...b.els.filter((e) => e.layer !== layer), ...mine];
  });
}
