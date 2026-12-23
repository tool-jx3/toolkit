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

export const TOOL_ID = 'instrument-screen';
export const KINDS = ['vital', 'radar', 'strip'] as const;
export type Kind = (typeof KINDS)[number];
export const RHYTHMS = ['normal', 'fast', 'slow', 'skip', 'vf', 'flat'] as const;
export type Rhythm = (typeof RHYTHMS)[number];
export interface VitalEvent {
  id: string;
  at: number;
  rhythm: Rhythm;
  rate: number;
  spo2: number;
  high: number;
  low: number;
}
export interface Blip {
  id: string;
  name: string;
  /** 度，正北是 0、順時針 */
  angle: number;
  /** 0～100：離中心多遠（% ） */
  dist: number;
  toAngle: number;
  toDist: number;
  /** 幾秒之後才出現 */
  at: number;
  size: number;
}
export interface StripEvent {
  id: string;
  at: number;
  /** 0～100 */
  power: number;
  label: string;
}
export interface ScreenDoc {
  kind: Kind;
  duration: number;
  vital: {
    name: string;
    bed: string;
    color: string;
    alarm: boolean;
    events: VitalEvent[];
  };
  radar: {
    title: string;
    color: string;
    /** 一圈幾秒 */
    turn: number;
    /** 最外圈代表多遠 */
    range: number;
    unit: string;
    /** 中心叫什麼 */
    center: string;
    blips: Blip[];
    note: string;
  };
  strip: {
    title: string;
    mode: 'lie' | 'quake';
    ink: string;
    /** 平常的抖動 */
    noise: number;
    events: StripEvent[];
  };
}
export const MAX_ROWS = 20;
export const uid = (): string => Math.random().toString(36).slice(2, 10);
export const RATE: Record<Rhythm, number> = {
  normal: 76,
  fast: 148,
  slow: 38,
  skip: 72,
  vf: 0,
  flat: 0,
};
export const newVital = (at = 0, rhythm: Rhythm = 'normal'): VitalEvent => ({
  id: uid(),
  at,
  rhythm,
  rate: RATE[rhythm],
  spo2: rhythm === 'flat' ? 0 : rhythm === 'vf' ? 71 : 98,
  high: rhythm === 'flat' ? 0 : 118,
  low: rhythm === 'flat' ? 0 : 76,
});
export const newBlip = (): Blip => ({
  id: uid(),
  name: '',
  angle: 40,
  dist: 90,
  toAngle: 40,
  toDist: 40,
  at: 0,
  size: 6,
});
export const newStrip = (at = 2): StripEvent => ({ id: uid(), at, power: 50, label: '' });
export const initialDoc = (): ScreenDoc => ({
  kind: 'vital',
  duration: 12,
  vital: {
    name: '林美惠',
    bed: '3 號床',
    color: '#4dff88',
    alarm: true,
    events: [
      { ...newVital(0), id: 'v1' },
      { ...newVital(4, 'fast'), id: 'v2', spo2: 91, high: 164, low: 102 },
      { ...newVital(7, 'vf'), id: 'v3', high: 62, low: 31 },
      { ...newVital(9.5, 'flat'), id: 'v4' },
    ],
  },
  radar: {
    title: '深潛艇「鸚鵡螺」・聲納',
    color: '#54ff9a',
    turn: 3,
    range: 800,
    unit: '公尺',
    center: '本艦',
    blips: [
      {
        ...newBlip(),
        id: 'b1',
        name: '沉船',
        angle: 210,
        dist: 58,
        toAngle: 210,
        toDist: 58,
        size: 9,
      },
      {
        ...newBlip(),
        id: 'b2',
        name: '？',
        angle: 48,
        dist: 96,
        toAngle: 70,
        toDist: 16,
        at: 2,
        size: 13,
      },
    ],
    note: '',
  },
  strip: {
    title: '第 27 號受測者',
    mode: 'lie',
    ink: '#1f3f9c',
    noise: 25,
    events: [
      { ...newStrip(1.6), id: 's1', power: 8, label: '你叫陳文雄？' },
      { ...newStrip(4.4), id: 's2', power: 20, label: '昨晚你在家？' },
      { ...newStrip(7.4), id: 's3', power: 95, label: '井裡的人是誰？' },
    ],
  },
});
const rows = <T extends { id: string }>(
  raw: unknown,
  back: T[],
  read: (r: Record<string, unknown>) => T,
): T[] => {
  if (!Array.isArray(raw)) return back;
  const seen = new Set<string>();
  return asArray(raw)
    .slice(0, MAX_ROWS)
    .map((v) => {
      const x = read(asRecord(v));
      if (!x.id || seen.has(x.id)) x.id = uid();
      seen.add(x.id);
      return x;
    });
};
export function normalize(raw: unknown): ScreenDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const v = asRecord(d.vital);
  const r = asRecord(d.radar);
  const s = asRecord(d.strip);
  return {
    kind: asOneOf(d.kind, KINDS, f.kind),
    duration: asInt(d.duration, f.duration, 3, 30),
    vital: {
      name: asText(v.name, f.vital.name, 24),
      bed: asText(v.bed, f.vital.bed, 24),
      color: asHex(v.color, f.vital.color),
      alarm: asBool(v.alarm, true),
      events: rows(v.events, f.vital.events, (e) => ({
        id: asText(e.id, '', 40),
        at: asNumber(e.at, 0, 0, 30),
        rhythm: asOneOf(e.rhythm, RHYTHMS, 'normal'),
        rate: asInt(e.rate, 76, 0, 300),
        spo2: asInt(e.spo2, 98, 0, 100),
        high: asInt(e.high, 118, 0, 300),
        low: asInt(e.low, 76, 0, 300),
      })),
    },
    radar: {
      title: asText(r.title, f.radar.title, 40),
      color: asHex(r.color, f.radar.color),
      turn: asNumber(r.turn, f.radar.turn, 1, 10),
      range: asInt(r.range, f.radar.range, 1, 100000),
      unit: asText(r.unit, f.radar.unit, 8),
      center: asText(r.center, f.radar.center, 12),
      blips: rows(r.blips, f.radar.blips, (b) => ({
        id: asText(b.id, '', 40),
        name: asText(b.name, '', 16),
        angle: asInt(b.angle, 40, 0, 359),
        dist: asInt(b.dist, 90, 0, 100),
        toAngle: asInt(b.toAngle, 40, 0, 359),
        toDist: asInt(b.toDist, 40, 0, 100),
        at: asNumber(b.at, 0, 0, 30),
        size: asInt(b.size, 6, 3, 24),
      })),
      note: asText(r.note, '', 60),
    },
    strip: {
      title: asText(s.title, f.strip.title, 40),
      mode: asOneOf(s.mode, ['lie', 'quake'] as const, 'lie'),
      ink: asHex(s.ink, f.strip.ink),
      noise: asInt(s.noise, f.strip.noise, 0, 100),
      events: rows(s.events, f.strip.events, (e) => ({
        id: asText(e.id, '', 40),
        at: asNumber(e.at, 2, 0, 30),
        power: asInt(e.power, 50, 0, 100),
        label: asText(e.label, '', 24),
      })),
    },
  };
}
export const tool = createDocTool<ScreenDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
