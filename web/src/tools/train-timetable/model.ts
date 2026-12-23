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

export const TOOL_ID = 'train-timetable';
export interface Station {
  id: string;
  name: string;
  /** 從上一站開過來要幾分鐘（第一站不看） */
  run: number;
}
export const DIRS = ['both', 'down', 'up'] as const;
export type ServiceDir = (typeof DIRS)[number];
export interface Service {
  id: string;
  name: string;
  color: string;
  dir: ServiceDir;
  first: string;
  last: string;
  /** 幾分鐘一班 */
  every: number;
  /** 不停的站 */
  skips: string[];
}
export interface Change {
  id: string;
  /** 車次 */
  no: string;
  delay: number;
  cancel: boolean;
  note: string;
}
export const VIEWS = ['board', 'hours', 'table', 'graph'] as const;
export type View = (typeof VIEWS)[number];
export interface TrainDoc {
  line: string;
  company: string;
  color: string;
  stations: Station[];
  services: Service[];
  changes: Change[];
  /** 每一站停幾分鐘 */
  dwell: number;
  view: View;
  /** 看板、車站時刻表是哪一站；null＝第一站 */
  station: string | null;
  now: string;
  /** 時刻表、運行圖的範圍（幾點） */
  from: number;
  to: number;
  dir: 'down' | 'up';
  boardStyle: 'flap' | 'led';
  ask: { from: string | null; to: string | null; at: string };
}
export const MAX_STATIONS = 24;
export const MAX_SERVICES = 8;
export const uid = (): string => Math.random().toString(36).slice(2, 10);
export const newStation = (): Station => ({ id: uid(), name: '', run: 5 });
export const newService = (): Service => ({
  id: uid(),
  name: '加班車',
  color: '#7a5cc2',
  dir: 'down',
  first: '23:30',
  last: '23:30',
  every: 60,
  skips: [],
});
export const newChange = (): Change => ({ id: uid(), no: '', delay: 0, cancel: false, note: '' });
const st = (id: string, name: string, run: number): Station => ({ id, name, run });
export const initialDoc = (): TrainDoc => ({
  line: '北谷支線',
  company: '中央鐵路',
  color: '#1f5f8b',
  stations: [
    st('s1', '霧港', 1),
    st('s2', '舊碼頭', 4),
    st('s3', '白石', 7),
    st('s4', '林家莊', 6),
    st('s5', '啞巴山', 11),
    st('s6', '北谷', 9),
    st('s7', '井底', 8),
  ],
  services: [
    {
      id: 'v1',
      name: '普通車',
      color: '#2f7d4f',
      dir: 'both',
      first: '06:10',
      last: '22:10',
      every: 60,
      skips: [],
    },
    {
      id: 'v2',
      name: '快車',
      color: '#c2502e',
      dir: 'both',
      first: '07:35',
      last: '19:35',
      every: 120,
      skips: ['s2', 's4', 's5'],
    },
    {
      id: 'v3',
      name: '末班車',
      color: '#4b3a86',
      dir: 'down',
      first: '23:27',
      last: '23:27',
      every: 60,
      skips: ['s3'],
    },
  ],
  changes: [
    { id: 'c1', no: '213', delay: 0, cancel: true, note: '' },
    { id: 'c2', no: '133', delay: 18, cancel: false, note: '' },
  ],
  dwell: 1,
  view: 'board',
  station: null,
  now: '18:00',
  from: 18,
  to: 24,
  dir: 'down',
  boardStyle: 'flap',
  ask: { from: 's1', to: 's6', at: '21:15' },
});
export function normalize(raw: unknown): TrainDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const ids = <T extends { id: string }>(
    v: unknown,
    back: T[],
    max: number,
    read: (r: Record<string, unknown>) => T,
  ): T[] => {
    if (!Array.isArray(v)) return back;
    const seen = new Set<string>();
    return asArray(v)
      .slice(0, max)
      .map((x) => {
        const r = read(asRecord(x));
        if (!r.id || seen.has(r.id)) r.id = uid();
        seen.add(r.id);
        return r;
      });
  };
  const stations = ids(d.stations, f.stations, MAX_STATIONS, (r) => ({
    id: asText(r.id, '', 40),
    name: asText(r.name, '', 12),
    run: asInt(r.run, 5, 1, 600),
  }));
  const has = (v: unknown) =>
    typeof v === 'string' && stations.some((s) => s.id === v) ? v : null;
  const ask = asRecord(d.ask);
  const from = asInt(d.from, f.from, 0, 27);
  return {
    line: asText(d.line, f.line, 20),
    company: asText(d.company, f.company, 20),
    color: asHex(d.color, f.color),
    stations,
    services: ids(d.services, f.services, MAX_SERVICES, (r) => ({
      id: asText(r.id, '', 40),
      name: asText(r.name, '', 10),
      color: asHex(r.color, '#2f7d4f'),
      dir: asOneOf(r.dir, DIRS, 'both'),
      first: asText(r.first, '06:00', 8),
      last: asText(r.last, '22:00', 8),
      every: asInt(r.every, 60, 5, 1440),
      skips: asArray(r.skips).filter((x): x is string => !!has(x)),
    })),
    changes: ids(d.changes, f.changes, 30, (r) => ({
      id: asText(r.id, '', 40),
      no: asText(r.no, '', 8),
      delay: asInt(r.delay, 0, 0, 600),
      cancel: asBool(r.cancel, false),
      note: asText(r.note, '', 20),
    })),
    dwell: asInt(d.dwell, f.dwell, 0, 10),
    view: asOneOf(d.view, VIEWS, f.view),
    station: has(d.station),
    now: asText(d.now, f.now, 8),
    from,
    to: asInt(d.to, f.to, from + 1, 28),
    dir: asOneOf(d.dir, ['down', 'up'] as const, 'down'),
    boardStyle: asOneOf(d.boardStyle, ['flap', 'led'] as const, 'flap'),
    ask: { from: has(ask.from), to: has(ask.to), at: asText(ask.at, f.ask.at, 8) },
  };
}
export const tool = createDocTool<TrainDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
