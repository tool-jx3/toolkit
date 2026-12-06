/**
 * 收集希望（規格 F30～F38、3.5、3.6）：沒有後端，靠網址與一段文字來回。
 *
 * - 填寫連結：`#f=` ＋ deflate 壓縮的 `{ v: 1, d: { i: 填寫連結的識別碼, t: 劇本名, m: 填寫說明, r: 角色[] } }`（共用 core/share）。
 *   角色只有公開的資訊：id、名字、一句介紹、性別、難度。GM 備註、必選、玩家與他們的希望都不放進去。
 * - 回覆碼：`MCR1-` ＋ 同樣壓縮的 `{ v: 1, d: { f: 識別碼, p: 填寫者 id, n: 名字, r: 希望[], x: 不想要[], m: 給 GM 的話 } }`
 *   的 base64url，其中「_」換成「.」（Discord 會把成對的底線當成斜體，複製出來時底線不見）。
 *
 * 兩者讀回時都有字數上限（太長＝讀不出來）、解壓縮後的大小上限，內容一律重新整理（任何人都能改的輸入）。
 */
import { encodeShareHash, readShareHash } from '@/core/share';
import {
  type CastData,
  LIMITS,
  multiLine,
  nameKey,
  normalizePrefs,
  oneLine,
  PLAYER_MAX,
  type Player,
  ROLE_DIFFICULTIES,
  ROLE_GENDERS,
  ROLE_MAX,
  type RoleDifficulty,
  type RoleGender,
  uniqueId,
} from './model';

/* ---------- 填寫連結 ---------- */

export const FORM_KEY = 'f';
export const FORM_VERSION = 1;
/** # 後面最多幾個字 */
export const FORM_MAX_LENGTH = 8000;
/** 解壓縮後最多幾個位元組 */
export const FORM_MAX_BYTES = 64 * 1024;
/** Discord 一則訊息的字數上限（超過時提醒） */
export const DISCORD_MESSAGE_MAX = 2000;

export interface FormRole {
  id: string;
  name: string;
  intro: string;
  gender: RoleGender;
  difficulty: RoleDifficulty;
}

export interface FormData {
  formId: string;
  title: string;
  note: string;
  roles: FormRole[];
}

const FORM_ID_RE = /^[a-z0-9]{4,16}$/;
const ID_RE = /^[a-z0-9]{1,16}$/;

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

/** 拿掉空字串的欄位（連結短一點） */
function compact(o: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== '' && v !== undefined));
}

/** 這份配役的填寫內容（只有公開的資訊） */
export function formOf(d: CastData): FormData {
  return {
    formId: d.formId,
    title: d.title,
    note: d.formNote,
    roles: d.roles.map((r) => ({
      id: r.id,
      name: r.name,
      intro: r.intro,
      gender: r.gender,
      difficulty: r.difficulty,
    })),
  };
}

export function formPayload(f: FormData): unknown {
  return compact({
    i: f.formId,
    t: f.title,
    m: f.note,
    r: f.roles.map((r) =>
      compact({ i: r.id, n: r.name, d: r.intro, g: r.gender, l: r.difficulty }),
    ),
  });
}

/** `#f=…`（含 #） */
export const encodeForm = (f: FormData): string =>
  encodeShareHash(formPayload(f), { version: FORM_VERSION, key: FORM_KEY });

/** 完整的填寫連結（base 的 # 換掉） */
export function formUrl(f: FormData, base: string): string {
  const u = new URL(base);
  u.hash = encodeForm(f).slice(1);
  return u.toString();
}

/** 整理讀回來的填寫內容；不能用（識別碼不對、沒有角色）時 null */
export function normalizeForm(raw: unknown): FormData | null {
  if (!isObj(raw)) return null;
  const formId = typeof raw.i === 'string' && FORM_ID_RE.test(raw.i) ? raw.i : null;
  if (!formId) return null;
  const used = new Set<string>();
  const roles: FormRole[] = [];
  for (const v of Array.isArray(raw.r) ? raw.r.slice(0, ROLE_MAX) : []) {
    if (!isObj(v) || typeof v.i !== 'string' || !ID_RE.test(v.i) || used.has(v.i)) continue;
    used.add(v.i);
    roles.push({
      id: v.i,
      name: oneLine(v.n, LIMITS.roleName),
      intro: oneLine(v.d, LIMITS.intro),
      gender: ROLE_GENDERS.includes(v.g as RoleGender) ? (v.g as RoleGender) : '',
      difficulty: ROLE_DIFFICULTIES.includes(v.l as RoleDifficulty) ? (v.l as RoleDifficulty) : '',
    });
  }
  if (!roles.length) return null;
  return {
    formId,
    title: oneLine(raw.t, LIMITS.title),
    note: multiLine(raw.m, LIMITS.formNote, LIMITS.formNoteLines),
    roles,
  };
}

export type FormRead = 'none' | 'broken' | FormData;

/** 網址的 # → 填寫內容（沒有：'none'；讀不出來：'broken'） */
export function readForm(hash: string): FormRead {
  const h = hash.startsWith('#') ? hash.slice(1) : hash;
  if (!new URLSearchParams(h).has(FORM_KEY)) return 'none';
  const raw = readShareHash(hash, {
    version: FORM_VERSION,
    key: FORM_KEY,
    maxLength: FORM_MAX_LENGTH,
    maxBytes: FORM_MAX_BYTES,
  });
  return normalizeForm(raw) ?? 'broken';
}

/* ---------- 回覆碼 ---------- */

export const REPLY_PREFIX = 'MCR1-';
export const REPLY_KEY = 'r';
export const REPLY_VERSION = 1;
/** 回覆碼（前綴之後）最多幾個字 */
export const REPLY_MAX_LENGTH = 4000;
export const REPLY_MAX_BYTES = 16 * 1024;
/** 一次貼上最多讀幾個回覆碼 */
export const REPLY_MAX_CODES = PLAYER_MAX * 2;
/** 貼上的文字最多看多少字 */
export const PASTE_MAX_LENGTH = 200_000;

export interface ReplyData {
  formId: string;
  replyId: string;
  name: string;
  prefs: string[];
  ng: string[];
  message: string;
}

export function replyPayload(r: ReplyData): unknown {
  return compact({ f: r.formId, p: r.replyId, n: r.name, r: r.prefs, x: r.ng, m: r.message });
}

export function encodeReply(r: ReplyData): string {
  const hash = encodeShareHash(replyPayload(r), { version: REPLY_VERSION, key: REPLY_KEY });
  const body = hash.slice(`#${REPLY_KEY}=`.length).replace(/_/g, '.');
  return `${REPLY_PREFIX}${body}`;
}

/** 整理讀回來的回覆（id 只留格式正確的、不重複；同一個角色同時在希望與不想要時算希望） */
export function normalizeReply(raw: unknown): ReplyData | null {
  if (!isObj(raw)) return null;
  const formId = typeof raw.f === 'string' && FORM_ID_RE.test(raw.f) ? raw.f : null;
  if (!formId) return null;
  const ids = (v: unknown) =>
    Array.isArray(v)
      ? v.slice(0, ROLE_MAX).filter((x): x is string => typeof x === 'string' && ID_RE.test(x))
      : [];
  const all = new Set([...ids(raw.r), ...ids(raw.x)]);
  const { prefs, ng } = normalizePrefs(ids(raw.r), ids(raw.x), all);
  return {
    formId,
    replyId: typeof raw.p === 'string' && FORM_ID_RE.test(raw.p) ? raw.p : '',
    name: oneLine(typeof raw.n === 'string' ? raw.n.trim() : '', LIMITS.playerName).trim(),
    prefs,
    ng,
    message: multiLine(raw.m, LIMITS.message, LIMITS.messageLines),
  };
}

/** 一個回覆碼（`MCR1-` 之後的部分）→ 回覆；讀不出來時 null */
export function decodeReplyBody(body: string): ReplyData | null {
  if (!body || body.length > REPLY_MAX_LENGTH || !/^[A-Za-z0-9.-]+$/.test(body)) return null;
  const raw = readShareHash(`#${REPLY_KEY}=${body.replace(/\./g, '_')}`, {
    version: REPLY_VERSION,
    key: REPLY_KEY,
    maxLength: REPLY_MAX_LENGTH + REPLY_KEY.length + 1,
    maxBytes: REPLY_MAX_BYTES,
  });
  return normalizeReply(raw);
}

export interface RepliesInText {
  /** 找到幾個回覆碼（含讀不出來的） */
  found: number;
  replies: ReplyData[];
  /** 讀不出來的回覆碼數 */
  broken: number;
  /** 超過一次能讀的數量而略過的 */
  skipped: number;
}

/** 一段文字裡所有的回覆碼（可以一次貼好幾則訊息） */
export function repliesInText(text: string): RepliesInText {
  const src = text.length > PASTE_MAX_LENGTH ? text.slice(0, PASTE_MAX_LENGTH) : text;
  const matches = [...src.matchAll(/MCR1-([A-Za-z0-9.-]+)/g)].map((m) => m[1]);
  const replies: ReplyData[] = [];
  let broken = 0;
  for (const body of matches.slice(0, REPLY_MAX_CODES)) {
    const r = decodeReplyBody(body);
    if (r) replies.push(r);
    else broken++;
  }
  return {
    found: matches.length,
    replies,
    broken,
    skipped: Math.max(0, matches.length - REPLY_MAX_CODES),
  };
}

/* ---------- GM：把回覆加進玩家清單 ---------- */

export interface MergeOutcome {
  data: CastData;
  /** 新加的玩家名字 */
  added: string[];
  /** 更新的玩家名字 */
  updated: string[];
  /** 內容和現在一樣的 */
  unchanged: string[];
  /** 別份配役（填寫連結的識別碼不同）的回覆數 */
  otherForm: number;
  /** 玩家滿了加不進去的 */
  full: string[];
  /** 已經不在角色清單裡、略過的角色數（所有回覆加起來） */
  droppedRoles: number;
}

const samePlayerPrefs = (a: Player, b: Player) =>
  a.name === b.name &&
  a.message === b.message &&
  a.replyId === b.replyId &&
  a.prefs.join() === b.prefs.join() &&
  a.ng.join() === b.ng.join();

/**
 * 回覆加進玩家清單：先找同一個填寫者（回覆碼的填寫者 id），再找同名的玩家（GM 先加好的名字、換了裝置重填），
 * 都沒有就新增。更新時換掉希望、不想要、給 GM 的話（名字跟著回覆；鎖定照舊）。
 */
export function mergeReplies(d: CastData, replies: readonly ReplyData[]): MergeOutcome {
  const roleIds = new Set(d.roles.map((r) => r.id));
  const players = d.players.map((p) => ({ ...p }));
  const usedIds = new Set(players.map((p) => p.id));
  const out: MergeOutcome = {
    data: d,
    added: [],
    updated: [],
    unchanged: [],
    otherForm: 0,
    full: [],
    droppedRoles: 0,
  };
  const touched = new Map<string, 'added' | 'updated' | 'unchanged'>();
  for (const r of replies) {
    if (r.formId !== d.formId) {
      out.otherForm++;
      continue;
    }
    const known = (ids: string[]) => ids.filter((id) => roleIds.has(id));
    const prefs = known(r.prefs);
    const ng = known(r.ng);
    out.droppedRoles += r.prefs.length - prefs.length + (r.ng.length - ng.length);
    let target =
      (r.replyId && players.find((p) => p.replyId === r.replyId)) ||
      (r.name && players.find((p) => nameKey(p.name) === nameKey(r.name))) ||
      null;
    if (!target) {
      if (players.length >= PLAYER_MAX) {
        out.full.push(r.name);
        continue;
      }
      target = {
        id: uniqueId(usedIds),
        name: '',
        prefs: [],
        ng: [],
        lock: null,
        message: '',
        replyId: '',
      };
      players.push(target);
      touched.set(target.id, 'added');
    }
    const before = { ...target };
    target.name = r.name || target.name;
    target.prefs = prefs;
    target.ng = ng;
    target.message = r.message;
    target.replyId = r.replyId || target.replyId;
    if (touched.get(target.id) !== 'added')
      touched.set(
        target.id,
        samePlayerPrefs(before, target) && touched.get(target.id) !== 'updated'
          ? 'unchanged'
          : 'updated',
      );
  }
  const nameOf = (id: string) => players.find((p) => p.id === id)?.name ?? '';
  for (const [id, kind] of touched) out[kind].push(nameOf(id));
  const changed = [...touched.values()].some((k) => k !== 'unchanged');
  out.data = changed ? { ...d, players } : d;
  return out;
}
