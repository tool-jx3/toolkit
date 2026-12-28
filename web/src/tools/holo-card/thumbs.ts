/** 「加一層」的縮圖：每種材質各貼在同一張小卡上 */
import type { Picture } from '@/core/vector';
import { circle, linear, rect } from '@/core/vector/kit';
import { CARD_H, CARD_W } from './art';
import { glazed, glazeLayer, layerMap } from './foil';
import type { GlazeLayer } from './glaze';
import { type Material, newLayer } from './model';
import { raster, type Sheet } from './region';

const SWATCH: Picture = {
  width: CARD_W,
  height: CARD_H,
  items: [
    rect(0, 0, CARD_W, CARD_H, {
      fill: linear(0, 200, 750, 850, [0, '#6b4bb8'], [0.55, '#b04a8c'], [1, '#2c2456']),
    }),
    circle(375, 525, 235, { fill: '#e8a8c8' }),
  ],
};
const DISC: Picture = {
  width: CARD_W,
  height: CARD_H,
  items: [circle(375, 525, 235, { fill: '#ffffff' })],
};
const LOOK: Record<Material, Parameters<typeof newLayer>[0]> = {
  holo: { foil: 'stardust', power: 90, size: 170 },
  metal: { hue: 'gold', power: 100, keep: 0 },
  brushed: { hue: 'silver', power: 100, size: 220, keep: 0 },
  glitter: { hue: 'pink', power: 100, size: 220 },
  pearl: { power: 100 },
  gloss: { power: 100 },
};
let front: Sheet | null = null;
const maps = new Map<Material, GlazeLayer<Sheet>>();
/** t：0～1 晃一圈 */
export function materialThumb(ctx: CanvasRenderingContext2D, m: Material, t: number): void {
  front ??= raster(SWATCH);
  let layer = maps.get(m);
  if (!layer) {
    const l = newLayer({ ...LOOK[m], material: m, raise: 70 });
    layer = glazeLayer(l, layerMap(l, raster(DISC)));
    maps.set(m, layer);
  }
  const light = { gloss: 0, glow: 30, dim: 0, room: 'studio' as const };
  const c = glazed(light, front, [layer], Math.sin(t * Math.PI * 2) * 0.7, 0.4);
  const { width, height } = ctx.canvas;
  const side = c.width;
  ctx.drawImage(c, 0, (c.height - side) / 2, side, side, 0, 0, width, height);
}
