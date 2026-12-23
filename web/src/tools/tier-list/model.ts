import { type AssetImageRef, createAssetStore } from '@/core/assets';
import { asArray, asBool, asHex, asInt, asRecord, asText, createDocTool } from '@/core/storage';
import { asImageRef } from '@/ui/DocImage';

export const TOOL_ID = 'tier-list';
export const MAX_TIERS = 12;
export const MAX_ITEMS = 120;
export interface Tier {
  id: string;
  name: string;
  color: string;
}
export interface Item {
  id: string;
  text: string;
  image: AssetImageRef | null;
  color: string;
  /** null＝還沒排 */
  tier: string | null;
}
export interface TierDoc {
  title: string;
  tiers: Tier[];
  /** 同一級裡的順序就是陣列的順序 */
  items: Item[];
  size: number;
  /** 圖片下面寫名字 */
  captions: boolean;
  dark: boolean;
  footer: string;
}
export const uid = (): string => Math.random().toString(36).slice(2, 10);
export const TIER_COLORS = [
  '#e8716b',
  '#efa45c',
  '#efd05f',
  '#9fce6e',
  '#6fc3c0',
  '#7fa3dd',
  '#a98bd6',
  '#c78bb8',
];
export const newTier = (n: number): Tier => ({
  id: uid(),
  name: '',
  color: TIER_COLORS[n % TIER_COLORS.length]!,
});
export const newItem = (text = '', image: AssetImageRef | null = null): Item => ({
  id: uid(),
  text,
  image,
  color: '#e4ddcf',
  tier: null,
});
const t = (id: string, name: string, k: number): Tier => ({ id, name, color: TIER_COLORS[k]! });
const it = (id: string, text: string, tier: string | null): Item => ({
  ...newItem(text),
  id,
  tier,
});
export const initialDoc = (): TierDoc => ({
  title: '調查員最不想遇到的東西',
  tiers: [t('s', 'S', 0), t('a', 'A', 1), t('b', 'B', 2), t('c', 'C', 3), t('d', 'D', 4)],
  items: [
    it('i1', '會說話的井', 's'),
    it('i2', '自己的筆跡', 's'),
    it('i3', '沒有月亮的夜晚', 'a'),
    it('i4', '第十三位客人', 'a'),
    it('i5', '停電', 'b'),
    it('i6', '地下室', 'b'),
    it('i7', '房東', 'c'),
    it('i8', '圖書館檢定失敗', 'd'),
    it('i9', '黑貓', null),
    it('i10', '大失敗', null),
  ],
  size: 104,
  captions: true,
  dark: true,
  footer: '',
});
export function normalize(raw: unknown): TierDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const seen = new Set<string>();
  const unique = (v: unknown) => {
    let id = asText(v, '', 40) || uid();
    if (seen.has(id)) id = uid();
    seen.add(id);
    return id;
  };
  const tiers = Array.isArray(d.tiers)
    ? asArray(d.tiers)
        .slice(0, MAX_TIERS)
        .map((v, i): Tier => {
          const r = asRecord(v);
          return {
            id: unique(r.id),
            name: asText(r.name, '', 16),
            color: asHex(r.color, TIER_COLORS[i % TIER_COLORS.length]!),
          };
        })
    : f.tiers;
  return {
    title: asText(d.title, f.title, 60),
    tiers: tiers.length ? tiers : f.tiers,
    items: Array.isArray(d.items)
      ? asArray(d.items)
          .slice(0, MAX_ITEMS)
          .map((v): Item => {
            const r = asRecord(v);
            return {
              id: unique(r.id),
              text: asText(r.text, '', 24),
              image: asImageRef(r.image),
              color: asHex(r.color, '#e4ddcf'),
              tier: tiers.some((x) => x.id === r.tier) ? (r.tier as string) : null,
            };
          })
      : f.items,
    size: asInt(d.size, f.size, 64, 180),
    captions: asBool(d.captions, true),
    dark: asBool(d.dark, true),
    footer: asText(d.footer, '', 60),
  };
}
export const tool = createDocTool<TierDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
export const assets = createAssetStore(TOOL_ID);
export const imageIds = (d: TierDoc): (string | null | undefined)[] =>
  d.items.map((i) => i.image?.id);
export const inTier = (d: Pick<TierDoc, 'items'>, tier: string | null): Item[] =>
  d.items.filter((i) => i.tier === tier);

/** 把一個東西放到某一級的第幾個（直接改傳進來的文件） */
export function place(d: TierDoc, id: string, tier: string | null, index: number): void {
  const from = d.items.findIndex((i) => i.id === id);
  if (from < 0) return;
  const [item] = d.items.splice(from, 1);
  item!.tier = tier;
  const mates = d.items.filter((i) => i.tier === tier);
  const next = mates[Math.max(0, index)];
  if (next) d.items.splice(d.items.indexOf(next), 0, item!);
  else d.items.push(item!);
}
/** 用鍵盤移動：上下換一級（最下面是「還沒排」），左右換順序 */
export function nudge(d: TierDoc, id: string, dx: number, dy: number): void {
  const item = d.items.find((i) => i.id === id);
  if (!item) return;
  const rows = [...d.tiers.map((x) => x.id), null];
  const at = inTier(d, item.tier).indexOf(item);
  if (dy) {
    const row = rows[Math.min(rows.length - 1, Math.max(0, rows.indexOf(item.tier) + dy))]!;
    if (row !== item.tier) place(d, id, row, at);
    return;
  }
  const to = at + dx;
  if (to >= 0 && to < inTier(d, item.tier).length) place(d, id, item.tier, to);
}
/** 名單的文字：一級一行 */
export const listText = (d: TierDoc): string =>
  [
    d.title.trim(),
    ...d.tiers.map(
      (x) =>
        `${x.name.trim() || '（沒有名字）'}：${
          inTier(d, x.id)
            .map((i) => i.text.trim() || '（圖片）')
            .join('、') || '—'
        }`,
    ),
  ]
    .filter(Boolean)
    .join('\n');
