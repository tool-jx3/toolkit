/** 3D 建模用語圖解的文件（規格第 2 節）：調過的數值、收藏、步驟清單、共通規則、測驗成績。 */
import {
  asArray,
  asBool,
  asInt,
  asNumber,
  asOneOf,
  asRecord,
  asText,
  createDocTool,
} from '@/core/storage';
import type { Recipe } from './recipes';
import { CATS, type CatId, type Term, termOf } from './terms';

export const TOOL_ID = 'modeling-terms';
export const MAX_STEPS = 24;

export const APPS = ['any', 'blender', 'maya', 'three'] as const;
export type AppId = (typeof APPS)[number];
export const UNITS = ['m', 'cm', 'mm'] as const;
export type Unit = (typeof UNITS)[number];
export const UPS = ['auto', 'z', 'y'] as const;
export type Up = (typeof UPS)[number];
export const ORIGINS = ['floor', 'center', 'free'] as const;
export type Origin = (typeof ORIGINS)[number];
export const NAMINGS = ['en', 'zh', 'free'] as const;
export type Naming = (typeof NAMINGS)[number];
export const MOVES = ['still', 'sway', 'turn'] as const;
export type Move = (typeof MOVES)[number];

export type StepText = 'on' | 'how' | 'num' | 'done';
export interface Step extends Record<StepText, string> {
  id: string;
  term: string;
}
export interface Rules {
  unit: Unit;
  up: Up;
  origin: Origin;
  naming: Naming;
  /** 零件分開、可以各自移動 */
  parts: boolean;
  /** 不要多做我沒說的東西 */
  only: boolean;
  /** 每做完一步先停下來 */
  pause: boolean;
  /** 做完回報尺寸與面數 */
  report: boolean;
  extra: string;
}
export type Values = Record<string, number>;
export interface ModelDoc {
  app: AppId;
  /** 單一用語的指令要不要附上共通規則、常見的錯 */
  withRules: boolean;
  withTrap: boolean;
  values: Record<string, Values>;
  /** 自己的對象（取代示範的對象） */
  subjects: Record<string, string>;
  stars: string[];
  learned: string[];
  goal: string;
  steps: Step[];
  rules: Rules;
  /** 每一類答對幾題、答過幾題 */
  scores: Partial<Record<CatId, [number, number]>>;
  move: Move;
  backdrop: boolean;
}

export const initialRules = (): Rules => ({
  unit: 'm',
  up: 'auto',
  origin: 'floor',
  naming: 'en',
  parts: true,
  only: true,
  pause: false,
  report: true,
  extra: '',
});
export const initialDoc = (): ModelDoc => ({
  app: 'any',
  withRules: false,
  withTrap: true,
  values: {},
  subjects: {},
  stars: [],
  learned: [],
  goal: '',
  steps: [],
  rules: initialRules(),
  scores: {},
  move: 'still',
  backdrop: true,
});

const ids = (v: unknown): string[] => [
  ...new Set(asArray(v).filter((x): x is string => typeof x === 'string' && !!termOf(x))),
];
export function normalize(raw: unknown): ModelDoc {
  const d = asRecord(raw);
  const base = initialDoc();
  const values: ModelDoc['values'] = {};
  for (const [id, v] of Object.entries(asRecord(d.values))) {
    const own = asRecord(v);
    const kept: Values = {};
    for (const k of termOf(id)?.knobs ?? [])
      if (k.id in own) kept[k.id] = asNumber(own[k.id], k.value, k.min, k.max);
    if (Object.keys(kept).length) values[id] = kept;
  }
  const subjects: ModelDoc['subjects'] = {};
  for (const [id, v] of Object.entries(asRecord(d.subjects)))
    if (termOf(id) && typeof v === 'string' && v) subjects[id] = v.slice(0, 200);
  const seen = new Set<string>();
  const steps = asArray(d.steps)
    .slice(0, MAX_STEPS)
    .flatMap((x, i): Step[] => {
      const s = asRecord(x);
      const term = asText(s.term, '', 60);
      if (!termOf(term)) return [];
      let id = asText(s.id, '', 40) || `s${i}`;
      while (seen.has(id)) id += 'x';
      seen.add(id);
      return [
        {
          id,
          term,
          on: asText(s.on, '', 300),
          how: asText(s.how, '', 600),
          num: asText(s.num, '', 400),
          done: asText(s.done, '', 400),
        },
      ];
    });
  const r = asRecord(d.rules);
  const b = base.rules;
  const scores: ModelDoc['scores'] = {};
  const old = asRecord(d.scores);
  for (const { id } of CATS) {
    const [a, n] = asArray(old[id]);
    const all = asInt(n, 0, 0, 99999);
    if (all) scores[id] = [asInt(a, 0, 0, all), all];
  }
  return {
    app: asOneOf(d.app, APPS, base.app),
    withRules: asBool(d.withRules, base.withRules),
    withTrap: asBool(d.withTrap, base.withTrap),
    values,
    subjects,
    stars: ids(d.stars),
    learned: ids(d.learned),
    goal: asText(d.goal, '', 600),
    steps,
    rules: {
      unit: asOneOf(r.unit, UNITS, b.unit),
      up: asOneOf(r.up, UPS, b.up),
      origin: asOneOf(r.origin, ORIGINS, b.origin),
      naming: asOneOf(r.naming, NAMINGS, b.naming),
      parts: asBool(r.parts, b.parts),
      only: asBool(r.only, b.only),
      pause: asBool(r.pause, b.pause),
      report: asBool(r.report, b.report),
      extra: asText(r.extra, '', 1000),
    },
    scores,
    move: asOneOf(d.move, MOVES, base.move),
    backdrop: asBool(d.backdrop, base.backdrop),
  };
}

export const tool = createDocTool<ModelDoc>({
  id: TOOL_ID,
  version: 1,
  initial: initialDoc,
  normalize,
});

/** 這個用語現在的數值（沒調過的用預設） */
export function valuesOf(d: Pick<ModelDoc, 'values'>, t: Term): Values {
  const own = d.values[t.id] ?? {};
  return Object.fromEntries((t.knobs ?? []).map((k) => [k.id, own[k.id] ?? k.value]));
}
const decimals = (n: number): string => String(Math.round(n * 1000) / 1000);
/** 把 {id} 換成調好的數值 */
export const fillNumbers = (text: string, v: Values): string =>
  text.replace(/\{(\w+)\}/g, (_, k: string) => decimals(v[k] ?? 0));

let made = 0;
export const newId = (): string => `s${Date.now().toString(36)}${(made++).toString(36)}`;
/** 把一個用語變成一個步驟（帶著現在的對象和數值） */
export function stepFrom(d: Pick<ModelDoc, 'values' | 'subjects'>, t: Term): Step {
  return {
    id: newId(),
    term: t.id,
    on: d.subjects[t.id]?.trim() || t.on,
    how: t.how,
    num: fillNumbers(t.num, valuesOf(d, t)),
    done: t.done,
  };
}
export const stepsOf = (r: Recipe): Step[] =>
  r.lines.map(([term, on, how, num, done]) => ({ id: newId(), term, on, how, num, done }));
