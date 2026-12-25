/** 工具的一份設定：時鐘的設定（clock/spec.ts）＋字型選擇與動圖的長度 */
import { DEFAULT_FONT_FAMILY, type FontValue, findGoogleFont, nearestWeight } from '@/core/fonts';
import { lunarFestivals } from '@/core/holidays';
import type { Session } from '@/core/sessions/book';
import { asInt, asOneOf, asRecord, createDocTool } from '@/core/storage';
import { BASE, type ClockSpec, cleanFamily, cleanSpec, type SceneId, TEXT_MAX } from './clock/spec';

export const TOOL_ID = 'countdown-clock';

export interface ClockDoc extends Omit<ClockSpec, 'font'> {
  /** family 空白＝照場景 */
  font: FontValue;
  /** 動圖：歸零前幾秒開始、歸零後幾秒結束 */
  before: number;
  tail: number;
}
const SCENE_FONT: FontValue = { source: 'local', family: '', weight: 700 };

const two = (n: number) => String(n).padStart(2, '0');
/** 日期 → datetime-local 的寫法（這台電腦的時區） */
export const stamp = (d: Date): string =>
  `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}T${two(d.getHours())}:${two(d.getMinutes())}`;

export const OCCASIONS = ['newYear', 'lunar', 'xmas', 'halloween', 'session'] as const;
export type OccasionId = (typeof OCCASIONS)[number];

/** 下一次的那一天（今天的零點已經過了，所以從明天開始找） */
function nextDay(now: Date, hit: (y: number, m: number, d: number) => boolean): Date {
  for (let i = 1; i <= 400; i++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
    if (hit(d.getFullYear(), d.getMonth() + 1, d.getDate())) return d;
  }
  return now;
}
type Occasion = Pick<ClockSpec, 'at' | 'label' | 'big' | 'sub' | 'scene' | 'burst'>;
export function occasion(id: OccasionId, now: Date): Occasion {
  const make = (
    at: Date,
    label: string,
    big: string,
    sub: string,
    scene: SceneId,
    burst: ClockSpec['burst'],
  ): Occasion => ({ at: stamp(at), label, big, sub, scene, burst });
  if (id === 'lunar') {
    const at = nextDay(now, (y, m, d) => lunarFestivals(y)?.newYear === `${y}-${two(m)}-${two(d)}`);
    return make(at, '距離農曆新年還有', '新年好', '恭喜發財', 'cracker', 'confetti');
  }
  if (id === 'xmas') {
    const at = nextDay(now, (_, m, d) => m === 12 && d === 25);
    return make(at, '距離聖誕節還有', '12/25', '聖誕快樂', 'tree', 'confetti');
  }
  if (id === 'halloween') {
    const at = nextDay(now, (_, m, d) => m === 10 && d === 31);
    return make(at, '距離萬聖節還有', '萬聖節', '不給糖就搗蛋', 'candle', 'none');
  }
  if (id === 'session') {
    const at = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 20);
    if (at <= now) at.setDate(at.getDate() + 1);
    return make(at, '距離開團還有', '開團', '請各位玩家就位', 'gears', 'rings');
  }
  const at = nextDay(now, (_, m, d) => m === 1 && d === 1);
  const year = at.getFullYear();
  return make(at, `距離 ${year} 還有`, String(year), '新年快樂', 'sea', 'rings');
}

/** 帶入一團：下一次開團的時刻（沒寫時刻的當作晚上八點） */
export function fillFrom(d: ClockDoc, s: Session, now = new Date()): void {
  const time = s.startTime || '20:00';
  const days = s.dates.map((x) => `${x}T${time}`);
  const at = days.find((x) => x > stamp(now)) ?? days[days.length - 1];
  Object.assign(d, occasion('session', now), at ? { at } : {});
  d.big = Array.from(s.title).slice(0, TEXT_MAX.big).join('');
}

export const initialDoc = (): ClockDoc => ({
  ...BASE,
  ...occasion('newYear', new Date()),
  font: SCENE_FONT,
  before: 12,
  tail: 6,
});

export function specOf(d: ClockDoc): ClockSpec {
  const web = d.font.source === 'google';
  const entry = web ? findGoogleFont(d.font.family || DEFAULT_FONT_FAMILY) : undefined;
  return cleanSpec({
    ...d,
    font: d.font.family
      ? {
          family: d.font.family,
          weight: entry ? nearestWeight(entry.weights, d.font.weight) : d.font.weight,
          web,
        }
      : null,
  });
}

export function normalize(raw: unknown): ClockDoc {
  const o = asRecord(raw);
  const f = initialDoc();
  const font = asRecord(o.font);
  const { font: _, ...spec } = cleanSpec({ ...f, ...o, font: null });
  return {
    ...spec,
    font: {
      source: asOneOf(font.source, ['google', 'local'] as const, 'local'),
      family: cleanFamily(font.family),
      weight: asInt(font.weight, 700, 100, 900),
    },
    before: asInt(o.before, f.before, 1, 90),
    tail: asInt(o.tail, f.tail, 1, 30),
  };
}
export const tool = createDocTool<ClockDoc>({ id: TOOL_ID, initial: initialDoc, normalize });

/** 8 天 3 小時、3 小時 20 分、45 秒 */
export function spanText(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  const parts = [
    [Math.floor(s / 86400), '天'],
    [Math.floor(s / 3600) % 24, '小時'],
    [Math.floor(s / 60) % 60, '分'],
    [s % 60, '秒'],
  ] as const;
  const first = parts.findIndex(([n]) => n > 0);
  if (first < 0) return '0 秒';
  return parts
    .slice(first, first + 2)
    .filter(([n]) => n > 0)
    .map(([n, name]) => `${n} ${name}`)
    .join(' ');
}
