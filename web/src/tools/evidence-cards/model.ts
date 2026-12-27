import { type AssetImageRef, createAssetStore } from '@/core/assets';
import { type Polished, withPolish } from '@/core/polish';
import { docText, plainDoc, type RichDoc, validateDoc } from '@/core/richtext';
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
import { asDesign, type Design, makeDesign } from './look';
import { S } from './strings';

export const TOOL_ID = 'evidence-cards';
export const LIMITS = { name: 60, tag: 30, foot: 40, body: 1600, label: 60 };
export const MAX_CARDS = 80;
export const MAX_LABELS = 8;
export const MAX_ITEMS = 200;
export const MAX_SAVED = 24;

/** 自己的圖放哪裡 */
export const PHOTOS = ['top', 'left', 'right', 'cover', 'whole'] as const;
export type PhotoId = (typeof PHOTOS)[number];
/** 背面 */
export const BACKS = ['emblem', 'text', 'image', 'none'] as const;
export type BackId = (typeof BACKS)[number];

/** 自由文字 */
export interface Label {
  id: string;
  text: string;
  /** 中心，卡片寬高的 0～1 */
  x: number;
  y: number;
  /** 字的大小，短邊的 % */
  size: number;
  rotate: number;
  /** 空的＝跟著內文 */
  color: string;
}
export interface Card {
  id: string;
  /** 標題上面的小字、標題（可以換行）、內文、最下面的小字 */
  tag: string;
  name: string;
  body: RichDoc;
  foot: string;
  labels: Label[];
  photo: AssetImageRef | null;
  photoAt: PhotoId;
  /** 圖占的高或寬，% */
  photoSize: number;
  design: Design;
  back: BackId;
  backName: string;
  backBody: RichDoc;
  backPhoto: AssetImageRef | null;
}
export const BLENDS = ['normal', 'multiply', 'screen', 'overlay', 'soft-light'] as const;
export type BlendId = (typeof BLENDS)[number];
/** 盤面上的一個東西；x、y 是中心，w、h 是大小（盤面的 px） */
export interface Item {
  id: string;
  kind: 'card' | 'image' | 'text';
  /** kind＝card */
  card: string;
  back: boolean;
  image: AssetImageRef | null;
  text: string;
  color: string;
  x: number;
  y: number;
  w: number;
  h: number;
  rotate: number;
  opacity: number;
  blend: BlendId;
  shadow: boolean;
  locked: boolean;
}
export interface Board {
  w: number;
  h: number;
  /** 底：某個主題的花樣，或自己的圖 */
  design: Design;
  /** 底只要顏色與花紋，不要外框 */
  bare: boolean;
  image: AssetImageRef | null;
  items: Item[];
  grid: number;
  snap: boolean;
  showGrid: boolean;
}
export interface Saved {
  id: string;
  name: string;
  design: Design;
}
export interface CardsDoc extends Polished {
  title: string;
  cards: Card[];
  board: Board;
  saved: Saved[];
}

let next = 0;
export const newId = (): string => `e${Date.now().toString(36)}${(next++).toString(36)}`;
export const makeCard = (patch: Partial<Card> = {}): Card => ({
  id: newId(),
  tag: '',
  name: '',
  body: plainDoc('', ''),
  foot: '',
  labels: [],
  photo: null,
  photoAt: 'top',
  photoSize: 42,
  design: makeDesign(),
  back: 'emblem',
  backName: '',
  backBody: plainDoc('', ''),
  backPhoto: null,
  ...patch,
});
export const makeItem = (patch: Partial<Item> = {}): Item => ({
  id: newId(),
  kind: 'card',
  card: '',
  back: false,
  image: null,
  text: '',
  color: '#ffffff',
  x: 800,
  y: 450,
  w: 320,
  h: 240,
  rotate: 0,
  opacity: 100,
  blend: 'normal',
  shadow: true,
  locked: false,
  ...patch,
});
export const cardTitle = (c: Card): string => c.name.replace(/\s*\n\s*/g, ' ').trim() || S.untitled;

/** 「*重點*」變成粗體加底線（底線的字沒有另外選顏色時用重點色），範例與貼上一整批都用 */
export function markup(text: string): RichDoc {
  return {
    lines: text.split('\n').map((line) => ({
      runs: line
        .split(/(\*[^*]+\*)/)
        .filter(Boolean)
        .map((part) =>
          part.length > 2 && part.startsWith('*') && part.endsWith('*')
            ? { text: part.slice(1, -1), bold: true, color: '', underline: true }
            : { text: part, bold: false, color: '' },
        ),
    })),
  };
}

const board = (): Board => ({
  w: 1600,
  h: 900,
  design: makeDesign({ theme: 'casefile' }),
  bare: true,
  image: null,
  items: [],
  grid: 40,
  snap: true,
  showGrid: false,
});
export function initial(): CardsDoc {
  const cards = S.samples.map((s) =>
    makeCard({
      ...s,
      body: markup(s.body),
      design: makeDesign(s.design),
    }),
  );
  const spots = [
    [340, 250],
    [800, 250],
    [1260, 250],
    [340, 640],
    [800, 640],
    [1260, 640],
  ] as const;
  return {
    title: S.sampleTitle,
    cards,
    board: {
      ...board(),
      design: makeDesign({ theme: 'mansion', ground: 'damask', scene: 'none', scatter: 'dust' }),
      items: cards
        .slice(0, 6)
        .map((c, i) => makeItem({ card: c.id, x: spots[i]![0], y: spots[i]![1], w: 400, h: 300 })),
    },
    saved: [],
  };
}

function asBody(raw: unknown): RichDoc {
  if (typeof raw === 'string') return plainDoc(raw.slice(0, LIMITS.body), '');
  try {
    return validateDoc(raw, LIMITS.body, { full: true });
  } catch {
    return plainDoc('', '');
  }
}
const asCard = (raw: unknown): Card => {
  const r = asRecord(raw);
  const base = makeCard();
  return {
    id: asText(r.id, '', 40) || base.id,
    tag: asText(r.tag, '', LIMITS.tag),
    name: asText(r.name, '', LIMITS.name),
    body: asBody(r.body),
    foot: asText(r.foot, '', LIMITS.foot),
    labels: asArray(r.labels)
      .slice(0, MAX_LABELS)
      .map((v) => {
        const q = asRecord(v);
        return {
          id: asText(q.id, '', 40) || newId(),
          text: asText(q.text, '', LIMITS.label),
          x: asNumber(q.x, 0.5, 0, 1),
          y: asNumber(q.y, 0.5, 0, 1),
          size: asNumber(q.size, 5, 2, 30),
          rotate: asInt(q.rotate, 0, -180, 180),
          color: asHex(q.color, ''),
        };
      }),
    photo: asImageRef(r.photo),
    photoAt: asOneOf(r.photoAt, PHOTOS, 'top'),
    photoSize: asInt(r.photoSize, 42, 15, 75),
    design: asDesign(r.design),
    back: asOneOf(r.back, BACKS, 'emblem'),
    backName: asText(r.backName, '', LIMITS.name),
    backBody: asBody(r.backBody),
    backPhoto: asImageRef(r.backPhoto),
  };
};
/** 編號重複的（檔案被改過）換一個新的 */
const unique = <T extends { id: string }>(list: T[]): T[] => {
  const seen = new Set<string>();
  return list.map((v) => {
    const id = seen.has(v.id) ? newId() : v.id;
    seen.add(id);
    return id === v.id ? v : { ...v, id };
  });
};
export function normalize(raw: unknown): CardsDoc {
  const r = asRecord(raw);
  const start = initial();
  if (!Array.isArray(r.cards)) return start;
  const cards = unique(r.cards.slice(0, MAX_CARDS).map(asCard));
  if (!cards.length) cards.push(makeCard());
  const ids = new Set(cards.map((c) => c.id));
  const b = asRecord(r.board);
  const w = asInt(b.w, 1600, 200, 6000);
  const h = asInt(b.h, 900, 200, 6000);
  return {
    title: asText(r.title, '', 60),
    cards,
    board: {
      w,
      h,
      design: asDesign(b.design),
      bare: asBool(b.bare, true),
      image: asImageRef(b.image),
      grid: asInt(b.grid, 40, 4, 400),
      snap: asBool(b.snap, true),
      showGrid: asBool(b.showGrid, false),
      items: unique(
        asArray(b.items)
          .slice(0, MAX_ITEMS)
          .map((v) => {
            const q = asRecord(v);
            return makeItem({
              ...(typeof q.id === 'string' && q.id ? { id: q.id.slice(0, 40) } : {}),
              kind: asOneOf(q.kind, ['card', 'image', 'text'] as const, 'card'),
              card: asText(q.card, '', 40),
              back: asBool(q.back, false),
              image: asImageRef(q.image),
              text: asText(q.text, '', 200),
              color: asHex(q.color, '#ffffff'),
              x: asNumber(q.x, w / 2, -w, w * 2),
              y: asNumber(q.y, h / 2, -h, h * 2),
              w: asNumber(q.w, 320, 8, 12000),
              h: asNumber(q.h, 240, 8, 12000),
              rotate: asNumber(q.rotate, 0, -360, 360),
              opacity: asInt(q.opacity, 100, 0, 100),
              blend: asOneOf(q.blend, BLENDS, 'normal'),
              shadow: asBool(q.shadow, true),
              locked: asBool(q.locked, false),
            });
          }),
      ).filter((v) =>
        v.kind === 'card' ? ids.has(v.card) : v.kind === 'image' ? !!v.image : true,
      ),
    },
    saved: unique(
      asArray(r.saved)
        .slice(0, MAX_SAVED)
        .map((v) => {
          const q = asRecord(v);
          return {
            id: asText(q.id, '', 40) || newId(),
            name: asText(q.name, '', 30),
            design: asDesign(q.design),
          };
        }),
    ),
  };
}
export const tool = createDocTool<CardsDoc>(withPolish({ id: TOOL_ID, initial, normalize }));
export const assets = createAssetStore(TOOL_ID);
export const imageIds = (d: CardsDoc): (string | null)[] => [
  ...d.cards.flatMap((c) => [c.photo?.id ?? null, c.backPhoto?.id ?? null]),
  d.board.image?.id ?? null,
  ...d.board.items.map((i) => i.image?.id ?? null),
];
/** 一張卡用到的字（載字型用） */
export const cardText = (c: Card): string =>
  [
    c.tag,
    c.name,
    docText(c.body),
    c.foot,
    c.backName,
    docText(c.backBody),
    ...c.labels.map((l) => l.text),
  ].join('');
