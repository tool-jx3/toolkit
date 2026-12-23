import { asArray, asHex, asInt, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';
import { EMBLEM_IDS, type EmblemId } from '@/core/vector/emblems';
import {
  type Body,
  DECAYS,
  type Decay,
  EFFECTS,
  type Effect,
  type Fired,
  fire,
  type Rule,
  type Stack,
  TRIGGERS,
  type Trigger,
} from './rules';

export const TOOL_ID = 'status-stacks';
export const SHAPES = ['circle', 'hex', 'diamond', 'shield', 'square'] as const;
export type Outline = (typeof SHAPES)[number];
export const MAX_KINDS = 24;
export const MAX_CHARS = 12;
export const MAX_LOG = 200;
export interface Kind extends Rule {
  id: string;
  name: string;
  emblem: EmblemId;
  color: string;
  note: string;
}
export interface Char extends Body {
  id: string;
  name: string;
  stacks: Record<string, Stack>;
}
export interface StackDoc {
  title: string;
  shape: Outline;
  /** 圖示上要不要寫數字 */
  numbers: 'both' | 'power' | 'none';
  kinds: Kind[];
  chars: Char[];
  round: number;
  log: string[];
}
export const uid = (): string => Math.random().toString(36).slice(2, 10);
export const newKind = (): Kind => ({
  id: uid(),
  name: '新的狀態',
  emblem: 'star5',
  color: '#7f8894',
  note: '',
  trigger: 'end',
  effect: 'hurt',
  decay: 'one',
});
export const newChar = (): Char => ({
  id: uid(),
  name: '新的角色',
  hp: 30,
  hpMax: 30,
  mind: 0,
  mindMin: -45,
  mindMax: 45,
  stacks: {},
});
const kind = (
  id: string,
  name: string,
  emblem: EmblemId,
  color: string,
  trigger: Trigger,
  effect: Effect,
  decay: Decay,
  note: string,
): Kind => ({ id, name, emblem, color, trigger, effect, decay, note });
export const initialDoc = (): StackDoc => ({
  title: '港口夜戰',
  shape: 'hex',
  numbers: 'both',
  kinds: [
    kind(
      'burn',
      '燒傷',
      'flame',
      '#d5552c',
      'end',
      'hurt',
      'one',
      '回合結束時受到等於強度的傷害。',
    ),
    kind(
      'bleed',
      '流血',
      'drop',
      '#a8202f',
      'act',
      'hurt',
      'one',
      '每次出手時受到等於強度的傷害。',
    ),
    kind(
      'rupture',
      '破裂',
      'lightning',
      '#2f9a86',
      'hit',
      'hurt',
      'one',
      '被打中時多受到等於強度的傷害。',
    ),
    kind(
      'gloom',
      '低落',
      'crescent',
      '#45619f',
      'hit',
      'mind',
      'one',
      '被打中時失去等於強度的理智。',
    ),
    kind('quake', '震盪', 'bell', '#b9862f', 'none', 'note', 'keep', '被引爆時，整個人站不穩。'),
    kind('focus', '專注', 'eye', '#6f8f3a', 'end', 'note', 'half', '強度越高越容易打中要害。'),
    kind(
      'mend',
      '再生',
      'heart',
      '#c2578a',
      'end',
      'heal',
      'one',
      '回合結束時恢復等於強度的體力。',
    ),
    kind('charge', '充能', 'gear', '#7a57c4', 'none', 'note', 'keep', '存起來，放大招的時候用掉。'),
  ],
  chars: [
    {
      ...newChar(),
      id: 'c1',
      name: '阿光',
      hp: 26,
      mind: 12,
      stacks: { bleed: { power: 3, count: 4 }, charge: { power: 1, count: 7 } },
    },
    {
      ...newChar(),
      id: 'c2',
      name: '小夜',
      hp: 19,
      hpMax: 24,
      mind: -8,
      stacks: { gloom: { power: 5, count: 2 }, focus: { power: 4, count: 6 } },
    },
    {
      ...newChar(),
      id: 'c3',
      name: '沒有臉的船長',
      hp: 58,
      hpMax: 80,
      mind: 0,
      stacks: {
        burn: { power: 7, count: 3 },
        rupture: { power: 4, count: 5 },
        quake: { power: 12, count: 2 },
      },
    },
  ],
  round: 3,
  log: [],
});
export function normalize(raw: unknown): StackDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const seen = new Set<string>();
  const idOf = (v: unknown) => {
    let id = asText(v, '', 40);
    if (!id || id.startsWith('__') || seen.has(id)) id = uid();
    seen.add(id);
    return id;
  };
  const kinds = Array.isArray(d.kinds)
    ? asArray(d.kinds)
        .slice(0, MAX_KINDS)
        .map((v): Kind => {
          const k = asRecord(v);
          return {
            id: idOf(k.id),
            name: asText(k.name, '', 8),
            emblem: asOneOf(k.emblem, EMBLEM_IDS, 'star5'),
            color: asHex(k.color, '#7f8894'),
            note: asText(k.note, '', 60),
            trigger: asOneOf(k.trigger, TRIGGERS, 'end'),
            effect: asOneOf(k.effect, EFFECTS, 'hurt'),
            decay: asOneOf(k.decay, DECAYS, 'one'),
          };
        })
    : f.kinds;
  const chars = Array.isArray(d.chars)
    ? asArray(d.chars)
        .slice(0, MAX_CHARS)
        .map((v): Char => {
          const c = asRecord(v);
          const hpMax = asInt(c.hpMax, 30, 1, 9999);
          const mindMin = asInt(c.mindMin, -45, -999, 0);
          const mindMax = asInt(c.mindMax, 45, 0, 999);
          const stacks: Record<string, Stack> = {};
          const old = asRecord(c.stacks);
          for (const k of kinds) {
            if (!Object.hasOwn(old, k.id)) continue;
            const s = asRecord(old[k.id]);
            const power = asInt(s.power, 0, 0, 999);
            const count = asInt(s.count, 0, 0, 999);
            if (power && count) stacks[k.id] = { power, count };
          }
          return {
            id: idOf(c.id),
            name: asText(c.name, '', 16),
            hp: asInt(c.hp, hpMax, 0, hpMax),
            hpMax,
            mind: asInt(c.mind, 0, mindMin, mindMax),
            mindMin,
            mindMax,
            stacks,
          };
        })
    : f.chars;
  return {
    title: asText(d.title, f.title, 40),
    shape: asOneOf(d.shape, SHAPES, f.shape),
    numbers: asOneOf(d.numbers, ['both', 'power', 'none'] as const, f.numbers),
    kinds,
    chars,
    round: asInt(d.round, f.round, 1, 999),
    log: asArray(d.log)
      .slice(-MAX_LOG)
      .map((v) => asText(v, '', 300))
      .filter(Boolean),
  };
}
export const tool = createDocTool<StackDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
/** 對一個角色發作（直接改 d）；回傳發生的事 */
export function trigger(d: StackDoc, index: number, when: Trigger): Fired[] {
  const c = d.chars[index];
  if (!c) return [];
  const r = fire(c, c.stacks, d.kinds, when);
  c.hp = r.body.hp;
  c.mind = r.body.mind;
  c.stacks = r.stacks;
  return r.fired;
}
