/** 精靈圖：動畫的每一格從左到右、從上到下排成一張 PNG，加一份寫著格數與大小的 JSON（2026-12-24 從作畫特效搬來共用） */
import { zipFiles } from '@/core/files';
import type { AnimationSource } from './source';

const MAX_SHEET = 8192;
export function sheetPlan(count: number, w: number, h: number, cellWidth: number) {
  const cw = Math.round(cellWidth);
  const ch = Math.max(1, Math.round((cellWidth * h) / w));
  const columns = Math.min(count, Math.max(1, Math.ceil(Math.sqrt((count * ch) / cw))));
  const rows = Math.ceil(count / columns);
  return {
    cw,
    ch,
    columns,
    rows,
    width: columns * cw,
    height: rows * ch,
    tooBig: columns * cw > MAX_SHEET || rows * ch > MAX_SHEET,
  };
}
export interface SheetOptions {
  /** 一共幾格 */
  frames: number;
  fps: number;
  /** 每一格畫多寬（px） */
  cellWidth: number;
  name: string;
  /** 一起寫進 JSON 的其他東西 */
  extra?: Record<string, unknown>;
}
export async function spriteSheet(source: AnimationSource, o: SheetOptions): Promise<Blob> {
  const { width, height } = source;
  const p = sheetPlan(o.frames, width, height, o.cellWidth);
  if (p.tooBig) throw new Error('排起來太大了，請把每一格的寬度改小。');
  const sheet = document.createElement('canvas');
  sheet.width = p.width;
  sheet.height = p.height;
  const ctx = sheet.getContext('2d');
  if (!ctx) throw new Error('這個瀏覽器沒辦法建立畫布。');
  for (let f = 0; f < o.frames; f++) {
    ctx.setTransform(
      p.cw / width,
      0,
      0,
      p.ch / height,
      (f % p.columns) * p.cw,
      Math.floor(f / p.columns) * p.ch,
    );
    /* 每一格只畫在自己的範圍裡 */
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, width, height);
    ctx.clip();
    source.render(ctx, f / o.fps);
    ctx.restore();
    if (f % 8 === 7) await new Promise((ok) => setTimeout(ok));
  }
  const png = await new Promise<Blob>((ok, no) =>
    sheet.toBlob((b) => (b ? ok(b) : no(new Error('存不成 PNG。'))), 'image/png'),
  );
  const info = {
    image: `${o.name}.png`,
    frameWidth: p.cw,
    frameHeight: p.ch,
    columns: p.columns,
    rows: p.rows,
    frames: o.frames,
    fps: o.fps,
    loop: source.loop ?? false,
    ...o.extra,
  };
  const zip = zipFiles([
    { name: `${o.name}.png`, data: new Uint8Array(await png.arrayBuffer()), level: 0 },
    { name: `${o.name}.json`, data: JSON.stringify(info, null, 2) },
  ]);
  return new Blob([zip], { type: 'application/zip' });
}
