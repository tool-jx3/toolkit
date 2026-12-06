/**
 * 謀殺之謎配役的資料（規格 docs/refactor/specs/mystery-cast.md 第 3 節）：劇本名、角色、玩家與每位玩家的希望、配對方式與種子。
 *
 * 存檔、專案檔、填寫連結與回覆碼讀回來的東西都是任何人都能改的輸入，所以一律經過 normalizeData 整理：
 * 字數與筆數有上限、id 只認小寫英數、希望與「不想要」只留存在的角色且不重複、同一個角色只能鎖定給一位玩家。
 */

export const TOOL_ID = 'mystery-cast';
/** 專案檔與自動存檔的資料版本 */
export const DATA_VERSION = 1;

export const ROLE_MAX = 30;
export const PLAYER_MAX = 30;

/** 字數上限（碼位） */
export const LIMITS = {
  title: 60,
  formNote: 300,
  formNoteLines: 10,
  roleName: 30,
  intro: 120,
  note: 300,
  noteLines: 10,
  playerName: 30,
  message: 200,
  messageLines: 6,
  seed: 20,
} as const;

export type RoleGender = '' | 'male' | 'female' | 'any';
export type RoleDifficulty = '' | 'easy' | 'normal' | 'hard';
export type Method = 'optimal' | 'random';

export const ROLE_GENDERS: readonly RoleGender[] = ['', 'male', 'female', 'any'];
export const ROLE_DIFFICULTIES: readonly RoleDifficulty[] = ['', 'easy', 'normal', 'hard'];
export const METHODS: readonly Method[] = ['optimal', 'random'];

export interface Role {
  id: string;
  name: string;
  /** 一句介紹（放進填寫連結） */
  intro: string;
  gender: RoleGender;
  difficulty: RoleDifficulty;
  /** 必選：角色比玩家多時也一定要有人演 */
  required: boolean;
  /** GM 備註（不放進填寫連結） */
  note: string;
}

export interface Player {
  id: string;
  name: string;
  /** 希望順位：第 1 希望在最前面（角色 id） */
  prefs: string[];
  /** 不想要的角色 id */
  ng: string[];
  /** 鎖定的角色 id（一定演這個角色） */
  lock: string | null;
  /** 回覆碼帶來的「給 GM 的話」 */
  message: string;
  /** 回覆碼的填寫者 id（同一個瀏覽器再送一次時用來更新同一位；GM 自己加的是空字串） */
  replyId: string;
}

export interface CastData {
  /** 劇本名 */
  title: string;
  /** 填寫說明（填寫連結上方給玩家看的話） */
  formNote: string;
  /** 填寫連結的識別碼：回覆碼帶著它，貼上時確認是這份配役的回覆 */
  formId: string;
  roles: Role[];
  players: Player[];
  method: Method;
  seed: string;
}

/* ---------- id 與種子 ---------- */

const ID_CHARS = 'abcdefghijklmnopqrstuvwxyz0123456789';
const ID_RE = /^[a-z0-9]{1,16}$/;

/** 亂數的整數 [0, n) */
function randomInt(n: number): number {
  const c = globalThis.crypto;
  if (c?.getRandomValues) {
    const buf = new Uint32Array(1);
    c.getRandomValues(buf);
    return buf[0] % n;
  }
  return Math.floor(Math.random() * n);
}

export function randomId(length = 5): string {
  let s = '';
  for (let i = 0; i < length; i++) s += ID_CHARS[randomInt(ID_CHARS.length)];
  return s;
}

/** 不和 used 重複的新 id（加進 used） */
export function uniqueId(used: Set<string>, length = 5): string {
  for (;;) {
    const id = randomId(length);
    if (!used.has(id)) {
      used.add(id);
      return id;
    }
  }
}

const SEED_CHARS = 'abcdefghjkmnpqrstuvwxyz23456789';

/** 新的種子（6 個好認的英數字） */
export function newSeed(): string {
  let s = '';
  for (let i = 0; i < 6; i++) s += SEED_CHARS[randomInt(SEED_CHARS.length)];
  return s;
}

/* ---------- 文字的整理 ---------- */

const chars = (s: string) => Array.from(s);

/** 截到 max 個字（碼位） */
export function clip(s: string, max: number): string {
  const a = chars(s);
  return a.length > max ? a.slice(0, max).join('') : s;
}

/** 控制字元（換行與 tab 以外）拿掉 */
const stripControl = (s: string) =>
  // biome-ignore lint/suspicious/noControlCharactersInRegex: 就是要拿掉控制字元
  s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '');

/** 單行文字：換行換成空白、控制字元拿掉、截字數 */
export function oneLine(v: unknown, max: number): string {
  if (typeof v !== 'string') return '';
  return clip(stripControl(v.replace(/\r\n?|\n|\t/g, ' ')), max);
}

/** 多行文字：統一換行、限制行數與字數 */
export function multiLine(v: unknown, max: number, maxLines: number): string {
  if (typeof v !== 'string') return '';
  const s = stripControl(v.replace(/\r\n?/g, '\n').replace(/\t/g, ' '));
  return clip(s.split('\n').slice(0, maxLines).join('\n'), max);
}

/** 比對名字用：去頭尾空白、NFKC、小寫 */
export const nameKey = (s: string): string => s.normalize('NFKC').trim().toLowerCase();

/* ---------- 初始值與範例 ---------- */

export function emptyRole(id: string): Role {
  return { id, name: '', intro: '', gender: '', difficulty: '', required: false, note: '' };
}

export function emptyPlayer(id: string): Player {
  return { id, name: '', prefs: [], ng: [], lock: null, message: '', replyId: '' };
}

export function initialData(): CastData {
  return {
    title: '',
    formNote: '',
    formId: randomId(6),
    roles: [],
    players: [],
    method: 'optimal',
    seed: newSeed(),
  };
}

/* ---------- 整理（不可信的輸入 → CastData） ---------- */

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

const pick = <T extends string>(v: unknown, list: readonly T[], fallback: T): T =>
  list.includes(v as T) ? (v as T) : fallback;

/** 合格的 id 照用；不合格或重複時換一個新的 */
function keepId(v: unknown, used: Set<string>): string {
  if (typeof v === 'string' && ID_RE.test(v) && !used.has(v)) {
    used.add(v);
    return v;
  }
  return uniqueId(used);
}

/** 一串 id：只留 allowed 裡的、不重複、不在 exclude 裡 */
function idList(v: unknown, allowed: Set<string>, exclude?: ReadonlySet<string>): string[] {
  if (!Array.isArray(v)) return [];
  const out: string[] = [];
  for (const x of v.slice(0, ROLE_MAX * 4)) {
    if (typeof x !== 'string' || !allowed.has(x) || out.includes(x) || exclude?.has(x)) continue;
    out.push(x);
  }
  return out;
}

export function normalizeRole(v: unknown, used: Set<string>): Role {
  const o = isObj(v) ? v : {};
  return {
    id: keepId(o.id, used),
    name: oneLine(o.name, LIMITS.roleName),
    intro: oneLine(o.intro, LIMITS.intro),
    gender: pick(o.gender, ROLE_GENDERS, ''),
    difficulty: pick(o.difficulty, ROLE_DIFFICULTIES, ''),
    required: o.required === true,
    note: multiLine(o.note, LIMITS.note, LIMITS.noteLines),
  };
}

/** 玩家的希望與不想要：只留存在的角色；同一個角色在兩邊時算希望 */
export function normalizePrefs(
  prefs: unknown,
  ng: unknown,
  roleIds: Set<string>,
): { prefs: string[]; ng: string[] } {
  const p = idList(prefs, roleIds);
  return { prefs: p, ng: idList(ng, roleIds, new Set(p)) };
}

export function normalizeData(raw: unknown): CastData {
  const o = isObj(raw) ? raw : {};
  const usedRoles = new Set<string>();
  const roles = (Array.isArray(o.roles) ? o.roles.slice(0, ROLE_MAX) : []).map((r) =>
    normalizeRole(r, usedRoles),
  );
  const roleIds = new Set(roles.map((r) => r.id));
  const usedPlayers = new Set<string>();
  const lockedRoles = new Set<string>();
  const players = (Array.isArray(o.players) ? o.players.slice(0, PLAYER_MAX) : []).map(
    (v): Player => {
      const p = isObj(v) ? v : {};
      const { prefs, ng } = normalizePrefs(p.prefs, p.ng, roleIds);
      let lock: string | null = null;
      if (typeof p.lock === 'string' && roleIds.has(p.lock) && !lockedRoles.has(p.lock)) {
        lock = p.lock;
        lockedRoles.add(lock);
      }
      return {
        id: keepId(p.id, usedPlayers),
        name: oneLine(p.name, LIMITS.playerName),
        prefs,
        ng,
        lock,
        message: multiLine(p.message, LIMITS.message, LIMITS.messageLines),
        replyId: typeof p.replyId === 'string' && ID_RE.test(p.replyId) ? p.replyId : '',
      };
    },
  );
  return {
    title: oneLine(o.title, LIMITS.title),
    formNote: multiLine(o.formNote, LIMITS.formNote, LIMITS.formNoteLines),
    formId:
      typeof o.formId === 'string' && /^[a-z0-9]{4,16}$/.test(o.formId) ? o.formId : randomId(6),
    roles,
    players,
    method: pick(o.method, METHODS, 'optimal'),
    /* 空白的種子（舊的存檔、被改過的檔）補一個新的 */
    seed: oneLine(o.seed, LIMITS.seed).trim() || newSeed(),
  };
}

/* ---------- 查詢 ---------- */

export function roleById(d: Pick<CastData, 'roles'>, id: string | null): Role | undefined {
  return id === null ? undefined : d.roles.find((r) => r.id === id);
}

/** 第幾希望（1 起算）；沒排或不想要時 null */
export function rankOf(p: Pick<Player, 'prefs'>, roleId: string): number | null {
  const i = p.prefs.indexOf(roleId);
  return i < 0 ? null : i + 1;
}

/** 這位玩家沒排也沒標不想要的角色（照角色清單的順序） */
export function unrankedRoles(p: Pick<Player, 'prefs' | 'ng'>, roles: readonly Role[]): Role[] {
  return roles.filter((r) => !p.prefs.includes(r.id) && !p.ng.includes(r.id));
}
