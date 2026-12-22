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

export const TOOL_ID = 'progress-clock';
export const KINDS = ['circle', 'bar', 'dots'] as const;
export type ClockKind = (typeof KINDS)[number];
export const MAX_CLOCKS = 24;
export interface Clock {
  id: string;
  name: string;
  kind: ClockKind;
  /** 幾格 */
  size: number;
  value: number;
  color: string;
  note: string;
  gmOnly: boolean;
}
export interface ClockDoc {
  title: string;
  theme: 'paper' | 'dark' | 'none';
  columns: number;
  clocks: Clock[];
}
export const uid = (): string => Math.random().toString(36).slice(2, 10);
export const COLORS = ['#b3261e', '#2f6fb5', '#2f855a', '#c98a12', '#6b46c1', '#0f7f88'];
export const newClock = (i: number): Clock => ({
  id: uid(),
  name: '',
  kind: 'circle',
  size: 6,
  value: 0,
  color: COLORS[i % COLORS.length]!,
  note: '',
  gmOnly: false,
});
export const initialDoc = (): ClockDoc => ({
  title: '',
  theme: 'paper',
  columns: 3,
  clocks: [
    {
      ...newClock(0),
      id: 'c1',
      name: '儀式完成',
      size: 8,
      value: 3,
      note: '填滿時，井底的東西會醒來',
    },
    { ...newClock(1), id: 'c2', name: '說服鎮長', size: 4, value: 1 },
    { ...newClock(3), id: 'c3', name: '船離港', kind: 'bar', size: 6, value: 4 },
    { ...newClock(4), id: 'c4', name: '警察起疑', kind: 'dots', size: 5, value: 2, gmOnly: true },
  ],
});
export function normalize(raw: unknown): ClockDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  if (!Array.isArray(d.clocks)) return f;
  const seen = new Set<string>();
  return {
    title: asText(d.title, '', 40),
    theme: asOneOf(d.theme, ['paper', 'dark', 'none'] as const, f.theme),
    columns: asInt(d.columns, f.columns, 1, 6),
    clocks: asArray(d.clocks)
      .slice(0, MAX_CLOCKS)
      .map((v, i): Clock => {
        const c = asRecord(v);
        const size = asInt(c.size, 6, 2, 24);
        let id = asText(c.id, '', 40) || uid();
        if (seen.has(id)) id = uid();
        seen.add(id);
        return {
          id,
          name: asText(c.name, '', 24),
          kind: asOneOf(c.kind, KINDS, 'circle'),
          size,
          value: asInt(c.value, 0, 0, size),
          color: asHex(c.color, COLORS[i % COLORS.length]!),
          note: asText(c.note, '', 60),
          gmOnly: asBool(c.gmOnly, false),
        };
      }),
  };
}
export const tool = createDocTool<ClockDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
/** 填或退幾格（不會超過） */
export const step = (c: Clock, by: number): void => {
  c.value = Math.min(c.size, Math.max(0, c.value + by));
};
/** 給玩家看的部分 */
export const forPlayers = (d: ClockDoc): ClockDoc => ({
  ...d,
  clocks: d.clocks.filter((c) => !c.gmOnly),
});
