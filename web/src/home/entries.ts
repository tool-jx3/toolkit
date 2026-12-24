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
  {
    id: 'picrew',
    name: 'Picrew 捏角色',
    summary:
      '各國繪師自己畫零件做的捏角色網站：挑髮型、五官、衣服，存成頭像或立繪，畫風非常多；免費。每一個製作器的使用範圍（個人、非商用、商用、能不能加工）由作者自己訂，用之前看一下它的說明；日文、英文與韓文介面。',
    href: 'https://picrew.me/en',
    group: null,
    kind: 'external',
  },
  {
    id: 'charat',
    name: 'CHARAT 捏角色',
    summary:
      '日系畫風的捏角色網站：全身、頭像、Q 版、像素、獸耳等好幾種製作器，不用註冊；可以當 VTuber 素材，也可以放進遊戲或小說（要販售時標示 CHARAT），不可以賣圖檔、接案或做 NFT；有繁體中文介面。',
    href: 'https://charat.me/zh-tw/',
    group: null,
    kind: 'external',
  },
  {
    id: 'meiker',
    name: 'Meiker 換裝捏角色',
    summary:
      '歐美繪師做的換裝與捏角色製作器，奇幻、動漫、動物都有；自己畫好分圖層的 PSD 上傳，也能做成自己的製作器。免費；作品能怎麼用，看每個製作器作者的說明；英文介面。',
    href: 'https://meiker.io/',
    group: null,
    kind: 'external',
  },
  {
    id: 'doll-divine',
    name: 'Doll Divine 換裝娃娃',
    summary:
      '2002 年開到現在的換裝與捏角色網站：奇幻種族、歷史服裝、動物、龍、情侶，也收著 Rinmaru 的老換裝遊戲。免費；分享時要附上那個遊戲的連結，和別的繪師合作的要另外問；英文介面。',
    href: 'https://www.dolldivine.com/',
    group: null,
    kind: 'external',
  },
  {
    id: 'hero-forge',
    name: 'Hero Forge 3D 角色模型',
    summary:
      '在瀏覽器裡捏 3D 的冒險者：種族、裝備、姿勢、底座都能換，可以當角色的參考圖或桌上的棋子。設計與存檔免費，下載 STL 檔、買印好的模型要付費；英文介面。',
    href: 'https://www.heroforge.com/',
    group: null,
    kind: 'external',
  },
  {
    id: 'inkarnate',
    name: 'Inkarnate 手繪風地圖',
    summary:
      '用筆刷與圖章畫奇幻地圖：世界、區域、城市、戰鬥地圖都能做。要註冊；免費版可以存 3 張、匯出 2K、只能個人使用，要商用或更多素材得訂閱；英文介面。',
    href: 'https://inkarnate.com/',
    group: null,
    kind: 'external',
  },
  {
    id: 'aomaterial',
    name: 'AOmaterial 直播素材',
    summary:
      '直播與影片用的免費素材：背景、外框、留言欄、標題字、小裝飾，兩萬多種，大多有好幾種顏色。個人、商用都可以，也能改色加工，不用標示；不可以再散布、賣做成的模板或拿去訓練 AI；日文介面。',
    href: 'https://aomaterial.com/',
    group: null,
    kind: 'external',
  },
  {
    id: 'vtuber-nook',
    name: 'VTuber Nook 素材目錄',
    summary:
      '一千四百多項免費的 VTuber 素材，可以分類找：直播畫面、Live2D 與 PNGTuber 模型、表情貼圖、配樂與音效、轉場、角色配件。點進去會到作者的頁面下載，使用條件各自不同；英文介面。',
    href: 'https://vtuber-nook.com/',
    group: null,
    kind: 'external',
  },
  {
    id: 'vt-resources',
    name: 'VTResources 資源清單',
    summary:
      '一位 VTuber 整理的資源清單：免費或便宜的素材、直播可以放的音樂、好用的軟體、模型與教學、接委託的繪師。每一列都寫了能怎麼用，實際條件以作者的頁面為準；英文介面。',
    href: 'https://vtresources.carrd.co/',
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
