/** 匯出成 Tiled 的地圖：ZIP 裡一個 .tmj 與一張圖塊表（用到的每一種小格各畫一格，轉向與翻轉記在地圖裡） */
import { zipFiles } from '@/core/files';
import { canvasToBlob } from '@/core/image';
import { atlasCols, atlasParts, tiledJson } from '../model/exchange';
import type { TileMap } from '../model/types';
import { drawPlaced } from '../render/draw';
import type { Lookups } from './png';

export async function exportTiled(
  map: TileMap,
  base: string,
  px: number,
  look: Lookups,
): Promise<{ blob: Blob }> {
  const parts = atlasParts(map);
  const cols = atlasCols(parts.length);
  const c = document.createElement('canvas');
  c.width = cols * px;
  c.height = Math.ceil(parts.length / cols) * px;
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('canvas');
  parts.forEach((p, i) => {
    const def = look.defs(p.t);
    const img = def && look.images(def.src);
    if (def && img)
      drawPlaced(
        ctx,
        def,
        { r: 0, f: false, p: p.p },
        img,
        (i % cols) * px,
        Math.floor(i / cols) * px,
        px,
        px,
      );
  });
  const image = `${base}-圖塊.png`;
  const png = new Uint8Array(await (await canvasToBlob(c, 'image/png')).arrayBuffer());
  c.width = 1;
  c.height = 1;
  const bytes = zipFiles([
    { name: `${base}.tmj`, data: tiledJson(map, image, px) },
    { name: image, data: png, level: 0 },
  ]);
  return { blob: new Blob([bytes as Uint8Array<ArrayBuffer>], { type: 'application/zip' }) };
}
