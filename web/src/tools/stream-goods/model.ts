/** 文件：樣子、時間表、面板、提示、徽章 */
import { type AssetImageRef, createAssetStore } from '@/core/assets';
import { daysIn } from '@/core/civilDate';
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
import { CHARM_IDS, type CharmId } from '@/core/vector/charms';
import { EMBLEM_IDS, type EmblemId } from '@/core/vector/emblems';
import { asImageRef } from '@/ui/DocImage';
import { THEME_IDS, type ThemeId } from './themes';

export const TOOL_ID = 'stream-goods';
export interface Day {
  /** 沒開台 */
  off: boolean;
  time: string;
  title: string;
  note: string;
}
export const LAYOUTS = ['rows', 'grid', 'columns'] as const;
export type Layout = (typeof LAYOUTS)[number];
/** 時間表的大小（px） */
export const SIZES = {
  wide: [1920, 1080],
  square: [1200, 1200],
  tall: [1080, 1350],
} as const;
export type SizeId = keyof typeof SIZES;
export const SIZE_IDS = Object.keys(SIZES) as SizeId[];
export const LANGS = ['zh', 'en', 'ja'] as const;
export type Lang = (typeof LANGS)[number];
export interface Panel {
  id: string;
  title: string;
  emblem: EmblemId | null;
}
export const MAX_PANELS = 12;
export const KINDS = ['follow', 'sub', 'gift', 'cheer', 'raid', 'member'] as const;
export type Kind = (typeof KINDS)[number];
export const MOVES = ['pop', 'slide', 'unroll', 'drop', 'flip'] as const;
export type Move = (typeof MOVES)[number];
export const BADGES = ['circle', 'shield', 'star', 'heart', 'gem', 'flower', 'ribbon'] as const;
export type BadgeShape = (typeof BADGES)[number];
export const RAMPS = ['theme', 'metal', 'rainbow'] as const;
export type Ramp = (typeof RAMPS)[number];
export const MAX_TIERS = 9;

export interface GoodsDoc {
  theme: ThemeId;
  /** null＝照樣子的顏色 */
  main: string | null;
  sub: string | null;
  charm: CharmId | null;
  channel: string;
  sheet: {
    title: string;
    /** 第一天，YYYY-MM-DD */
    start: string;
    lang: Lang;
    layout: Layout;
    size: SizeId;
    foot: string;
    offText: string;
    /** 沒開台的那幾天不要列出來 */
    hideOff: boolean;
    image: AssetImageRef | null;
    side: 'left' | 'right';
    /** 角色的圖多大（%） */
    zoom: number;
    days: Day[];
  };
  panel: { list: Panel[]; height: number; solid: boolean };
  alert: {
    kind: Kind;
    words: Record<Kind, { head: string; line: string }>;
    move: Move;
    seconds: number;
    burst: boolean;
    image: AssetImageRef | null;
  };
  badge: { shape: BadgeShape; emblem: EmblemId | null; ramp: Ramp; tiers: number };
}
const day = (time: string, title: string, note = ''): Day => ({ off: false, time, title, note });
const rest = (): Day => ({ off: true, time: '', title: '', note: '' });
let count = 0;
export const newPanel = (title = '', emblem: EmblemId | null = null): Panel => ({
  id: `p${Date.now().toString(36)}${(count++).toString(36)}`,
  title,
  emblem,
});
const PANELS: readonly [string, EmblemId][] = [
  ['關於我', 'crown'],
  ['直播時間', 'hourglass'],
  ['聊天室規則', 'scales'],
  ['跑團紀錄', 'book'],
  ['社群連結', 'raven'],
  ['贊助', 'heart'],
];
export const initialDoc = (): GoodsDoc => ({
  theme: 'strawberry',
  main: null,
  sub: null,
  charm: null,
  channel: '草莓骰子電台',
  sheet: {
    title: '這週的直播',
    start: '2026-12-28',
    lang: 'zh',
    layout: 'rows',
    size: 'wide',
    foot: '時間都是台灣時間，臨時更動會在社群公告',
    offText: '休息',
    hideOff: false,
    image: null,
    side: 'right',
    zoom: 100,
    days: [
      rest(),
      day('20:00', '雜談：年末回顧', '帶一杯熱可可來'),
      day('21:00', '跑團《雨夜的旅館》', 'CoC 第一回'),
      day('22:30', '跨年倒數', '一起數到零'),
      rest(),
      day('15:00', '畫圖台：新棋子'),
      day('21:00', '跑團《雨夜的旅館》', 'CoC 完結回'),
    ],
  },
  panel: {
    list: PANELS.map(([title, emblem], i) => ({ id: `p${i}`, title, emblem })),
    height: 80,
    solid: true,
  },
  alert: {
    kind: 'follow',
    words: {
      follow: { head: '謝謝追隨！', line: '新朋友的名字' },
      sub: { head: '謝謝訂閱！', line: '新朋友的名字' },
      gift: { head: '送出訂閱！', line: '好心人的名字' },
      cheer: { head: '謝謝贊助！', line: '好心人的名字' },
      raid: { head: '揪團來了！', line: '哪一台的朋友' },
      member: { head: '歡迎加入會員！', line: '新會員的名字' },
    },
    move: 'pop',
    seconds: 5,
    burst: true,
    image: null,
  },
  badge: { shape: 'heart', emblem: null, ramp: 'theme', tiers: 6 },
});

/** 讀得懂的日期；讀不懂回傳 null */
export function parseDate(v: string): [number, number, number] | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  return y >= 1900 && y <= 2099 && mo >= 1 && mo <= 12 && d >= 1 && d <= daysIn(y, mo)
    ? [y, mo, d]
    : null;
}
/** 從某一天起第 n 天 */
export function dayAfter(start: string, n: number): { month: number; date: number; week: number } {
  const [y, m, d] = parseDate(start) ?? [2026, 12, 28];
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return { month: t.getUTCMonth() + 1, date: t.getUTCDate(), week: t.getUTCDay() };
}
const pad = (n: number) => String(n).padStart(2, '0');
/** 這個（下個）星期一 */
export function mondayOf(now: Date, weeks = 0): string {
  const t = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  t.setDate(t.getDate() - ((t.getDay() + 6) % 7) + weeks * 7);
  return `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}`;
}

export function normalize(raw: unknown): GoodsDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const s = asRecord(d.sheet);
  const p = asRecord(d.panel);
  const a = asRecord(d.alert);
  const b = asRecord(d.badge);
  const w = asRecord(a.words);
  const hex = (v: unknown) => (typeof v === 'string' ? asHex(v, '') || null : null);
  const orNull = <T extends string>(v: unknown, list: readonly T[], or: T | null): T | null =>
    v === null ? null : list.includes(v as T) ? (v as T) : or;
  const days = asArray(s.days);
  return {
    theme: asOneOf(d.theme, THEME_IDS, f.theme),
    main: hex(d.main),
    sub: hex(d.sub),
    charm: orNull(d.charm, CHARM_IDS, null),
    channel: asText(d.channel, f.channel, 30),
    sheet: {
      title: asText(s.title, f.sheet.title, 24),
      start: parseDate(String(s.start)) ? String(s.start) : f.sheet.start,
      lang: asOneOf(s.lang, LANGS, f.sheet.lang),
      layout: asOneOf(s.layout, LAYOUTS, f.sheet.layout),
      size: asOneOf(s.size, SIZE_IDS, f.sheet.size),
      foot: asText(s.foot, f.sheet.foot, 60),
      offText: asText(s.offText, f.sheet.offText, 12),
      hideOff: asBool(s.hideOff, f.sheet.hideOff),
      image: asImageRef(s.image),
      side: asOneOf(s.side, ['left', 'right'] as const, f.sheet.side),
      zoom: asNumber(s.zoom, f.sheet.zoom, 50, 200),
      days: f.sheet.days.map((g, i) => {
        if (!days.length) return g;
        const v = asRecord(days[i]);
        return {
          off: asBool(v.off, true),
          time: asText(v.time, '', 14),
          title: asText(v.title, '', 40),
          note: asText(v.note, '', 40),
        };
      }),
    },
    panel: {
      list: Array.isArray(p.list)
        ? asArray(p.list)
            .slice(0, MAX_PANELS)
            .map((v, i) => {
              const r = asRecord(v);
              return {
                id: asText(r.id, `p${i}`, 40) || `p${i}`,
                title: asText(r.title, '', 20),
                emblem: orNull(r.emblem, EMBLEM_IDS, null),
              };
            })
        : f.panel.list,
      height: asInt(p.height, f.panel.height, 50, 160),
      solid: asBool(p.solid, f.panel.solid),
    },
    alert: {
      kind: asOneOf(a.kind, KINDS, f.alert.kind),
      words: Object.fromEntries(
        KINDS.map((k) => {
          const r = asRecord(w[k]);
          const g = f.alert.words[k];
          return [k, { head: asText(r.head, g.head, 20), line: asText(r.line, g.line, 30) }];
        }),
      ) as GoodsDoc['alert']['words'],
      move: asOneOf(a.move, MOVES, f.alert.move),
      seconds: asNumber(a.seconds, f.alert.seconds, 3, 10),
      burst: asBool(a.burst, f.alert.burst),
      image: asImageRef(a.image),
    },
    badge: {
      shape: asOneOf(b.shape, BADGES, f.badge.shape),
      emblem: orNull(b.emblem, EMBLEM_IDS, f.badge.emblem),
      ramp: asOneOf(b.ramp, RAMPS, f.badge.ramp),
      tiers: asInt(b.tiers, f.badge.tiers, 1, MAX_TIERS),
    },
  };
}
export const tool = createDocTool<GoodsDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
export const assets = createAssetStore(TOOL_ID);
export const imageIds = (d: GoodsDoc) => [d.sheet.image?.id, d.alert.image?.id];
