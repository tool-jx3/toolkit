/** 匯出：走來走去的網頁、連續圖加說明檔、一格一張 */
import { type ZipEntry, zipFiles } from '@/core/files';
import { canvasToBlob } from '@/core/image';
import { type InteractiveHtml, interactiveFileName, mountedHtml } from '@/core/interactive';
import {
  actionOf,
  type Bitmaps,
  boxOf,
  drawCell,
  framesOf,
  makePage,
  sheetCanvas,
  sheetInfo,
  sheetPlan,
  timing,
} from './clip';
import type { Char, WalkDoc } from './model';
import type { ActionId } from './parts';
import { mountStroll, type StrollConfig, strollCss } from './player';
import { S } from './strings';

/** 走來走去要用到的動作 */
export const strollActs = (d: WalkDoc): ActionId[] => [
  ...new Set<ActionId>([
    'idle',
    'walk',
    ...(d.stroll.mode === 'follow' ? (['run'] as const) : []),
    'jump',
    ...d.stroll.acts,
  ]),
];
export function strollConfig(d: WalkDoc, images: Bitmaps, height: number): StrollConfig {
  const s = d.stroll;
  const wanted = strollActs(d);
  /* 走路的速度另外調，一格的長度照原本的 */
  const plain = { ...d, speed: 100 };
  return {
    title: d.title.trim(),
    height,
    mode: s.mode,
    zoom: s.zoom,
    speed: s.speed,
    extra: s.acts,
    ground: s.ground,
    names: s.names,
    shadow: s.shadow,
    back: s.backdrop ? s.back : '',
    sprites: d.chars.map((c) => {
      const acts = [...new Set(wanted.map((a) => actionOf(c, a)))];
      const n = framesOf(d, c);
      const box = boxOf({ ...d, cell: 'auto' }, [c], () => acts, images);
      const { canvas, ctx } = makePage(box.w * n, box.h * acts.length);
      acts.forEach((a, y) => {
        for (let i = 0; i < n; i++)
          drawCell(ctx, d, c, a, i, 'right', box, images, i * box.w, y * box.h);
      });
      return {
        name: c.name.trim(),
        sheet: canvas.toDataURL('image/png'),
        w: box.w,
        h: box.h,
        frames: n,
        acts: acts.map((id, row) => ({ id, row, times: timing(plain, c, id) })),
      };
    }),
  };
}
export const htmlName = (d: WalkDoc): string => interactiveFileName(S.name, d.title);
export const strollHtml = (d: WalkDoc, images: Bitmaps): InteractiveHtml =>
  mountedHtml({
    name: S.name,
    prefix: 'pw',
    title: d.title,
    page: 'html,body{margin:0;height:100%;overflow:hidden;background:transparent}',
    css: strollCss,
    mount: mountStroll,
    config: strollConfig(d, images, 0),
  });

const png = async (c: HTMLCanvasElement) =>
  new Uint8Array(await (await canvasToBlob(c, 'image/png')).arrayBuffer());
/** 每個人一張連續圖與一份說明檔；each：再加上一格一張的 PNG */
export async function sheetZip(
  d: WalkDoc,
  chars: readonly Char[],
  images: Bitmaps,
  each: boolean,
): Promise<Blob> {
  const files: ZipEntry[] = [];
  const used = new Set<string>();
  for (const [i, c] of chars.entries()) {
    const base = c.name.trim().replace(/[\\/:*?"<>|\s]+/g, '_') || `角色${i + 1}`;
    let name = base;
    for (let n = 2; used.has(name); n++) name = `${base}_${n}`;
    used.add(name);
    const plan = sheetPlan(d, c, images);
    files.push({ name: `${name}.png`, data: await png(sheetCanvas(d, c, images, plan)), level: 0 });
    files.push({
      name: `${name}.json`,
      data: JSON.stringify(sheetInfo(d, c, plan, `${name}.png`), null, 2),
    });
    if (!each) continue;
    for (const r of plan.rows)
      for (let f = 0; f < plan.frames; f++) {
        const { canvas, ctx } = makePage(plan.box.w * plan.zoom, plan.box.h * plan.zoom);
        drawCell(ctx, d, c, r.action, f, r.facing, plan.box, images, 0, 0, plan.zoom);
        files.push({
          name: `${name}/${r.action}_${r.facing}_${f + 1}.png`,
          data: await png(canvas),
          level: 0,
        });
      }
  }
  return new Blob([zipFiles(files) as BlobPart], { type: 'application/zip' });
}
