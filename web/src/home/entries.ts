/**
 * 首頁的工具清單：registry 的工具＋還沒重寫完的舊版工具＋其他網站的工具。
 * 純資料與篩選，不碰 DOM（單元測試直接用）。
 */
import { GROUPS, type GroupId, type Inspiration, outputDir, TOOLS } from '@/registry';

/** live：已上線；next：重寫中（只在開發伺服器列出）；legacy：舊版（還沒重寫完）；external：其他網站 */
export type EntryKind = 'live' | 'next' | 'legacy' | 'external';

export interface HomeEntry {
  id: string;
  name: string;
  summary: string;
  /** 從首頁出發的連結 */
  href: string;
  /** external 的工具不屬於任何群組 */
  group: GroupId | null;
  kind: EntryKind;
  inspiration?: Inspiration;
}

/**
 * 還沒重寫成新版的舊版工具（舊版介面）。重寫上線後同 id 的會自動換成新版。
 * 目前全部的工具都已重寫（P10）；之後收錄舊版副本時才加到這裡。
 */
export const LEGACY: readonly HomeEntry[] = [];

/** 其他網站的工具（不重寫，直接連過去） */
export const EXTERNAL: readonly HomeEntry[] = [
  {
    id: 'jizura',
    name: 'JIZURA 字面',
    summary:
      '貼上歌詞、點按拍點，就自動排出文字 PV（歌詞動態影片）；可以換方案、逐段微調，匯出 MP4、綠幕或 PNG 序列。',
    href: 'https://852wa.github.io/JIZURA/zh-hant/',
    group: null,
    kind: 'external',
  },
  {
    id: 'fantasy-map',
    name: '奇幻世界地圖產生器',
    summary:
      'Azgaar 的 Fantasy Map Generator：一鍵產生整片大陸的奇幻世界地圖，地形、氣候、河流、國家、城鎮、文化、宗教與道路都能逐項編輯，匯出 PNG、SVG 或存成地圖檔；英文介面。',
    href: 'https://azgaar.github.io/Fantasy-Map-Generator/',
    group: null,
    kind: 'external',
  },
  {
    id: 'pixel-grove',
    name: '像素動畫素材庫',
    summary:
      'Pixel Grove：四千種會動的像素圖，人物、魔物、道具、場景都有，每一種有五種畫風，可以存成透明的 PNG、GIF、SVG 或精靈圖；CC0，可以商用；日文與英文介面。',
    href: 'https://goemon-labs.github.io/pixel-grove/',
    group: null,
    kind: 'external',
  },
  {
    id: 'sprite-pilot',
    name: '遊戲素材包（像素與音效）',
    summary:
      'SpritePilot 的免費素材：118 個像素的道具、魔法、天氣、小怪與平台圖塊（精靈圖、GIF、PNG），還有 150 個音效、一套像素字型與 6 組多層背景；CC0，可以商用，不用註冊；英文介面。',
    href: 'https://spritepilot.com/free-game-assets',
    group: null,
    kind: 'external',
  },
];

/**
 * 首頁要列的工具。
 * @param summaries 每個工具的一句話說明（`@/summaries`）
 * @param dev 開發伺服器：連到原始碼的頁面（`./tools/<id>/`），並列出重寫中的工具與開發用頁面
 */
export function homeEntries(summaries: Readonly<Record<string, string>>, dev = false): HomeEntry[] {
  const registry: HomeEntry[] = TOOLS.filter((t) => dev || t.status === 'live').map((t) => ({
    id: t.id,
    name: t.name,
    summary: summaries[t.id] ?? '',
    href: dev ? `./tools/${t.id}/` : `./${outputDir(t)}/`,
    group: t.group,
    kind: t.status,
    inspiration: t.inspiration,
  }));
  const live = new Set(TOOLS.filter((t) => t.status === 'live').map((t) => t.id));
  return [...registry, ...LEGACY.filter((e) => !live.has(e.id)), ...EXTERNAL];
}

/** 群組順序（照 GROUPS 寫的順序，開發用在最後） */
export const GROUP_ORDER = Object.keys(GROUPS) as readonly GroupId[];

export interface EntrySection {
  /** null：其他網站 */
  group: GroupId | null;
  title: string;
  entries: HomeEntry[];
}

/** 依群組分段（群組順序照 GROUP_ORDER，同群組內照清單順序；沒有工具的群組不列） */
export function sections(entries: readonly HomeEntry[]): EntrySection[] {
  const out: EntrySection[] = [];
  for (const group of GROUP_ORDER) {
    const list = entries.filter((e) => e.group === group);
    if (list.length) out.push({ group, title: GROUPS[group].name, entries: list });
  }
  const external = entries.filter((e) => e.group === null);
  if (external.length) out.push({ group: null, title: '其他網站', entries: external });
  return out;
}

/** 比對用：全形英數轉半形、轉小寫 */
function fold(s: string): string {
  return s.normalize('NFKC').toLowerCase().replace(/\s+/g, ' ');
}

/** 搜尋：以空白分開的每個詞都要出現在名稱、說明、群組名稱或同義詞（keywords.ts）裡（不分大小寫、全半形） */
export function matchEntry(entry: HomeEntry, query: string, keywords = ''): boolean {
  const terms = fold(query).split(' ').filter(Boolean);
  if (!terms.length) return true;
  const hay = fold(
    [entry.name, entry.summary, entry.group ? GROUPS[entry.group].name : '其他網站', keywords].join(
      ' ',
    ),
  );
  return terms.every((t) => hay.includes(t));
}

/** 頁尾的靈感來源：依工具順序、名稱相同的只列一次 */
export function inspirations(entries: readonly HomeEntry[]): Inspiration[] {
  const seen = new Set<string>();
  const out: Inspiration[] = [];
  for (const e of entries) {
    const i = e.inspiration;
    if (!i || seen.has(i.name)) continue;
    seen.add(i.name);
    out.push(i);
  }
  return out;
}
