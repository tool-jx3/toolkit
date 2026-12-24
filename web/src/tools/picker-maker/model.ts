/** 捏角色網頁的資料：部位 → 零件 → 圖。規格：docs/refactor/specs/picker-maker.md */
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
import { asImageRef } from '@/ui/DocImage';
import { SAMPLE, sampleParts } from './sample';

export const uid = (): string => Math.random().toString(36).slice(2, 10);
/** 疊圖的方式（canvas 的 globalCompositeOperation） */
export const BLENDS = [
  'source-over',
  'multiply',
  'screen',
  'overlay',
  'darken',
  'lighten',
  'color-dodge',
  'color-burn',
  'hard-light',
  'soft-light',
  'difference',
  'exclusion',
  'hue',
  'saturation',
  'color',
  'luminosity',
  'lighter',
] as const;
export type Blend = (typeof BLENDS)[number];
/** 一張圖，座標是整張畫布的 px */
export interface Piece {
  id: string;
  image: AssetImageRef | null;
  /** 內建範例的圖（`sample.ts` 的鑰匙）；空的＝用 image */
  sample: string;
  x: number;
  y: number;
  w: number;
  h: number;
  /** 跟著換色 */
  tint: boolean;
  blend: Blend;
}
export interface Item {
  id: string;
  name: string;
  /** 由下到上 */
  pieces: Piece[];
  /** 選到它時藏起來的部位（id） */
  hides: string[];
}
export interface Part {
  id: string;
  name: string;
  items: Item[];
  /** 一定要選一個 */
  need: boolean;
  /** 可以選好幾個 */
  multi: boolean;
  /** 選單裡看得到 */
  shown: boolean;
  /** 跟著別的部位選同名（沒有就同順位）的零件 */
  follow: string;
  /** 一開始選的零件 */
  start: string[];
  /** 顏色跟著別的部位 */
  colorFrom: string;
  colors: string[];
  /** 可以自己調顏色 */
  free: boolean;
  /** 一開始的顏色；空的＝圖本來的顏色 */
  color: string;
}
export const LOOKS = ['paper', 'night', 'candy', 'mint', 'antique', 'mono'] as const;
export type LookId = (typeof LOOKS)[number];
export const SIZES = ['800', '1200', '1600', 'full'] as const;
export type SizeId = (typeof SIZES)[number];
export const TERM_KEYS = ['personal', 'free', 'sell', 'edit'] as const;
export type TermKey = (typeof TERM_KEYS)[number];
export interface PickerDoc {
  title: string;
  author: string;
  note: string;
  terms: Record<TermKey, boolean>;
  termsNote: string;
  width: number;
  height: number;
  /** 由下到上（越後面畫在越前面） */
  parts: Part[];
  /** 選單的順序（部位的 id） */
  menu: string[];
  look: LookId;
  accent: string;
  avatar: boolean;
  /** 頭像的框：中心（%）與邊長（畫布寬的 %） */
  avatarX: number;
  avatarY: number;
  avatarSize: number;
  code: boolean;
  size: SizeId;
}
export const MAX = { parts: 60, items: 120, pieces: 12, colors: 24, side: 4096 };

export const newPiece = (o: Partial<Piece> = {}): Piece => ({
  id: uid(),
  image: null,
  sample: '',
  x: 0,
  y: 0,
  w: 1,
  h: 1,
  tint: true,
  blend: 'source-over',
  ...o,
});
export const newItem = (name: string, pieces: Piece[] = []): Item => ({
  id: uid(),
  name,
  pieces,
  hides: [],
});
export const newPart = (name: string, o: Partial<Part> = {}): Part => ({
  id: uid(),
  name,
  items: [],
  need: false,
  multi: false,
  shown: true,
  follow: '',
  start: [],
  colorFrom: '',
  colors: [],
  free: false,
  color: '',
  ...o,
});
export const initialDoc = (): PickerDoc => {
  const parts = sampleParts();
  return {
    title: '小小冒險者',
    author: '',
    note: '挑好之後按「存圖」，就可以拿去當跑團的角色。',
    terms: { personal: true, free: true, sell: false, edit: true },
    termsNote: '',
    width: SAMPLE.width,
    height: SAMPLE.height,
    parts,
    menu: menuOrder({ parts, menu: SAMPLE.menu.slice() }),
    look: 'paper',
    accent: '#d9673f',
    avatar: true,
    avatarX: 50,
    avatarY: 36,
    avatarSize: 68,
    code: true,
    size: '1200',
  };
};
export const isSample = (d: PickerDoc): boolean =>
  d.parts.some((p) => p.items.some((i) => i.pieces.some((x) => x.sample)));

/** 選單的順序：清單裡沒有的部位接在後面，不見的拿掉 */
export function menuOrder(d: Pick<PickerDoc, 'parts' | 'menu'>): string[] {
  const all = new Set(d.parts.map((p) => p.id));
  const kept = d.menu.filter((id) => all.delete(id));
  return [...kept, ...all];
}
/** 部位、零件改了之後，把指到不見的東西的設定拿掉；一定要選的至少選一個 */
export function tidy(d: PickerDoc): void {
  const ids = new Set(d.parts.map((p) => p.id));
  const ok = (v: string, self: string) => (v !== self && ids.has(v) ? v : '');
  for (const p of d.parts) {
    p.follow = ok(p.follow, p.id);
    p.colorFrom = ok(p.colorFrom, p.id);
    const own = new Set(p.items.map((i) => i.id));
    p.start = [...new Set(p.start)].filter((id) => own.has(id));
    if (!p.multi) p.start = p.start.slice(0, 1);
    if (p.need && !p.start.length && p.items[0]) p.start = [p.items[0].id];
    for (const i of p.items) i.hides = [...new Set(i.hides)].filter((id) => ok(id, p.id));
  }
  d.menu = menuOrder(d);
}

export function normalize(raw: unknown): PickerDoc {
  const r = asRecord(raw);
  const f = initialDoc();
  const seen = new Set<string>();
  const id = (v: unknown) => {
    let s = asText(v, '', 40);
    if (!s || seen.has(s)) s = uid();
    seen.add(s);
    return s;
  };
  const list = <T>(
    v: unknown,
    max: number,
    make: (x: Record<string, unknown>, i: number) => T,
  ): T[] =>
    asArray(v)
      .slice(0, max)
      .map((x, i) => make(asRecord(x), i));
  const texts = (v: unknown, max: number): string[] =>
    asArray(v)
      .filter((x): x is string => typeof x === 'string')
      .slice(0, max)
      .map((x) => x.slice(0, 40));
  const terms = asRecord(r.terms);
  const d: PickerDoc = {
    title: asText(r.title, f.title, 60),
    author: asText(r.author, '', 60),
    note: asText(r.note, f.note, 400),
    terms: Object.fromEntries(
      TERM_KEYS.map((k) => [k, asBool(terms[k], f.terms[k])]),
    ) as PickerDoc['terms'],
    termsNote: asText(r.termsNote, '', 600),
    width: asInt(r.width, f.width, 16, MAX.side),
    height: asInt(r.height, f.height, 16, MAX.side),
    parts: Array.isArray(r.parts)
      ? list(
          r.parts,
          MAX.parts,
          (p, n): Part => ({
            id: id(p.id),
            name: asText(p.name, `部位 ${n + 1}`, 30),
            items: list(
              p.items,
              MAX.items,
              (i, m): Item => ({
                id: id(i.id),
                name: asText(i.name, `${m + 1}`, 40),
                pieces: list(
                  i.pieces,
                  MAX.pieces,
                  (x): Piece => ({
                    id: id(x.id),
                    image: asImageRef(x.image),
                    sample: asText(x.sample, '', 60),
                    x: asInt(x.x, 0, -MAX.side, MAX.side),
                    y: asInt(x.y, 0, -MAX.side, MAX.side),
                    w: asInt(x.w, 1, 1, MAX.side * 2),
                    h: asInt(x.h, 1, 1, MAX.side * 2),
                    tint: asBool(x.tint, true),
                    blend: asOneOf(x.blend, BLENDS, 'source-over'),
                  }),
                ),
                hides: texts(i.hides, MAX.parts),
              }),
            ),
            need: asBool(p.need, false),
            multi: asBool(p.multi, false),
            shown: asBool(p.shown, true),
            follow: asText(p.follow, '', 40),
            start: texts(p.start, MAX.items),
            colorFrom: asText(p.colorFrom, '', 40),
            colors: asArray(p.colors)
              .slice(0, MAX.colors)
              .map((c) => asHex(c, '#888888')),
            free: asBool(p.free, false),
            color: p.color === '' ? '' : asHex(p.color, ''),
          }),
        )
      : f.parts,
    menu: Array.isArray(r.menu) ? texts(r.menu, MAX.parts) : f.menu,
    look: asOneOf(r.look, LOOKS, f.look),
    accent: asHex(r.accent, f.accent),
    avatar: asBool(r.avatar, f.avatar),
    avatarX: asInt(r.avatarX, f.avatarX, 0, 100),
    avatarY: asInt(r.avatarY, f.avatarY, 0, 100),
    avatarSize: asInt(r.avatarSize, f.avatarSize, 10, 150),
    code: asBool(r.code, f.code),
    size: asOneOf(r.size, SIZES, f.size),
  };
  tidy(d);
  return d;
}
export const assets = createAssetStore('picker-maker');
export const assetIds = (d: PickerDoc): (string | undefined)[] =>
  d.parts.flatMap((p) => p.items.flatMap((i) => i.pieces.map((x) => x.image?.id)));
export const tool = createDocTool({ id: 'picker-maker', initial: initialDoc, normalize });
