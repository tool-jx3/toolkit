/**
 * 配對（規格 3.2～3.4）：從角色、玩家的希望與鎖定算出誰演哪個角色。純計算、不依賴 DOM。
 *
 * 規則的先後（前面的一定先滿足）：
 * 1. 鎖定的組合照鎖定；
 * 2. 配對的數量＝min(玩家, 角色)：角色夠時每位玩家都有角色，玩家夠時每個角色都有人演（多的玩家當觀眾）；
 * 3. 角色比玩家多時，「必選」的角色一定要有人演；
 * 4. 「不想要」不配；
 * 5. 總名次最小（匈牙利法）或公平隨機（隨機順序輪流挑）。
 * 3、4 做不到時（沒有解）照樣給出最接近的結果：沒人演的必選角色最少、其次「不想要」最少，並說明卡在哪裡。
 *
 * 名次的成本（半名次為單位，避免小數）：第 i 希望＝2i；沒排的角色＝排在希望之後、不想要之前那幾個名次的平均
 * （(希望數＋1)＋(角色數－不想要數)）；同分時加上依種子的小亂數決定，不影響總名次。
 */
import { seededRandom } from '@/core/names';
import { solveAssignment } from './hungarian';
import type { CastData, Method, Player, Role } from './model';

export type CastStatus = 'ranked' | 'unranked' | 'ng' | 'audience';

export interface CastRow {
  playerId: string;
  /** null＝觀眾 */
  roleId: string | null;
  /** 第幾希望（沒排、不想要、觀眾時 null） */
  rank: number | null;
  status: CastStatus;
  locked: boolean;
  /** 公平隨機的挑選順序（1 起算；鎖定的、總名次最小時 null） */
  order: number | null;
}

export type CastIssue =
  /** 這幾位玩家沒標不想要的角色只有這幾個（人比角色多） */
  | { kind: 'players-stuck'; players: string[]; roles: string[] }
  /** 這幾個一定要有人演的角色，沒標不想要的玩家只有這幾位；everyRole＝玩家夠多、每個角色都要有人演 */
  | { kind: 'roles-stuck'; roles: string[]; players: string[]; everyRole: boolean }
  /** 必選的角色比（沒鎖定的）玩家多 */
  | { kind: 'too-many-required'; roles: string[]; players: number }
  /** 鎖定在自己標了不想要的角色（只是提醒） */
  | { kind: 'lock-ng'; playerId: string; roleId: string };

export interface CastSummary {
  /** 有角色的玩家 */
  playing: number;
  audience: number;
  /** 沒人演的角色 */
  unplayed: number;
  /** byRank[i]＝拿到第 i+1 希望的人數 */
  byRank: number[];
  unranked: number;
  ng: number;
  /** 拿到希望的人的平均名次（沒有時 null） */
  average: number | null;
  /** 拿到第 1 希望的人數 */
  first: number;
}

export interface CastResult {
  method: Method;
  /** 照玩家清單的順序 */
  rows: CastRow[];
  /** 沒人演的角色 id（照角色清單的順序） */
  unplayed: string[];
  /** 照規則配好了：沒有「不想要」、必選都有人演（鎖定的組合不算） */
  ok: boolean;
  issues: CastIssue[];
  summary: CastSummary;
  /** 總名次最小：還有其他總名次一樣的配法（換種子可能換一種） */
  alternative: boolean;
  /** 公平隨機：挑選的順序（玩家 id；鎖定的不在裡面） */
  order: string[];
}

/* ---------- 名次的成本 ---------- */

/** 玩家演這個角色的成本（半名次）：第 i 希望＝2i，沒排的＝剩下名次的平均×2，不想要＝角色數×2 */
export function rankCost2(p: Pick<Player, 'prefs' | 'ng'>, roleId: string, roleCount: number) {
  const i = p.prefs.indexOf(roleId);
  if (i >= 0) return 2 * (i + 1);
  if (p.ng.includes(roleId)) return 2 * roleCount;
  return p.prefs.length + 1 + (roleCount - p.ng.length);
}

/* ---------- 問題的整理 ---------- */

interface Tier {
  /** 必選的角色沒人演 */
  hard: number;
  /** 不想要 */
  ng: number;
  /** 名次（半名次） */
  rank2: number;
}

/** 鎖定之後剩下的問題（方陣：列＝玩家＋「沒人」，行＝角色＋「觀眾」） */
interface Prepared {
  players: Player[];
  roles: Role[];
  roleCount: number;
  size: number;
  tier(row: number, col: number): Tier;
  rowKey(row: number): string;
  colKey(col: number): string;
}

const NOBODY = '\u0000nobody';
const AUDIENCE = '\u0000audience';

function prepare(players: Player[], roles: Role[], roleCount: number): Prepared {
  const P = players.length;
  const R = roles.length;
  const size = Math.max(P, R);
  const isNg = players.map((p) => new Set(p.ng));
  return {
    players,
    roles,
    roleCount,
    size,
    tier(row, col) {
      const player = row < P ? players[row] : null;
      const role = col < R ? roles[col] : null;
      if (!player) return { hard: role?.required ? 1 : 0, ng: 0, rank2: 0 };
      if (!role) return { hard: 0, ng: 0, rank2: 0 };
      return {
        hard: 0,
        ng: isNg[row].has(role.id) ? 1 : 0,
        rank2: rankCost2(player, role.id, roleCount),
      };
    },
    rowKey: (row) => (row < P ? players[row].id : NOBODY),
    colKey: (col) => (col < R ? roles[col].id : AUDIENCE),
  };
}

/** 同分時的小亂數 0～TIE_MAX（依種子、玩家與角色固定；加減別的玩家、角色不會換掉） */
const TIE_MAX = 63;
function tieNoise(seed: string, rowKey: string, colKey: string): number {
  return Math.floor(seededRandom(`${seed}\u0001${rowKey}\u0001${colKey}`)() * (TIE_MAX + 1));
}

interface Weights {
  hard: number;
  ng: number;
  rank: number;
}

/** 三層的權重：名次的總和（含亂數）永遠小於一個「不想要」，「不想要」的總和永遠小於一個沒人演的必選 */
function weights(pr: Prepared): Weights {
  const n = Math.max(1, pr.size);
  const rank = n * TIE_MAX + 1;
  const maxRank = n * (2 * Math.max(1, pr.roleCount) * rank + TIE_MAX);
  const ng = maxRank + 1;
  const hard = n * ng + maxRank + 1;
  return { hard, ng, rank };
}

function costMatrix(pr: Prepared, seed: string, w: Weights): number[][] {
  const out: number[][] = [];
  for (let i = 0; i < pr.size; i++) {
    const line: number[] = [];
    for (let j = 0; j < pr.size; j++) {
      const t = pr.tier(i, j);
      line.push(
        t.hard * w.hard +
          t.ng * w.ng +
          t.rank2 * w.rank +
          tieNoise(seed, pr.rowKey(i), pr.colKey(j)),
      );
    }
    out.push(line);
  }
  return out;
}

function totals(pr: Prepared, rowToCol: readonly number[]): Tier {
  const t: Tier = { hard: 0, ng: 0, rank2: 0 };
  rowToCol.forEach((col, row) => {
    const c = pr.tier(row, col);
    t.hard += c.hard;
    t.ng += c.ng;
    t.rank2 += c.rank2;
  });
  return t;
}

const sameTier = (a: Tier, b: Tier) => a.hard === b.hard && a.ng === b.ng && a.rank2 === b.rank2;

/* ---------- 總名次最小 ---------- */

function solveOptimal(pr: Prepared, seed: string): { rowToCol: number[]; alternative: boolean } {
  if (pr.size === 0) return { rowToCol: [], alternative: false };
  const w = weights(pr);
  const cost = costMatrix(pr, seed, w);
  const { rowToCol } = solveAssignment(cost);
  const best = totals(pr, rowToCol);
  /* 還有沒有別的同分配法：每次禁止一位玩家現在的去處（觀眾的話禁止所有觀眾位置）再解一次 */
  const banned = w.hard * (pr.size + 1);
  const P = pr.players.length;
  const R = pr.roles.length;
  let alternative = false;
  for (let row = 0; row < P && !alternative; row++) {
    const col = rowToCol[row];
    const trial = cost.map((line) => line.slice());
    if (col < R) trial[row][col] = banned;
    else for (let j = R; j < pr.size; j++) trial[row][j] = banned;
    const other = solveAssignment(trial).rowToCol;
    if (other[row] !== col && (col < R || other[row] < R) && sameTier(totals(pr, other), best))
      alternative = true;
  }
  return { rowToCol, alternative };
}

/* ---------- 公平隨機：隨機順序輪流挑 ---------- */

function shuffle<T>(list: readonly T[], random: () => number): T[] {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * 隨機排出挑選的順序，輪到的玩家依序挑：希望（第 1 希望起）→ 沒排的角色（隨機）→ 當觀眾 → 不想要的角色（隨機）；
 * 只能挑「挑了之後剩下的人還配得完」的（必選有人演、不想要最少，和總名次最小同一個標準）。
 */
function solveRandom(pr: Prepared, seed: string): { rowToCol: number[]; order: number[] } {
  const P = pr.players.length;
  const R = pr.roles.length;
  const n = pr.size;
  if (n === 0) return { rowToCol: [], order: [] };
  const big = n + 1;
  const pen = (i: number, j: number) => {
    const t = pr.tier(i, j);
    return t.hard * big + t.ng;
  };
  const minPenalty = (rows: readonly number[], cols: readonly number[]) =>
    rows.length ? solveAssignment(rows.map((i) => cols.map((j) => pen(i, j)))).total : 0;

  let rows = Array.from({ length: n }, (_, i) => i);
  let cols = Array.from({ length: n }, (_, j) => j);
  let left = minPenalty(rows, cols);
  const rowToCol = new Array<number>(n).fill(-1);
  const order = shuffle(
    Array.from({ length: P }, (_, i) => i),
    seededRandom(`${seed}\u0001order`),
  );
  const pickRandom = seededRandom(`${seed}\u0001pick`);

  for (const row of order) {
    const p = pr.players[row];
    const freeRoles = cols.filter((j) => j < R);
    const ranked = p.prefs
      .map((id) => freeRoles.find((j) => pr.roles[j].id === id))
      .filter((j): j is number => j !== undefined);
    const ng = new Set(p.ng);
    const unranked = shuffle(
      freeRoles.filter((j) => !ranked.includes(j) && !ng.has(pr.roles[j].id)),
      pickRandom,
    );
    const audience = cols.find((j) => j >= R);
    const disliked = shuffle(
      freeRoles.filter((j) => ng.has(pr.roles[j].id)),
      pickRandom,
    );
    const candidates = [
      ...ranked,
      ...unranked,
      ...(audience === undefined ? [] : [audience]),
      ...disliked,
    ];
    const restRows = rows.filter((i) => i !== row);
    for (const col of candidates) {
      const restCols = cols.filter((j) => j !== col);
      const cost = pen(row, col);
      if (cost > left) continue;
      if (cost + minPenalty(restRows, restCols) === left) {
        rowToCol[row] = col;
        left -= cost;
        rows = restRows;
        cols = restCols;
        break;
      }
    }
  }
  /* 剩下的「沒人」配剩下的角色（沒人演） */
  rows.forEach((row, k) => {
    rowToCol[row] = cols[k];
  });
  return { rowToCol, order };
}

/* ---------- 卡在哪裡（Hall 定理的反例） ---------- */

/** 二部圖的最大配對（增廣路），回傳左右兩邊的配對 */
function maxMatching(adj: readonly (readonly number[])[], rightCount: number) {
  const matchL = new Array<number>(adj.length).fill(-1);
  const matchR = new Array<number>(rightCount).fill(-1);
  const tryAugment = (u: number, seen: Uint8Array): boolean => {
    for (const v of adj[u]) {
      if (seen[v]) continue;
      seen[v] = 1;
      if (matchR[v] < 0 || tryAugment(matchR[v], seen)) {
        matchL[u] = v;
        matchR[v] = u;
        return true;
      }
    }
    return false;
  };
  for (let u = 0; u < adj.length; u++) tryAugment(u, new Uint8Array(rightCount));
  return { matchL, matchR };
}

/**
 * 左邊沒辦法全部配到時的反例，分成互不相干的群組：從每個沒配到的左邊點沿交錯路徑走得到的左邊點 S 與右邊點 N(S)，
 * 有共用的左邊點就併成一群。最大配對裡 N(S) 都配到了、配到的另一頭都在 S 裡，所以每一群都是 |N(S)| < |S| 的反例
 * （|N(S)|＝|S|－這一群沒配到的點數）；群組之間沒有共用的點（共用右邊點就會共用它配到的左邊點）。全部配得到時空陣列。
 */
function hallGroups(
  adj: readonly (readonly number[])[],
  rightCount: number,
): { left: number[]; right: number[] }[] {
  const { matchL, matchR } = maxMatching(adj, rightCount);
  const groups: { left: Set<number>; right: Set<number> }[] = [];
  matchL.forEach((m, root) => {
    if (m >= 0) return;
    const left = new Set<number>([root]);
    const right = new Set<number>();
    const queue = [root];
    while (queue.length) {
      const u = queue.shift() as number;
      for (const v of adj[u]) {
        if (right.has(v)) continue;
        right.add(v);
        const w = matchR[v];
        if (w >= 0 && !left.has(w)) {
          left.add(w);
          queue.push(w);
        }
      }
    }
    /* 和之前的群組有共用的點：併成一群（之前的群組彼此不相交，所以只要看這次走到的點） */
    for (let k = groups.length - 1; k >= 0; k--) {
      const g = groups[k];
      if (![...g.left].some((x) => left.has(x))) continue;
      for (const x of g.left) left.add(x);
      for (const x of g.right) right.add(x);
      groups.splice(k, 1);
    }
    groups.push({ left, right });
  });
  return groups
    .map((g) => ({
      left: [...g.left].sort((x, y) => x - y),
      right: [...g.right].sort((x, y) => x - y),
    }))
    .sort((x, y) => x.left[0] - y.left[0]);
}

function analyze(pr: Prepared): CastIssue[] {
  const { players, roles } = pr;
  const P = players.length;
  const R = roles.length;
  const ok = (p: Player, r: Role) => !p.ng.includes(r.id);
  let playerSide: CastIssue[] = [];
  if (P > 0 && P <= R) {
    const adj = players.map((p) => roles.flatMap((r, j) => (ok(p, r) ? [j] : [])));
    playerSide = hallGroups(adj, R).map((g) => ({
      kind: 'players-stuck',
      players: g.left.map((i) => players[i].id),
      roles: g.right.map((j) => roles[j].id),
    }));
  }
  let roleSide: CastIssue[] = [];
  const mustFill = P >= R ? roles : roles.filter((r) => r.required);
  if (mustFill.length) {
    if (P < R && mustFill.length > P) {
      roleSide = [{ kind: 'too-many-required', roles: mustFill.map((r) => r.id), players: P }];
    } else {
      const adj = mustFill.map((r) => players.flatMap((p, i) => (ok(p, r) ? [i] : [])));
      roleSide = hallGroups(adj, P).map((g) => ({
        kind: 'roles-stuck',
        roles: g.left.map((i) => mustFill[i].id),
        players: g.right.map((j) => players[j].id),
        everyRole: P >= R,
      }));
    }
  }
  /*
   * 人和角色一樣多時兩邊說的是同一件事，只留一邊：有「沒有人願意演」的角色時說角色那邊（最直接），
   * 否則說玩家那邊（「這幾個人只能搶這幾個角色」；角色那邊常常只是它的結果，例如剩下的角色都只有某一個人能演）。
   */
  if (P === R && playerSide.length && roleSide.length) {
    const nobody = roleSide.some((i) => i.kind === 'roles-stuck' && !i.players.length);
    const nothing = playerSide.some((i) => i.kind === 'players-stuck' && !i.roles.length);
    return nobody && !nothing ? roleSide : playerSide;
  }
  return [...playerSide, ...roleSide];
}

/* ---------- 結果 ---------- */

function summarize(rows: readonly CastRow[], unplayed: number): CastSummary {
  const byRank: number[] = [];
  let unranked = 0;
  let ng = 0;
  let audience = 0;
  let rankSum = 0;
  let ranked = 0;
  for (const r of rows) {
    if (r.status === 'audience') audience++;
    else if (r.status === 'unranked') unranked++;
    else if (r.status === 'ng') ng++;
    else if (r.rank !== null) {
      byRank[r.rank - 1] = (byRank[r.rank - 1] ?? 0) + 1;
      rankSum += r.rank;
      ranked++;
    }
  }
  for (let i = 0; i < byRank.length; i++) byRank[i] ??= 0;
  return {
    playing: rows.length - audience,
    audience,
    unplayed,
    byRank,
    unranked,
    ng,
    average: ranked ? rankSum / ranked : null,
    first: byRank[0] ?? 0,
  };
}

function rowFor(p: Player, roleId: string | null, locked: boolean): CastRow {
  if (roleId === null)
    return { playerId: p.id, roleId: null, rank: null, status: 'audience', locked, order: null };
  const i = p.prefs.indexOf(roleId);
  return {
    playerId: p.id,
    roleId,
    rank: i >= 0 ? i + 1 : null,
    status: i >= 0 ? 'ranked' : p.ng.includes(roleId) ? 'ng' : 'unranked',
    locked,
    order: null,
  };
}

export function castResult(d: Pick<CastData, 'roles' | 'players' | 'method' | 'seed'>): CastResult {
  const roleIds = new Set(d.roles.map((r) => r.id));
  const locked = new Map<string, string>();
  const lockedRoles = new Set<string>();
  for (const p of d.players) {
    if (p.lock && roleIds.has(p.lock) && !lockedRoles.has(p.lock)) {
      locked.set(p.id, p.lock);
      lockedRoles.add(p.lock);
    }
  }
  const freePlayers = d.players.filter((p) => !locked.has(p.id));
  const freeRoles = d.roles.filter((r) => !lockedRoles.has(r.id));
  const pr = prepare(freePlayers, freeRoles, d.roles.length);

  let rowToCol: number[];
  let alternative = false;
  let orderRows: number[] = [];
  if (d.method === 'random') {
    const r = solveRandom(pr, d.seed);
    rowToCol = r.rowToCol;
    orderRows = r.order;
  } else {
    const r = solveOptimal(pr, d.seed);
    rowToCol = r.rowToCol;
    alternative = r.alternative;
  }
  const t = totals(pr, rowToCol);

  const assigned = new Map<string, string | null>();
  freePlayers.forEach((p, i) => {
    const col = rowToCol[i];
    assigned.set(p.id, col < freeRoles.length ? freeRoles[col].id : null);
  });
  const orderOf = new Map(orderRows.map((row, k) => [freePlayers[row].id, k + 1]));
  const rows = d.players.map((p) => {
    const lockRole = locked.get(p.id);
    if (lockRole) return rowFor(p, lockRole, true);
    const row = rowFor(p, assigned.get(p.id) ?? null, false);
    row.order = orderOf.get(p.id) ?? null;
    return row;
  });
  const played = new Set(rows.flatMap((r) => (r.roleId ? [r.roleId] : [])));
  const unplayed = d.roles.filter((r) => !played.has(r.id)).map((r) => r.id);

  const issues: CastIssue[] = [];
  for (const p of d.players) {
    const lr = locked.get(p.id);
    if (lr && p.ng.includes(lr)) issues.push({ kind: 'lock-ng', playerId: p.id, roleId: lr });
  }
  issues.push(...analyze(pr));

  return {
    method: d.method,
    rows,
    unplayed,
    ok: t.hard === 0 && t.ng === 0,
    issues,
    summary: summarize(rows, unplayed.length),
    alternative,
    order: orderRows.map((row) => freePlayers[row].id),
  };
}
