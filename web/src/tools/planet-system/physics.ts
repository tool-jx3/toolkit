/** 換算：一年幾天、重力、氣溫、月相、住得了人的範圍。只取大概，夠寫設定用。 */
import type { SkyBody, StarKind, WorldLook } from './sky';

export const EARTH_KM = 6371;
export const SUN_RE = 109.2;
/** 一天文單位、一千公里是幾個地球半徑 */
export const AU_RE = 149_597_871 / EARTH_KM;
export const MM_RE = 1000 / EARTH_KM;
export const YEAR = 365.25;

export const starMass = (kind: StarKind, size: number): number =>
  kind === 'giant'
    ? 1.5
    : kind === 'dwarf'
      ? 0.6
      : kind === 'pulsar'
        ? 1.4
        : kind === 'hole'
          ? 8
          : size ** 1.25;
/** 太陽＝1；黑洞靠吸積盤發光，脈衝星靠風 */
export const starLight = (kind: StarKind, size: number, temp: number): number =>
  kind === 'hole' ? 0.8 : kind === 'pulsar' ? 0.4 : size ** 2 * (temp / 5772) ** 4;

export const yearOf = (au: number, mass: number): number => YEAR * Math.sqrt(au ** 3 / mass);
/** 質量（地球＝1） */
export const worldMass = (density: number, size: number): number => density * size ** 3;
/** 衛星多久一圈；distance 是一千公里 */
export const monthOf = (distance: number, mass: number): number =>
  27.32 * Math.sqrt((distance / 384.4) ** 3 / Math.max(1e-9, mass));
/** 平均氣溫（攝氏） */
export function warmth(light: number, au: number, look: Pick<WorldLook, 'air' | 'clouds'>): number {
  const base = (255 * light ** 0.25) / Math.sqrt(au);
  const cover = 1 + 0.13 * (look.air / 45) ** 2 + Math.max(0, (look.air - 60) / 18) * 1.1;
  return base * cover - 273.15;
}
export const livable = (light: number): [number, number] => [
  Math.sqrt(light / 1.1),
  Math.sqrt(light / 0.53),
];
/** 從日出到日出；繞太陽一圈的影響也算進去。永遠同一面時是 Infinity */
export const sunDay = (spin: number, year: number): number => {
  if (!spin) return Infinity;
  const v = 1 / spin - 1 / year;
  return Math.abs(v) < 1e-9 ? Infinity : Math.abs(1 / v);
};
/** 月亮圓到下一次圓 */
export const moonCycle = (month: number, year: number): number =>
  1 / Math.max(1e-9, Math.abs(1 / month - 1 / year));
/** 看起來多大（度） */
export const lookSize = (r: number, d: number): number =>
  (2 * Math.asin(Math.min(1, r / Math.max(r, d))) * 180) / Math.PI;

const trim = (v: number, digits: number) => String(Number(v.toFixed(digits)));
export const round = (v: number): string =>
  v >= 1000 ? Math.round(v).toLocaleString('en-US') : trim(v, v >= 100 ? 0 : v >= 10 ? 1 : 2);
export const span = (days: number): string => {
  if (!Number.isFinite(days)) return '永遠';
  const d = Math.abs(days);
  if (d < 2) return `${round(d * 24)} 小時`;
  if (d < 1000) return `${round(d)} 天`;
  return `${round(d)} 天（約 ${round(d / YEAR)} 個地球年）`;
};

export interface Fact {
  k: string;
  v: string;
}
export interface FactInput {
  body: SkyBody;
  /** 繞著的天體（衛星才有） */
  host: SkyBody | null;
  moons: SkyBody[];
  /** 全部恆星加起來的亮度；最亮的那一顆 */
  light: number;
  sun: { name: string; re: number } | null;
  kindName: string;
  /** 地球＝1 */
  density: number;
}
export function factsOf({
  body: b,
  host,
  moons,
  light,
  sun,
  kindName,
  density,
}: FactInput): Fact[] {
  const out: Fact[] = [{ k: '種類', v: kindName }];
  const orbit = host ?? b;
  const au = orbit.a / AU_RE;
  if (b.type === 'star') {
    out.push({
      k: '大小',
      v:
        b.re < 0.5
          ? `直徑約 ${round(b.re * 2 * EARTH_KM)} 公里`
          : `太陽的 ${round(b.re / SUN_RE)} 倍`,
    });
    if (b.star && b.star.kind !== 'hole') out.push({ k: '表面溫度', v: `${round(b.star.temp)} K` });
    const [near, far] = livable(light);
    out.push({ k: '適合生命的距離', v: `${round(near)}～${round(far)} 天文單位` });
    return out;
  }
  if (b.type === 'belt') {
    const w = (b.belt?.width ?? 20) / 200;
    out.push({ k: '離恆星', v: `${round(au * (1 - w))}～${round(au * (1 + w))} 天文單位` });
    out.push({ k: '一圈', v: span(b.period) });
    return out;
  }
  out.push({ k: '直徑', v: `${round(b.re * 2 * EARTH_KM)} 公里（地球的 ${round(b.re)} 倍）` });
  if (host) out.push({ k: '離母星', v: `${round(b.a * EARTH_KM)} 公里` });
  else out.push({ k: '離恆星', v: `${round(au)} 天文單位` });
  if (b.type === 'comet') {
    out.push({ k: '最近、最遠', v: `${round(au * (1 - b.e))}、${round(au * (1 + b.e))} 天文單位` });
    out.push({ k: '多久回來', v: span(b.period) });
    return out;
  }
  const year = orbit.period;
  const day = b.spin === 0 ? (host ? sunDay(b.period, year) : Infinity) : sunDay(b.spin, year);
  out.push({ k: '重力', v: `地球的 ${round(density * b.re)} 倍` });
  if (host) {
    out.push({ k: '繞一圈', v: span(b.period) });
    out.push({ k: '從圓到圓', v: span(moonCycle(b.period, year)) });
    out.push({ k: '從母星上看', v: `寬 ${round(lookSize(b.re, b.a))} 度（月亮是 0.52 度）` });
  } else
    out.push({
      k: '一年',
      v: `${span(year)}${Number.isFinite(day) ? `，當地的 ${round(year / day)} 天` : ''}`,
    });
  out.push({ k: '一天', v: Number.isFinite(day) ? span(day) : '沒有日夜，永遠同一面朝著恆星' });
  if (b.look && light > 0)
    out.push({ k: '平均氣溫', v: `約 ${Math.round(warmth(light, au, b.look))} °C` });
  if (sun)
    out.push({
      k: '太陽看起來',
      v: `寬 ${round(lookSize(sun.re, orbit.a))} 度（地球上是 0.53 度）`,
    });
  if (moons.length)
    out.push({ k: '衛星', v: moons.map((m) => m.name || '（沒有名字）').join('、') });
  return out;
}
