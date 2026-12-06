/**
 * 謀殺之謎配役的配對（assign.ts）：
 * - 總名次最小：隨機的小問題（角色、玩家 1～5，希望、不想要、必選、鎖定都隨機）和暴力法（所有配法）比對：
 *   沒人演的必選最少 → 不想要最少 → 總名次最小，三層都相同；配對數＝min(玩家, 角色)；鎖定照鎖定；
 *   照規則配不出來（ok＝false）時一定有說明、配得出來時沒有。
 * - 公平隨機：必選與不想要的層級和最佳相同；每位玩家輪到時拿到的，是當時「挑了還配得完」的選項裡最前面的那一類
 *   （希望的名次 → 沒排 → 觀眾 → 不想要），用暴力法檢查；挑選的順序平均。
 * - 名次的成本、觀眾、沒人演、鎖定與「不想要」的邊界、說明的內容、種子、還有沒有別的同分配法、摘要。
 */
import { describe, expect, it } from 'vitest';
import { seededRandom } from '@/core/names';
import { type CastResult, castResult, rankCost2 } from '@/tools/mystery-cast/assign';
import type { CastData, Method, Player, Role } from '@/tools/mystery-cast/model';

const role = (id: string, required = false): Role => ({
  id,
  name: id.toUpperCase(),
  intro: '',
  gender: '',
  difficulty: '',
  required,
  note: '',
});

const player = (
  id: string,
  prefs: string[] = [],
  ng: string[] = [],
  lock: string | null = null,
): Player => ({ id, name: id, prefs, ng, lock, message: '', replyId: '' });

const data = (
  roles: Role[],
  players: Player[],
  method: Method = 'optimal',
  seed = 'test',
): Pick<CastData, 'roles' | 'players' | 'method' | 'seed'> => ({ roles, players, method, seed });

const roleOf = (r: CastResult, pid: string) => r.rows.find((x) => x.playerId === pid)?.roleId;

/* ---------- 暴力法 ---------- */

interface Tiers {
  hard: number;
  ng: number;
  rank2: number;
}

/** 每位玩家演哪個角色（null＝觀眾）的所有合法配法：鎖定照鎖定、角色不重複、配對數＝min(玩家, 角色)；fixed 另外固定 */
function* allAssignments(
  roles: Role[],
  players: Player[],
  fixed: Map<string, string | null> = new Map(),
): Generator<(string | null)[]> {
  const size = Math.min(players.length, roles.length);
  const cur: (string | null)[] = [];
  const used = new Set<string>();
  function* go(i: number): Generator<(string | null)[]> {
    if (i === players.length) {
      if (cur.filter((x) => x !== null).length === size) yield cur.slice();
      return;
    }
    const p = players[i];
    const options: (string | null)[] = p.lock
      ? [p.lock]
      : fixed.has(p.id)
        ? [fixed.get(p.id) as string | null]
        : [null, ...roles.map((r) => r.id)];
    for (const o of options) {
      if (o !== null && used.has(o)) continue;
      if (o !== null) used.add(o);
      cur.push(o);
      yield* go(i + 1);
      cur.pop();
      if (o !== null) used.delete(o);
    }
  }
  yield* go(0);
}

function tiersOf(roles: Role[], players: Player[], a: readonly (string | null)[]): Tiers {
  const t: Tiers = { hard: 0, ng: 0, rank2: 0 };
  const used = new Set(a.filter((x): x is string => x !== null));
  for (const r of roles) if (r.required && !used.has(r.id)) t.hard++;
  players.forEach((p, i) => {
    const x = a[i];
    if (p.lock || x === null) return;
    if (p.ng.includes(x)) t.ng++;
    t.rank2 += rankCost2(p, x, roles.length);
  });
  return t;
}

const cmp = (a: Tiers, b: Tiers) => a.hard - b.hard || a.ng - b.ng || a.rank2 - b.rank2;

function bestTiers(
  roles: Role[],
  players: Player[],
  fixed?: Map<string, string | null>,
): Tiers | null {
  let best: Tiers | null = null;
  for (const a of allAssignments(roles, players, fixed)) {
    const t = tiersOf(roles, players, a);
    if (!best || cmp(t, best) < 0) best = t;
  }
  return best;
}

/** 隨機的小問題 */
function randomProblem(random: () => number) {
  const R = 1 + Math.floor(random() * 5);
  const P = 1 + Math.floor(random() * 5);
  const roles = Array.from({ length: R }, (_, i) => role(`r${i}`, random() < 0.3));
  const locked = new Set<string>();
  const players = Array.from({ length: P }, (_, i) => {
    const ids = roles.map((r) => r.id).sort(() => random() - 0.5);
    const k = Math.floor(random() * (R + 1));
    const prefs = ids.slice(0, k);
    const ng = ids.slice(k).filter(() => random() < 0.3);
    let lock: string | null = null;
    if (random() < 0.15) {
      const free = roles.map((r) => r.id).filter((id) => !locked.has(id));
      if (free.length) {
        lock = free[Math.floor(random() * free.length)];
        locked.add(lock);
      }
    }
    return player(`p${i}`, prefs, ng, lock);
  });
  return { roles, players };
}

const assignmentOf = (r: CastResult) => r.rows.map((x) => x.roleId);

/**
 * 說明都是真的 Hall 反例（鎖定的玩家與角色不算）：玩家那邊＝列出的角色正好是這幾個人沒標不想要的、而且比人少；
 * 角色那邊＝列出的人正好是沒標不想要這幾個角色的、而且比角色少；同一邊的群組互不相交；必選比玩家多時數量對。
 */
function checkIssues(r: CastResult, roles: Role[], players: Player[]) {
  const lockedRoles = new Set(players.flatMap((p) => (p.lock ? [p.lock] : [])));
  const freeP = players.filter((p) => !p.lock);
  const freeR = roles.filter((x) => !lockedRoles.has(x.id));
  const accepts = (p: Player, id: string) => !p.ng.includes(id);
  const seen = { players: new Set<string>(), roles: new Set<string>() };
  for (const i of r.issues) {
    if (i.kind === 'players-stuck') {
      const S = freeP.filter((p) => i.players.includes(p.id));
      expect(S).toHaveLength(i.players.length);
      const N = freeR.filter((x) => S.some((p) => accepts(p, x.id))).map((x) => x.id);
      expect([...i.roles].sort()).toEqual(N.sort());
      expect(i.roles.length).toBeLessThan(i.players.length);
      expect(freeP.length).toBeLessThanOrEqual(freeR.length);
      for (const id of i.players) {
        expect(seen.players.has(id)).toBe(false);
        seen.players.add(id);
      }
    } else if (i.kind === 'roles-stuck') {
      const T = freeR.filter((x) => i.roles.includes(x.id));
      expect(T).toHaveLength(i.roles.length);
      if (!i.everyRole) expect(T.every((x) => x.required)).toBe(true);
      expect(i.everyRole).toBe(freeP.length >= freeR.length);
      const N = freeP.filter((p) => T.some((x) => accepts(p, x.id))).map((p) => p.id);
      expect([...i.players].sort()).toEqual(N.sort());
      expect(i.players.length).toBeLessThan(i.roles.length);
      for (const id of i.roles) {
        expect(seen.roles.has(id)).toBe(false);
        seen.roles.add(id);
      }
    } else if (i.kind === 'too-many-required') {
      expect(i.players).toBe(freeP.length);
      expect(i.roles.length).toBeGreaterThan(freeP.length);
      expect([...i.roles].sort()).toEqual(
        freeR
          .filter((x) => x.required)
          .map((x) => x.id)
          .sort(),
      );
    }
  }
}

describe('名次的成本', () => {
  it('第 i 希望＝2i，沒排的＝剩下名次的平均×2，不想要＝角色數×2', () => {
    const p = { prefs: ['a', 'b'], ng: ['c'] };
    expect(rankCost2(p, 'a', 5)).toBe(2);
    expect(rankCost2(p, 'b', 5)).toBe(4);
    /* d、e 沒排：在第 3、4 名之間，平均 3.5 */
    expect(rankCost2(p, 'd', 5)).toBe(7);
    expect(rankCost2(p, 'c', 5)).toBe(10);
    /* 什麼都沒排：每個角色都是 (1＋5)÷2＝3 */
    expect(rankCost2({ prefs: [], ng: [] }, 'x', 5)).toBe(6);
  });
});

describe('總名次最小：和暴力法比對', () => {
  it('隨機的小問題 400 個：三層都和暴力法相同，配對數與鎖定正確，有沒有說明和 ok 一致', () => {
    const random = seededRandom('assign-brute');
    let infeasible = 0;
    for (let k = 0; k < 400; k++) {
      const { roles, players } = randomProblem(random);
      const r = castResult(data(roles, players, 'optimal', `s${k}`));
      const got = tiersOf(roles, players, assignmentOf(r));
      const best = bestTiers(roles, players) as Tiers;
      expect(got, `第 ${k} 個`).toEqual(best);
      expect(r.rows.filter((x) => x.roleId !== null)).toHaveLength(
        Math.min(players.length, roles.length),
      );
      for (const p of players) if (p.lock) expect(roleOf(r, p.id)).toBe(p.lock);
      expect(r.ok).toBe(best.hard === 0 && best.ng === 0);
      const stuck = r.issues.filter((i) => i.kind !== 'lock-ng');
      expect(stuck.length > 0, `第 ${k} 個的說明`).toBe(!r.ok);
      checkIssues(r, roles, players);
      if (!r.ok) infeasible++;
    }
    /* 配不出來的例子也要測到 */
    expect(infeasible).toBeGreaterThan(20);
  });
});

describe('公平隨機：隨機順序輪流挑', () => {
  /** 選項的類別：希望的名次 → 沒排 → 觀眾 → 不想要 */
  const klass = (p: Player, x: string | null): [number, number] =>
    x === null
      ? [2, 0]
      : p.prefs.includes(x)
        ? [0, p.prefs.indexOf(x)]
        : p.ng.includes(x)
          ? [3, 0]
          : [1, 0];
  const before = (a: [number, number], b: [number, number]) =>
    a[0] < b[0] || (a[0] === b[0] && a[0] === 0 && a[1] < b[1]);

  it('隨機的小問題 250 個：層級和最佳相同；輪到的人拿到當時挑得到的最前面那一類', () => {
    const random = seededRandom('assign-rsd');
    for (let k = 0; k < 250; k++) {
      const { roles, players } = randomProblem(random);
      const r = castResult(data(roles, players, 'random', `s${k}`));
      const got = tiersOf(roles, players, assignmentOf(r));
      const best = bestTiers(roles, players) as Tiers;
      expect([got.hard, got.ng], `第 ${k} 個`).toEqual([best.hard, best.ng]);
      const free = players.filter((p) => !p.lock).map((p) => p.id);
      expect([...r.order].sort()).toEqual(free.sort());
      /* 每位玩家輪到時：比拿到的更前面的選項，挑了之後都配不完（必選、不想要的層級變差） */
      const fixed = new Map<string, string | null>();
      for (const pid of r.order) {
        const p = players.find((x) => x.id === pid) as Player;
        const mine = roleOf(r, pid) ?? null;
        const taken = new Set(
          [...fixed.values(), ...players.map((x) => x.lock)].filter((x): x is string => !!x),
        );
        const options: (string | null)[] = [
          null,
          ...roles.map((x) => x.id).filter((id) => !taken.has(id)),
        ];
        for (const o of options) {
          if (!before(klass(p, o), klass(p, mine))) continue;
          const trial = new Map(fixed).set(pid, o);
          const t = bestTiers(roles, players, trial);
          const ok = t !== null && t.hard === best.hard && t.ng === best.ng;
          expect(ok, `第 ${k} 個：${pid} 拿到 ${mine}，但 ${o} 也挑得到`).toBe(false);
        }
        fixed.set(pid, mine);
      }
    }
  });

  it('沒有限制時第一個挑的人拿到第 1 希望；順序依種子固定、每個人排第一的機會差不多', () => {
    const roles = [role('a'), role('b'), role('c')];
    const players = [player('x', ['a', 'b']), player('y', ['a', 'c']), player('z', ['a'])];
    const firsts = new Map<string, number>();
    for (let k = 0; k < 300; k++) {
      const r = castResult(data(roles, players, 'random', `f${k}`));
      expect(roleOf(r, r.order[0])).toBe('a');
      firsts.set(r.order[0], (firsts.get(r.order[0]) ?? 0) + 1);
      expect(castResult(data(roles, players, 'random', `f${k}`))).toEqual(r);
      expect(r.rows.find((x) => x.playerId === r.order[0])?.order).toBe(1);
    }
    for (const id of ['x', 'y', 'z']) {
      expect(firsts.get(id)).toBeGreaterThan(70);
      expect(firsts.get(id)).toBeLessThan(130);
    }
  });
});

describe('觀眾、沒人演、鎖定與不想要', () => {
  it('玩家比角色多：多的人當觀眾（不想要的角色寧可當觀眾）', () => {
    const roles = [role('a'), role('b')];
    const players = [player('x', ['a']), player('y', ['a', 'b']), player('z', [], ['a', 'b'])];
    const r = castResult(data(roles, players));
    expect(roleOf(r, 'z')).toBe(null);
    expect(r.rows.find((x) => x.playerId === 'z')?.status).toBe('audience');
    expect(r.summary).toMatchObject({ playing: 2, audience: 1, unplayed: 0 });
    expect(r.ok).toBe(true);
  });

  it('角色比玩家多：必選的一定有人演，其他的列成沒人演', () => {
    const roles = [role('a'), role('b'), role('c', true), role('d')];
    const players = [player('x', ['a', 'b']), player('y', ['a', 'b'])];
    const r = castResult(data(roles, players));
    expect(r.rows.map((x) => x.roleId)).toContain('c');
    expect(r.unplayed).toHaveLength(2);
    expect(r.unplayed).not.toContain('c');
    expect(r.ok).toBe(true);
  });

  it('必選比玩家多：說明、沒人演的必選最少', () => {
    const roles = [role('a', true), role('b', true), role('c', true)];
    const players = [player('x', ['c'])];
    const r = castResult(data(roles, players));
    expect(roleOf(r, 'x')).toBe('c');
    expect(r.ok).toBe(false);
    expect(r.issues).toContainEqual({
      kind: 'too-many-required',
      roles: ['a', 'b', 'c'],
      players: 1,
    });
  });

  it('「不想要」只在配不出來時才用，而且用得最少；說明是哪個角色卡住', () => {
    const roles = [role('a'), role('b'), role('c')];
    const players = [
      player('x', ['a'], ['c']),
      player('y', ['b'], ['c']),
      player('z', ['a', 'b'], ['c']),
    ];
    const r = castResult(data(roles, players));
    expect(r.summary.ng).toBe(1);
    expect(r.ok).toBe(false);
    expect(r.issues).toEqual([{ kind: 'roles-stuck', roles: ['c'], players: [], everyRole: true }]);
  });

  it('好幾個獨立卡住的群組各自說明；人和角色一樣多時先說「人多角色少」的那一邊', () => {
    /* a、b 只能演 x，c、d 只能演 y，e 都可以：說 a、b 搶 x、c、d 搶 y（不是「其他角色只有 e 能演」） */
    const roles = ['x', 'y', 'z', 'w', 'v'].map((id) => role(id));
    const only = (id: string) => roles.map((r) => r.id).filter((x) => x !== id);
    const players = [
      player('a', [], only('x')),
      player('b', [], only('x')),
      player('c', [], only('y')),
      player('d', [], only('y')),
      player('e'),
    ];
    const r = castResult(data(roles, players));
    expect(r.ok).toBe(false);
    expect(r.issues).toEqual([
      { kind: 'players-stuck', players: ['a', 'b'], roles: ['x'] },
      { kind: 'players-stuck', players: ['c', 'd'], roles: ['y'] },
    ]);
    checkIssues(r, roles, players);
    expect(r.summary.ng).toBe(2);
  });

  it('人比角色少、幾個人只剩一個角色能演：說明是哪幾個人', () => {
    const roles = [role('a'), role('b'), role('c')];
    const players = [player('x', [], ['b', 'c']), player('y', [], ['b', 'c'])];
    const r = castResult(data(roles, players));
    expect(r.ok).toBe(false);
    expect(r.issues).toEqual([{ kind: 'players-stuck', players: ['x', 'y'], roles: ['a'] }]);
    expect(r.summary.ng).toBe(1);
  });

  it('鎖定：一定演那個角色（標了不想要也照鎖定，另外提醒），其他人照常配', () => {
    const roles = [role('a'), role('b'), role('c')];
    const players = [
      player('x', ['a', 'b'], ['c'], 'c'),
      player('y', ['a']),
      player('z', ['a', 'b']),
    ];
    const r = castResult(data(roles, players));
    expect(roleOf(r, 'x')).toBe('c');
    const lx = r.rows.find((x) => x.playerId === 'x');
    expect(lx).toMatchObject({ locked: true, status: 'ng', order: null });
    expect(roleOf(r, 'y')).toBe('a');
    expect(roleOf(r, 'z')).toBe('b');
    expect(r.ok).toBe(true);
    expect(r.issues).toEqual([{ kind: 'lock-ng', playerId: 'x', roleId: 'c' }]);
  });

  it('同一個角色鎖給兩位時只算第一位；鎖到不存在的角色不算', () => {
    const roles = [role('a'), role('b')];
    const players = [
      player('x', [], [], 'a'),
      player('y', ['a'], [], 'a'),
      player('z', [], [], 'q'),
    ];
    const r = castResult(data(roles, players));
    expect(roleOf(r, 'x')).toBe('a');
    expect(r.rows.find((x) => x.playerId === 'y')?.locked).toBe(false);
    expect(r.rows.find((x) => x.playerId === 'z')?.locked).toBe(false);
  });

  it('沒有玩家：每個角色都沒人演；沒有角色：每個人都是觀眾', () => {
    const a = castResult(data([role('a'), role('b')], []));
    expect(a.rows).toEqual([]);
    expect(a.unplayed).toEqual(['a', 'b']);
    const b = castResult(data([], [player('x'), player('y')]));
    expect(b.rows.every((x) => x.status === 'audience')).toBe(true);
    expect(b.ok).toBe(true);
  });
});

describe('種子與同分', () => {
  const roles = [role('a'), role('b'), role('c')];
  const players = [player('x'), player('y'), player('z')];

  it('同樣的種子結果一樣；換種子會換一種（同分的配法）', () => {
    const seen = new Set<string>();
    for (let k = 0; k < 20; k++) {
      const r = castResult(data(roles, players, 'optimal', `t${k}`));
      expect(castResult(data(roles, players, 'optimal', `t${k}`))).toEqual(r);
      seen.add(assignmentOf(r).join());
      expect(r.alternative).toBe(true);
    }
    expect(seen.size).toBeGreaterThan(2);
  });

  it('只有一種最好的配法時說是唯一的', () => {
    const r = castResult(
      data(roles, [
        player('x', ['a', 'b', 'c']),
        player('y', ['b', 'a', 'c']),
        player('z', ['c', 'a', 'b']),
      ]),
    );
    expect(assignmentOf(r)).toEqual(['a', 'b', 'c']);
    expect(r.alternative).toBe(false);
  });

  it('加一位不相關的玩家，原本同分的選法不會整個換掉（同分的亂數依玩家與角色固定）', () => {
    const base = [player('x', ['a', 'b']), player('y', ['a', 'b'])];
    const r1 = castResult(data([role('a'), role('b'), role('c')], base, 'optimal', 'keep'));
    const r2 = castResult(
      data(
        [role('a'), role('b'), role('c'), role('d')],
        [...base, player('w', ['d'])],
        'optimal',
        'keep',
      ),
    );
    expect(roleOf(r2, 'x')).toBe(roleOf(r1, 'x'));
    expect(roleOf(r2, 'y')).toBe(roleOf(r1, 'y'));
  });
});

describe('摘要', () => {
  it('第 1 希望的人數、平均名次（沒排的不算）、各名次、沒排、不想要、觀眾、沒人演', () => {
    const roles = [role('a'), role('b'), role('c'), role('d')];
    const players = [player('w', ['a']), player('x', ['a', 'b']), player('y', [], [], 'c')];
    const r = castResult(data(roles, players));
    expect(r.summary).toEqual({
      playing: 3,
      audience: 0,
      unplayed: 1,
      byRank: [1, 1],
      unranked: 1,
      ng: 0,
      average: 1.5,
      first: 1,
    });
  });
});
