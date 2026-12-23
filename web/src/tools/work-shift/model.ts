import { type AssetImageRef, createAssetStore } from '@/core/assets';
import {
  asArray,
  asBool,
  asHex,
  asInt,
  asNumber,
  asOneOf,
  asRecord,
  asText,
  createDocTool,
} from '@/core/storage';
import { createRandom } from '@/core/timeline/random';
import { EMBLEM_IDS, type EmblemId } from '@/core/vector/emblems';
import { asImageRef } from '@/ui/DocImage';
import { gradeOf, runShift, type Shift, type WorkSpec } from './rules';

export const TOOL_ID = 'work-shift';
export const assets = createAssetStore(TOOL_ID);
export const WORKS = [0, 1, 2, 3] as const;
export const MAX_RUNS = 60;
export interface Work {
  name: string;
  rate: number;
  color: string;
  emblem: EmblemId;
}
export interface Run {
  work: number;
  who: string;
  seed: number;
  /** 作業之前先重新收容（計數器回滿） */
  reset: boolean;
}
export interface ShiftDoc {
  code: string;
  name: string;
  note: string;
  color: string;
  emblem: EmblemId;
  image: AssetImageRef | null;
  works: Work[];
  boxes: number;
  good: number;
  fair: number;
  hurtMin: number;
  hurtMax: number;
  hurtName: string;
  limit: number;
  counter: number;
  /** 三種結果讓計數器加減多少 */
  onGood: number;
  onFair: number;
  onBad: number;
  breach: string;
  /** 玩家的目標（格） */
  goal: number;
  /** 玩家看不看得到成功率 */
  showRate: boolean;
  who: string;
  pick: number;
  runs: Run[];
  pace: number;
}
export const initialDoc = (): ShiftDoc => ({
  code: 'K-02-31',
  name: '守夜的鹿角',
  note: '燈熄滅之後會自己換位置。被它看著的人會忘記閉上眼睛。',
  color: '#d9742f',
  emblem: 'stag',
  image: null,
  works: [
    { name: '餵食', rate: 60, color: '#c9483f', emblem: 'wheat' },
    { name: '觀察', rate: 75, color: '#d8b23c', emblem: 'eye' },
    { name: '交談', rate: 45, color: '#8d5fc0', emblem: 'bell' },
    { name: '壓制', rate: 30, color: '#3f8fc4', emblem: 'gate' },
  ],
  boxes: 16,
  good: 12,
  fair: 8,
  hurtMin: 1,
  hurtMax: 3,
  hurtName: '精神傷害',
  limit: 20,
  counter: 2,
  onGood: 1,
  onFair: 0,
  onBad: -1,
  breach: '走廊的燈一盞一盞熄滅。鹿角的影子長到了樓梯口，而且沒有要停下來的意思。',
  goal: 40,
  showRate: true,
  who: '小夜',
  pick: 1,
  runs: [{ work: 1, who: '小夜', seed: 4, reset: false }],
  pace: 1,
});
export function normalize(raw: unknown): ShiftDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const works = asArray(d.works);
  return {
    code: asText(d.code, f.code, 20),
    name: asText(d.name, f.name, 24),
    note: asText(d.note, f.note, 200),
    color: asHex(d.color, f.color),
    emblem: asOneOf(d.emblem, EMBLEM_IDS, f.emblem),
    image: asImageRef(d.image),
    works: f.works.map((w, i) => {
      const v = asRecord(works[i]);
      return {
        name: asText(v.name, w.name, 8),
        rate: asInt(v.rate, w.rate, 0, 100),
        color: asHex(v.color, w.color),
        emblem: asOneOf(v.emblem, EMBLEM_IDS, w.emblem),
      };
    }),
    boxes: asInt(d.boxes, f.boxes, 5, 30),
    good: asInt(d.good, f.good, 0, 30),
    fair: asInt(d.fair, f.fair, 0, 30),
    hurtMin: asInt(d.hurtMin, f.hurtMin, 0, 20),
    hurtMax: asInt(d.hurtMax, f.hurtMax, 0, 20),
    hurtName: asText(d.hurtName, f.hurtName, 8),
    limit: asInt(d.limit, f.limit, 0, 300),
    counter: asInt(d.counter, f.counter, 1, 6),
    onGood: asInt(d.onGood, f.onGood, -3, 3),
    onFair: asInt(d.onFair, f.onFair, -3, 3),
    onBad: asInt(d.onBad, f.onBad, -3, 3),
    breach: asText(d.breach, f.breach, 300),
    goal: asInt(d.goal, f.goal, 0, 999),
    showRate: asBool(d.showRate, f.showRate),
    who: asText(d.who, f.who, 12),
    pick: asInt(d.pick, f.pick, 0, 3),
    runs: Array.isArray(d.runs)
      ? asArray(d.runs)
          .slice(-MAX_RUNS)
          .map((v): Run => {
            const r = asRecord(v);
            return {
              work: asInt(r.work, 0, 0, 3),
              who: asText(r.who, '', 12),
              seed: asInt(r.seed, 1, 1, 999999),
              reset: asBool(r.reset, false),
            };
          })
      : f.runs,
    pace: asNumber(d.pace, f.pace, 0.5, 2),
  };
}
export const tool = createDocTool<ShiftDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
export const imageIds = (d: ShiftDoc) => [d.image?.id];
export const specOf = (d: ShiftDoc, work: number): WorkSpec => ({
  boxes: d.boxes,
  rate: d.works[work]!.rate,
  hurtMin: Math.min(d.hurtMin, d.hurtMax),
  hurtMax: Math.max(d.hurtMin, d.hurtMax),
  limit: d.limit,
});
export interface Played {
  run: Run;
  shift: Shift;
  grade: 0 | 1 | 2;
  /** 作業前、後的計數器 */
  before: number;
  after: number;
  /** 到這一次為止總共幾格 */
  total: number;
}
/** 把紀錄重跑一次：計數器、總共拿到幾格 */
export function played(d: ShiftDoc): Played[] {
  let counter = d.counter;
  let total = 0;
  return d.runs.map((run) => {
    if (run.reset || counter <= 0) counter = d.counter;
    const shift = runShift(specOf(d, run.work), createRandom(`shift-${run.seed}`).next);
    const grade = gradeOf(shift.got, d.good, d.fair);
    const before = counter;
    counter = Math.min(d.counter, Math.max(0, counter + [d.onBad, d.onFair, d.onGood][grade]!));
    total += shift.got;
    return { run, shift, grade, before, after: counter, total };
  });
}
