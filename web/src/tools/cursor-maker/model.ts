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
import { createRandom, type Random } from '@/core/timeline/random';
import { asImageRef } from '@/ui/DocImage';
import type { Card, Scene } from './compose';
import { MASCOT_COLOR } from './mascots';
import * as P from './parts';
import { type PixelateOptions, SHAPES } from './pixelate';
import { CHARACTERS, PALETTES, SCRIPTS, type ScriptId, STYLES } from './presets';
import type { SymbolStyle } from './symbols';

export const TOOL_ID = 'cursor-maker';
export const ANIMS = ['all', 'busy', 'none'] as const;
export const BOARDS = ['plaid', 'dots', 'stars', 'check', 'plain', 'none'] as const;
/** 可以選的快慢：每一格幾個 1/60 秒（換算成每秒的格數剛好是整數） */
export const PACES = [4, 5, 6, 10, 12] as const;
export const CELLS = ['dark', 'light', 'none'] as const;

export interface CursorDoc {
  name: string;
  author: string;
  /** 主角：小人，或自己的圖 */
  source: 'chibi' | 'image';
  look: P.Look;
  colors: P.Colors;
  cards: Record<P.Role, Card>;
  symbol: SymbolStyle;
  mascot: P.MascotId;
  mascotColor: string;
  edge: number;
  edgeColor: string;
  flip: boolean;
  dx: number;
  dy: number;
  /** 自己的圖（主角與各個游標自己的），key 是圖片的 id */
  image: AssetImageRef | null;
  extra: AssetImageRef[];
  pixel: PixelateOptions;
  anim: (typeof ANIMS)[number];
  /** 每一格幾分之一秒（單位 1/60 秒） */
  pace: number;
  board: {
    pattern: (typeof BOARDS)[number];
    color: string;
    color2: string;
    cell: (typeof CELLS)[number];
    text: string;
    note: string;
  };
}

export const makeCard = (over: Partial<Card> = {}): Card => ({
  prop: 'none',
  face: 'calm',
  pose: 'auto',
  fx: 'none',
  move: 'breathe',
  show: true,
  image: null,
  ...over,
});
/** 一整組的安排；舊的「有沒有小人」與自己的圖留著 */
export function applyScript(
  cards: Record<P.Role, Card> | null,
  id: ScriptId,
): Record<P.Role, Card> {
  return Object.fromEntries(
    P.ROLES.map((r) => [
      r,
      makeCard({
        ...SCRIPTS[id].cards[r],
        ...(cards ? { show: cards[r].show, image: cards[r].image } : {}),
      }),
    ]),
  ) as Record<P.Role, Card>;
}
export function applyCharacter(d: CursorDoc, i: number): void {
  const c = CHARACTERS[i] ?? CHARACTERS[0]!;
  d.source = 'chibi';
  d.name = c.name;
  d.look = { ...c.look };
  d.colors = { ...c.colors };
  d.mascot = c.mascot;
  d.mascotColor = c.mascotColor ?? MASCOT_COLOR[c.mascot];
  d.symbol = { ...d.symbol, ...STYLES[c.style].colors, ...c.symbol };
  d.cards = applyScript(d.cards, c.script);
  d.board = { ...d.board, ...c.board };
}
export function initialDoc(): CursorDoc {
  const d: CursorDoc = {
    name: '',
    author: '',
    source: 'chibi',
    look: { ...CHARACTERS[0]!.look },
    colors: { ...CHARACTERS[0]!.colors },
    cards: applyScript(null, 'detective'),
    symbol: {
      arrow: 'classic',
      hand: 'finger',
      busy: 'ring',
      text: 'beam',
      sizer: 'chevron',
      finish: 'bevel',
      fill: '#4c4a66',
      line: '#ffffff',
      accent: '#ff7f9a',
      badge: true,
    },
    mascot: 'cat',
    mascotColor: MASCOT_COLOR.cat,
    edge: 1,
    edgeColor: '#ffffff',
    flip: false,
    dx: 0,
    dy: 0,
    image: null,
    extra: [],
    pixel: { size: 48, colors: 24, shape: 'auto', outline: true },
    anim: 'all',
    pace: 6,
    board: {
      pattern: 'plaid',
      color: '#565160',
      color2: '#46414f',
      cell: 'dark',
      text: '',
      note: '滑鼠游標',
    },
  };
  applyCharacter(d, 0);
  return d;
}

const lookOf = (raw: unknown, f: P.Look): P.Look => {
  const r = asRecord(raw);
  return Object.fromEntries(
    P.PART_KEYS.map((k) => [k, asOneOf(r[k], P.LISTS[k] as readonly string[], f[k])]),
  ) as unknown as P.Look;
};
function normalize(raw: unknown): CursorDoc {
  const f = initialDoc();
  const r = asRecord(raw);
  const colors = asRecord(r.colors);
  const sym = asRecord(r.symbol);
  const cards = asRecord(r.cards);
  const board = asRecord(r.board);
  const pixel = asRecord(r.pixel);
  const image = asImageRef(r.image);
  const extra = asArray(r.extra)
    .map(asImageRef)
    .filter((x) => x !== null)
    .slice(0, 17);
  const known = new Set(extra.map((x) => x.id));
  return {
    name: asText(r.name, f.name, 30),
    author: asText(r.author, f.author, 30),
    source: asOneOf(r.source, ['chibi', 'image'] as const, 'chibi'),
    look: lookOf(r.look, f.look),
    colors: Object.fromEntries(
      P.COLOR_IDS.map((k) => [k, asHex(colors[k], f.colors[k])]),
    ) as P.Colors,
    cards: Object.fromEntries(
      P.ROLES.map((role) => {
        const c = asRecord(cards[role]);
        const g = f.cards[role];
        const own = typeof c.image === 'string' && known.has(c.image) ? c.image : null;
        return [
          role,
          {
            prop: asOneOf(c.prop, P.PROPS, g.prop),
            face: asOneOf(c.face, P.FACES, g.face),
            pose: asOneOf(c.pose, P.POSES, g.pose),
            fx: asOneOf(c.fx, P.FXS, g.fx),
            move: asOneOf(c.move, P.MOVES, g.move),
            show: asBool(c.show, true),
            image: own,
          },
        ];
      }),
    ) as Record<P.Role, Card>,
    symbol: {
      ...(Object.fromEntries(
        (Object.keys(P.SYMBOL_LISTS) as P.SymbolKey[]).map((k) => [
          k,
          asOneOf(sym[k], P.SYMBOL_LISTS[k] as readonly string[], f.symbol[k]),
        ]),
      ) as unknown as P.Symbols),
      fill: asHex(sym.fill, f.symbol.fill),
      line: asHex(sym.line, f.symbol.line),
      accent: asHex(sym.accent, f.symbol.accent),
      badge: asBool(sym.badge, true),
    },
    mascot: asOneOf(r.mascot, P.MASCOTS, f.mascot),
    mascotColor: asHex(r.mascotColor, f.mascotColor),
    edge: asInt(r.edge, f.edge, 0, 2),
    edgeColor: asHex(r.edgeColor, f.edgeColor),
    flip: asBool(r.flip, false),
    dx: asInt(r.dx, 0, -12, 12),
    dy: asInt(r.dy, 0, -12, 12),
    image,
    extra,
    pixel: {
      size: asInt(pixel.size, f.pixel.size, 20, 60),
      colors: asInt(pixel.colors, f.pixel.colors, 0, 48),
      shape: asOneOf(pixel.shape, SHAPES, 'auto'),
      outline: asBool(pixel.outline, true),
    },
    anim: asOneOf(r.anim, ANIMS, 'all'),
    pace: PACES.find((v) => v === r.pace) ?? 6,
    board: {
      pattern: asOneOf(board.pattern, BOARDS, f.board.pattern),
      color: asHex(board.color, f.board.color),
      color2: asHex(board.color2, f.board.color2),
      cell: asOneOf(board.cell, CELLS, f.board.cell),
      text: asText(board.text, f.board.text, 24),
      note: asText(board.note, f.board.note, 40),
    },
  };
}
export const tool = createDocTool<CursorDoc>({
  id: TOOL_ID,
  version: 1,
  initial: initialDoc,
  normalize,
});
export const assets = createAssetStore(TOOL_ID);
export const imageIds = (d: CursorDoc): string[] => [
  ...(d.image ? [d.image.id] : []),
  ...P.ROLES.map((r) => d.cards[r].image).filter((x) => x !== null),
];
export const sceneOf = (d: CursorDoc): Scene => ({
  look: d.look,
  colors: d.colors,
  symbol: d.symbol,
  mascot: d.mascot,
  mascotColor: d.mascotColor,
  edge: d.edge,
  edgeColor: d.edgeColor,
  flip: d.flip,
  dx: d.dx,
  dy: d.dy,
});
export const titleOf = (d: Pick<CursorDoc, 'name'>): string => d.name.trim() || '像素游標';
/** 這個游標會不會動 */
export const isMoving = (d: Pick<CursorDoc, 'anim'>, role: P.Role): boolean =>
  d.anim === 'all' || (d.anim === 'busy' && (role === 'busy' || role === 'working'));

/* ---------- 隨機 ---------- */
export type RollId = 'all' | 'hair' | 'wear' | 'colors' | 'acts';
export const ROLLS: readonly RollId[] = ['all', 'hair', 'wear', 'colors', 'acts'];
export function roll(d: CursorDoc, seed: number, what: RollId): void {
  const r: Random = createRandom(`cursor-${seed}`);
  const maybe = <T>(list: readonly T[], chance: number): T =>
    r.next() < chance ? r.pick(list.slice(1)) : list[0]!;
  const all = what === 'all';
  d.source = 'chibi';
  if (all || what === 'hair') {
    d.look.bangs = r.pick(P.BANGS.filter((x) => x !== 'bald'));
    d.look.side = r.pick(P.SIDES);
    d.look.back = r.pick(P.BACKS.filter((x) => x !== 'none'));
  }
  if (all) d.look.eyes = r.pick(P.EYES);
  if (all || what === 'wear') {
    d.look.hat = maybe(P.HATS, 0.65);
    d.look.ear = maybe(P.EARS, d.look.hat === 'none' ? 0.6 : 0.15);
    d.look.gear = maybe(P.GEARS, 0.25);
    d.look.clothes = r.pick(P.CLOTHES);
    d.look.neck = maybe(P.NECKS, 0.35);
    d.look.behind = maybe(P.BEHINDS, 0.4);
    d.look.seat = maybe(P.SEATS, 0.3);
  }
  if (all || what === 'colors') {
    const p = r.pick(PALETTES);
    d.colors = { ...p.colors };
    const s = STYLES[r.pick(Object.keys(STYLES) as (keyof typeof STYLES)[])];
    d.symbol = { ...d.symbol, ...s.colors };
  }
  if (all) {
    d.mascot = r.pick(P.MASCOTS.filter((x) => x !== 'none'));
    d.mascotColor = MASCOT_COLOR[d.mascot];
    d.symbol.arrow = r.pick(P.ARROWS);
    d.symbol.busy = r.pick(P.BUSYS);
    d.symbol.sizer = r.pick(P.SIZERS);
    d.name = '';
  }
  if (all || what === 'acts')
    d.cards = applyScript(d.cards, r.pick(Object.keys(SCRIPTS) as ScriptId[]));
}
