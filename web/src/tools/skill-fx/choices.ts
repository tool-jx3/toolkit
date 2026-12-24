/** 選動作、選光紋的小圖：平常是 choices.webp 裡的一格（一百多種一次畫完會卡住），滑鼠停上去才真的畫 */
import { useEffect, useState } from 'react';
import { MOTIONS, type Motion, PLAIN_LOOK } from '@/core/spellfx';
import { type FxLayer, type FxSpell, isStone, PARTS, PATTERN_IDS, unpack } from './catalog';
import sheetUrl from './choices.webp?url';
import { THUMB } from './clip';
import { starterOf } from './starters';

const FLAT: ReadonlySet<Motion> = new Set(['gather', 'nova', 'burst']);
/** 只有這一層、從頭開始的一份 */
export const alone = (l: FxLayer, spell?: FxSpell): FxSpell => {
  const round = l.motion === 'horizon' ? 5.5 : 2.3;
  const wide = Math.max(60, Math.abs(l.radius) * round, Math.abs(l.height) * 1.5, l.size * 2.6);
  return {
    seed: spell?.seed ?? 7,
    duration: l.life,
    focus: l.offset + (FLAT.has(l.motion) ? 0 : l.height / 2),
    span: Math.min(700, wide),
    look: spell?.look ?? PLAIN_LOOK,
    layers: [{ ...l, on: true, delay: 0, after: 0 }],
  };
};
/** 換上這個光紋的樣子 */
export function wearing(l: FxLayer, pattern: string): FxSpell {
  const rock = l.motion === 'rock';
  const layer: FxLayer = {
    ...l,
    pattern,
    pose: null,
    travel: null,
    keys: [],
    pic: null,
    offset: 0,
    height: 0,
    glow: Math.max(0.8, l.glow),
    radius: rock ? 0 : 60,
    ...(rock ? { size: 60, gravity: 0 } : {}),
  };
  return { ...alone(layer), focus: 0, span: 150 };
}
/** 現成的零件裡第一個用這個光紋的圖層，顏色換成白的（之後再染色） */
function sampleOf(pattern: string): FxSpell {
  const uses = (row: object) => (row as { pattern?: string }).pattern === pattern;
  const part = PARTS.find((p) => p.layers.some(uses));
  const own = part && unpack(part.layers).find((l) => l.pattern === pattern);
  const base = own ?? starterOf(!pattern || isStone(pattern) ? 'rock' : 'shader');
  return wearing({ ...base, color: '#ffffff', endColor: '#ffffff', glow: 1.2 }, pattern);
}
const IDS = [
  ...MOTIONS.map((m) => `motion:${m}`),
  ...['', ...PATTERN_IDS].map((p) => `pattern:${p}`),
];
export const CHOICE_COLUMNS = 10;
export const CHOICE_ROWS = Math.ceil(IDS.length / CHOICE_COLUMNS);
/** 拍大圖用（scripts/skill-fx-thumbs.mjs） */
export const choices = (): { spell: FxSpell; at: number }[] =>
  IDS.map((id) => {
    const [kind, name = ''] = id.split(':');
    const spell = kind === 'motion' ? alone(starterOf(name as Motion)) : sampleOf(name);
    return { spell, at: spell.duration * 0.4 };
  });

let ready: HTMLImageElement | null = null;
export function useChoiceSheet(): HTMLImageElement | null {
  const [sheet, setSheet] = useState(ready);
  useEffect(() => {
    if (ready) return;
    const image = new Image();
    image.onload = () => {
      ready = image;
      setSheet(image);
    };
    image.src = sheetUrl;
    return () => {
      image.onload = null;
    };
  }, []);
  return sheet;
}
export function drawChoice(
  ctx: CanvasRenderingContext2D,
  sheet: HTMLImageElement | null,
  id: `motion:${Motion}` | `pattern:${string}`,
  tint?: string,
) {
  if (!sheet) return;
  const { width: w, height: h } = THUMB;
  const i = IDS.indexOf(id);
  const [x, y] = [(i % CHOICE_COLUMNS) * w, Math.floor(i / CHOICE_COLUMNS) * h];
  ctx.drawImage(sheet, x, y, w, h, 0, 0, ctx.canvas.width, ctx.canvas.height);
  if (!tint) return;
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = tint;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
}
