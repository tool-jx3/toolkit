/** 訓練表與紀錄的資料。規格 docs/refactor/specs/gym-plan.md */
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
import { type Clip, clipOf } from '../catalog';
import { isHold, isTimed } from '../howto';
import {
  type Day,
  GOALS,
  type Goal,
  type Item,
  KITS,
  type KitId,
  MAX_DAYS,
  MAX_ITEMS,
  MIN_DAYS,
  makePlan,
  slotOf,
  swapFor,
} from './program';
import { LEVELS, type Me, oneRep, UNITS, type Unit } from './weights';

export const TOOL_ID = 'gym-plan';
export const MAX_LOG = 3000;
/** 做過的一組 */
export interface Entry {
  id: string;
  clip: string;
  /** YYYY-MM-DD */
  date: string;
  /** 公斤；0＝沒有拿重量 */
  kg: number;
  /** 幾下，或撐了幾秒 */
  n: number;
}
export interface PlanDoc {
  title: string;
  days: number;
  kit: KitId;
  goal: Goal;
  /** 換一批動作 */
  turn: number;
  plan: Day[];
  me: Me;
  /** 訓練表上寫啞鈴從多重開始 */
  hints: boolean;
  unit: Unit;
  /** 印出來的表有沒有動作的圖 */
  pictures: boolean;
  log: Entry[];
  /** 這裡沒有的動作（gym-toolkit 的瑜珈、皮拉提斯、伸展）：同一個網域共用這份存檔，原樣留著 */
  kept?: Kept;
}
/** 看不懂的紀錄與訓練表裡的動作；day 是那一天的 id */
export interface Kept {
  log: unknown[];
  items: { day: string; item: unknown }[];
}
export const uid = (): string => Math.random().toString(36).slice(2, 10);

const settings = {
  title: '',
  days: 3,
  kit: 'dumbbell' as KitId,
  goal: 'muscle' as Goal,
  turn: 0,
};
export const initialDoc = (): PlanDoc => ({
  ...settings,
  plan: makePlan(settings, [], uid),
  me: { sex: 'male', level: 'new', weight: 65, height: 170 },
  hints: false,
  unit: 'kg',
  pictures: true,
  log: [],
});

export const isDate = (v: unknown): v is string =>
  typeof v === 'string' &&
  /^\d{4}-\d\d-\d\d$/.test(v) &&
  !Number.isNaN(Date.parse(`${v}T00:00:00Z`));
const idOf = (v: unknown, used: Set<string>): string => {
  const id = asText(v, '', 20);
  const mine = id && !used.has(id) ? id : uid();
  used.add(mine);
  return mine;
};
function tidyDay(raw: unknown, used: Set<string>): Day {
  const r = asRecord(raw);
  return {
    id: idOf(r.id, used),
    name: asText(r.name, '', 12),
    items: asArray(r.items)
      .slice(0, MAX_ITEMS)
      .flatMap((v): Item[] => {
        const x = asRecord(v);
        const c = clipOf(asText(x.clip, '', 80));
        return c
          ? [
              {
                id: idOf(x.id, used),
                clip: c.id,
                pick: asBool(x.pick, false),
                own: asText(x.own, '', 30),
              },
            ]
          : [];
      }),
  };
}
const strange = (v: unknown): boolean => {
  const id = asText(asRecord(v).clip, '', 80);
  return id !== '' && !clipOf(id);
};
function keptOf(r: Record<string, unknown>): Kept | undefined {
  const old = asRecord(r.kept);
  const log = [...asArray(old.log), ...asArray(r.log).filter(strange)].slice(-MAX_LOG);
  const items = [
    ...asArray(old.items).flatMap((v) => {
      const x = asRecord(v);
      return strange(x.item) ? [{ day: asText(x.day, '', 20), item: x.item }] : [];
    }),
    ...asArray(r.plan).flatMap((v) => {
      const day = asRecord(v);
      return asArray(day.items)
        .filter(strange)
        .map((item) => ({ day: asText(day.id, '', 20), item }));
    }),
  ].slice(0, MAX_DAYS * MAX_ITEMS);
  return log.length || items.length ? { log, items } : undefined;
}
export function normalize(raw: unknown): PlanDoc {
  const r = asRecord(raw);
  const kept = keptOf(r);
  const d = initialDoc();
  const me = asRecord(r.me);
  const used = new Set<string>();
  const plan = asArray(r.plan)
    .slice(0, MAX_DAYS)
    .map((v) => tidyDay(v, used));
  const head = {
    days: asInt(r.days, d.days, MIN_DAYS, MAX_DAYS),
    kit: asOneOf(r.kit, KITS, d.kit),
    goal: asOneOf(r.goal, GOALS, d.goal),
    turn: asInt(r.turn, 0, 0, 999),
  };
  return {
    title: asText(r.title, '', 40),
    ...head,
    plan: plan.length === head.days ? plan : makePlan(head, picksOf(plan), uid),
    me: {
      sex: asOneOf(me.sex, ['male', 'female'] as const, d.me.sex),
      level: asOneOf(me.level, LEVELS, d.me.level),
      weight: asNumber(me.weight, d.me.weight, 30, 250),
      height: asNumber(me.height, d.me.height, 120, 230),
    },
    hints: asBool(r.hints, d.hints),
    unit: asOneOf(r.unit, UNITS, d.unit),
    pictures: asBool(r.pictures, d.pictures),
    log: asArray(r.log)
      .slice(-MAX_LOG)
      .flatMap((v): Entry[] => {
        const x = asRecord(v);
        const c = clipOf(asText(x.clip, '', 80));
        const n = asInt(x.n, 0, 0, 7200);
        if (!c || !isDate(x.date) || n < 1) return [];
        return [
          { id: idOf(x.id, used), clip: c.id, date: x.date, kg: asNumber(x.kg, 0, 0, 1000), n },
        ];
      }),
    ...(kept ? { kept } : {}),
  };
}
export const tool = createDocTool<PlanDoc>({ id: TOOL_ID, initial: initialDoc, normalize });

/* ---------- 改訓練表 ---------- */

export const picksOf = (plan: readonly Day[]): Item[] =>
  plan.flatMap((d) => d.items.filter((x) => x.pick));
/** 照現在的設定重排；自己加的留著 */
export function replan(d: PlanDoc): void {
  d.plan = makePlan(d, picksOf(d.plan), uid);
}
/** 加一個動作，傳回哪一天；已經有了就標成自己加的，都滿了是 null */
export function addClip(d: PlanDoc, id: string): string | null {
  const c = clipOf(id);
  if (!c) return null;
  const label = (day: Day) => dayName(day, d.plan.indexOf(day));
  const has = d.plan.find((x) => x.items.some((i) => i.clip === id));
  if (has) {
    has.items.find((i) => i.clip === id)!.pick = true;
    return label(has);
  }
  const slot = slotOf(c);
  const free = d.plan
    .filter((x) => x.items.length < MAX_ITEMS)
    .sort((a, b) => a.items.length - b.items.length);
  const day =
    free.find((x) => x.items.some((i) => slotOf(clipOf(i.clip)!) === slot)) ?? free[0] ?? null;
  if (!day) return null;
  day.items.push({ id: uid(), clip: id, pick: true, own: '' });
  return label(day);
}
export function swapItem(d: PlanDoc, dayId: string, itemId: string): void {
  const day = d.plan.find((x) => x.id === dayId);
  const item = day?.items.find((x) => x.id === itemId);
  if (!day || !item) return;
  const next = swapFor(
    item.clip,
    d.kit,
    day.items.map((x) => x.clip),
  );
  if (next) Object.assign(item, { clip: next, pick: false, own: '' });
}
export const dayName = (d: Pick<Day, 'name'>, i: number): string =>
  `第 ${i + 1} 天${d.name.trim() ? `　${d.name.trim()}` : ''}`;

/* ---------- 紀錄 ---------- */

/** 用秒數記的動作 */
export const bySeconds = (c: Clip): boolean => isHold(c) || isTimed(c);
/** 一組的分數：有重量看「只做一下大約舉多重」，沒有重量看幾下（幾秒） */
export const scoreOf = (e: Pick<Entry, 'kg' | 'n'>, c: Clip): number =>
  e.kg > 0 && !bySeconds(c) ? oneRep(e.kg, e.n) : e.n;
export interface Point {
  date: string;
  score: number;
  entry: Entry;
}
/**
 * 每天最好的一組，日期由早到晚。有拿重量的和沒拿重量的分數不能比：有任何一組有重量，就只看有重量的。
 */
export function bestByDay(log: readonly Entry[], clip: string): Point[] {
  const c = clipOf(clip);
  if (!c) return [];
  const mine = log.filter((e) => e.clip === clip);
  const weighted = !bySeconds(c) && mine.some((e) => e.kg > 0);
  const best = new Map<string, Point>();
  for (const entry of mine) {
    if (weighted && !entry.kg) continue;
    const score = scoreOf(entry, c);
    const last = best.get(entry.date);
    if (!last || score > last.score) best.set(entry.date, { date: entry.date, score, entry });
  }
  return [...best.values()].sort((a, b) => a.date.localeCompare(b.date));
}
/** 記一組，傳回是不是新紀錄（第一次不算） */
export function addEntry(d: PlanDoc, e: Omit<Entry, 'id'>): boolean {
  const before = bestByDay(d.log, e.clip);
  const top = before.length ? Math.max(...before.map((p) => p.score)) : null;
  d.log.push({ ...e, id: uid() });
  if (d.log.length > MAX_LOG) d.log.splice(0, d.log.length - MAX_LOG);
  if (top === null) return false;
  const c = clipOf(e.clip)!;
  /* 第一次加重量、這次沒拿重量：和之前的不能比 */
  if (!bySeconds(c) && e.kg > 0 !== before.some((p) => p.entry.kg > 0)) return false;
  return scoreOf(e, c) > top + 1e-6;
}
/** 最近一次做這個動作：那一天最好的一組 */
export const lastOf = (log: readonly Entry[], clip: string): Entry | null =>
  bestByDay(log, clip).at(-1)?.entry ?? null;
/** 今天（照這台電腦的時區） */
export function today(now = new Date()): string {
  const two = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
}
