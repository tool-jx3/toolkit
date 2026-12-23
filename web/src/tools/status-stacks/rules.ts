/** 狀態的層數：發作與減少（純計算；2026-12-23，本站原創） */

/** 什麼時候發作 */
export const TRIGGERS = ['end', 'hit', 'act', 'none'] as const;
export type Trigger = (typeof TRIGGERS)[number];
/** 發作時做什麼 */
export const EFFECTS = ['hurt', 'mind', 'heal', 'note'] as const;
export type Effect = (typeof EFFECTS)[number];
/** 發作之後怎麼減少 */
export const DECAYS = ['one', 'half', 'power', 'clear', 'keep'] as const;
export type Decay = (typeof DECAYS)[number];

export interface Rule {
  trigger: Trigger;
  effect: Effect;
  decay: Decay;
}
export interface Stack {
  /** 強度 */
  power: number;
  /** 次數 */
  count: number;
}
export interface Body {
  hp: number;
  hpMax: number;
  mind: number;
  mindMin: number;
  mindMax: number;
}
/** 發作後剩多少；強度或次數變成 0 就整個消失（null） */
export function decayed(s: Stack, decay: Decay): Stack | null {
  const next = { ...s };
  if (decay === 'one') next.count -= 1;
  if (decay === 'half') next.count = Math.floor(next.count / 2);
  if (decay === 'power') next.power -= 1;
  if (decay === 'clear') return null;
  return next.power > 0 && next.count > 0 ? next : null;
}
export interface Fired {
  id: string;
  effect: Effect;
  amount: number;
  left: Stack | null;
}
/** 發作一次：照狀態的順序結算；body 與 stacks 不會被改到 */
export function fire(
  body: Body,
  stacks: Readonly<Record<string, Stack>>,
  rules: readonly (Rule & { id: string })[],
  trigger: Trigger,
): { body: Body; stacks: Record<string, Stack>; fired: Fired[] } {
  const next = { ...body };
  const kept: Record<string, Stack> = { ...stacks };
  const fired: Fired[] = [];
  for (const r of rules) {
    const s = kept[r.id];
    if (!s || r.trigger !== trigger || trigger === 'none') continue;
    if (r.effect === 'hurt') next.hp = Math.max(0, next.hp - s.power);
    if (r.effect === 'heal') next.hp = Math.min(next.hpMax, next.hp + s.power);
    if (r.effect === 'mind') next.mind = Math.max(next.mindMin, next.mind - s.power);
    const left = decayed(s, r.decay);
    if (left) kept[r.id] = left;
    else delete kept[r.id];
    fired.push({ id: r.id, effect: r.effect, amount: s.power, left });
  }
  return { body: next, stacks: kept, fired };
}
/** 什麼都不做，放到自己消失為止，總共會造成多少（留著不減的回傳 null） */
export function totalOf(s: Stack, decay: Decay): number | null {
  if (decay === 'keep') return null;
  let sum = 0;
  let now: Stack | null = s.power > 0 && s.count > 0 ? s : null;
  while (now) {
    sum += now.power;
    now = decayed(now, decay);
  }
  return sum;
}
