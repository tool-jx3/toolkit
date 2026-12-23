/**
 * 一個場景畫面要的全部資料（SceneSpec）與整理不可信輸入的規則。瀏覽器來源的網址、離線包、預覽、PNG 都從這一份畫。
 *
 * **`scene/` 這個資料夾只 import 自己裡面的檔**（規格 D3，`stream-pack-scene.test.ts` 檢查）：給 OBS 開的畫面頁只載入這裡的程式；
 * import `@/core/…` 會連帶載入每個工具頁共用的區塊（React、圖示…約 400 kB）。所以跳脫、顏色這類小函式在這裡各有一份短的。
 */

export const SCENE_IDS = ['opening', 'break', 'ending', 'play', 'talk'] as const;
export type SceneId = (typeof SCENE_IDS)[number];
/** 透明、疊在畫面上的場景（其他的是整面的畫面） */
export const isLiveScene = (id: SceneId): boolean => id === 'play' || id === 'talk';

export const STAGE_W = 1920;
export const STAGE_H = 1080;

export const LOOK_IDS = [
  'tome',
  'abyss',
  'terminal',
  'dossier',
  'neon',
  'sunset',
  'mono',
  'retro',
  'glass',
  'magical',
] as const;
export type LookId = (typeof LOOK_IDS)[number];

export const ROLES = ['GM', 'KP', 'PL', '來賓'] as const;
export type Role = (typeof ROLES)[number];

/** 社群：平台只用文字與通用圖示（不放商標圖） */
export const LINK_KINDS = [
  'twitch',
  'youtube',
  'x',
  'plurk',
  'facebook',
  'instagram',
  'threads',
  'bluesky',
  'discord',
  'web',
] as const;
export type LinkKind = (typeof LINK_KINDS)[number];

export const PLANS = ['bottom', 'top', 'side', 'grid'] as const;
export type PlanId = (typeof PLANS)[number];
export const RATIOS = ['wide', 'classic', 'square'] as const;
export type RatioId = (typeof RATIOS)[number];
export const RATIO_VALUE: Record<RatioId, number> = { wide: 16 / 9, classic: 4 / 3, square: 1 };

export const COUNT_MODES = ['off', 'minutes', 'clock'] as const;
export type CountMode = (typeof COUNT_MODES)[number];

export const MAX = {
  name: 24,
  scenario: 32,
  system: 24,
  cast: 8,
  person: 12,
  links: 6,
  link: 40,
  title: 20,
  line: 40,
  done: 20,
  topics: 3,
  topicLabel: 6,
  topicText: 30,
  cams: 6,
  minutes: 180,
  font: 60,
} as const;

export interface CastEntry {
  role: Role;
  name: string;
  /** 角色名（可以空白） */
  pc: string;
}
export interface LinkEntry {
  kind: LinkKind;
  text: string;
}
export interface TopicEntry {
  label: string;
  text: string;
}
export interface CountSpec {
  mode: CountMode;
  minutes: number;
  /** HH:MM（看的人的當地時間） */
  at: string;
  /** 時間到之後顯示的字（空白時顯示 00:00） */
  done: string;
}
/** 換掉標題與本文的字型；null＝照風格 */
export interface FontSpec {
  family: string;
  weight: number;
  /** true：Google Fonts（畫面頁自己載入）；false：電腦上的字型 */
  web: boolean;
}
export interface LiveSpec {
  cams: number;
  plan: PlanId;
  ratio: RatioId;
  /** 側邊（聊天區、側欄的鏡頭）放左邊 */
  left: boolean;
  chat: boolean;
  topics: boolean;
  clock: boolean;
  /** LIVE 標示 */
  onAir: boolean;
  /** 盤面外圍的框 */
  board: boolean;
  /** 框以外鋪上風格的底（鏡頭與盤面是洞） */
  cover: boolean;
  /** 社群輪播 */
  links: boolean;
}
export interface ClockSpec {
  h12: boolean;
  seconds: boolean;
  date: boolean;
}

export interface SceneSpec {
  scene: SceneId;
  look: LookId;
  /** 主色（空白＝照風格） */
  accent: string;
  font: FontSpec | null;
  motion: boolean;
  name: string;
  scenario: string;
  system: string;
  cast: CastEntry[];
  links: LinkEntry[];
  title: string;
  line: string;
  /** 整面的畫面要不要列出名單 */
  showCast: boolean;
  count: CountSpec;
  live: LiveSpec;
  topics: TopicEntry[];
  clock: ClockSpec;
}

/** 使用者自己的圖（只有預覽、PNG、離線包有；網址裝不下） */
export interface SceneImages {
  /** 整面畫面的背景圖 */
  photo?: string;
  /** 背景圖上蓋的底色有多濃（0～0.9） */
  shade?: number;
  /** 名單的頭像（和 spec.cast 同順序） */
  faces?: (string | undefined)[];
  /** 鏡頭框裡放頭像 */
  facesInFrames?: boolean;
}

export const LIVE_DEFAULT: LiveSpec = {
  cams: 4,
  plan: 'bottom',
  ratio: 'wide',
  left: false,
  chat: true,
  topics: true,
  clock: true,
  onAir: true,
  board: false,
  cover: false,
  links: true,
};
export const COUNT_DEFAULT: CountSpec = { mode: 'off', minutes: 10, at: '20:00', done: '' };
export const CLOCK_DEFAULT: ClockSpec = { h12: false, seconds: false, date: false };

/* ---------- 整理 ---------- */

type Loose = Record<string, unknown>;
export const asRecord = (v: unknown): Loose =>
  v && typeof v === 'object' && !Array.isArray(v) ? (v as Loose) : {};
const asList = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

/** 控制字元、改變文字方向的字元、換行：都換成空白（一行的字） */
// biome-ignore lint/suspicious/noControlCharactersInRegex: 就是要拿掉控制字元
const HIDDEN = /[\u0000-\u001f\u007f-\u009f\u2028\u2029\u202a-\u202e\u2066-\u2069\ufeff]+/g;
/** 落單的代理字元（XML、網址編碼都放不下） */
const LONE = /[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/g;

/** 一行的字：拿掉看不見的控制字元，最多 max 個字（碼位）；不去前後空白（打字途中用） */
export function oneLine(v: unknown, max: number): string {
  if (typeof v !== 'string') return '';
  const s = v.replace(LONE, '').replace(HIDDEN, ' ');
  const chars = Array.from(s);
  return chars.length > max ? chars.slice(0, max).join('') : s;
}
const trimmed = (v: unknown, max: number) => oneLine(v, max * 4).trim();
const text = (v: unknown, max: number) => oneLine(trimmed(v, max), max).trimEnd();

export function pick<const T extends string>(list: readonly T[], v: unknown, fallback: T): T {
  return list.includes(v as T) ? (v as T) : fallback;
}
export const wholeIn = (v: unknown, min: number, max: number, fallback: number): number => {
  const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() ? Number(v) : Number.NaN;
  return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : fallback;
};
export const flag = (v: unknown, fallback: boolean): boolean =>
  typeof v === 'boolean' ? v : fallback;

/** #rrggbb（小寫）；不合格時空字串 */
export const hexColor = (v: unknown): string =>
  typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v.trim()) ? v.trim().toLowerCase() : '';

/** 「8:5」「08:05」「０８：０５」→ 08:05；不是時刻時 null */
export function timeOfDay(v: unknown): string | null {
  if (typeof v !== 'string') return null;
  const m = /^\s*(\d{1,2})\s*:\s*(\d{1,2})\s*$/.exec(v.normalize('NFKC'));
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 23 || min > 59) return null;
  return `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
}

/** 字型名稱只留字母、數字、空白與連字號之類的符號（會放進 CSS 與 Google Fonts 的網址） */
export function fontName(v: unknown, web: boolean): string {
  if (typeof v !== 'string') return '';
  const s = v.trim().slice(0, MAX.font);
  const ok = web ? /^[A-Za-z0-9][A-Za-z0-9 ]*$/ : /^[\p{L}\p{N}][\p{L}\p{N} ._\-+&()（）]*$/u;
  return ok.test(s) ? s : '';
}

export function cleanFont(v: unknown): FontSpec | null {
  if (!v || typeof v !== 'object') return null;
  const o = asRecord(v);
  const web = o.web !== false;
  const family = fontName(o.family, web);
  if (!family) return null;
  return { family, weight: Math.round(wholeIn(o.weight, 100, 900, 400) / 100) * 100, web };
}

export function cleanCount(v: unknown, fallback: CountSpec = COUNT_DEFAULT): CountSpec {
  const o = asRecord(v);
  return {
    mode: pick(COUNT_MODES, o.mode, fallback.mode),
    minutes: wholeIn(o.minutes, 1, MAX.minutes, fallback.minutes),
    at: timeOfDay(o.at) ?? fallback.at,
    done: o.done === undefined ? fallback.done : text(o.done, MAX.done),
  };
}

export function cleanLive(v: unknown, fallback: LiveSpec = LIVE_DEFAULT): LiveSpec {
  const o = asRecord(v);
  return {
    cams: wholeIn(o.cams, 0, MAX.cams, fallback.cams),
    plan: pick(PLANS, o.plan, fallback.plan),
    ratio: pick(RATIOS, o.ratio, fallback.ratio),
    left: flag(o.left, fallback.left),
    chat: flag(o.chat, fallback.chat),
    topics: flag(o.topics, fallback.topics),
    clock: flag(o.clock, fallback.clock),
    onAir: flag(o.onAir, fallback.onAir),
    board: flag(o.board, fallback.board),
    cover: flag(o.cover, fallback.cover),
    links: flag(o.links, fallback.links),
  };
}

export function cleanClock(v: unknown): ClockSpec {
  const o = asRecord(v);
  return {
    h12: flag(o.h12, CLOCK_DEFAULT.h12),
    seconds: flag(o.seconds, CLOCK_DEFAULT.seconds),
    date: flag(o.date, CLOCK_DEFAULT.date),
  };
}

/** 任何值 → 完整、安全的 SceneSpec（長度、允許的值、顏色與字型名稱的格式都檢查；空白的列拿掉） */
export function cleanSpec(v: unknown): SceneSpec {
  const o = asRecord(v);
  return {
    scene: pick(SCENE_IDS, o.scene, 'opening'),
    look: pick(LOOK_IDS, o.look, LOOK_IDS[0]),
    accent: hexColor(o.accent),
    font: cleanFont(o.font),
    motion: flag(o.motion, true),
    name: text(o.name, MAX.name),
    scenario: text(o.scenario, MAX.scenario),
    system: text(o.system, MAX.system),
    cast: asList(o.cast)
      .slice(0, MAX.cast)
      .map((c) => {
        const r = asRecord(c);
        return {
          role: pick(ROLES, r.role, 'PL'),
          name: text(r.name, MAX.person),
          pc: text(r.pc, MAX.person),
        };
      })
      .filter((c) => c.name || c.pc),
    links: asList(o.links)
      .slice(0, MAX.links)
      .map((l) => {
        const r = asRecord(l);
        return { kind: pick(LINK_KINDS, r.kind, 'web'), text: text(r.text, MAX.link) };
      })
      .filter((l) => l.text),
    title: text(o.title, MAX.title),
    line: text(o.line, MAX.line),
    showCast: flag(o.showCast, true),
    count: cleanCount(o.count),
    live: cleanLive(o.live),
    topics: asList(o.topics)
      .slice(0, MAX.topics)
      .map((t) => {
        const r = asRecord(t);
        return { label: text(r.label, MAX.topicLabel), text: text(r.text, MAX.topicText) };
      })
      .filter((t) => t.text),
    clock: cleanClock(o.clock),
  };
}
