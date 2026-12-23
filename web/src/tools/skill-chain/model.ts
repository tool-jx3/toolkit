import { withPolish } from '@/core/polish';
import { asArray, asHex, asInt, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';
import { EMBLEM_IDS, type EmblemId } from '@/core/vector/emblems';
import { type Hand, handOf, type Pick, type Resonance, resonate, SINS } from './rules';

export const TOOL_ID = 'skill-chain';
export const MAX_MEMBERS = 7;
export const MAX_ULTS = 12;
export const MAX_TURNS = 99;
export const SLOTS = [0, 1, 2] as const;
export interface Sin {
  name: string;
  color: string;
  emblem: EmblemId;
}
export interface Skill {
  name: string;
  sin: number;
  copies: number;
  power: string;
}
export interface Member {
  id: string;
  name: string;
  emblem: EmblemId;
  skills: Skill[];
}
export interface Ult {
  id: string;
  name: string;
  who: string;
  cost: number[];
}
export interface Turn {
  picks: Record<string, Pick>;
  gain: number[];
}
export interface ChainDoc {
  title: string;
  sins: Sin[];
  members: Member[];
  ults: Ult[];
  seed: number;
  picks: Record<string, Pick>;
  past: Turn[];
  pool: number[];
}
export const uid = (): string => Math.random().toString(36).slice(2, 10);
const skill = (name: string, sin: number, copies: number, power = ''): Skill => ({
  name,
  sin,
  copies,
  power,
});
export const newMember = (): Member => ({
  id: uid(),
  name: '新的隊員',
  emblem: 'star5',
  skills: [skill('第一招', 0, 3), skill('第二招', 1, 2), skill('第三招', 2, 1)],
});
export const newUlt = (): Ult => ({
  id: uid(),
  name: '新的大招',
  who: '',
  cost: Array.from({ length: SINS }, (_, i) => (i ? 0 : 3)),
});
const cost = (...pairs: [number, number][]) =>
  Array.from({ length: SINS }, (_, i) => pairs.find((p) => p[0] === i)?.[1] ?? 0);
export const initialDoc = (): ChainDoc => ({
  title: '貨櫃場的伏擊',
  sins: [
    { name: '憤怒', color: '#b8332b', emblem: 'flame' },
    { name: '色慾', color: '#d8743a', emblem: 'rose' },
    { name: '怠惰', color: '#c9a033', emblem: 'hourglass' },
    { name: '暴食', color: '#78963a', emblem: 'chalice' },
    { name: '憂鬱', color: '#3d8fae', emblem: 'drop' },
    { name: '傲慢', color: '#3a5bb0', emblem: 'crown' },
    { name: '嫉妒', color: '#7f4fae', emblem: 'eye' },
  ],
  members: [
    {
      id: 'm2',
      name: '小夜',
      emblem: 'feather',
      skills: [
        skill('遠遠一箭', 4, 3, '4＋3'),
        skill('看穿', 6, 2, '5＋5'),
        skill('不回頭', 4, 1, '6＋6'),
      ],
    },
    {
      id: 'm1',
      name: '阿光',
      emblem: 'hammer',
      skills: [
        skill('撬棍橫掃', 0, 3, '4＋4'),
        skill('踹開', 5, 2, '6＋7'),
        skill('全力一擊', 0, 1, '8＋12'),
      ],
    },
    {
      id: 'm3',
      name: '老周',
      emblem: 'chalice',
      skills: [
        skill('摔酒瓶', 3, 3, '3＋5'),
        skill('借力', 0, 2, '7＋4'),
        skill('最後一輪', 2, 1, '5＋8'),
      ],
    },
    {
      id: 'm4',
      name: '修女',
      emblem: 'crossLatin',
      skills: [
        skill('祈禱', 2, 3, '4＋2'),
        skill('斥責', 0, 2, '6＋5'),
        skill('懺悔', 4, 1, '9＋5'),
      ],
    },
    {
      id: 'm5',
      name: '編號七',
      emblem: 'gear',
      skills: [
        skill('校準', 5, 3, '3＋4'),
        skill('連射', 0, 2, '4＋4'),
        skill('過熱', 3, 1, '10＋3'),
      ],
    },
  ],
  ults: [
    { id: 'u1', name: '燒光貨櫃', who: '阿光', cost: cost([0, 4], [5, 1]) },
    { id: 'u2', name: '無聲之夜', who: '小夜', cost: cost([4, 3], [6, 2]) },
    { id: 'u3', name: '大家都有份', who: '老周', cost: cost([3, 3], [2, 2]) },
  ],
  seed: 36,
  picks: { m1: 1, m3: 1, m4: 1 },
  past: [],
  pool: [3, 0, 2, 3, 3, 1, 1],
});
export function normalize(raw: unknown): ChainDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const seen = new Set<string>();
  const idOf = (v: unknown) => {
    let id = asText(v, '', 40);
    if (!id || id.startsWith('__') || seen.has(id)) id = uid();
    seen.add(id);
    return id;
  };
  const sins = asArray(d.sins);
  const seven = (v: unknown, max: number) => {
    const l = asArray(v);
    return Array.from({ length: SINS }, (_, i) => asInt(l[i], 0, 0, max));
  };
  const members = Array.isArray(d.members)
    ? asArray(d.members)
        .slice(0, MAX_MEMBERS)
        .map((v): Member => {
          const m = asRecord(v);
          const skills = asArray(m.skills);
          return {
            id: idOf(m.id),
            name: asText(m.name, '', 12),
            emblem: asOneOf(m.emblem, EMBLEM_IDS, 'star5'),
            skills: SLOTS.map((i) => {
              const s = asRecord(skills[i]);
              return {
                name: asText(s.name, '', 12),
                sin: asInt(s.sin, i, 0, SINS - 1),
                copies: asInt(s.copies, 3 - i, 0, 6),
                power: asText(s.power, '', 8),
              };
            }),
          };
        })
    : f.members;
  const picks = (v: unknown): Record<string, Pick> => {
    const old = asRecord(v);
    const out: Record<string, Pick> = {};
    for (const m of members)
      if (Object.hasOwn(old, m.id)) out[m.id] = asInt(old[m.id], 0, 0, 2) as Pick;
    return out;
  };
  return {
    title: asText(d.title, f.title, 40),
    sins: f.sins.map((s, i) => {
      const v = asRecord(sins[i]);
      return {
        name: asText(v.name, s.name, 6),
        color: asHex(v.color, s.color),
        emblem: asOneOf(v.emblem, EMBLEM_IDS, s.emblem),
      };
    }),
    members,
    ults: Array.isArray(d.ults)
      ? asArray(d.ults)
          .slice(0, MAX_ULTS)
          .map((v): Ult => {
            const u = asRecord(v);
            return {
              id: idOf(u.id),
              name: asText(u.name, '', 16),
              who: asText(u.who, '', 12),
              cost: seven(u.cost, 20),
            };
          })
      : f.ults,
    seed: asInt(d.seed, f.seed, 1, 99999),
    picks: picks(d.picks),
    past: asArray(d.past)
      .slice(-MAX_TURNS)
      .map((v) => {
        const t = asRecord(v);
        return { picks: picks(t.picks), gain: seven(t.gain, 99) };
      }),
    pool: Array.isArray(d.pool) ? seven(d.pool, 999) : f.pool,
  };
}
export const tool = createDocTool(
  withPolish<ChainDoc>({ id: TOOL_ID, initial: initialDoc, normalize }),
);

export interface Row {
  member: Member;
  hand: Hand;
  pick: Pick;
  /** 這一回合出的是什麼（防守是 null） */
  used: Skill | null;
}
export interface Board {
  rows: Row[];
  res: Resonance;
}
export function boardOf(d: ChainDoc): Board {
  const rows = d.members.map((member): Row => {
    const hand = handOf(
      { copies: member.skills.map((s) => s.copies) },
      `${d.seed}-${member.id}`,
      d.past.map((t) => t.picks[member.id] ?? 0),
    );
    const pick = d.picks[member.id] ?? 0;
    return {
      member,
      hand,
      pick,
      used: pick === 2 ? null : (member.skills[hand.now[pick]] ?? null),
    };
  });
  return { rows, res: resonate(rows.map((r) => (r.used ? r.used.sin : -1))) };
}
