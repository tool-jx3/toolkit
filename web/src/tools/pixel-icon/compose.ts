/** 一個圖示加上外圍白邊、影子、底板、角標，再照動作搬動；算出來還是一格一格的顏色 */
import { ICON_SIZE as N } from '@/core/pixelicon/catalog';
import { rampFrom } from '@/core/pixelicon/colors';
import {
  code,
  EMPTY,
  type IconColors,
  INK,
  RAMPS,
  type Ramp,
  rampOf,
  stepOf,
} from '@/core/pixelicon/ramps';
import { codeColors, toAbgr } from '@/core/pixelicon/raster';
import { DIGITS } from '@/core/pixelicon/sets/dice';
import type { Anim, IconDoc } from './model';

export type Look = Pick<
  IconDoc,
  | 'flip'
  | 'ring'
  | 'ringColor'
  | 'shadow'
  | 'shadowColor'
  | 'plate'
  | 'plateColor'
  | 'badge'
  | 'badgeColor'
  | 'corner'
  | 'pad'
>;
export const PLAIN: Look = {
  flip: false,
  ring: 0,
  ringColor: '#ffffff',
  shadow: 'none',
  shadowColor: '#000000',
  plate: 'none',
  plateColor: '#ffffff',
  badge: '',
  badgeColor: '#000000',
  corner: 'br',
  pad: 0,
};
/** 一格一格的顏色（0xAABBGGRR），0 是透明 */
export interface Grid {
  width: number;
  height: number;
  px: Uint32Array;
}
export const grid = (width: number, height: number): Grid => ({
  width,
  height,
  px: new Uint32Array(width * height),
});
export const withAlpha = (abgr: number, a: number): number =>
  ((abgr & 0xffffff) | (Math.round(a * 255) << 24)) >>> 0;
/** 半透明的疊上去 */
export function over(under: number, top: number): number {
  const a = top >>> 24;
  if (a === 255 || !(under >>> 24)) return a ? top : under;
  if (!a) return under;
  const mix = (s: number) =>
    Math.round((((top >> s) & 255) * a + ((under >> s) & 255) * (255 - a)) / 255) << s;
  return (((Math.max(a, under >>> 24) << 24) | mix(16) | mix(8) | mix(0)) >>> 0) as number;
}
export function put(g: Grid, x: number, y: number, c: number): void {
  if (x < 0 || y < 0 || x >= g.width || y >= g.height) return;
  const i = y * g.width + x;
  g.px[i] = over(g.px[i]!, c);
}
export function blit(g: Grid, from: Grid, x0: number, y0: number): void {
  for (let y = 0; y < from.height; y++)
    for (let x = 0; x < from.width; x++) {
      const c = from.px[y * from.width + x]!;
      if (c) put(g, x + x0, y + y0, c);
    }
}

/* ---------- 底板 ---------- */

const PLATE_ROOM: Record<IconDoc['plate'], number> = {
  none: 0,
  square: 3,
  circle: 6,
  scallop: 6,
  shield: 6,
  slot: 3,
};
/** 底板的形狀；座標是格子的中心，s 是寬 */
function inPlate(plate: IconDoc['plate'], x: number, y: number, s: number): boolean {
  const c = (s - 1) / 2;
  const [dx, dy] = [x - c, y - c];
  if (plate === 'circle') return Math.hypot(dx, dy) <= s / 2 - 0.3;
  if (plate === 'scallop') {
    const a = Math.atan2(dy, dx);
    return Math.hypot(dx, dy) <= s / 2 - 1.6 + 1.5 * Math.abs(Math.cos(a * 6));
  }
  if (plate === 'shield') {
    if (x < 0 || y < 0 || x >= s) return false;
    const low = (y - s * 0.52) / (s * 0.48);
    return Math.abs(dx) <= (low <= 0 ? c : c * Math.sqrt(Math.max(0, 1 - low ** 1.7)) - 0.2);
  }
  const [ex, ey] = [Math.min(x, s - 1 - x), Math.min(y, s - 1 - y)];
  return ex >= 0 && ey >= 0 && ex + ey >= (plate === 'slot' ? 1 : 3);
}
/** 底板畫在 (x0, y0) 開始、寬 s 的方塊裡：深色邊、亮邊、暗邊；物品格是凹下去的，亮暗相反 */
export function plateOn(
  g: Grid,
  plate: IconDoc['plate'],
  color: string,
  ink: string,
  x0: number,
  y0: number,
  s: number,
): void {
  const [light, base, dark] = rampFrom(color, ink).map(toAbgr) as [number, number, number];
  const edge = toAbgr(ink);
  const has = (x: number, y: number) => inPlate(plate, x, y, s);
  const rim = (x: number, y: number) =>
    !has(x - 1, y) || !has(x + 1, y) || !has(x, y - 1) || !has(x, y + 1);
  const [a, b] = plate === 'slot' ? [dark, light] : [light, dark];
  for (let y = 0; y < s; y++)
    for (let x = 0; x < s; x++) {
      if (!has(x, y)) continue;
      const c = rim(x, y)
        ? edge
        : rim(x + 1, y) || rim(x, y + 1) || (plate !== 'slot' && rim(x, y + 2))
          ? b
          : rim(x - 1, y) || rim(x, y - 1)
            ? a
            : base;
      put(g, x + x0, y + y0, c);
    }
}

/* ---------- 動作 ---------- */

/** 動的時候四周要多幾格 */
const ROOM: Record<Anim, number> = {
  float: 2,
  bounce: 4,
  sway: 3,
  beat: 1,
  spin: 0,
  shake: 2,
  shine: 1,
  rainbow: 0,
  flash: 0,
};
const C = (N - 1) / 2;
const SHAKE = [0, 2, -2, 1, -2, 2, -1, 0] as const;
/** 這一格要拿原本的哪一格 */
function source(anim: Anim, t: number, x: number, y: number): readonly [number, number] {
  const wave = Math.sin(t * Math.PI * 2);
  if (anim === 'float') return [x, y - Math.round(-1 + Math.cos(t * Math.PI * 2) * 2)];
  if (anim === 'bounce') {
    const up = Math.sin(t * Math.PI);
    const k = up < 0.3 ? 0.84 + up * 0.53 : 1;
    const j = N - 1 - (N - 1 - (y + Math.round(up * 5) - 1)) / k;
    return [Math.round(C + (x - C) * (up < 0.3 ? 0.94 : 1)), Math.round(j)];
  }
  if (anim === 'sway') return [x - Math.round((wave * 3 * (N - 1 - y)) / (N - 1)), y];
  if (anim === 'beat') {
    /* 噗、噗、停：放大兩格 */
    const k = (t > 0.05 && t < 0.24) || (t > 0.4 && t < 0.56) ? (N + 2) / N : 1;
    return [Math.round(C + (x - C) / k), Math.round(C + (y - C) / k)];
  }
  if (anim === 'spin') {
    const k = Math.cos(t * Math.PI * 2);
    return Math.abs(k) < 0.07
      ? [Math.abs(x - C) < 1 ? 13 : -1, y]
      : [Math.round(C + (x - C) / k), y];
  }
  if (anim === 'shake') return [x - SHAKE[Math.floor(t * 8) % 8]!, y];
  return [x, y];
}
const WHEEL: readonly Ramp[] = RAMPS.slice(0, 8);
/** 這一格換成什麼顏色 */
function tint(anim: Anim, t: number, c: number, x: number, y: number): number {
  const r = rampOf(c);
  if (!r) return c;
  if (anim === 'shine') {
    const at = t * 1.6 * (N * 2) - 8;
    const near = Math.abs(x + y * 0.9 - at);
    return near < 1.6 ? code('cream', 0) : near < 4 ? code(r, 0) : c;
  }
  if (anim === 'rainbow') {
    const i = WHEEL.indexOf(r);
    return i < 0 ? c : code(WHEEL[(i + Math.floor(t * 8)) % 8]!, stepOf(c));
  }
  return anim === 'flash' && t < 0.5 && Math.floor(t * 8) % 2 === 0 ? code('cream', 0) : c;
}

/* ---------- 合起來 ---------- */

export const badgeText = (t: string): string =>
  [...t.replace(/[xX＊*]/g, '×')].filter((c) => c in DIGITS).join('');

/** 圖示左上角離圖的邊幾格 */
export function marginOf(l: Look, anim: Anim | null): number {
  const around = l.ring + (l.shadow === 'none' ? 0 : l.shadow === 'floor' ? 1 : 2);
  return (
    Math.max(around, PLATE_ROOM[l.plate], badgeText(l.badge) ? 2 : 0) +
    (anim ? ROOM[anim] : 0) +
    l.pad
  );
}
export const sizeOf = (l: Look, anim: Anim | null = null): number => N + marginOf(l, anim) * 2;

export function compose(
  cells: Uint8Array,
  colors: IconColors,
  l: Look,
  anim: Anim | null = null,
  t = 0,
): Grid {
  const m = marginOf(l, anim);
  const s = N + m * 2;
  const g = grid(s, s);
  /* 圖示：照動作搬好的代碼，外面多 m 格 */
  const icon = new Uint8Array(s * s);
  for (let y = 0; y < s; y++)
    for (let x = 0; x < s; x++) {
      const [i, j] = anim ? source(anim, t, x - m, y - m) : [x - m, y - m];
      if (i < 0 || j < 0 || i >= N || j >= N) continue;
      const c = cells[j * N + (l.flip ? N - 1 - i : i)]!;
      icon[y * s + x] = anim && c ? tint(anim, t, c, i, j) : c;
    }
  if (l.plate !== 'none') {
    const r = PLATE_ROOM[l.plate];
    plateOn(g, l.plate, l.plateColor, colors.ink, m - r, m - r, N + r * 2);
  }
  const body = new Uint8Array(s * s);
  for (let i = 0; i < body.length; i++) body[i] = icon[i] ? 1 : 0;
  let shape = body;
  for (let k = 0; k < l.ring; k++) {
    const from = shape;
    shape = from.slice();
    /* 圈數多的時候角落少一格，才不會變成方的 */
    const round = k % 2 === 1;
    for (let y = 0; y < s; y++)
      for (let x = 0; x < s; x++) {
        if (from[y * s + x]) continue;
        const at = (i: number, j: number) =>
          i >= 0 && j >= 0 && i < s && j < s && !!from[j * s + i];
        if (
          at(x - 1, y) ||
          at(x + 1, y) ||
          at(x, y - 1) ||
          at(x, y + 1) ||
          (!round && (at(x - 1, y - 1) || at(x + 1, y - 1) || at(x - 1, y + 1) || at(x + 1, y + 1)))
        )
          shape[y * s + x] = 1;
      }
  }
  /* 有底板時影子只落在底板上 */
  const plate = l.plate === 'none' ? null : g.px.slice();
  const room = (x: number, y: number) => !plate || !!plate[y * s + x];
  if (l.shadow === 'floor') {
    const c = withAlpha(toAbgr(l.shadowColor), 0.32);
    let half = 0;
    let feet = 0;
    for (let y = 0; y < s; y++)
      for (let x = 0; x < s; x++)
        if (cells[(y - m) * N + (x - m)] && x >= m && x < m + N && y >= m && y < m + N) {
          half = Math.max(half, Math.abs(x - m - C));
          feet = Math.max(feet, y);
        }
    for (let y = -1.5; y <= 1.5; y++)
      for (let x = -half; x <= half; x++)
        if ((x / half) ** 2 + (y / 2) ** 2 <= 1)
          put(g, Math.round(m + C + x), Math.min(s - 2, feet) + Math.ceil(y), c);
  } else if (l.shadow !== 'none') {
    const c = withAlpha(toAbgr(l.shadowColor), l.shadow === 'soft' ? 0.32 : 1);
    for (let y = 2; y < s; y++)
      for (let x = 2; x < s; x++) if (shape[(y - 2) * s + x - 2] && room(x, y)) put(g, x, y, c);
  }
  const table = codeColors(colors).map((h) => (h ? toAbgr(h) : EMPTY));
  const ring = toAbgr(l.ringColor);
  for (let i = 0; i < icon.length; i++) {
    if (icon[i]) g.px[i] = table[icon[i]!]!;
    else if (shape[i]) g.px[i] = ring;
  }
  const text = badgeText(l.badge);
  if (text) {
    const w = text.length * 4 + 3;
    const [bx, by] = [
      l.corner.endsWith('l') ? m - 2 : m + N + 2 - w,
      l.corner.startsWith('t') ? m - 2 : m + N + 2 - 9,
    ];
    badge(g, text, l.badgeColor, colors.ink, bx, by);
  }
  return g;
}
/** 角標：有邊的小牌子加 3 × 5 的字，左上角在 (x, y) */
export function badge(
  g: Grid,
  text: string,
  color: string,
  ink: string,
  x: number,
  y: number,
): void {
  const w = text.length * 4 + 3;
  const [, base, dark] = rampFrom(color, ink).map(toAbgr) as [number, number, number];
  const [r, gr, b] = [base & 255, (base >> 8) & 255, (base >> 16) & 255];
  const pen = r * 0.3 + gr * 0.59 + b * 0.11 > 165 ? toAbgr(ink) : 0xffffffff;
  for (let j = 0; j < 9; j++)
    for (let i = 0; i < w; i++) {
      if ((i === 0 || i === w - 1) && (j === 0 || j === 8)) continue;
      const rim = i === 0 || j === 0 || i === w - 1 || j === 8;
      put(g, x + i, y + j, rim ? toAbgr(ink) : j === 7 ? dark : base);
    }
  letters(g, text, pen, x + 2, y + 2);
}
export function letters(g: Grid, text: string, color: number, x: number, y: number): void {
  [...text].forEach((ch, k) => {
    DIGITS[ch]?.forEach((row, j) => {
      for (let i = 0; i < 3; i++) if (row[i] === 'k') put(g, x + k * 4 + i, y + j, color);
    });
  });
}
/** 有用到哪幾個色系，多的在前面 */
export function rampsIn(cells: Uint8Array): Ramp[] {
  const n = new Map<Ramp, number>();
  for (const c of cells) {
    const r = c > INK ? rampOf(c) : null;
    if (r) n.set(r, (n.get(r) ?? 0) + 1);
  }
  return [...n].sort((a, b) => b[1] - a[1]).map(([r]) => r);
}
