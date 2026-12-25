/**
 * 魔法少女的設定（2026-12-25）：髮型、顏色、象徵、名字，在魔法少女類的工具之間互相帶。
 * 只讀各工具的自動存檔，不另外存一份；沒改過的範例也會列出來（名字看得出來是哪一個）。
 */
import { CHARM_IDS, type CharmId } from '@/core/vector/charms';
import {
  DRESS_PICKS,
  type DressPick,
  HAIRS,
  type HairId,
  WEAPONS,
  type WeaponId,
} from '@/core/vector/heroine';

export interface MagicLook {
  id: string;
  /** 從哪個工具來的 */
  tool: string;
  name: string;
  /** 稱號（流星的魔法少女） */
  title: string;
  /** 變身的口令 */
  phrase: string;
  main: string;
  sub: string;
  charm: CharmId | null;
  hair: HairId | null;
  hairColor: string;
  dress: DressPick | null;
  weapon: WeaponId | null;
}
type Raw = Record<string, unknown>;
const rec = (v: unknown): Raw => (v && typeof v === 'object' ? (v as Raw) : {});
const text = (v: unknown): string => (typeof v === 'string' ? v.trim() : '');
const hex = (v: unknown): string => (/^#[0-9a-f]{6}$/i.test(text(v)) ? text(v) : '');
const one = <T extends string>(v: unknown, list: readonly T[]): T | null =>
  list.includes(v as T) ? (v as T) : null;

/** 每個工具的欄位叫什麼 */
const READ: Record<string, (d: Raw) => Raw[]> = {
  'magical-girl': (d) =>
    (Array.isArray(d.team) ? d.team : []).map((g) => ({ ...rec(g), phrase: rec(g).call })),
  'magic-outfit': (d) => [d],
  henshin: (d) => [{ ...d, phrase: d.shout }],
  'magic-wand': (d) => [{ ...d, name: d.owner }],
  /* 寶石的名字不是人的名字 */
  'magic-gem': (d) => [{ main: d.color, sub: d.sub, charm: d.charm, title: d.name }],
};
export function readMagic(except: string): MagicLook[] {
  const out: MagicLook[] = [];
  for (const tool of Object.keys(READ)) {
    if (tool === except) continue;
    try {
      const raw = JSON.parse(localStorage.getItem(`trpg-toolkit:${tool}`) ?? 'null');
      if (!raw) continue;
      READ[tool]!(rec(raw.state?.data)).forEach((g, i) => {
        const main = hex(g.main);
        if (!main) return;
        out.push({
          id: `${tool}-${i}`,
          tool,
          name: text(g.name),
          title: text(g.title),
          phrase: text(g.phrase),
          main,
          sub: hex(g.sub) || main,
          charm: one(g.charm, CHARM_IDS),
          hair: one(g.hair, HAIRS),
          hairColor: hex(g.hairColor),
          dress: one(g.dress, DRESS_PICKS),
          weapon: one(g.weapon, WEAPONS),
        });
      });
    } catch {
      /* 那個工具的存檔壞了：略過 */
    }
  }
  return out;
}
/** 同名的欄位寫進去：對方有、自己也有才換；`max` 是名字、稱號最多幾個字 */
export function wearMagic<
  T extends { main: string; sub: string; charm: CharmId } & Partial<
    Pick<Raw, 'hair' | 'hairColor' | 'dress' | 'weapon' | 'name' | 'title'>
  >,
>(d: T, m: MagicLook, max: { name?: number; title?: number } = {}): void {
  d.main = m.main;
  d.sub = m.sub;
  if (m.charm) d.charm = m.charm;
  const to = d as Raw;
  for (const k of ['hair', 'hairColor', 'dress', 'weapon'] as const)
    if (k in d && m[k]) to[k] = m[k];
  for (const k of ['name', 'title'] as const) if (max[k] && m[k]) to[k] = m[k].slice(0, max[k]);
}
