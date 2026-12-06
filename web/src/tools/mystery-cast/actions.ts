/**
 * 改資料的動作。按鈕、選單這類一次性的動作各記一步復原（`oneStep`，連按也不會併在一起）；
 * 文字欄打字用 store 的 gesture（聚焦到離開算一步）。
 */
import { exampleData } from './example';
import {
  type CastData,
  clip,
  emptyPlayer,
  emptyRole,
  LIMITS,
  type Method,
  newSeed,
  oneLine,
  PLAYER_MAX,
  type Player,
  ROLE_MAX,
  type Role,
  uniqueId,
} from './model';
import { type MergeOutcome, mergeReplies, type RepliesInText, repliesInText } from './share';
import { castNow, useCast } from './store';

type Recipe = (d: CastData) => void;

let depth = 0;
/** 一次性的動作記成一步（裡面又呼叫動作時只算外面這一步；正在打字的手勢先結束） */
export function oneStep<T>(fn: () => T): T {
  if (depth === 0) {
    if (useCast.inGesture()) useCast.endGesture();
    useCast.beginGesture();
  }
  depth++;
  try {
    return fn();
  } finally {
    depth--;
    if (depth === 0) useCast.endGesture();
  }
}

/** 直接改（文字欄：由 gesture 合成一步） */
export const edit = (recipe: Recipe): void => useCast.getState().update(recipe);
const act = (recipe: Recipe): void => oneStep(() => edit(recipe));

export function moveItem<T>(list: readonly T[], from: number, to: number): T[] {
  const a = list.slice();
  if (from < 0 || from >= a.length || to < 0 || to >= a.length || from === to) return a;
  const [x] = a.splice(from, 1);
  a.splice(to, 0, x);
  return a;
}

/* ---------- 劇本 ---------- */

export const setTitle = (v: string) =>
  edit((d) => {
    d.title = oneLine(v, LIMITS.title);
  });

export const setFormNote = (v: string) =>
  edit((d) => {
    d.formNote = clip(v.replace(/\r\n?/g, '\n'), LIMITS.formNote);
  });

/* ---------- 角色 ---------- */

/** 新增一個空的角色（滿了時 null） */
export function addRole(): string | null {
  const d = castNow();
  if (d.roles.length >= ROLE_MAX) return null;
  const id = uniqueId(new Set(d.roles.map((r) => r.id)));
  act((x) => {
    x.roles.push(emptyRole(id));
  });
  return id;
}

/** 排了或鎖定這個角色的玩家數（刪除前的確認用） */
export const playersUsingRole = (d: CastData, roleId: string): number =>
  d.players.filter((p) => p.prefs.includes(roleId) || p.ng.includes(roleId) || p.lock === roleId)
    .length;

export function removeRole(id: string) {
  act((d) => {
    d.roles = d.roles.filter((r) => r.id !== id);
    for (const p of d.players) {
      p.prefs = p.prefs.filter((x) => x !== id);
      p.ng = p.ng.filter((x) => x !== id);
      if (p.lock === id) p.lock = null;
    }
  });
}

export function moveRole(from: number, to: number, single = true) {
  const run = () =>
    edit((d) => {
      d.roles = moveItem(d.roles, from, to);
    });
  if (single) oneStep(run);
  else run();
}

/** 文字欄（名字、介紹、備註）：交給 gesture */
export function editRole(id: string, patch: Partial<Pick<Role, 'name' | 'intro' | 'note'>>) {
  edit((d) => {
    const r = d.roles.find((x) => x.id === id);
    if (!r) return;
    if (patch.name !== undefined) r.name = oneLine(patch.name, LIMITS.roleName);
    if (patch.intro !== undefined) r.intro = oneLine(patch.intro, LIMITS.intro);
    if (patch.note !== undefined) r.note = clip(patch.note.replace(/\r\n?/g, '\n'), LIMITS.note);
  });
}

/** 選單與開關（性別、難度、必選）：一步 */
export function setRoleOption(
  id: string,
  patch: Partial<Pick<Role, 'gender' | 'difficulty' | 'required'>>,
) {
  act((d) => {
    const r = d.roles.find((x) => x.id === id);
    if (r) Object.assign(r, patch);
  });
}

/** 「名字｜介紹」「名字：介紹」或只有名字，一行一個 */
export function parseRoleLines(text: string): { name: string; intro: string }[] {
  const out: { name: string; intro: string }[] = [];
  for (const raw of text.replace(/\r\n?/g, '\n').split('\n')) {
    const line = raw.trim();
    if (!line) continue;
    const m = /^(.*?)\s*[｜|：:\t]\s*(.*)$/.exec(line);
    const name = oneLine((m ? m[1] : line).trim(), LIMITS.roleName);
    const intro = oneLine((m ? m[2] : '').trim(), LIMITS.intro);
    if (name) out.push({ name, intro });
  }
  return out;
}

/** 一次加好幾個角色；回傳加了幾個 */
export function addRolesFromText(text: string): number {
  const items = parseRoleLines(text);
  const room = ROLE_MAX - castNow().roles.length;
  const take = items.slice(0, Math.max(0, room));
  if (!take.length) return 0;
  act((d) => {
    const used = new Set(d.roles.map((r) => r.id));
    for (const it of take) d.roles.push({ ...emptyRole(uniqueId(used)), ...it });
  });
  return take.length;
}

/* ---------- 玩家 ---------- */

export function addPlayer(name = ''): string | null {
  const d = castNow();
  if (d.players.length >= PLAYER_MAX) return null;
  const id = uniqueId(new Set(d.players.map((p) => p.id)));
  act((x) => {
    x.players.push({ ...emptyPlayer(id), name: oneLine(name, LIMITS.playerName) });
  });
  return id;
}

export function removePlayer(id: string) {
  act((d) => {
    d.players = d.players.filter((p) => p.id !== id);
  });
}

export function editPlayerName(id: string, name: string) {
  edit((d) => {
    const p = d.players.find((x) => x.id === id);
    if (p) p.name = oneLine(name, LIMITS.playerName);
  });
}

/** 換掉希望與不想要（排序的拖曳由呼叫端包成一步） */
export function setPrefs(id: string, prefs: string[], ng: string[], single = true) {
  const run = () =>
    edit((d) => {
      const p = d.players.find((x) => x.id === id);
      if (!p) return;
      const ids = new Set(d.roles.map((r) => r.id));
      p.prefs = prefs.filter((x, i) => ids.has(x) && prefs.indexOf(x) === i);
      p.ng = ng.filter((x, i) => ids.has(x) && ng.indexOf(x) === i && !p.prefs.includes(x));
    });
  if (single) oneStep(run);
  else run();
}

/** 鎖定（同一個角色只能鎖給一位：鎖給別人時原本的那位解除） */
export function setLock(playerId: string, roleId: string | null) {
  act((d) => {
    for (const p of d.players) {
      if (p.id === playerId) p.lock = roleId;
      else if (roleId !== null && p.lock === roleId) p.lock = null;
    }
  });
}

/** 一行一位，或用「、」「，」「,」隔開 */
export function parsePlayerNames(text: string): string[] {
  return text
    .split(/[\n\r、，,]+/)
    .map((s) => oneLine(s.trim(), LIMITS.playerName))
    .filter(Boolean);
}

export function addPlayersFromText(text: string): number {
  const names = parsePlayerNames(text);
  const room = PLAYER_MAX - castNow().players.length;
  const take = names.slice(0, Math.max(0, room));
  if (!take.length) return 0;
  act((d) => {
    const used = new Set(d.players.map((p) => p.id));
    for (const name of take) d.players.push({ ...emptyPlayer(uniqueId(used)), name });
  });
  return take.length;
}

/* ---------- 配對 ---------- */

export const setMethod = (m: Method) =>
  act((d) => {
    d.method = m;
  });

export const setSeed = (seed: string) =>
  edit((d) => {
    d.seed = oneLine(seed, LIMITS.seed).trim();
  });

/** 換一個新的種子（一步）；回傳新的種子 */
export function reroll(): string {
  const old = castNow().seed;
  let seed = newSeed();
  while (seed === old) seed = newSeed();
  act((d) => {
    d.seed = seed;
  });
  return seed;
}

/** 範例（劇本名、角色、玩家換掉；填寫連結的識別碼、種子、配對方式照舊） */
export function loadExample() {
  act((d) => {
    const ex = exampleData({ formId: d.formId, seed: d.seed, method: d.method });
    d.title = ex.title;
    d.formNote = ex.formNote;
    d.roles = ex.roles;
    d.players = ex.players;
  });
}

/* ---------- 回覆碼 ---------- */

export interface ApplyRepliesResult {
  parsed: RepliesInText;
  outcome: MergeOutcome;
}

/** 貼上的文字裡的回覆碼加進玩家清單（有變動時一步） */
export function applyReplies(text: string): ApplyRepliesResult {
  const parsed = repliesInText(text);
  const outcome = mergeReplies(castNow(), parsed.replies);
  if (outcome.data !== castNow()) {
    const next = outcome.data;
    act((d) => {
      d.players = next.players as Player[];
    });
  }
  return { parsed, outcome };
}
