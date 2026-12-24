/** 範圍（魔法、爆炸、視線）的外形，與它蓋到哪些格子；單位是格，原點是範圍的中心或起點 */
import type { Area } from '../model';

type Form = Pick<Area, 'shape' | 'size' | 'wide' | 'rot'>;
const RAD = Math.PI / 180;
/** 錐形張開的一半角度：最遠處的寬度等於長度 */
const HALF_CONE = Math.atan(0.5);

/** 這一點在範圍裡嗎（相對中心） */
export function inside(a: Form, x: number, y: number): boolean {
  if (a.shape === 'circle') return Math.hypot(x, y) <= a.size + 1e-6;
  if (a.shape === 'diamond') return Math.abs(x) + Math.abs(y) <= a.size + 1e-6;
  const c = Math.cos(-a.rot * RAD);
  const s = Math.sin(-a.rot * RAD);
  const u = x * c - y * s;
  const v = x * s + y * c;
  if (a.shape === 'square') return Math.max(Math.abs(u), Math.abs(v)) <= a.size + 1e-6;
  if (a.shape === 'line')
    return u >= -1e-6 && u <= a.size + 1e-6 && Math.abs(v) <= a.wide / 2 + 1e-6;
  return u > 0 && u <= a.size + 1e-6 && Math.abs(Math.atan2(v, u)) <= HALF_CONE + 1e-6;
}

/** 外框的路徑（SVG；k＝一格幾 px） */
export function outline(a: Form, k: number): string {
  const n = (v: number) => (v * k).toFixed(1);
  const s = a.size;
  if (a.shape === 'circle')
    return `M${n(-s)} 0A${n(s)} ${n(s)} 0 1 1 ${n(s)} 0A${n(s)} ${n(s)} 0 1 1 ${n(-s)} 0Z`;
  if (a.shape === 'diamond') return `M0 ${n(-s)}L${n(s)} 0L0 ${n(s)}L${n(-s)} 0Z`;
  if (a.shape === 'square') return `M${n(-s)} ${n(-s)}H${n(s)}V${n(s)}H${n(-s)}Z`;
  if (a.shape === 'line') {
    const w = a.wide / 2;
    return `M0 ${n(-w)}H${n(s)}V${n(w)}H0Z`;
  }
  return `M0 0L${n(s)} ${n(-s / 2)}V${n(s / 2)}Z`;
}
/** 外框要不要另外轉（圓和菱形照格子，不轉） */
export const turns = (shape: Area['shape']): boolean => shape !== 'circle' && shape !== 'diamond';

/** 中心落在範圍裡的格子，合成一條路徑（相對範圍的中心） */
export function cellsPath(a: Area, k: number): string {
  const r = Math.ceil(
    a.shape === 'square' ? a.size * 1.5 : a.size + (a.shape === 'line' ? a.wide : 1),
  );
  const col = Math.floor(a.x);
  const row = Math.floor(a.y);
  let d = '';
  for (let y = row - r; y <= row + r; y++)
    for (let x = col - r; x <= col + r; x++)
      if (inside(a, x + 0.5 - a.x, y + 0.5 - a.y))
        d += `M${((x - a.x) * k).toFixed(1)} ${((y - a.y) * k).toFixed(1)}h${k}v${k}h${-k}z`;
  return d;
}
