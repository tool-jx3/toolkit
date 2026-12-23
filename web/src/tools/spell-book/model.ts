import { type AssetImageRef, createAssetStore } from '@/core/assets';
import { withPolish } from '@/core/polish';
import {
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

export const TOOL_ID = 'spell-book';
export const assets = createAssetStore(TOOL_ID);
export const COVERS = ['leather', 'royal', 'night', 'vine', 'chain', 'ribbon'] as const;
export type Cover = (typeof COVERS)[number];
export const SPARKS = ['star', 'dust', 'charm'] as const;
export type Spark = (typeof SPARKS)[number];
export const SHOWS = ['circle', 'emblem', 'image', 'none'] as const;
export type Show = (typeof SHOWS)[number];
export const ENDS = ['stay', 'close'] as const;
export type End = (typeof ENDS)[number];
export interface BookDoc {
  name: string;
  sub: string;
  facts: string;
  text: string;
  /** 封面上的書名 */
  book: string;
  show: Show;
  image: AssetImageRef | null;
  mark: EmblemId;
  points: number;
  /** 圖案浮在書的上方 */
  float: boolean;
  cover: Cover;
  leather: string;
  metal: string;
  paper: string;
  ink: string;
  light: string;
  spark: Spark;
  amount: number;
  pages: number;
  speed: number;
  hold: number;
  end: End;
  clear: boolean;
  bg: string;
  seed: number;
}
export const initialDoc = (): BookDoc => ({
  name: '星落之門',
  sub: 'Porta Stellarum',
  facts: '詠唱：一回合\n代價：MP 8、理智 1D4\n距離：看得到的地方',
  text: '在地上畫一個圓，念出想去的地方的舊名字。圓裡的人會從天上落下，落在那裡。\n念錯名字的人不會回來。',
  book: '禁書目錄 第七冊',
  show: 'circle',
  image: null,
  mark: 'star5',
  points: 7,
  float: true,
  cover: 'royal',
  leather: '#4a2352',
  metal: '#d9b356',
  paper: '#f3e7c9',
  ink: '#3d2738',
  light: '#ffd873',
  spark: 'star',
  amount: 60,
  pages: 5,
  speed: 100,
  hold: 2.5,
  end: 'stay',
  clear: true,
  bg: '#191428',
  seed: 4,
});
export function normalize(raw: unknown): BookDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  return {
    name: asText(d.name, f.name, 20),
    sub: asText(d.sub, f.sub, 40),
    facts: asText(d.facts, f.facts, 160),
    text: asText(d.text, f.text, 240),
    book: asText(d.book, f.book, 16),
    show: asOneOf(d.show, SHOWS, f.show),
    image: asImageRef(d.image),
    mark: asOneOf(d.mark, EMBLEM_IDS, f.mark),
    points: asInt(d.points, f.points, 3, 12),
    float: asBool(d.float, f.float),
    cover: asOneOf(d.cover, COVERS, f.cover),
    leather: asHex(d.leather, f.leather),
    metal: asHex(d.metal, f.metal),
    paper: asHex(d.paper, f.paper),
    ink: asHex(d.ink, f.ink),
    light: asHex(d.light, f.light),
    spark: asOneOf(d.spark, SPARKS, f.spark),
    amount: asInt(d.amount, f.amount, 0, 150),
    pages: asInt(d.pages, f.pages, 1, 12),
    speed: asNumber(d.speed, f.speed, 50, 200),
    hold: asNumber(d.hold, f.hold, 0.5, 10),
    end: asOneOf(d.end, ENDS, f.end),
    clear: asBool(d.clear, f.clear),
    bg: asHex(d.bg, f.bg),
    seed: asInt(d.seed, f.seed, 1, 99999),
  };
}
export const tool = createDocTool(
  withPolish<BookDoc>({ id: TOOL_ID, initial: initialDoc, normalize }),
);
export const imageIds = (d: BookDoc) => [d.image?.id];
