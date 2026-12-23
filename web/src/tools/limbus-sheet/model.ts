import { type AssetImageRef, createAssetStore } from '@/core/assets';
import { withPolish } from '@/core/polish';
import {
  asArray,
  asBool,
  asHex,
  asInt,
  asOneOf,
  asRecord,
  asText,
  createDocTool,
} from '@/core/storage';
import { EMBLEM_IDS, type EmblemId } from '@/core/vector/emblems';
import { asImageRef } from '@/ui/DocImage';

export const TOOL_ID = 'limbus-sheet';
export const assets = createAssetStore(TOOL_ID);
export const MAX_CHARS = 12;
export const MAX_TACTICS = 12;
export const MAX_PASSIVES = 14;
export const MAX_EGOS = 10;
export const RESISTS = ['resist', 'normal', 'weak', 'fatal'] as const;
export type Resist = (typeof RESISTS)[number];
export const HURTS = ['slash', 'pierce', 'blunt', 'mind'] as const;
export type Hurt = (typeof HURTS)[number];
export const ATTACKS = ['none', 'slash', 'pierce', 'blunt'] as const;
export type Attack = (typeof ATTACKS)[number];
export const GUARDS = ['none', 'guard', 'evade', 'counter'] as const;
export type Guard = (typeof GUARDS)[number];
export const SINS = [
  'none',
  'wrath',
  'lust',
  'sloth',
  'gluttony',
  'gloom',
  'pride',
  'envy',
] as const;
export type Sin = (typeof SINS)[number];
export const PASSIVE_KINDS = ['passive', 'support', 'death', 'unique'] as const;
export type PassiveKind = (typeof PASSIVE_KINDS)[number];
export const EGO_TIERS = ['ZAYIN', 'TETH', 'HE', 'WAW', 'ALEPH'] as const;
export type EgoTier = (typeof EGO_TIERS)[number];

export interface Tactic {
  id: string;
  /** 0～4 或自己的編號 */
  no: string;
  name: string;
  guard: Guard;
  attack: Attack;
  sin: Sin;
  /** 可以拼點（マッチ） */
  clash: boolean;
  effect: string;
}
export interface Passive {
  id: string;
  kind: PassiveKind;
  name: string;
  when: string;
  effect: string;
}
export interface Ego {
  id: string;
  tier: EgoTier;
  name: string;
  when: string;
  effect: string;
  /** 覺醒與侵蝕時的技能 */
  awake: string;
  corrode: string;
}
export interface Sinner {
  id: string;
  name: string;
  player: string;
  /** 人格 */
  persona: string;
  image: AssetImageRef | null;
  emblem: EmblemId;
  color: string;
  hp: number;
  san: number;
  speed: string;
  resist: Record<Hurt, Resist>;
  mindText: string;
  passives: Passive[];
  tactics: Tactic[];
  egos: Ego[];
  items: string;
  lp: number;
  shards: number;
  notes: string;
}
export interface SheetDoc {
  chars: Sinner[];
  currentId: string;
  look: 'dark' | 'paper';
  /** 聊天面板也放效果的文字 */
  withText: boolean;
}
export const uid = (): string => Math.random().toString(36).slice(2, 10);
export const newTactic = (no = ''): Tactic => ({
  id: uid(),
  no,
  name: '',
  guard: 'none',
  attack: 'slash',
  sin: 'none',
  clash: true,
  effect: '',
});
export const newPassive = (): Passive => ({
  id: uid(),
  kind: 'passive',
  name: '',
  when: '',
  effect: '',
});
export const newEgo = (): Ego => ({
  id: uid(),
  tier: 'ZAYIN',
  name: '',
  when: '',
  effect: '',
  awake: '',
  corrode: '',
});
export const newSinner = (): Sinner => ({
  id: uid(),
  name: '',
  player: '',
  persona: '',
  image: null,
  emblem: 'swords',
  color: '#c98b1b',
  hp: 0,
  san: 0,
  speed: '1d3',
  resist: { slash: 'normal', pierce: 'normal', blunt: 'normal', mind: 'normal' },
  mindText: '',
  passives: [],
  tactics: ['0', '1', '2', '3', '4'].map((no) => ({
    ...newTactic(no),
    attack: no === '0' ? ('none' as const) : ('slash' as const),
    guard: no === '0' ? ('guard' as const) : ('none' as const),
  })),
  egos: [],
  items: '',
  lp: 0,
  shards: 0,
  notes: '',
});
/** 範例：角色與數值是本站自己寫的，只是示範欄位怎麼填 */
const example = (): Sinner => ({
  ...newSinner(),
  id: 'c1',
  name: '沈沐',
  player: '小風',
  persona: '末班電車的車掌',
  emblem: 'bell',
  hp: 90,
  san: 45,
  speed: '1d4',
  resist: { slash: 'resist', pierce: 'normal', blunt: 'weak', mind: 'normal' },
  mindText: 'SAN 低於 15 時，會把所有人都當成逃票的乘客。',
  passives: [
    {
      id: 'p1',
      kind: 'passive',
      name: '查票',
      when: '回合開始時',
      effect: '選一名敵人，那個敵人這一回合的速度 -1。',
    },
    {
      id: 'p2',
      kind: 'support',
      name: '報站',
      when: '不在場上時',
      effect: '我方速度最慢的一人，戰術的威力 +1。',
    },
  ],
  tactics: [
    {
      id: 't0',
      no: '0',
      name: '抓緊扶手',
      guard: 'guard',
      attack: 'none',
      sin: 'gloom',
      clash: false,
      effect: '2d6+2\n護盾值等於擲出的數字。',
    },
    {
      id: 't1',
      no: '1',
      name: '剪票',
      guard: 'none',
      attack: 'slash',
      sin: 'pride',
      clash: true,
      effect: '2d7\n命中時，對手下一回合的威力 -1。',
    },
    {
      id: 't2',
      no: '2',
      name: '請往車廂內移動',
      guard: 'none',
      attack: 'blunt',
      sin: 'sloth',
      clash: true,
      effect: '3d5\n把目標推開一格。',
    },
    {
      id: 't3',
      no: '3',
      name: '終點站',
      guard: 'none',
      attack: 'slash',
      sin: 'gloom',
      clash: true,
      effect: '2d11+2\n目標的 HP 低於一半時，再擲一次：19-1d9',
    },
  ],
  egos: [
    {
      id: 'e1',
      tier: 'ZAYIN',
      name: '不再打開的車門',
      when: '憂鬱 2、傲慢 1',
      effect: '這一回合我方全員受到的傷害 -2。',
      awake: '2d8　車門關上，所有人都安靜下來。',
      corrode: '3d8　車門關上，誰也不能下車，包括自己人。',
    },
  ],
  items: '哨子\n過期的乘車證三張\n寫著陌生地址的便條',
  lp: 3,
  shards: 1,
  notes: '',
});
export const initialDoc = (): SheetDoc => ({
  chars: [example()],
  currentId: 'c1',
  look: 'dark',
  withText: true,
});
export function normalize(raw: unknown): SheetDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const seen = new Set<string>();
  const idOf = (v: unknown) => {
    let id = asText(v, '', 40);
    if (!id || seen.has(id)) id = uid();
    seen.add(id);
    return id;
  };
  const list = <T>(v: unknown, max: number, make: (o: Record<string, unknown>) => T): T[] =>
    asArray(v)
      .slice(0, max)
      .map((x) => make(asRecord(x)));
  const chars = list(d.chars, MAX_CHARS, (c): Sinner => {
    const e = newSinner();
    const r = asRecord(c.resist);
    return {
      id: idOf(c.id),
      name: asText(c.name, '', 24),
      player: asText(c.player, '', 24),
      persona: asText(c.persona, '', 30),
      image: asImageRef(c.image),
      emblem: asOneOf(c.emblem, EMBLEM_IDS, e.emblem),
      color: asHex(c.color, e.color),
      hp: asInt(c.hp, 0, 0, 9999),
      san: asInt(c.san, 0, -999, 999),
      speed: asText(c.speed, e.speed, 12),
      resist: Object.fromEntries(
        HURTS.map((h) => [h, asOneOf(r[h], RESISTS, 'normal')]),
      ) as Sinner['resist'],
      mindText: asText(c.mindText, '', 300),
      passives: list(c.passives, MAX_PASSIVES, (p) => ({
        id: idOf(p.id),
        kind: asOneOf(p.kind, PASSIVE_KINDS, 'passive'),
        name: asText(p.name, '', 30),
        when: asText(p.when, '', 100),
        effect: asText(p.effect, '', 500),
      })),
      tactics: list(c.tactics, MAX_TACTICS, (t) => ({
        id: idOf(t.id),
        no: asText(t.no, '', 4),
        name: asText(t.name, '', 30),
        guard: asOneOf(t.guard, GUARDS, 'none'),
        attack: asOneOf(t.attack, ATTACKS, 'none'),
        sin: asOneOf(t.sin, SINS, 'none'),
        clash: asBool(t.clash, true),
        effect: asText(t.effect, '', 600),
      })),
      egos: list(c.egos, MAX_EGOS, (g) => ({
        id: idOf(g.id),
        tier: asOneOf(g.tier, EGO_TIERS, 'ZAYIN'),
        name: asText(g.name, '', 30),
        when: asText(g.when, '', 100),
        effect: asText(g.effect, '', 500),
        awake: asText(g.awake, '', 500),
        corrode: asText(g.corrode, '', 500),
      })),
      items: asText(c.items, '', 600),
      lp: asInt(c.lp, 0, 0, 99999),
      shards: asInt(c.shards, 0, 0, 99999),
      notes: asText(c.notes, '', 1000),
    };
  });
  const all = chars.length ? chars : f.chars;
  const current = asText(d.currentId, '', 40);
  return {
    chars: all,
    currentId: all.some((c) => c.id === current) ? current : all[0]!.id,
    look: asOneOf(d.look, ['dark', 'paper'] as const, f.look),
    withText: asBool(d.withText, f.withText),
  };
}
export const tool = createDocTool(
  withPolish<SheetDoc>({ id: TOOL_ID, initial: initialDoc, normalize }),
);
export const imageIds = (d: SheetDoc) => d.chars.map((c) => c.image?.id);
export const currentOf = (d: SheetDoc): Sinner =>
  d.chars.find((c) => c.id === d.currentId) ?? d.chars[0]!;
