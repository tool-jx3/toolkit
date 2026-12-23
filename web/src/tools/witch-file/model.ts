import { type AssetImageRef, createAssetStore } from '@/core/assets';
import { withPolish } from '@/core/polish';
import { asBool, asHex, asInt, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';
import { createRandom, type Random } from '@/core/timeline/random';
import { asImageRef } from '@/ui/DocImage';
import { BUNDLES, NAMES, PALETTES } from './tables';

export const TOOL_ID = 'witch-file';
export const FIELDS = [
  'title',
  'name',
  'nature',
  'wish',
  'habit',
  'weak',
  'minion',
  'lair',
] as const;
export type FieldId = (typeof FIELDS)[number];
export const MAX_LENGTH: Record<FieldId, number> = {
  title: 20,
  name: 16,
  nature: 40,
  wish: 80,
  habit: 80,
  weak: 80,
  minion: 80,
  lair: 80,
};
export const HEADS = [
  'tulip',
  'candles',
  'eye',
  'cage',
  'teacup',
  'moon',
  'mask',
  'clock',
  'book',
  'skull',
  'rose',
  'mirror',
] as const;
export const BODIES = ['gown', 'crinoline', 'roots', 'cake', 'cabinet', 'jelly', 'spool'] as const;
export const ARMS = ['branches', 'ribbons', 'scissors', 'gloves', 'needles', 'wings'] as const;
export const DECOS = [
  'butterfly',
  'eye',
  'key',
  'rose',
  'moth',
  'button',
  'card',
  'star',
  'none',
] as const;
export type HeadId = (typeof HEADS)[number];
export type BodyId = (typeof BODIES)[number];
export type ArmsId = (typeof ARMS)[number];
export type DecoId = (typeof DECOS)[number];
export interface Figure {
  head: HeadId;
  body: BodyId;
  arms: ArmsId;
  deco: DecoId;
  colors: [string, string, string, string];
  /** 花紋與歪斜的亂數 */
  seed: number;
}
export const STYLES = ['atlas', 'black', 'scrap'] as const;
export type StyleId = (typeof STYLES)[number];
export interface WitchDoc {
  text: Record<FieldId, string>;
  /** 玩家版看得到的 */
  open: Record<FieldId, boolean>;
  /** 寫成魔女文字的名字（英文字母） */
  runes: string;
  figure: Figure;
  image: AssetImageRef | null;
  /** 玩家版只看得到剪影 */
  silhouette: boolean;
  style: StyleId;
  /** 編號，空的就不寫 */
  number: string;
  rolls: number;
}
export const nextSeed = (d: Pick<WitchDoc, 'rolls'>): string => {
  d.rolls = (d.rolls % 999999) + 1;
  return `witch-${d.rolls}`;
};
/** 不要抽到跟現在一樣的 */
const other = <T>(list: readonly T[], now: T | undefined, r: Random): T => {
  const rest = list.filter((x) => x !== now);
  return r.pick(rest.length ? rest : list);
};
export function rollFigure(r: Random, near?: Partial<Figure>): Figure {
  return {
    head: near?.head ?? r.pick(HEADS),
    body: near?.body ?? r.pick(BODIES),
    arms: near?.arms ?? r.pick(ARMS),
    deco: r.pick(DECOS.slice(0, -1)),
    colors: [...r.pick(PALETTES)],
    seed: r.int(1, 99999),
  };
}
/** 整張重抽：同一組的設定兜得起來（稱號、習性、弱點、手下、造型） */
export function rollWitch(
  seed: string,
  now?: Pick<WitchDoc, 'text'>,
): Pick<WitchDoc, 'text' | 'runes' | 'figure'> {
  const r = createRandom(seed);
  const b = other(
    BUNDLES,
    BUNDLES.find((x) => x.title === now?.text.title),
    r,
  );
  const [latin, name] = other(
    NAMES,
    NAMES.find((x) => x[1] === now?.text.name),
    r,
  );
  return {
    text: {
      title: b.title,
      name,
      nature: b.nature,
      wish: b.wish,
      habit: b.habit,
      weak: b.weak,
      minion: b.minion,
      lair: b.lair,
    },
    runes: latin,
    figure: rollFigure(r, { head: b.head, body: b.body, arms: b.arms }),
  };
}
/** 重抽一格；名字連魔女文字一起換 */
export function rollField(d: Pick<WitchDoc, 'text' | 'runes'>, f: FieldId, seed: string): void {
  const r = createRandom(seed);
  if (f === 'name') {
    const [latin, name] = other(
      NAMES,
      NAMES.find((x) => x[1] === d.text.name),
      r,
    );
    d.text.name = name;
    d.runes = latin;
  } else
    d.text[f] = other(
      BUNDLES.map((b) => b[f]),
      d.text[f],
      r,
    );
}
export const initialDoc = (): WitchDoc => ({
  ...rollWitch('first'),
  open: {
    title: true,
    name: false,
    nature: true,
    wish: false,
    habit: true,
    weak: false,
    minion: true,
    lair: false,
  },
  image: null,
  silhouette: false,
  style: 'atlas',
  number: '07',
  rolls: 0,
});
export function normalize(raw: unknown): WitchDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const [text, open, fig] = [asRecord(d.text), asRecord(d.open), asRecord(d.figure)];
  const colors = Array.isArray(fig.colors) ? fig.colors : [];
  return {
    text: Object.fromEntries(
      FIELDS.map((k) => [k, asText(text[k], f.text[k], MAX_LENGTH[k])]),
    ) as WitchDoc['text'],
    open: Object.fromEntries(
      FIELDS.map((k) => [k, asBool(open[k], f.open[k])]),
    ) as WitchDoc['open'],
    runes: asText(d.runes, f.runes, 16),
    figure: {
      head: asOneOf(fig.head, HEADS, f.figure.head),
      body: asOneOf(fig.body, BODIES, f.figure.body),
      arms: asOneOf(fig.arms, ARMS, f.figure.arms),
      deco: asOneOf(fig.deco, DECOS, f.figure.deco),
      colors: f.figure.colors.map((c, i) => asHex(colors[i], c)) as Figure['colors'],
      seed: asInt(fig.seed, 1, 1, 99999),
    },
    image: asImageRef(d.image),
    silhouette: asBool(d.silhouette, f.silhouette),
    style: asOneOf(d.style, STYLES, f.style),
    number: asText(d.number, f.number, 8),
    rolls: asInt(d.rolls, 0, 0, 999999),
  };
}
export const tool = createDocTool(
  withPolish<WitchDoc>({ id: TOOL_ID, initial: initialDoc, normalize }),
);
export const assets = createAssetStore(TOOL_ID);
export const imageIds = (d: WitchDoc) => [d.image?.id];
