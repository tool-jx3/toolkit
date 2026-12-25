/**
 * 「我的角色」（2026-12-25）：各工具自動存檔裡的角色，整理成同一種樣子給別的工具用。
 * 只讀，不另外存一份；同名的算同一位，合在一起（前面的優先，缺的用後面的補）。
 * 名字裡的空白與「・」不算，「霧原 澪」和「霧原澪」是同一位。
 */
import { type AssetStore, createAssetStore } from '@/core/assets';

export interface MyCharacter {
  id: string;
  name: string;
  /** `#rrggbb` 或空字串 */
  color: string;
  image: { tool: string; id: string } | null;
  player: string;
  job: string;
  age: number | null;
  /** 公分 */
  height: number | null;
  /** 能力值，照原本工具的順序；CoC 的標籤是 STR、CON…… */
  stats: { label: string; value: number }[];
  hp: number | null;
  /** 哪些工具裡有 */
  from: string[];
}
type Raw = Record<string, unknown>;
type Found = Partial<Omit<MyCharacter, 'image' | 'from' | 'id'>> & { image?: unknown };

const text = (v: unknown): string => (typeof v === 'string' ? v.trim() : '');
const rec = (v: unknown): Raw => (v && typeof v === 'object' ? (v as Raw) : {});
const list = (v: unknown): Raw[] =>
  Array.isArray(v) ? v.filter((x) => x && typeof x === 'object') : [];
const num = (v: unknown): number | null => {
  const n = typeof v === 'string' && v.trim() ? Number.parseFloat(v) : v;
  return typeof n === 'number' && Number.isFinite(n) ? n : null;
};
const hex = (v: unknown): string => (/^#[0-9a-f]{6}$/i.test(text(v)) ? text(v).toLowerCase() : '');
const statsOf = (v: unknown): MyCharacter['stats'] =>
  Object.entries(rec(v)).flatMap(([label, x]) => {
    const value = num(x);
    return value === null ? [] : [{ label, value }];
  });

/** 工具一打開就有的範例，不是使用者的角色 */
export const ROSTER_SAMPLES = ['霧原澪', '鹿島健人', '白石小春', '周明修', '艾琳・摩根', '阿七'];

const READ: Record<string, (d: Raw) => Found[]> = {
  'pc-roster': (d) =>
    list(d.people)
      .filter((p) => p.image || !ROSTER_SAMPLES.includes(text(p.name)))
      .map((p) => ({
        name: text(p.name),
        job: text(p.job),
        age: num(p.age),
        height: num(p.height),
        color: hex(p.color),
        stats: statsOf(p.values),
        image: rec(p.image).id,
      })),
  'coc-sheet': (d) =>
    list(d.sheets).map((s) => {
      const info = rec(s.info);
      return {
        name: text(info.name),
        player: text(info.player),
        job: text(info.occupation),
        age: num(info.age),
        stats: statsOf(s.stats),
        hp: num(rec(s.hp).max) ?? num(rec(s.hp).current),
        image: rec(s.portrait).assetId,
      };
    }),
  'relation-chart': (d) =>
    list(d.sheets).flatMap((s) =>
      list(s.chars).map((c) => ({
        name: text(c.name),
        color: hex(c.color),
        image: rec(c.avatar).img,
      })),
    ),
  'height-board': (d) =>
    list(d.characters).map((c) => ({
      name: text(c.name),
      height: num(c.height),
      image: c.imageId,
    })),
  'character-select': (d) =>
    list(d.characters)
      .filter((c) => c.demo !== true)
      .map((c) => ({ name: text(c.name), image: c.image })),
  'char-cutin': (d) =>
    list(d.actors).map((a) => ({ name: text(a.name), color: hex(a.color), image: a.image })),
  'token-maker': (d) => list(d.tokens).map((t) => ({ name: text(t.name), image: rec(t.image).id })),
  'character-editor': (d) => {
    const c = rec(d.character);
    const hp = list(c.status).find((s) => /^hp$/i.test(text(s.label)));
    return [
      {
        name: text(c.name) === '新角色' ? '' : text(c.name),
        color: hex(c.color),
        hp: hp ? (num(hp.max) ?? num(hp.value)) : null,
        stats: list(c.params).flatMap((p) => {
          const value = num(p.value);
          return value === null ? [] : [{ label: text(p.label), value }];
        }),
      },
    ];
  },
};

export const sameName = (name: string): string =>
  name
    .normalize('NFKC')
    .replace(/[\s・･·]/g, '')
    .toLowerCase();

/** 讀各工具的自動存檔；`except`＝自己，不列（自己已經有了） */
export function readCharacters(except = ''): MyCharacter[] {
  const out = new Map<string, MyCharacter>();
  for (const tool of Object.keys(READ)) {
    if (tool === except) continue;
    let found: Found[] = [];
    try {
      const raw = JSON.parse(localStorage.getItem(`trpg-toolkit:${tool}`) ?? 'null');
      found = READ[tool]!(rec(raw?.state?.data));
    } catch {
      continue;
    }
    for (const f of found) {
      const key = sameName(f.name ?? '');
      if (!key) continue;
      const image = text(f.image) ? { tool, id: text(f.image) } : null;
      const old = out.get(key);
      if (!old) {
        out.set(key, {
          id: key,
          name: f.name!,
          color: f.color ?? '',
          image,
          player: f.player ?? '',
          job: f.job ?? '',
          age: f.age ?? null,
          height: f.height ?? null,
          stats: f.stats ?? [],
          hp: f.hp ?? null,
          from: [tool],
        });
        continue;
      }
      old.color ||= f.color ?? '';
      old.image ??= image;
      old.player ||= f.player ?? '';
      old.job ||= f.job ?? '';
      old.age ??= f.age ?? null;
      old.height ??= f.height ?? null;
      old.hp ??= f.hp ?? null;
      if (!old.stats.length) old.stats = f.stats ?? [];
      if (!old.from.includes(tool)) old.from.push(tool);
    }
  }
  return [...out.values()];
}

const stores = new Map<string, AssetStore>();
/** 立繪（原圖）；圖已經不在時是 null */
export async function imageFile(c: MyCharacter): Promise<File | null> {
  if (!c.image) return null;
  const { tool, id } = c.image;
  let store = stores.get(tool);
  if (!store) {
    store = createAssetStore(tool);
    stores.set(tool, store);
  }
  const blob = await store.get(id).catch(() => undefined);
  if (!blob) return null;
  const kind = blob.type.split('/')[1]?.replace('svg+xml', 'svg').replace('jpeg', 'jpg') || 'png';
  return new File([blob], `${c.name}.${kind}`, { type: blob.type || 'image/png' });
}
/** 找一項能力值（標籤不分大小寫） */
export const statOf = (c: MyCharacter, label: string): number | null =>
  c.stats.find((s) => s.label.toLowerCase() === label.toLowerCase())?.value ?? null;
