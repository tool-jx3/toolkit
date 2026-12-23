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

export const TOOL_ID = 'clue-board';
export const KINDS = ['photo', 'polaroid', 'note', 'clip', 'paper', 'tag'] as const;
export type CardKind = (typeof KINDS)[number];
export const BOARDS = ['cork', 'concrete', 'black', 'kraft'] as const;
export const SIZES = {
  wide: { width: 1920, height: 1080 },
  board: { width: 1600, height: 1100 },
  square: { width: 1400, height: 1400 },
} as const;
export const STEPS = 9;
export const MAX_CARDS = 40;
export const MAX_LINKS = 80;

export interface Card {
  id: string;
  kind: CardKind;
  /** 中心 */
  x: number;
  y: number;
  width: number;
  rotate: number;
  title: string;
  text: string;
  image: AssetImageRef | null;
  color: string;
  pin: string;
  /** 第幾次公開（1＝一開始就在） */
  step: number;
}
export interface Link {
  id: string;
  from: string;
  to: string;
  label: string;
  color: string;
  /** 不確定的關係 */
  dashed: boolean;
}
export interface ClueDoc {
  title: string;
  board: (typeof BOARDS)[number];
  size: keyof typeof SIZES;
  cards: Card[];
  links: Link[];
  seed: number;
}

export const uid = (): string => Math.random().toString(36).slice(2, 10);
export const RED = '#c4262e';

const WIDTH: Record<CardKind, number> = {
  photo: 320,
  polaroid: 300,
  note: 270,
  clip: 400,
  paper: 370,
  tag: 290,
};
export const newCard = (kind: CardKind, x: number, y: number): Card => ({
  id: uid(),
  kind,
  x,
  y,
  width: WIDTH[kind],
  rotate: 0,
  title: '',
  text: '',
  image: null,
  color: kind === 'note' ? '#f7dc6f' : '#f6f1e4',
  pin: RED,
  step: 1,
});

const sample = (id: string, v: Partial<Card> & Pick<Card, 'kind' | 'x' | 'y'>): Card => ({
  ...newCard(v.kind, v.x, v.y),
  id,
  ...v,
});

export const initialDoc = (): ClueDoc => ({
  title: '北谷鎮失蹤案',
  board: 'cork',
  size: 'board',
  cards: [
    sample('s1', {
      kind: 'polaroid',
      x: 270,
      y: 330,
      rotate: -4,
      title: '林若琳（19）',
      text: '10/30 之後沒有人見過她',
    }),
    sample('s2', {
      kind: 'clip',
      x: 800,
      y: 250,
      rotate: 2,
      title: '燈塔熄滅三日 漁會束手無策',
      text: '北谷燈塔自上週五起無故熄滅，看守人至今下落不明。附近居民表示，夜裡仍看得見光，只是不在塔上。',
    }),
    sample('s3', {
      kind: 'note',
      x: 1270,
      y: 330,
      rotate: 5,
      title: '',
      text: '第三天的潮汐表\n被人撕掉了\n為什麼？',
    }),
    sample('s4', {
      kind: 'photo',
      x: 460,
      y: 790,
      rotate: 3,
      title: '廢棄罐頭廠',
      text: '地下室的門是新的',
    }),
    sample('s5', {
      kind: 'paper',
      x: 960,
      y: 800,
      rotate: -2,
      title: '值班紀錄',
      text: '02:10　聽見三聲汽笛\n02:14　水位異常\n02:15　（以下空白）',
      step: 2,
    }),
    sample('s6', {
      kind: 'tag',
      x: 1360,
      y: 770,
      rotate: -3,
      title: '柯神父？',
      text: '不在場證明是假的',
      step: 3,
    }),
  ],
  links: [
    { id: 'l1', from: 's1', to: 's2', label: '同一天', color: RED, dashed: false },
    { id: 'l2', from: 's2', to: 's3', label: '', color: RED, dashed: false },
    { id: 'l3', from: 's1', to: 's4', label: '最後的訊號', color: RED, dashed: false },
    { id: 'l4', from: 's4', to: 's5', label: '', color: RED, dashed: false },
    { id: 'l5', from: 's5', to: 's6', label: '誰寫的？', color: '#2f5fb3', dashed: true },
  ],
  seed: 1,
});

export function normalize(raw: unknown): ClueDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  if (!Array.isArray(d.cards)) return f;
  const size = asOneOf(d.size, Object.keys(SIZES) as ClueDoc['size'][], f.size);
  const seen = new Set<string>();
  const cards = asArray(d.cards)
    .slice(0, MAX_CARDS)
    .map((v): Card => {
      const c = asRecord(v);
      const kind = asOneOf(c.kind, KINDS, 'note');
      const base = newCard(kind, 0, 0);
      let id = asText(c.id, '', 40) || uid();
      if (seen.has(id)) id = uid();
      seen.add(id);
      return {
        id,
        kind,
        x: asInt(c.x, 300, 0, 2000),
        y: asInt(c.y, 300, 0, 2000),
        width: asInt(c.width, base.width, 120, 700),
        rotate: asInt(c.rotate, 0, -45, 45),
        title: asText(c.title, '', 60),
        text: asText(c.text, '', 400),
        image: asImageRef(c.image),
        color: asHex(c.color, base.color),
        pin: asHex(c.pin, RED),
        step: asInt(c.step, 1, 1, STEPS),
      };
    });
  const links = asArray(d.links)
    .slice(0, MAX_LINKS)
    .map((v): Link => {
      const l = asRecord(v);
      return {
        id: asText(l.id, '', 40) || uid(),
        from: asText(l.from, '', 40),
        to: asText(l.to, '', 40),
        label: asText(l.label, '', 30),
        color: asHex(l.color, RED),
        dashed: asBool(l.dashed, false),
      };
    })
    .filter((l) => l.from !== l.to && seen.has(l.from) && seen.has(l.to));
  return {
    title: asText(d.title, f.title, 40),
    board: asOneOf(d.board, BOARDS, f.board),
    size,
    cards,
    links,
    seed: asInt(d.seed, 1, 1, 9999),
  };
}

export const tool = createDocTool<ClueDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
export const assets = createAssetStore(TOOL_ID);
export const imageIds = (d: ClueDoc) => d.cards.map((c) => c.image?.id);
/** 板子上一共公開幾次 */
export const lastStep = (d: ClueDoc): number => Math.max(1, ...d.cards.map((c) => c.step));
