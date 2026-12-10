/**
 * 簡易規則（《Keeper Companion》的選用「新追逐規則」；規格 1.7、3.7）：每人的移動點數＝MOV（重傷減半），
 * 大家從地點 1 出發；每一輪逃的一方先、追的一方後，各自 DEX 高的先。每個地點一個挑戰（技能、屬性或幸運），
 * 成功前進；失敗三選一：失去 1D6 移動點數（還有點數就照樣前進）、花幸運補差、孤注一擲（再失敗就退出追逐）。
 * 移動點數歸零時：逃的人被抓、追的人退出；追的一方都退出時，還在跑的逃的人逃脫。
 *
 * 規則與數值參考 ModifyGG-cyber/coc7-mvp-chase（MIT）的 `chaseState.ts`，照本站的資料結構改寫
 * （地點與參與者和標準規則共用；地點用陣列位置，顯示時＋1）。
 */
import {
  type CharKey,
  type ChaseData,
  type Difficulty,
  type Member,
  spotLabel,
  type Tier,
} from './model';
import { cocRandom, levelTarget, type RandomSource, rollSum, say } from './rolls';
import { padTo } from './standard';
import { S } from './strings';

/** 移動點數＝MOV；開始時有重傷減半（無條件捨去） */
export function mvpFromMov(mov: number, wounded: boolean): number {
  const n = Math.floor(Math.max(0, mov));
  return wounded ? Math.floor(n / 2) : n;
}

/** 依移動點數設定狀態：0 點時逃的人被抓、追的人退出 */
export function mvpInit(m: Member): void {
  m.mvp = mvpFromMov(m.mov, m.wounded);
  m.at = 0;
  m.nextPenalty = 0;
  m.status = m.mvp > 0 ? 'active' : m.side === 'fleeing' ? 'caught' : 'out';
}

/** 行動順序：逃的一方先、追的一方後，各自 DEX 高的先；同值照加入的先後 */
export function mvpOrder(d: ChaseData): string[] {
  return d.members
    .map((m, i) => ({ m, i }))
    .filter(({ m }) => m.status === 'active')
    .sort(
      (a, b) =>
        (a.m.side === 'fleeing' ? 0 : 1) - (b.m.side === 'fleeing' ? 0 : 1) ||
        b.m.dex - a.m.dex ||
        a.i - b.i,
    )
    .map(({ m }) => m.id);
}

/** 加入（準備中或進行中）：移動點數照 MOV 算；進行中加在這一輪的最後 */
export function mvpEnlist(d: ChaseData, m: Member, at = 0): void {
  mvpInit(m);
  m.at = Math.max(0, at);
  padTo(d, m.at);
  d.members.push(m);
  say(d, S.log.mvpJoined(m.name, m.side, m.mvp, m.wounded));
  if (d.round > 0 && m.status === 'active') d.mvp.queue.push(m.id);
}

/** 開始：兩邊都要有還在追逐中的人；先跑了一段時追的一方第一個挑戰 1 顆懲罰骰 */
export function mvpBegin(d: ChaseData): boolean {
  const live = d.members.filter((m) => m.status === 'active');
  if (!live.some((m) => m.side === 'fleeing') || !live.some((m) => m.side === 'pursuer'))
    return false;
  if (d.mvp.headStart)
    for (const m of d.members)
      if (m.side === 'pursuer') m.nextPenalty = Math.min(2, m.nextPenalty + 1);
  padTo(d, 0);
  d.round = 1;
  d.mvp.queue = mvpOrder(d);
  d.mvp.cursor = 0;
  d.mvp.outcome = '';
  say(d, S.log.mvpBegin(spotLabel(d.spots, 0), d.mvp.headStart));
  return true;
}

/** 輪到誰（準備中、結束後是 null） */
export function mvpActor(d: ChaseData): Member | null {
  if (!d.round || d.mvp.outcome) return null;
  const id = d.mvp.queue[d.mvp.cursor];
  return id ? (d.members.find((m) => m.id === id) ?? null) : null;
}

/** 找下一個還在追逐中的人；這一輪都輪過了就開始下一輪 */
function settle(d: ChaseData): void {
  if (d.mvp.outcome) return;
  for (;;) {
    while (d.mvp.cursor < d.mvp.queue.length) {
      const m = d.members.find((x) => x.id === d.mvp.queue[d.mvp.cursor]);
      if (m?.status === 'active') return;
      d.mvp.cursor += 1;
    }
    const next = mvpOrder(d);
    if (!next.length) return;
    d.round += 1;
    d.mvp.queue = next;
    d.mvp.cursor = 0;
    say(d, S.log.round(d.round));
  }
}

function closeTurn(d: ChaseData): void {
  d.mvp.failed = null;
  d.mvp.pushed = null;
  d.mvp.cursor += 1;
  mvpCheckOver(d);
  settle(d);
}

/** 屬性的名稱（英文縮寫與繁中） */
const CHAR_NAMES: Readonly<Record<string, CharKey | 'DEX'>> = {
  STR: 'STR',
  力量: 'STR',
  CON: 'CON',
  體質: 'CON',
  SIZ: 'SIZ',
  體型: 'SIZ',
  DEX: 'DEX',
  敏捷: 'DEX',
  APP: 'APP',
  外貌: 'APP',
  INT: 'INT',
  智力: 'INT',
  POW: 'POW',
  意志: 'POW',
  EDU: 'EDU',
  教育: 'EDU',
};
const LUCK_NAMES = new Set(['幸運', 'LUCK', 'LCK', 'LUC']);

export type CheckKind = 'skill' | 'char' | 'luck';

/** 挑戰的種類：屬性、幸運，其他都是技能 */
export function checkKind(text: string): CheckKind {
  const t = text.normalize('NFKC').trim().toUpperCase();
  if (LUCK_NAMES.has(t)) return 'luck';
  return CHAR_NAMES[t] ? 'char' : 'skill';
}

/** 屬性代替技能的值（沒有這項技能的 NPC）：DEX 的全部、一半、五分之一 */
export const dexStandIn = (dex: number, tier: Tier): number =>
  tier === 'full' ? dex : tier === 'half' ? Math.floor(dex / 2) : Math.floor(dex / 5);

/**
 * 這個人對這個挑戰的值：屬性、幸運、技能（名稱完全相同，不分大小寫；沒有時只有一個名稱包含它的技能）。
 * 找不到技能時：NPC 用 DEX 代替（standIn＝true），調查員 null（由 KP 填）。
 */
export function checkValue(m: Member, text: string): { value: number | null; standIn: boolean } {
  const t = text.normalize('NFKC').trim();
  if (!t) return { value: null, standIn: false };
  const kind = checkKind(t);
  if (kind === 'luck') return { value: m.luck, standIn: false };
  if (kind === 'char') {
    const k = CHAR_NAMES[t.toUpperCase()];
    return { value: k === 'DEX' ? m.dex : (m.chars[k] ?? null), standIn: false };
  }
  const low = t.toLowerCase();
  const exact = m.skills.find((s) => s.name.normalize('NFKC').toLowerCase() === low);
  if (exact) return { value: exact.value, standIn: false };
  const part = m.skills.filter((s) => s.name.normalize('NFKC').toLowerCase().includes(low));
  if (part.length === 1) return { value: part[0].value, standIn: false };
  if (!m.pc) return { value: dexStandIn(m.dex, m.tier), standIn: true };
  return { value: null, standIn: false };
}

export interface Challenge {
  check: string;
  /** 另一個可以選的挑戰（還沒選時） */
  alt: string;
  level: Difficulty;
  /** 這次的獎勵骰（正）／懲罰骰（負），最多 2 顆 */
  bonus: number;
}

/** 這一回合要擲的挑戰：地點的挑戰（或另一個）、難度、獎勵骰減掉懲罰骰（下一個挑戰的懲罰骰、邊跑邊開槍） */
export function mvpChallenge(
  d: ChaseData,
  m: Member,
  opts: { bonus?: number; shooting?: boolean; useAlt?: boolean } = {},
): Challenge | null {
  if (d.mvp.pushed?.id === m.id) {
    const p = d.mvp.pushed;
    return { check: p.check, alt: '', level: p.level, bonus: p.bonus };
  }
  const spot = d.spots[m.at];
  if (!spot) return null;
  const check = (opts.useAlt && spot.alt.trim() ? spot.alt : spot.check).trim();
  if (!check) return null;
  const pool = (opts.bonus ?? 0) - m.nextPenalty - (opts.shooting ? 1 : 0);
  return {
    check,
    alt: opts.useAlt ? '' : spot.alt.trim(),
    level: spot.level,
    bonus: Math.max(-2, Math.min(2, pool)),
  };
}

function stepOn(d: ChaseData, m: Member): void {
  m.at += 1;
  padTo(d, m.at);
}

function knockOut(d: ChaseData, m: Member): void {
  m.status = m.side === 'fleeing' ? 'caught' : 'out';
  say(d, m.side === 'fleeing' ? S.log.caught(m.name) : S.log.dropOut(m.name));
}

export interface MvpRoll {
  check: string;
  level: Difficulty;
  bonus: number;
  /** 骰值（只按了「失敗」「通過」時 null） */
  total: number | null;
  /** 技能值等（不知道時 null） */
  value: number | null;
  passed: boolean;
}

/**
 * 記下目前輪到的人的挑戰結果：成功前進；孤注一擲失敗就退出（被抓）；其他失敗等著選（失去 1D6、花幸運、孤注一擲）。
 * 幸運檢定、孤注一擲的擲骰、沒有骰值（只按了「失敗」）不能花幸運；只有技能可以孤注一擲。
 */
export function mvpRoll(d: ChaseData, r: MvpRoll): 'moved' | 'pending' | 'out' | null {
  const m = mvpActor(d);
  if (!m || d.mvp.failed) return null;
  const pushed = d.mvp.pushed?.id === m.id;
  m.nextPenalty = 0;
  const target = r.value === null ? null : levelTarget(r.value, r.level);
  const label = S.check.mvpLabel(r.check, r.level);
  if (r.passed) {
    say(d, S.log.mvpPass(m.name, label, r.total, target));
    stepOn(d, m);
    closeTurn(d);
    return 'moved';
  }
  if (pushed) {
    say(d, S.log.mvpPushFail(m.name, label, r.total, target));
    knockOut(d, m);
    closeTurn(d);
    return 'out';
  }
  const kind = checkKind(r.check);
  d.mvp.failed = {
    id: m.id,
    check: r.check,
    level: r.level,
    bonus: r.bonus,
    total: r.total,
    target,
    luck:
      kind === 'luck' || r.total === null || target === null || target < 1
        ? null
        : Math.max(1, r.total - target),
    canPush: kind === 'skill',
  };
  say(d, S.log.mvpFail(m.name, label, r.total, target));
  return 'pending';
}

/** 失敗：失去 loss 點（null＝擲 1D6）。還有點數就照樣前進；歸零時逃的人被抓、追的人退出 */
export function mvpLose(
  d: ChaseData,
  loss: number | null,
  rng: RandomSource = cocRandom,
): 'moved' | 'down' | null {
  const f = d.mvp.failed;
  const m = f ? d.members.find((x) => x.id === f.id) : undefined;
  if (!f || !m) return null;
  const n =
    loss === null ? rollSum(d, 1, 6, S.check.mvpLoss(m.name), rng) : Math.max(0, Math.floor(loss));
  const before = m.mvp;
  m.mvp = Math.max(0, m.mvp - n);
  say(d, S.log.mvpLose(m.name, n, before, m.mvp));
  if (m.mvp > 0) stepOn(d, m);
  else knockOut(d, m);
  closeTurn(d);
  return m.mvp > 0 ? 'moved' : 'down';
}

/** 花幸運補到成功（扣掉這個人的幸運） */
export function mvpLuck(d: ChaseData): boolean {
  const f = d.mvp.failed;
  const m = f ? d.members.find((x) => x.id === f.id) : undefined;
  if (!f || !m || f.luck === null) return false;
  if (m.luck !== null) {
    if (m.luck < f.luck) return false;
    m.luck -= f.luck;
  }
  say(d, S.log.mvpLuck(m.name, f.luck, m.luck));
  stepOn(d, m);
  closeTurn(d);
  return true;
}

/** 孤注一擲：同一個挑戰再擲一次（失敗就退出） */
export function mvpPush(d: ChaseData): boolean {
  const f = d.mvp.failed;
  const m = f ? d.members.find((x) => x.id === f.id) : undefined;
  if (!f || !m || !f.canPush) return false;
  d.mvp.failed = null;
  d.mvp.pushed = { id: m.id, check: f.check, level: f.level, bonus: f.bonus };
  say(d, S.log.mvpPush(m.name, S.check.mvpLabel(f.check, f.level)));
  return true;
}

/** 這一回合不移動（躲藏、戰鬥、做別的事） */
export function mvpSkip(d: ChaseData, reason: string): void {
  const m = mvpActor(d);
  if (!m) return;
  say(d, S.log.mvpSkip(m.name, reason.trim()));
  closeTurn(d);
}

/**
 * 幫忙剛倒下（移動點數 0）的同伴：幫忙的人付 1 點（至少要有 2 點：付 1 點、自己留 1 點），下一個挑戰 1 顆懲罰骰；
 * 同伴以 1 點回到追逐。回傳錯誤的原因（null＝成功）。
 */
export function mvpHelp(d: ChaseData, helperId: string, allyId: string): string | null {
  const h = d.members.find((x) => x.id === helperId);
  const a = d.members.find((x) => x.id === allyId);
  if (!h || !a) return S.mvp.helpErrors.missing;
  if (h.status !== 'active') return S.mvp.helpErrors.helperOut(h.name);
  if (h.side !== a.side) return S.mvp.helpErrors.otherSide;
  if (a.status === 'active' && a.mvp > 0) return S.mvp.helpErrors.fine(a.name);
  if (a.status === 'escaped') return S.mvp.helpErrors.escaped(a.name);
  if (h.mvp < 2) return S.mvp.helpErrors.tooFew(h.name);
  h.mvp -= 1;
  h.nextPenalty = Math.min(2, h.nextPenalty + 1);
  a.mvp = 1;
  const wasOut = a.status !== 'active';
  a.status = 'active';
  if (wasOut) {
    d.mvp.outcome = '';
    if (!d.mvp.queue.slice(d.mvp.cursor).includes(a.id)) d.mvp.queue.push(a.id);
  }
  say(d, S.log.mvpHelp(h.name, a.name));
  return null;
}

/** 追逐中受了重傷：移動點數減半（無條件捨去）；歸零就倒下 */
export function mvpWound(d: ChaseData, id: string): void {
  const m = d.members.find((x) => x.id === id);
  if (!m) return;
  const before = m.mvp;
  m.mvp = Math.floor(m.mvp / 2);
  say(d, S.log.mvpWound(m.name, before, m.mvp));
  if (m.mvp === 0 && m.status === 'active') {
    const now = mvpActor(d);
    knockOut(d, m);
    if (d.mvp.failed?.id === id) d.mvp.failed = null;
    if (d.mvp.pushed?.id === id) d.mvp.pushed = null;
    if (now?.id === id) d.mvp.cursor += 1;
    mvpCheckOver(d);
    settle(d);
  }
}

/** KP 直接改移動點數、地點、狀態 */
export function mvpAdjust(
  d: ChaseData,
  id: string,
  patch: { mvp?: number; at?: number; status?: Member['status'] },
): void {
  const m = d.members.find((x) => x.id === id);
  if (!m) return;
  if (patch.mvp !== undefined) m.mvp = Math.max(0, Math.floor(patch.mvp));
  if (patch.at !== undefined) {
    m.at = Math.max(0, Math.floor(patch.at));
    padTo(d, m.at);
  }
  if (patch.status !== undefined && patch.status !== m.status) {
    m.status = patch.status;
    if (m.status === 'active') {
      d.mvp.outcome = '';
      if (d.round > 0 && !d.mvp.queue.slice(d.mvp.cursor).includes(m.id)) d.mvp.queue.push(m.id);
    }
  }
  say(d, S.log.mvpAdjust(m.name, m.mvp, spotLabel(d.spots, m.at), m.status));
  if (d.round > 0) {
    mvpCheckOver(d);
    settle(d);
  }
}

/** 往前或往後挪一個地點（修正錯誤；移動點數與輪到誰不變） */
export function mvpNudge(d: ChaseData, id: string, delta: 1 | -1): boolean {
  const m = d.members.find((x) => x.id === id);
  if (!m || m.at + delta < 0) return false;
  m.at += delta;
  padTo(d, m.at);
  say(d, S.log.mvpNudge(m.name, delta, spotLabel(d.spots, m.at)));
  return true;
}

/** 離開追逐（簡易規則）：輪到他時換下一個人 */
export function mvpWithdraw(d: ChaseData, id: string): void {
  const m = d.members.find((x) => x.id === id);
  if (!m) return;
  const now = mvpActor(d);
  d.members = d.members.filter((x) => x.id !== id);
  const at = d.mvp.queue.indexOf(id);
  if (at >= 0) {
    d.mvp.queue.splice(at, 1);
    if (at < d.mvp.cursor) d.mvp.cursor -= 1;
  }
  if (d.mvp.failed?.id === id) d.mvp.failed = null;
  if (d.mvp.pushed?.id === id) d.mvp.pushed = null;
  say(d, S.log.left(m.name));
  if (d.round > 0) {
    if (now?.id === id) settle(d);
    mvpCheckOver(d);
  }
}

/** 重新開始：同樣的人與地點，大家回到地點 1、移動點數回滿，回到準備中 */
export function mvpRestart(d: ChaseData): void {
  for (const m of d.members) mvpInit(m);
  d.round = 0;
  d.mvp.queue = [];
  d.mvp.cursor = 0;
  d.mvp.failed = null;
  d.mvp.pushed = null;
  d.mvp.outcome = '';
  say(d, S.log.mvpRestart);
}

/** 刪掉地點（簡易規則）：有還在追逐中的人站在上面、或只剩一個地點時不行（回傳原因） */
export function mvpSpotBlocker(d: ChaseData, index: number): string | null {
  if (d.spots.length <= 1) return S.spot.lastOne;
  const here = d.members.filter((m) => m.at === index && m.status === 'active');
  return here.length ? S.spot.occupied(here.map((m) => m.name)) : null;
}

/** 結束了沒：逃的人都不在追逐中→結束；追的一方都退出→還在跑的逃的人逃脫 */
export function mvpCheckOver(d: ChaseData): void {
  if (d.mvp.outcome || !d.round) return;
  const quarry = d.members.filter((m) => m.side === 'fleeing');
  const running = quarry.filter((m) => m.status === 'active');
  const chasers = d.members.filter((m) => m.side === 'pursuer' && m.status === 'active');
  if (running.length && !chasers.length) {
    for (const q of running) q.status = 'escaped';
    d.mvp.outcome = S.mvp.allEscaped(running.map((q) => q.name));
  } else if (!running.length) {
    d.mvp.outcome = S.mvp.over(
      quarry.filter((m) => m.status === 'caught').map((m) => m.name),
      quarry.filter((m) => m.status === 'escaped').map((m) => m.name),
    );
  }
  if (d.mvp.outcome) {
    d.mvp.failed = null;
    d.mvp.pushed = null;
    say(d, d.mvp.outcome);
  }
}

/** KP 直接結束追逐 */
export function mvpEnd(d: ChaseData, text: string): void {
  d.mvp.failed = null;
  d.mvp.pushed = null;
  d.mvp.outcome = text.trim() || S.mvp.endedByKeeper;
  say(d, d.mvp.outcome);
}
