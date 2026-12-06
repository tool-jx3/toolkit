/**
 * 素材包（規格 F60～F68、3.5）：使用者自己下載的 limbus-id-creator 的圖片資料夾（`id-creator/public/Images`）
 * 或整個 repo 的 ZIP，依資料夾結構與檔名對到卡片上的位置。本站不打包、不轉存、不從網路下載這些圖。
 *
 * 認得的資料夾：status-effect、skill-frame、sinner-icon、sin-affinity、ego-level、stat、defense、rarity、attack，
 * 以及它們上一層（Images）的檔案（Coin、Sanity 等）。檔名不分大小寫、副檔名不拘（新版是 .webp、舊版有 .png）。
 * 純函式，不碰 DOM；讀檔在 packio.ts。
 */
import { markKey, type PackStatus } from './markup';
import type { AttackType, FrameLevel, Grade, GuardKind, PackSin } from './model';

export const PACK_DIRS = [
  'status-effect',
  'skill-frame',
  'sinner-icon',
  'sin-affinity',
  'ego-level',
  'stat',
  'defense',
  'rarity',
  'attack',
] as const;
export type PackDir = (typeof PACK_DIRS)[number] | 'root';

/** 看副檔名判斷是不是圖片 */
export const IMAGE_EXT = /\.(png|webp|jpe?g|gif|avif|bmp)$/i;

export interface PackEntry {
  /** 原本的路徑（ZIP 裡的名稱或資料夾裡的相對路徑） */
  path: string;
  dir: PackDir;
  /** 檔名（不含副檔名，保留大小寫） */
  stem: string;
  /** 對照用的鍵：`<資料夾>/<檔名小寫>`（根目錄的檔案是 `root/<檔名>`） */
  key: string;
}

export interface PackScan {
  /** 素材的根目錄（認得的資料夾的上一層；'' 表示最上層） */
  root: string;
  entries: PackEntry[];
  /** 找到的資料夾（照 PACK_DIRS 的順序） */
  dirs: PackDir[];
}

export const normPath = (p: string): string =>
  p
    .replace(/\\/g, '/')
    .replace(/^(\.\/)+/, '')
    .replace(/^\/+/, '');

export const stemOf = (name: string): string => {
  const base = name.split('/').pop() ?? name;
  return base.replace(/\.[^.]+$/, '');
};

export const packKey = (dir: PackDir, stem: string): string => `${dir}/${stem.toLowerCase()}`;

const DIR_SET = new Set<string>(PACK_DIRS);

/**
 * 從一串路徑找出素材的根目錄與每個圖對到哪裡。
 * 根目錄＝「認得的資料夾」的上一層；有好幾個候選時取認得的資料夾最多的（一樣多時取路徑短的）。
 * 一個都認不得時回傳 null。
 */
export function scanPack(paths: readonly string[]): PackScan | null {
  const roots = new Map<string, Set<string>>();
  for (const raw of paths) {
    const p = normPath(raw);
    if (!IMAGE_EXT.test(p)) continue;
    const segs = p.split('/');
    if (segs.length < 2) continue;
    const dir = segs[segs.length - 2].toLowerCase();
    if (!DIR_SET.has(dir)) continue;
    const root = segs.slice(0, -2).join('/');
    const set = roots.get(root) ?? new Set<string>();
    set.add(dir);
    roots.set(root, set);
  }
  if (!roots.size) return null;
  const [root] = [...roots.entries()].sort(
    (a, b) => b[1].size - a[1].size || a[0].length - b[0].length || (a[0] < b[0] ? -1 : 1),
  )[0];
  const prefix = root ? `${root}/` : '';
  const entries: PackEntry[] = [];
  const seen = new Set<string>();
  for (const raw of paths) {
    const p = normPath(raw);
    if (!IMAGE_EXT.test(p) || !p.startsWith(prefix)) continue;
    const rest = p.slice(prefix.length).split('/');
    let dir: PackDir | null = null;
    /* 根目錄本身的檔案（Coin、Sanity…）；最上層就是 Images 的內容時根目錄是 ''，最上層的檔案也算 */
    if (rest.length === 1) dir = 'root';
    else if (rest.length === 2 && DIR_SET.has(rest[0].toLowerCase()))
      dir = rest[0].toLowerCase() as PackDir;
    if (!dir) continue;
    const stem = stemOf(rest[rest.length - 1]);
    if (!stem) continue;
    const key = packKey(dir, stem);
    /* 同名不同副檔名（舊版有 NoneFrame.jpg 與 .png）：先出現的為準 */
    if (seen.has(key)) continue;
    seen.add(key);
    entries.push({ path: raw, dir, stem, key });
  }
  return { root, entries, dirs: packDirsOf(entries.map((e) => e.dir)) };
}

/** 有圖的資料夾（照 PACK_DIRS 的順序，根目錄的檔案放最後） */
export function packDirsOf(list: Iterable<PackDir>): PackDir[] {
  const found = new Set(list);
  const dirs: PackDir[] = PACK_DIRS.filter((d) => found.has(d));
  if (found.has('root')) dirs.push('root');
  return dirs;
}

/* ---------- 載入後的對照表 ---------- */

export interface PackFile {
  /** 素材包資產庫的 id */
  id: string;
  /** 原本的檔名（不含副檔名） */
  name: string;
}

export interface PackManifest {
  /** 載入的 ZIP 或資料夾的名稱 */
  source: string;
  loadedAt: number;
  /** 鍵 → 圖 */
  files: Record<string, PackFile>;
  dirs: PackDir[];
}

export const packCount = (m: PackManifest | null): number => (m ? Object.keys(m.files).length : 0);

/** 依序找第一個有的鍵 */
export function packFind(m: PackManifest | null, keys: readonly string[]): string | null {
  if (!m) return null;
  for (const k of keys) if (m.files[k]) return k;
  return null;
}

/* ---------- 卡片上的位置 → 素材包的檔名 ---------- */

const ATTACK_FILE: Record<AttackType, string> = {
  slash: 'slash',
  pierce: 'pierce',
  blunt: 'blunt',
};
const DEFENSE_FILES: Record<GuardKind, string[]> = {
  guard: ['block'],
  evade: ['dodge'],
  counter: ['counter'],
  'clash-counter': ['clashablecounter', 'counter'],
  'clash-guard': ['clashableguard', 'block'],
};
const GRADE_FILE: Record<Grade, string> = {
  1: 'zayin_level',
  2: 'teth_level',
  3: 'he_level',
  4: 'waw_level',
  5: 'aleph_level',
  0: 'undef',
};

export const PACK_KEYS = {
  attr: (sin: PackSin) => [packKey('sin-affinity', `affinity_${sin}_big`)],
  frame: (sin: PackSin | 'none', level: FrameLevel) =>
    sin === 'none'
      ? [packKey('skill-frame', 'noneframe')]
      : [packKey('skill-frame', `${sin}${level}`), packKey('skill-frame', `${sin}frame`)],
  attack: (t: AttackType) => [packKey('attack', `attackt_${ATTACK_FILE[t]}`)],
  defense: (t: GuardKind) => DEFENSE_FILES[t].map((f) => packKey('defense', `defense_${f}`)),
  speed: () => [packKey('stat', 'stat_speed')],
  hp: () => [packKey('stat', 'stat_hp')],
  defenseLevel: () => [packKey('stat', 'stat_def')],
  attackSkillLevel: () => [packKey('stat', 'stat_attack')],
  defenseSkillLevel: () => [packKey('stat', 'stat_defense')],
  rarity: (n: 1 | 2 | 3) => [packKey('rarity', `idnumber${n}`)],
  grade: (g: Grade) => [packKey('ego-level', GRADE_FILE[g])],
  coin: () => [packKey('root', 'coin')],
  coinMark: (n: number) => [packKey('status-effect', `coin_effect_${n}`)],
  mind: () => [packKey('root', 'sanity')],
} as const;

/** 素材包的狀態效果（status-effect/）：比對鍵 → 名字（檔名的底線換成空白） */
export function packStatusIndex(m: PackManifest | null): Map<string, PackStatus> {
  const out = new Map<string, PackStatus>();
  if (!m) return out;
  for (const [key, f] of Object.entries(m.files)) {
    if (!key.startsWith('status-effect/')) continue;
    const k = markKey(f.name);
    if (!out.has(k)) out.set(k, { key, name: f.name.replace(/_/g, ' ') });
  }
  return out;
}

/** 某個資料夾裡的圖（給選圖用；依名字排序） */
export function packFilesIn(m: PackManifest | null, dir: PackDir): { key: string; name: string }[] {
  if (!m) return [];
  const p = `${dir}/`;
  return Object.entries(m.files)
    .filter(([k]) => k.startsWith(p))
    .map(([key, f]) => ({ key, name: f.name }))
    .sort((a, b) => a.name.localeCompare(b.name, 'en'));
}

/** 名字對到素材包的狀態效果（關鍵字沒有自己的圖示時用） */
export function packStatusFor(m: PackManifest | null, name: string): string | null {
  if (!m || !name.trim()) return null;
  return packStatusIndex(m).get(markKey(name))?.key ?? null;
}
