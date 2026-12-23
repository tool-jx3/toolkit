import { daysIn, MAX_YEAR, MIN_YEAR } from '@/core/civilDate';
import { withPolish } from '@/core/polish';
import { asBool, asInt, asNumber, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';
import { PLACE_IDS } from './places';

export const TOOL_ID = 'sky-almanac';
export interface SkyDoc {
  year: number;
  month: number;
  day: number;
  /** 看幾點（從當地午夜起的分鐘） */
  minute: number;
  /** 城市的 id；custom 用下面的座標 */
  place: string;
  name: string;
  lat: number;
  lng: number;
  /** 和世界協調時間差幾分鐘 */
  offset: number;
  /** 圖上寫農曆 */
  lunar: boolean;
}
export const initialDoc = (): SkyDoc => ({
  year: 1928,
  month: 10,
  day: 28,
  minute: 21 * 60,
  place: 'boston',
  name: '阿卡姆',
  lat: 42.6,
  lng: -70.8,
  offset: -300,
  lunar: false,
});
export function normalize(raw: unknown): SkyDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const year = asInt(d.year, f.year, MIN_YEAR, MAX_YEAR);
  const month = asInt(d.month, f.month, 1, 12);
  return {
    year,
    month,
    day: asInt(d.day, 1, 1, daysIn(year, month)),
    minute: asInt(d.minute, f.minute, 0, 1439),
    place: asOneOf(d.place, [...PLACE_IDS, 'custom'], f.place),
    name: asText(d.name, f.name, 20),
    lat: Math.round(asNumber(d.lat, f.lat, -89, 89) * 100) / 100,
    lng: Math.round(asNumber(d.lng, f.lng, -180, 180) * 100) / 100,
    offset: asInt(d.offset, f.offset, -720, 840),
    lunar: asBool(d.lunar, f.lunar),
  };
}
export const tool = createDocTool(
  withPolish<SkyDoc>({ id: TOOL_ID, initial: initialDoc, normalize }),
);
