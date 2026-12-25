/**
 * 把 SVG 路徑攤平成折線（曲線與圓弧都換成短直線），好讓程式一點一點搬動它
 * （角色提示詞的側面圖把正面的衣服繞著身體轉過去，圖元的外框也從這裡算）。純計算。
 */
import type { Pt } from './kit';

/** 一段連續的線；`closed` ＝最後接回起點 */
export interface Trace {
  pts: Pt[];
  closed: boolean;
}
const TOKEN = /([a-zA-Z])|(-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?)/gi;
const COUNT: Record<string, number> = {
  M: 2,
  L: 2,
  H: 1,
  V: 1,
  Q: 4,
  T: 2,
  C: 6,
  S: 4,
  A: 7,
  Z: 0,
};

/** 圓弧上的點（SVG 規格附錄的端點換圓心），不含起點 */
function arc(from: Pt, a: readonly number[], to: Pt): Pt[] {
  let rx = Math.abs(a[0]!);
  let ry = Math.abs(a[1]!);
  if (!rx || !ry || (from[0] === to[0] && from[1] === to[1])) return [to];
  const phi = (a[2]! * Math.PI) / 180;
  const [c, s] = [Math.cos(phi), Math.sin(phi)];
  const dx = (from[0] - to[0]) / 2;
  const dy = (from[1] - to[1]) / 2;
  const px = c * dx + s * dy;
  const py = -s * dx + c * dy;
  const over = (px / rx) ** 2 + (py / ry) ** 2;
  if (over > 1) {
    rx *= Math.sqrt(over);
    ry *= Math.sqrt(over);
  }
  const den = (rx * py) ** 2 + (ry * px) ** 2;
  const k = Math.sqrt(Math.max(0, ((rx * ry) ** 2 - den) / den)) * (a[3] === a[4] ? -1 : 1);
  const qx = (k * rx * py) / ry;
  const qy = (-k * ry * px) / rx;
  const cx = c * qx - s * qy + (from[0] + to[0]) / 2;
  const cy = s * qx + c * qy + (from[1] + to[1]) / 2;
  const t0 = Math.atan2((py - qy) / ry, (px - qx) / rx);
  let sweep = Math.atan2((-py - qy) / ry, (-px - qx) / rx) - t0;
  if (a[4] && sweep < 0) sweep += Math.PI * 2;
  if (!a[4] && sweep > 0) sweep -= Math.PI * 2;
  const n = Math.max(2, Math.ceil(Math.abs(sweep) / 0.32));
  return Array.from({ length: n }, (_, i): Pt => {
    if (i === n - 1) return to;
    const t = t0 + (sweep * (i + 1)) / n;
    const x = Math.cos(t) * rx;
    const y = Math.sin(t) * ry;
    return [c * x - s * y + cx, s * x + c * y + cy];
  });
}
/** 貝茲曲線上的 n 個點（二次、三次），不含起點 */
const curve = (p: readonly Pt[], n: number): Pt[] =>
  Array.from({ length: n }, (_, i): Pt => {
    const t = (i + 1) / n;
    let v = [...p];
    while (v.length > 1)
      v = v.slice(1).map(([x, y], j) => {
        const [a, b] = v[j]!;
        return [a + (x - a) * t, b + (y - b) * t];
      });
    return v[0]!;
  });

/** steps：一段貝茲曲線切成幾段（要放很大的圖形給大一點） */
export function trace(d: string, steps = 8): Trace[] {
  const out: Trace[] = [];
  let now: Trace | null = null;
  let [x, y, sx, sy] = [0, 0, 0, 0];
  /* 上一段的控制點（T、S 用） */
  let [cx, cy] = [0, 0];
  const add = (pts: readonly Pt[]) => {
    if (!now) {
      now = { pts: [[x, y]], closed: false };
      out.push(now);
    }
    now.pts.push(...pts);
  };
  const tokens: (string | number)[] = [...d.matchAll(TOKEN)].map((m) => m[1] ?? Number(m[2]));
  let i = 0;
  let cmd = 'M';
  while (i < tokens.length) {
    const t = tokens[i];
    if (typeof t === 'string') {
      cmd = t;
      i++;
    } else if (cmd === 'M') cmd = 'L';
    else if (cmd === 'm') cmd = 'l';
    const up = cmd.toUpperCase();
    const n = COUNT[up];
    if (n === undefined) return out;
    if (up === 'Z') {
      if (now) (now as Trace).closed = true;
      now = null;
      [x, y] = [sx, sy];
      if (typeof tokens[i] === 'number') return out;
      continue;
    }
    const a = tokens.slice(i, i + n).map(Number);
    if (a.length < n || a.some((v) => Number.isNaN(v))) return out;
    i += n;
    const rel = cmd !== up;
    const ox = rel ? x : 0;
    const oy = rel ? y : 0;
    let to: Pt;
    let ctrl: Pt | null = null;
    if (up === 'H') to = [ox + a[0]!, y];
    else if (up === 'V') to = [x, oy + a[0]!];
    else if (up === 'A') to = [ox + a[5]!, oy + a[6]!];
    else to = [ox + a[n - 2]!, oy + a[n - 1]!];
    if (up === 'M') {
      now = null;
      [sx, sy] = to;
    } else if (up === 'A') add(arc([x, y], a, to));
    else if (n > 2 || up === 'T') {
      const p: Pt[] = [[x, y]];
      if (up === 'S' || up === 'T') p.push([2 * x - cx, 2 * y - cy]);
      for (let k = 0; k < n; k += 2) p.push([ox + a[k]!, oy + a[k + 1]!]);
      ctrl = p.at(-2)!;
      add(curve(p, steps));
    } else add([to]);
    [x, y] = to;
    [cx, cy] = ctrl ?? to;
  }
  return out;
}
