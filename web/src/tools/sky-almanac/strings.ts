import { daysIn, lunar, lunarDay, WEEK, weekday } from '@/core/civilDate';
import type { SkyDoc } from './model';
import { clock, type Day, direction, type Moment, PHASES, phaseIndex, whereOf } from './sky';

export const S = {
  name: '那一天的天空',
  usage: [
    '選好日期和城市，右邊就是那一刻的天空：太陽、月亮在哪個方向、多高、月亮缺哪一邊。',
    '拉「幾點」看不同時間；「下一個滿月」「下一個新月」會跳到那一天。',
    '「整個月」一次看完每天的月相和日出日落，適合決定事件要排在哪天。',
    '城市的時差會照當年的規定，包括日光節約時間；清單上沒有的地方選「自訂」，填座標和時差。',
    '時間以平地、看得到地平線為準，山區和高樓之間會差幾分鐘；星星只是裝飾，不是真的星圖。',
  ],
} as const;
export const dateText = (d: Pick<SkyDoc, 'year' | 'month' | 'day'>): string =>
  `${d.year} 年 ${d.month} 月 ${d.day} 日`;
export const offsetText = (m: number): string => {
  const a = Math.abs(m);
  return `UTC${m < 0 ? '−' : '+'}${Math.floor(a / 60)}${a % 60 ? `:${String(a % 60).padStart(2, '0')}` : ''}`;
};
export const lunarText = (d: Pick<SkyDoc, 'year' | 'month' | 'day'>): string => {
  const l = lunar(d.year, d.month, d.day);
  return `農曆${l.month}${lunarDay(l.day)}`;
};
export const sunLine = (day: Day): string =>
  day.sun === 'up'
    ? '太陽整天不下山'
    : day.sun === 'down'
      ? '太陽整天不出來'
      : `日出 ${clock(day.sunrise)}，日落 ${clock(day.sunset)}`;
export const moonLine = (day: Day): string =>
  day.moon === 'up'
    ? '月亮整天都在天上'
    : day.moon === 'down'
      ? '月亮整天不出來'
      : [
          day.moonrise === null ? '當天沒有月出' : `月出 ${clock(day.moonrise)}`,
          day.moonset === null ? '當天沒有月落' : `月落 ${clock(day.moonset)}`,
        ].join('，');
/** 那一刻看得到什麼 */
export function momentText(minute: number, m: Moment): string {
  const s = m.sun.altitude;
  const light =
    s > -0.8
      ? s > 6
        ? '天是亮的'
        : '太陽貼著地平線'
      : s > -6
        ? '天還有餘光，不用燈也看得到路'
        : s > -12
          ? '天快全黑了，看得出輪廓'
          : s > -18
            ? '幾乎全黑，天邊有一點微光'
            : '天全黑';
  const moon =
    m.moon.altitude > 0
      ? `月亮在${direction(m.moon.azimuth)}方，離地平線 ${Math.round(m.moon.altitude)} 度，亮 ${Math.round(m.fraction * 100)}%`
      : '月亮在地平線下面，看不到';
  return `${clock(minute)}：${light}；${moon}。`;
}
export function dayText(d: SkyDoc, day: Day, m: Moment): string {
  return [
    `${dateText(d)}（星期${WEEK[weekday(d.year, d.month, d.day)]}）${whereOf(d).name}，${offsetText(day.offset)}${d.lunar ? `，${lunarText(d)}` : ''}`,
    `${sunLine(day)}。${day.sun === 'normal' ? `天亮 ${clock(day.dawn)}，天黑 ${clock(day.dusk)}，全黑 ${clock(day.night)}。` : ''}`,
    `${PHASES[phaseIndex(day.phase)]}（亮 ${Math.round(day.fraction * 100)}%）；${moonLine(day)}。`,
    momentText(d.minute, m),
  ].join('\n');
}
export function monthText(d: SkyDoc, days: readonly Day[]): string {
  return [
    `${d.year} 年 ${d.month} 月　${whereOf(d).name}`,
    '日期\t日出\t日落\t月相\t亮\t月出\t月落',
    ...Array.from({ length: daysIn(d.year, d.month) }, (_, i) => {
      const v = days[i]!;
      return [
        `${d.month}/${i + 1}（${WEEK[weekday(d.year, d.month, i + 1)]}）`,
        clock(v.sunrise),
        clock(v.sunset),
        PHASES[phaseIndex(v.phase)],
        `${Math.round(v.fraction * 100)}%`,
        clock(v.moonrise),
        clock(v.moonset),
      ].join('\t');
    }),
  ].join('\n');
}
