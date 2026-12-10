/**
 * 標準規則（CoC 7 版守秘人規則書第 7 章的追逐；規格 1.3～1.6、3.3～3.6）：速度檢定與開始前的逃脫、地點軌、
 * 依 DEX 的行動順序、移動行動與欠下的行動、險境與障礙、衝突、載具、中途加入。
 *
 * 規則與數值參考 mkapornaky/coc-chase-manager（MIT）的 `chase.py`，照本站的資料結構（參與者用 id、地點用陣列位置）改寫。
 * 每個函式直接改傳進來的資料（Immer 的 draft），日誌用 `say` 寫；一次按鈕＝一次 store 的 step＝一步復原。
 * 每一步做完之後要呼叫 `pruneTies`（成員變了的 DEX 同值裁定作廢）——actions.ts 的 `act` 統一處理。
 */
import { SUCCESS_LEVELS, type SuccessLevel } from '@/core/coc';
import {
  type Caller,
  type ChaseData,
  type Member,
  makeId,
  type Obstacle,
  type SpeedResult,
  spotLabel,
} from './model';
import {
  cocRandom,
  percentile,
  type RandomSource,
  rollSum,
  rollVersus,
  runCheck,
  say,
} from './rolls';
import { S } from './strings';

/** 速度檢定的結果對 MOV 的加減 */
export const SPEED_SHIFT: Readonly<Record<SpeedResult, number>> = {
  extreme: 1,
  success: 0,
  fail: -1,
};
/** 全速前進：一個行動走 2～5 個地點 */
export const FLOOR_IT_RANGE = [2, 3, 4, 5] as const;

/** 百分骰的成功等級 → 速度檢定的結果 */
export function speedOutcome(level: SuccessLevel): SpeedResult {
  if (level === 'critical' || level === 'extreme') return 'extreme';
  if (level === 'hard' || level === 'regular') return 'success';
  return 'fail';
}

export const isCar = (m: Pick<Member, 'build'>): boolean => m.build !== null;
export const isRider = (m: Pick<Member, 'rider'>): boolean => m.rider !== null;
/** 加減速度檢定後的 MOV */
export const effMov = (m: Pick<Member, 'mov' | 'speedResult'>): number =>
  m.mov + (m.speedResult ? SPEED_SHIFT[m.speedResult] : 0);

export function findMember(d: ChaseData, id: string): Member | undefined {
  return d.members.find((m) => m.id === id);
}

export function memberById(d: ChaseData, id: string): Member {
  const m = findMember(d, id);
  if (!m) throw new Error(`沒有這個參與者：${id}`);
  return m;
}

const movers = (d: ChaseData, side: Member['side']) =>
  d.members.filter((m) => m.side === side && !isRider(m));

/* ---------- 地點軌 ---------- */

/** 補空白地點，讓第 index 個地點存在 */
export function padTo(d: ChaseData, index: number): void {
  while (d.spots.length <= index) {
    const level =
      d.mvp.hardFrom !== null && d.spots.length + 1 >= d.mvp.hardFrom ? 'hard' : 'regular';
    d.spots.push({
      id: makeId('s'),
      name: '',
      text: '',
      obstacle: null,
      check: '',
      alt: '',
      level,
    });
  }
}

/** 乘客跟著載具 */
function bringRiders(d: ChaseData, car: Member): void {
  for (const o of d.members) if (o.rider === car.id) o.at = car.at;
}

function stepOne(d: ChaseData, m: Member): void {
  m.at += 1;
  padTo(d, m.at);
  bringRiders(d, m);
}

/** 在 index 之前插入地點；index 以後的人往後挪一格 */
export function insertSpot(d: ChaseData, index: number, name: string, text: string): void {
  const at = Math.max(0, Math.min(index, d.spots.length));
  for (const m of d.members) if (m.at >= at) m.at += 1;
  d.spots.splice(at, 0, {
    id: makeId('s'),
    name: name.trim(),
    text,
    obstacle: null,
    check: '',
    alt: '',
    level: 'regular',
  });
  say(d, S.log.spotAdded(spotLabel(d.spots, at)));
}

export function updateSpot(d: ChaseData, index: number, name: string, text: string): void {
  const s = d.spots[index];
  if (!s) return;
  s.name = name.trim();
  s.text = text;
  say(d, S.log.spotEdited(index + 1, spotLabel(d.spots, index)));
}

/** 刪掉地點（連同之後的險境）；站在上面的人留在同一個位置（也就是下一個地點） */
export function deleteSpot(d: ChaseData, index: number): void {
  if (!d.spots[index]) return;
  const label = spotLabel(d.spots, index);
  d.spots.splice(index, 1);
  for (const m of d.members) if (m.at > index) m.at -= 1;
  const last = Math.max(0, d.spots.length - 1);
  for (const m of d.members) m.at = Math.min(m.at, last);
  say(d, S.log.spotRemoved(label));
}

export const obstacleAhead = (d: ChaseData, m: Member): Obstacle | null =>
  d.spots[m.at]?.obstacle ?? null;

/** 在第 gap 個地點之後放（或換掉）險境、障礙 */
export function placeObstacle(d: ChaseData, gap: number, ob: Obstacle): void {
  padTo(d, gap);
  d.spots[gap].obstacle = ob;
  say(d, S.log.obstaclePlaced(ob, spotLabel(d.spots, gap)));
}

export function clearObstacle(d: ChaseData, gap: number): void {
  const s = d.spots[gap];
  if (!s?.obstacle) return;
  const ob = s.obstacle;
  s.obstacle = null;
  /* 停在它前面全速前進的人：加速結束 */
  for (const m of d.members) if (m.at === gap) m.pedal = 0;
  say(d, S.log.obstacleRemoved(ob, spotLabel(d.spots, gap)));
}

/**
 * 隨機險境：D100（安靜的環境 1 顆獎勵骰、特別危險的 1 顆懲罰骰）；01～59 沒事（原本的險境留著）、60 以上一般、
 * 85 以上困難、96 以上極限。
 */
export function randomObstacle(
  d: ChaseData,
  gap: number,
  bonus: number,
  rng: RandomSource = cocRandom,
): Obstacle['level'] | null {
  padTo(d, gap);
  const { value } = percentile(bonus, rng);
  const level = value >= 96 ? 'extreme' : value >= 85 ? 'hard' : value >= 60 ? 'regular' : null;
  if (level)
    d.spots[gap].obstacle = {
      kind: 'hazard',
      name: S.obstacle.randomName,
      skill: '',
      level,
      notes: '',
      hp: null,
      hpMax: null,
    };
  say(d, S.log.randomObstacle(spotLabel(d.spots, gap), bonus, value, level));
  return level;
}

/* ---------- 參與者 ---------- */

export function enlist(d: ChaseData, m: Member): void {
  d.members.push(m);
  say(d, S.log.joined(m.name, m.side));
}

/** 離開追逐（不重算移動行動：最慢的 MOV 是開始時存下來的） */
export function withdraw(d: ChaseData, id: string): void {
  const m = findMember(d, id);
  if (!m) return;
  d.members = d.members.filter((x) => x.id !== id);
  for (const o of d.members)
    if (o.rider === id) {
      o.rider = null;
      say(d, S.log.getOff(o.name, m.name));
    }
  d.std.delayed = d.std.delayed.filter((x) => x !== id);
  d.std.maybe = d.std.maybe.filter((x) => x !== id);
  say(d, S.log.left(m.name));
}

export function markSpeed(d: ChaseData, id: string, r: SpeedResult): void {
  const m = memberById(d, id);
  m.speedResult = r;
  say(d, S.log.speed(m.name, r, effMov(m)));
}

/** 速度檢定：面板內擲（NPC）；填入外部的骰值時給 value */
export function speedRoll(
  d: ChaseData,
  id: string,
  rng: RandomSource = cocRandom,
  value?: number,
): SpeedResult {
  const m = memberById(d, id);
  const r = runCheck(
    d,
    { who: m.name, label: S.check.speedLabel, target: m.speed, bonus: 0, need: null, value },
    rng,
  );
  const res = speedOutcome(r.level);
  markSpeed(d, id, res);
  return res;
}

/** 開始前：兩邊都有人、每個不是乘客的人都有速度檢定的結果 */
export function canLaunch(d: ChaseData): boolean {
  const pool = d.members.filter((m) => !isRider(m));
  return (
    pool.some((m) => m.side === 'pursuer') &&
    pool.some((m) => m.side === 'fleeing') &&
    pool.every((m) => m.speedResult !== null)
  );
}

/**
 * 開始追逐（規則書 p.146 的做法）：一對一（乘客不算）而且逃的一方比較快：直接逃掉、不跑追逐。
 * 不然比追的一方最快的人還快的逃的人標成「可能逃掉」；比逃的一方最慢的人還慢的追的人被甩開。
 * 最慢的追的人在 startAt，逃的一方最慢的人在追的一方最前面那個人前方 range 個地點。
 */
export function launch(d: ChaseData, range: 1 | 2 = d.std.range, startAt = d.std.startAt): void {
  const chasers = movers(d, 'pursuer');
  const quarry = movers(d, 'fleeing');
  if (!chasers.length || !quarry.length) return;
  d.std.range = range;
  d.std.startAt = startAt;
  d.std.escaped = [];
  const top = Math.max(...chasers.map(effMov));
  const faster = quarry.filter((m) => effMov(m) > top).map((m) => m.id);
  if (faster.length && chasers.length === 1 && quarry.length === 1) {
    d.std.escaped = faster;
    say(d, S.log.escapedAtStart(names(d, faster)));
    return;
  }
  d.std.maybe = faster;
  if (faster.length) say(d, S.log.mayEscape(names(d, faster)));
  const slowQuarry = Math.min(...quarry.map(effMov));
  for (const m of chasers) {
    if (effMov(m) >= slowQuarry) continue;
    const gone = d.members.filter((x) => x.id === m.id || x.rider === m.id);
    d.members = d.members.filter((x) => !gone.includes(x));
    d.std.benched.push(...gone);
    say(d, S.log.leftBehind(m.name));
  }
  const kept = movers(d, 'pursuer');
  const slowChaser = kept.length ? Math.min(...kept.map(effMov)) : top;
  for (const m of kept) m.at = startAt + effMov(m) - slowChaser;
  const front = startAt + top - slowChaser + range;
  for (const m of quarry) m.at = front + effMov(m) - slowQuarry;
  for (const m of [...kept, ...quarry]) bringRiders(d, m);
  padTo(d, Math.max(...d.members.map((m) => m.at)) + 1);
  /* 存下來，不從目前的人算：有人離開時不重算移動行動 */
  d.std.slowest = Math.min(...[...kept, ...quarry].map(effMov));
  d.round = 1;
  refreshActions(d);
  say(d, S.log.launched(range));
}

/**
 * 中途加入（規則書 p.142）：result 是 null 時 NPC 面板內擲速度檢定。比逃的一方最慢的人還慢的追的人加入不了；
 * 成為新的最慢的人時，每個人的移動行動跟著加（已經用掉的照樣用掉）。乘客不擲速度檢定，跟著載具。
 */
export function lateJoin(
  d: ChaseData,
  m: Member,
  at: number,
  result: SpeedResult | null,
  rng: RandomSource = cocRandom,
): 'joined' | 'too-slow' {
  enlist(d, m);
  if (isRider(m)) {
    m.actions = 0;
    m.riderAction = true;
    const car = findMember(d, m.rider as string);
    placeAt(d, m.id, car ? car.at : at);
    return 'joined';
  }
  if (result === null) speedRoll(d, m.id, rng);
  else markSpeed(d, m.id, result);
  const quarry = movers(d, 'fleeing').map(effMov);
  if (m.side === 'pursuer' && quarry.length && effMov(m) < Math.min(...quarry)) {
    d.members = d.members.filter((x) => x.id !== m.id);
    d.std.tooSlow.push(m.name);
    say(d, S.log.tooSlow(m.name));
    return 'too-slow';
  }
  if (effMov(m) < d.std.slowest) {
    const gap = d.std.slowest - effMov(m);
    for (const o of d.members) if (!isRider(o)) o.actions += gap;
    d.std.slowest = effMov(m);
    say(d, S.log.newSlowest(m.name));
  }
  m.actions = actionsPerRound(d, m);
  placeAt(d, m.id, at);
  return 'joined';
}

/** KP 把人放到任何一個地點 */
export function placeAt(d: ChaseData, id: string, at: number): void {
  const m = memberById(d, id);
  m.at = Math.max(0, at);
  m.pedal = 0;
  bringRiders(d, m);
  padTo(d, m.at);
  say(d, S.log.placed(m.name, spotLabel(d.spots, m.at)));
}

export function setActionsLeft(d: ChaseData, id: string, n: number): void {
  const m = memberById(d, id);
  m.actions = Math.max(0, n);
  say(d, S.log.actionsSet(m.name, m.actions));
}

export function setOwed(d: ChaseData, id: string, n: number): void {
  const m = memberById(d, id);
  m.debt = Math.max(0, n);
  say(d, S.log.debtSet(m.name, m.debt));
}

export function setVehicleBuild(d: ChaseData, id: string, n: number): void {
  const m = memberById(d, id);
  m.build = n;
  say(d, S.log.buildSet(m.name, n));
}

/** 編輯的欄位（KP 改任何一個欄位） */
export type MemberPatch = Partial<
  Pick<
    Member,
    | 'name'
    | 'side'
    | 'pc'
    | 'dex'
    | 'mov'
    | 'movAuto'
    | 'speed'
    | 'chars'
    | 'age'
    | 'hp'
    | 'hpMax'
    | 'build'
    | 'buildMax'
    | 'luck'
    | 'skills'
    | 'tier'
    | 'notes'
    | 'rider'
    | 'at'
    | 'actions'
    | 'debt'
    | 'mvp'
    | 'status'
    | 'wounded'
  >
>;

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/**
 * KP 編輯參與者。給了 HP 或體格而沒有最大值時，當成最大值。改地點時：加速結束、乘客跟著、補地點。
 * 回傳改了哪些欄位（寫進日誌）。
 */
export function editMember(d: ChaseData, id: string, patch: MemberPatch): string[] {
  const m = memberById(d, id);
  const changed: string[] = [];
  for (const [k, v] of Object.entries(patch) as [keyof MemberPatch, unknown][]) {
    if (v === undefined || same(m[k], v)) continue;
    (m as unknown as Record<string, unknown>)[k] = v;
    changed.push(k);
  }
  if (m.hpMax === null) m.hpMax = m.hp;
  if (m.buildMax === null) m.buildMax = m.build;
  if (m.build === null) m.buildMax = null;
  if (changed.includes('at')) {
    m.pedal = 0;
    bringRiders(d, m);
    padTo(d, m.at);
  }
  if (changed.includes('rider') && m.rider) {
    const car = findMember(d, m.rider);
    if (car) m.at = car.at;
  }
  if (!isCar(m)) for (const o of d.members) if (o.rider === m.id) o.rider = null;
  if (changed.length) say(d, S.log.edited(m.name, changed, m, spotLabel(d.spots, m.at)));
  return changed;
}

/* ---------- 標示 ---------- */

export type Tag =
  | { kind: 'rider'; car: string; ready: boolean | null }
  | { kind: 'contact' }
  | { kind: 'delayed' }
  | { kind: 'maybe' }
  | { kind: 'wrecked' }
  | { kind: 'impaired' }
  | { kind: 'pedal'; dice: number };

/** 參與者的標示（乘客、同一地點、延後、可能逃掉、載具受損、全速前進中） */
export function tagsFor(d: ChaseData, id: string): Tag[] {
  const m = memberById(d, id);
  const out: Tag[] = [];
  if (m.rider) {
    out.push({
      kind: 'rider',
      car: findMember(d, m.rider)?.name ?? '',
      ready: d.round ? m.riderAction : null,
    });
  }
  if (d.round && contactSpots(d).includes(m.at)) out.push({ kind: 'contact' });
  if (d.std.delayed.includes(id)) out.push({ kind: 'delayed' });
  if (d.std.maybe.includes(id)) out.push({ kind: 'maybe' });
  if (m.build !== null) {
    if (m.build <= 0) out.push({ kind: 'wrecked' });
    else if (m.buildMax !== null && m.build <= Math.floor(m.buildMax / 2))
      out.push({ kind: 'impaired' });
  }
  if (m.pedal) out.push({ kind: 'pedal', dice: m.pedalPenalty });
  return out;
}

/** 可以攻擊、使用戰技的對象：另一邊的每個人 */
export const opponentsOf = (d: ChaseData, id: string): Member[] => {
  const side = memberById(d, id).side;
  return d.members.filter((m) => m.side !== side);
};

/** 追的人與逃的人在同一個地點的地點 */
export function contactSpots(d: ChaseData): number[] {
  const at = new Map<number, Set<string>>();
  for (const m of d.members) {
    const s = at.get(m.at) ?? new Set<string>();
    s.add(m.side);
    at.set(m.at, s);
  }
  return [...at.entries()]
    .filter(([, s]) => s.size === 2)
    .map(([i]) => i)
    .sort((a, b) => a - b);
}

/** 每輪的移動行動：1＋(MOV − 最慢的 MOV)；乘客 0（他們每輪有一個行動） */
export const actionsPerRound = (d: ChaseData, m: Member): number =>
  isRider(m) ? 0 : 1 + effMov(m) - d.std.slowest;

/* ---------- 行動順序 ---------- */

/**
 * 依 DEX 的順序（高的先），KP 排過或對抗 DEX 決定過時照 `order`。不在 order 裡的人（例如中途加入）排在
 * DEX 相同的最後一人之後；沒有相同的排在 DEX 比較高的最後一人之後；都沒有時排第一個。
 */
export function rankByDex(d: ChaseData): Member[] {
  const byDex = [...d.members].sort((a, b) => b.dex - a.dex);
  if (!d.std.order.length) return byDex;
  const out = d.std.order
    .map((id) => d.members.find((m) => m.id === id))
    .filter((m): m is Member => !!m);
  for (const m of byDex) {
    if (d.std.order.includes(m.id)) continue;
    let i = out.findLastIndex((o) => o.dex === m.dex);
    if (i < 0) i = out.findLastIndex((o) => o.dex > m.dex);
    out.splice(i + 1, 0, m);
  }
  return out;
}

const setKey = (ids: readonly string[]) => [...ids].sort().join('\u0000');

/** 還沒裁定的 DEX 同值（依行動順序）；成員變了就是新的同值 */
export function openTies(d: ChaseData): string[][] {
  const groups = new Map<number, string[]>();
  for (const m of rankByDex(d)) groups.set(m.dex, [...(groups.get(m.dex) ?? []), m.id]);
  const done = new Set(d.std.settled.map(setKey));
  return [...groups.values()].filter((g) => g.length > 1 && !done.has(setKey(g)));
}

/** 成員不再同值的裁定作廢（加入、離開、改 DEX 之後） */
export function pruneTies(d: ChaseData): void {
  const groups = new Map<number, string[]>();
  for (const m of d.members) groups.set(m.dex, [...(groups.get(m.dex) ?? []), m.id]);
  const live = new Set([...groups.values()].map(setKey));
  d.std.settled = d.std.settled.filter((t) => live.has(setKey(t)));
}

/** KP 排行動順序：同值裡相對順序變了的就算裁定了 */
export function setOrder(d: ChaseData, ids: string[]): void {
  const before = rankByDex(d).map((m) => m.id);
  for (const tie of openTies(d)) {
    const a = before.filter((x) => tie.includes(x));
    const b = ids.filter((x) => tie.includes(x));
    if (!same(a, b)) d.std.settled.push(tie);
  }
  d.std.order = [...ids];
  say(d, S.log.order(names(d, ids)));
}

/** KP 確認同值照目前的順序 */
export function confirmTie(d: ChaseData, tie: string[]): void {
  d.std.settled.push([...tie]);
  say(d, S.log.tieKept(names(d, tie)));
}

function compareRuns(a: [number, number][], b: [number, number][]): number {
  for (let i = 0; i < Math.min(a.length, b.length); i += 1) {
    if (a[i][0] !== b[i][0]) return a[i][0] - b[i][0];
    if (a[i][1] !== b[i][1]) return a[i][1] - b[i][1];
  }
  return a.length - b.length;
}

/**
 * 只有 NPC 的同值擲對抗 DEX（調查員由玩家擲、KP 排）：成功等級好的先，同等級時骰值小的先；
 * 結果完全相同的再擲（只決定這幾個人之間）。每一組分開決定，同值的人不必相鄰。
 */
export function rollTies(d: ChaseData, rng: RandomSource = cocRandom): number {
  const order = rankByDex(d).map((m) => m.id);
  const groups = openTies(d).filter((g) => !g.some((id) => memberById(d, id).pc));
  if (!groups.length) {
    say(d, S.log.noNpcTies);
    return 0;
  }
  for (const group of groups) {
    const runs = new Map<string, [number, number][]>(group.map((id) => [id, []]));
    let pending = group;
    while (pending.length) {
      for (const id of pending) {
        const m = memberById(d, id);
        const r = rollVersus(d, m.name, S.check.opposedDex, m.dex, 0, rng);
        runs.get(id)?.push([SUCCESS_LEVELS.indexOf(r.level), r.value]);
      }
      const all = group.map((id) => JSON.stringify(runs.get(id)));
      pending = group.filter(
        (id) => all.filter((x) => x === JSON.stringify(runs.get(id))).length > 1,
      );
    }
    const slots = group.map((id) => order.indexOf(id)).sort((a, b) => a - b);
    const sorted = [...group].sort((a, b) =>
      compareRuns(runs.get(a) as [number, number][], runs.get(b) as [number, number][]),
    );
    slots.forEach((slot, i) => {
      order[slot] = sorted[i];
    });
    d.std.settled.push(group);
  }
  setOrder(d, order);
  return groups.length;
}

/** 這一輪的順序：依 DEX 的順序，延後的人照延後的先後排到最後 */
export function roundOrder(d: ChaseData): Member[] {
  const delayed = d.std.delayed.map((id) => findMember(d, id)).filter((m): m is Member => !!m);
  return [...rankByDex(d).filter((m) => !d.std.delayed.includes(m.id)), ...delayed];
}

/** 輪到誰：順序裡第一個還有移動行動、還在全速前進或乘客還有行動的人 */
export function whoseTurn(d: ChaseData): Member | null {
  if (d.over || !d.round) return null;
  return roundOrder(d).find((m) => m.actions > 0 || m.pedal > 0 || m.riderAction) ?? null;
}

/** 在目前輪到的人之前（準備中、結束後都是 false） */
export function hasActed(d: ChaseData, id: string): boolean {
  if (!d.round || d.over) return false;
  const ids = roundOrder(d).map((m) => m.id);
  const now = whoseTurn(d);
  return ids.indexOf(id) < (now ? ids.indexOf(now.id) : ids.length);
}

/** 延後行動（只在這一輪；最後延後的最後行動） */
export function holdBack(d: ChaseData, id: string): void {
  d.std.delayed = [...d.std.delayed.filter((x) => x !== id), id];
  say(d, S.log.delay(memberById(d, id).name));
}

/* ---------- 移動、險境與障礙 ---------- */

/** 花移動行動；不夠的變成欠下的行動。乘客改成用掉這一輪的一個行動（不會欠）。回傳日誌的後綴 */
function spendActions(m: Member, cost: number): string {
  if (isRider(m)) {
    m.riderAction = m.riderAction && !cost;
    return '';
  }
  m.pedal = 0;
  m.actions -= cost;
  if (m.actions >= 0) return '';
  m.debt += -m.actions;
  m.actions = 0;
  return S.log.owe(m.debt);
}

export function stepForward(d: ChaseData, id: string): void {
  const m = memberById(d, id);
  m.actions -= 1;
  m.pedal = 0;
  stepOne(d, m);
  say(d, S.log.moved(m.name, spotLabel(d.spots, m.at)));
}

/** 往前走 dist 個地點，碰到險境、障礙就停在它前面 */
function coast(d: ChaseData, m: Member, dist: number): void {
  let left = dist;
  while (left > 0 && !d.spots[m.at]?.obstacle) {
    stepOne(d, m);
    left -= 1;
  }
  m.pedal = left;
}

/**
 * 載具全速前進（規則書 p.140）：1 個移動行動走 2～5 個地點；2～3 個地點時險境 1 顆懲罰骰、4～5 個 2 顆
 * （乘客導航成功少 1 顆）。碰到險境停下，通過時不另外花行動、繼續走完；失敗就停下。
 */
export function floorIt(d: ChaseData, id: string, dist: number): void {
  const m = memberById(d, id);
  const penalty = Math.max(0, (dist <= 3 ? 1 : 2) - (m.navigated ? 1 : 0));
  m.navigated = false;
  const owe = spendActions(m, 1);
  m.pedalPenalty = penalty;
  coast(d, m, dist);
  say(d, S.log.floorIt(m.name, dist, penalty, owe, spotLabel(d.spots, m.at)));
}

/** 乘客幫忙導航（偵查或導航）：成功時載具下一次全速前進少 1 顆懲罰骰；用掉乘客的行動 */
export function navigateFor(d: ChaseData, id: string, passed: boolean): void {
  const m = memberById(d, id);
  const car = m.rider ? findMember(d, m.rider) : undefined;
  if (passed && car) car.navigated = true;
  spendActions(m, 1);
  say(d, S.log.navigate(m.name, car?.name ?? '', passed));
}

/** 失敗的代價：lost 個移動行動（null＝擲 1D3）與傷害（載具扣體格、其他扣 HP） */
function failurePenalty(
  d: ChaseData,
  m: Member,
  lost: number | null,
  damage: number,
  rng: RandomSource,
): [number, string] {
  const n = lost === null ? rollSum(d, 1, 3, S.check.lostActions(m.name), rng) : Math.max(0, lost);
  let text = n ? S.log.lose(n) : '';
  if (damage > 0 && m.build !== null) {
    m.build -= damage;
    text += S.log.buildHit(damage, m.build);
  } else if (damage > 0 && m.hp !== null) {
    m.hp -= damage;
    text += S.log.hpHit(damage, m.hp);
  }
  return [n, text];
}

/**
 * 通過前面的險境或障礙：1 個移動行動，加上謹慎的獎勵骰每顆 1 個（最多 2 顆，而且不超過通過後剩下的行動）。
 * 失敗時失去 lost 個移動行動（null＝擲 1D3）與傷害；不夠的變成欠下的行動。
 * 不論成敗都前進到下一個地點——除了障礙失敗：預設不擲 1D3，停在原地。
 */
export function crossObstacle(
  d: ChaseData,
  id: string,
  passed: boolean,
  cautious = 0,
  lost: number | null = null,
  damage = 0,
  rng: RandomSource = cocRandom,
): void {
  const m = memberById(d, id);
  const ob = obstacleAhead(d, m);
  if (!ob) return;
  const pedal = m.pedal;
  m.pedal = 0;
  let cost = pedal ? 0 : 1;
  const bonus = Math.max(0, Math.min(cautious, 2, m.actions - cost));
  cost += bonus;
  const blocked = ob.kind === 'barrier' && !passed;
  let text = S.log.cross(m.name, ob, passed, bonus);
  if (!passed) {
    const [n, outcome] = failurePenalty(d, m, blocked && lost === null ? 0 : lost, damage, rng);
    cost += n;
    text += outcome;
  }
  say(d, text + spendActions(m, cost));
  if (!blocked) stepOne(d, m);
  if (pedal && passed) coast(d, m, pedal - 1);
}

/** 打破前面的障礙：1 個移動行動；damage 是 null 時載具每 1 點體格擲 1D10（衝撞）。0 HP 時障礙不見了，人留在原地 */
export function smashBarrier(
  d: ChaseData,
  id: string,
  damage: number | null,
  rng: RandomSource = cocRandom,
): void {
  const m = memberById(d, id);
  const spot = d.spots[m.at];
  const bar = spot?.obstacle;
  if (bar?.kind !== 'barrier') return;
  const dmg =
    damage === null
      ? rollSum(d, Math.max(1, m.build ?? 1), 10, S.check.ram(m.name), rng)
      : Math.max(0, damage);
  bar.hp = Math.max(0, (bar.hp ?? 0) - dmg);
  const broken = bar.hp === 0;
  const text = S.log.smash(m.name, dmg, bar, broken);
  if (broken) spot.obstacle = null;
  say(d, text + spendActions(m, 1));
}

/* ---------- 衝突 ---------- */

/** 攻擊：1 個移動行動（戰鬥的擲骰由 KP 照戰鬥規則處理） */
export function declareAttack(d: ChaseData, id: string, target: string): void {
  const m = memberById(d, id);
  say(d, S.log.attack(m.name, memberById(d, target).name) + spendActions(m, 1));
}

/** 其他行動（施法、開鎖、停下來開槍）：1 個移動行動 */
export function freeAction(d: ChaseData, id: string, note: string): void {
  const m = memberById(d, id);
  say(d, S.log.other(m.name, note) + spendActions(m, 1));
}

/** 戰技成功：使用者 1 個移動行動；對象受到和險境失敗一樣的代價（失去行動、傷害） */
export function landManeuver(
  d: ChaseData,
  id: string,
  target: string,
  lost: number | null,
  damage: number,
  rng: RandomSource = cocRandom,
): void {
  const m = memberById(d, id);
  const t = memberById(d, target);
  const [n, outcome] = failurePenalty(d, t, lost, damage, rng);
  const spent = spendActions(m, 1);
  say(d, S.log.maneuver(m.name, t.name) + spent + outcome + spendActions(t, n));
}

/** 突發險境：提出的一方換成另一方（一開始誰都可以） */
export function suddenHazard(d: ChaseData, caller: Caller): void {
  d.std.caller = caller === 'keeper' ? 'players' : 'keeper';
  say(d, S.log.sudden(caller));
}

/* ---------- 輪 ---------- */

export function refreshActions(d: ChaseData): void {
  for (const m of d.members) {
    m.actions = actionsPerRound(d, m);
    m.riderAction = isRider(m);
    m.pedal = 0;
  }
}

/** 下一輪：移動行動重新算，先還欠下的行動 */
export function nextRound(d: ChaseData): void {
  if (d.over || !d.round) return;
  d.round += 1;
  d.std.delayed = [];
  refreshActions(d);
  for (const m of d.members) {
    const paid = Math.min(m.debt, m.actions);
    m.actions -= paid;
    m.debt -= paid;
  }
  say(d, S.log.round(d.round));
}

export function finishChase(d: ChaseData): void {
  d.over = true;
  say(d, S.log.over);
}

function names(d: ChaseData, ids: readonly string[]): string[] {
  return ids.map((id) => findMember(d, id)?.name ?? id);
}
