/** 把零件放進一份特效：放大、延後、抬高、調亮、換色、加快 */
import {
  canTravel,
  endOf,
  isSteady,
  type LayerNumber,
  LIMITS,
  MAX_LAYERS,
  PLAIN_LOOK,
  schedule,
} from '@/core/spellfx';
import {
  type Combo,
  type FxLayer,
  type FxSpell,
  fitOf,
  type Part,
  partOf,
  unpack,
} from './catalog';
import type { Fit } from './rules';

/** 轉色相（−180～180 度），明暗不變 */
export function turnHue(hex: string, degrees: number): string {
  if (!degrees) return hex;
  const [r, g, b] = [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16)) as [
    number,
    number,
    number,
  ];
  const max = Math.max(r, g, b);
  const c = max - Math.min(r, g, b);
  if (!c) return hex;
  const h = max === r ? ((g - b) / c + 6) % 6 : max === g ? (b - r) / c + 2 : (r - g) / c + 4;
  const turned = (((h * 60 + degrees) % 360) + 360) % 360;
  const channel = (n: number) => {
    const k = (n + turned / 60) % 6;
    return Math.round(max - c * Math.max(0, Math.min(1, k, 4 - k)));
  };
  return `#${[5, 3, 1].map((n) => channel(n).toString(16).padStart(2, '0')).join('')}`;
}
const clamp = (key: LayerNumber, v: number) =>
  Math.round(Math.min(LIMITS[key][1], Math.max(LIMITS[key][0], v)) * 1e4) / 1e4;

/** 一個零件調整好的圖層；focus＝要放到的高度。id 從 1 開始 */
export function fitLayers(rows: readonly FxLayer[], fit: Fit, focus: number): FxLayer[] {
  return rows.map((row) => {
    const l = structuredClone(row);
    const s = fit.scale;
    l.offset = clamp('offset', focus + fit.lift + l.offset * s);
    for (const k of ['radius', 'height', 'gravity', 'size'] as const) l[k] = clamp(k, l[k] * s);
    l.glow = clamp('glow', l.glow * fit.glow);
    if (l.pose) l.pose = { ...l.pose, x: l.pose.x * s, y: l.pose.y * s, z: l.pose.z * s };
    if (l.travel && canTravel(l.motion))
      for (const k of Object.keys(l.travel) as (keyof typeof l.travel)[]) l.travel[k] *= s;
    l.life = clamp('life', l.life / fit.speed);
    l.linger = clamp('linger', l.linger / fit.speed);
    /* 光束的「到達」與刀光的「殘影」也是時間 */
    if (l.motion === 'beam' || l.motion === 'blade') l.trail = clamp('trail', l.trail / fit.speed);
    l.delay = clamp('delay', l.delay / fit.speed + (l.after ? 0 : fit.start));
    l.color = turnHue(l.color, fit.hue);
    l.endColor = turnHue(l.endColor, fit.hue);
    return l;
  });
}
/** 接在現有的圖層後面：換成沒用過的 id，連動跟著改 */
export function joinLayers(layers: FxLayer[], more: readonly FxLayer[]): number[] {
  const base = Math.max(0, ...layers.map((l) => l.id));
  const room = more.slice(0, MAX_LAYERS - layers.length);
  const kept = new Set(room.map((l) => l.id));
  for (const l of room)
    layers.push({ ...l, id: l.id + base, after: kept.has(l.after) ? l.after + base : 0 });
  return room.map((l) => l.id + base);
}
export const FOCUS = 80;
const wholeSeconds = (layers: readonly FxLayer[]) =>
  Math.round(Math.max(0.5, endOf(schedule(layers))) * 1000) / 1000;
/** 整份都是會自己循環的 */
export const isEndless = (layers: readonly FxLayer[]) =>
  layers.every((l) => (isSteady(l.motion) && !l.delay && !l.after) || !l.on);

/** 把另一份特效加進來（它的中心對齊現在的中心）；放不下就不動，回傳 null */
export function mergeSpell(spell: FxSpell, other: FxSpell, fit: Fit): number[] | null {
  if (spell.layers.length + other.layers.length > MAX_LAYERS) return null;
  const rows = fitLayers(
    other.layers.map((l) => ({ ...l, offset: l.offset - other.focus })),
    fit,
    spell.focus,
  );
  const added = joinLayers(spell.layers, rows);
  spell.span = Math.max(spell.span, Math.ceil(other.span * fit.scale + 2 * Math.abs(fit.lift)));
  spell.duration = Math.min(30, Math.max(spell.duration, wholeSeconds(rows)));
  return added;
}
const empty = (): FxSpell => ({
  seed: 6401,
  duration: 0.5,
  focus: FOCUS,
  span: 60,
  look: structuredClone(PLAIN_LOOK),
  layers: [],
});
/** 一個零件原本的樣子 */
export const partSpell = (part: Part): FxSpell => ({
  ...empty(),
  focus: 0,
  span: part.span,
  duration: part.duration,
  layers: unpack(part.layers, part.name),
});
export function comboSpell(combo: Combo): FxSpell {
  const spell = empty();
  for (const [id, fit] of combo.items) mergeSpell(spell, partSpell(partOf(id)), fitOf(fit));
  return spell;
}
