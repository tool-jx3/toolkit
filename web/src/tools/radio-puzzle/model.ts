import { asArray, asBool, asInt, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';

export const TOOL_ID = 'radio-puzzle';
export const BANDS = {
  fm: { min: 87.5, max: 108, step: 0.1, digits: 1, unit: 'MHz', width: 0.7, major: 2 },
  am: { min: 530, max: 1610, step: 1, digits: 0, unit: 'kHz', width: 36, major: 100 },
  sw: { min: 5.9, max: 15.9, step: 0.01, digits: 2, unit: 'MHz', width: 0.34, major: 1 },
} as const;
export type Band = keyof typeof BANDS;
export const STATION_KINDS = ['voice', 'morse', 'numbers', 'melody', 'eerie'] as const;
export type StationKind = (typeof STATION_KINDS)[number];
export const MELODIES = ['lullaby', 'carousel', 'dirge', 'custom'] as const;
export const MAX_STATIONS = 12;
export interface Station {
  id: string;
  freq: number;
  name: string;
  kind: StationKind;
  text: string;
  /** 螢幕上看得到內容 */
  caption: boolean;
  melody: (typeof MELODIES)[number];
  notes: string;
}
export interface RadioDoc {
  title: string;
  intro: string;
  band: Band;
  /** 一開始停在哪裡 */
  start: number;
  /** 越小越難找（%） */
  width: number;
  speak: boolean;
  theme: 'wood' | 'army' | 'black';
  stations: Station[];
}
export const uid = (): string => Math.random().toString(36).slice(2, 10);
export const roundFreq = (band: Band, f: number): number => {
  const b = BANDS[band];
  const v = Math.min(b.max, Math.max(b.min, Number.isFinite(f) ? f : b.min));
  return Number((Math.round(v / b.step) * b.step).toFixed(b.digits));
};
export const freqText = (band: Band, f: number): string =>
  `${f.toFixed(BANDS[band].digits)} ${BANDS[band].unit}`;
export const newStation = (band: Band, at: number): Station => ({
  id: uid(),
  freq: roundFreq(band, at),
  name: '',
  kind: 'voice',
  text: '',
  caption: true,
  melody: 'lullaby',
  notes: 'E4 G4 A4 G4 - E4 D4 C4',
});
export const initialDoc = (): RadioDoc => ({
  title: '閣樓的收音機',
  intro: '外殼積滿了灰塵，但旋鈕還轉得動。',
  band: 'fm',
  start: 88,
  width: 100,
  speak: true,
  theme: 'wood',
  stations: [
    {
      ...newStation('fm', 91.3),
      id: 's1',
      name: '北谷漁業電台',
      text: '今晚沿海有濃霧，所有船隻請留在港內。重複，請留在港內。無論聽見什麼，都不要靠近燈塔。',
    },
    {
      ...newStation('fm', 96.8),
      id: 's2',
      name: '',
      kind: 'morse',
      text: 'DOOR 13',
      caption: false,
    },
    {
      ...newStation('fm', 102.4),
      id: 's3',
      name: '數字電台',
      kind: 'numbers',
      text: '4 7 1 9',
      caption: false,
    },
    { ...newStation('fm', 105.9), id: 's4', kind: 'eerie', text: '你終於找到我了。' },
  ],
});
export function normalize(raw: unknown): RadioDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  if (!Array.isArray(d.stations)) return f;
  const band = asOneOf(d.band, Object.keys(BANDS) as Band[], 'fm');
  const seen = new Set<string>();
  return {
    title: asText(d.title, f.title, 40),
    intro: asText(d.intro, f.intro, 300),
    band,
    start: roundFreq(band, Number(d.start)),
    width: asInt(d.width, 100, 30, 200),
    speak: asBool(d.speak, true),
    theme: asOneOf(d.theme, ['wood', 'army', 'black'] as const, 'wood'),
    stations: asArray(d.stations)
      .slice(0, MAX_STATIONS)
      .map((v): Station => {
        const s = asRecord(v);
        let id = asText(s.id, '', 40) || uid();
        if (seen.has(id)) id = uid();
        seen.add(id);
        return {
          id,
          freq: roundFreq(band, Number(s.freq)),
          name: asText(s.name, '', 30),
          kind: asOneOf(s.kind, STATION_KINDS, 'voice'),
          text: asText(s.text, '', 400),
          caption: asBool(s.caption, true),
          melody: asOneOf(s.melody, MELODIES, 'lullaby'),
          notes: asText(s.notes, '', 300),
        };
      }),
  };
}
export const tool = createDocTool<RadioDoc>({ id: TOOL_ID, initial: initialDoc, normalize });

/** 換波段：每一台搬到新刻度上同樣的比例 */
export function changeBand(d: RadioDoc, to: Band): void {
  const [a, b] = [BANDS[d.band], BANDS[to]];
  const move = (f: number) =>
    roundFreq(to, b.min + ((f - a.min) / (a.max - a.min)) * (b.max - b.min));
  for (const s of d.stations) s.freq = move(s.freq);
  d.start = move(d.start);
  d.band = to;
}
/** 兩台太近、會聽到混在一起 */
export function tooClose(d: RadioDoc): [Station, Station] | null {
  const list = [...d.stations].sort((a, b) => a.freq - b.freq);
  const w = (BANDS[d.band].width * d.width) / 100;
  for (let i = 1; i < list.length; i++)
    if (list[i]!.freq - list[i - 1]!.freq < w) return [list[i - 1]!, list[i]!];
  return null;
}
