/** 匯出：STL、GLB、這個角度的圖片與轉圈的動畫、留下來的一次存。 */

import { BufferAttribute, Mesh, MeshStandardMaterial } from 'three';
import { throwIfAborted } from '@/core/encode/cancel';
import { safeFileName } from '@/core/files';
import { canvasToBlob } from '@/core/image';
import { exportGlb } from '@/core/three';
import { exportAnimation } from '@/core/timeline';
import { encodeMovie, findMoviePlan } from '@/core/video';
import type { ExportContext, ExportOutput, ExportSettings } from '@/ui';
import type { MakeSpin } from '@/ui/SpinPageButton';
import type { Plate } from './base';
import { makeMesh, makeStl } from './client';
import { CELL, type MiniDoc, type Piece, specOf } from './model';
import { namePlate } from './plate';
import { lease } from './session';
import { geometryOf, type MiniStage, paint } from './stage';
import { S } from './strings';

const STILL = 1600;
const MOVING = 640;
export const MAX_SIDE = 4096;
export const isMoving = (f: string): boolean =>
  f === 'gif' || f === 'webp' || f === 'apng' || f === 'mp4';
export const aspectOf = (d: Pick<MiniDoc, 'aspect'>): number => {
  const [w, h] = d.aspect.split(':').map(Number) as [number, number];
  return w / h;
};
export function viewSize(
  d: Pick<MiniDoc, 'aspect'>,
  format: string,
): { width: number; height: number } {
  const a = aspectOf(d);
  const long = isMoving(format) ? MOVING : STILL;
  return a >= 1
    ? { width: long, height: Math.round(long / a) }
    : { width: Math.round(long * a), height: long };
}
export const nameOf = (p: Piece): string =>
  safeFileName(p.name.trim() || S.file, { fallback: S.file, maxLength: 40 });
export const plateOf = (d: MiniDoc, p: Piece): Plate | null =>
  d.base.engrave && d.base.shape !== 'none' ? namePlate(p.name) : null;
/** 格子大小跟著身高放大 */
export const cellOf = (d: Pick<MiniDoc, 'human' | 'fine'>): number => (CELL[d.fine] * d.human) / 32;

const details = (
  stats: { high: readonly number[]; low: readonly number[]; volume: number },
  faces: number,
) => {
  const span = (i: number) => ((stats.high[i] as number) - (stats.low[i] as number)).toFixed(1);
  return [
    { label: '大小', value: `${span(0)} × ${span(2)} × 高 ${span(1)} mm` },
    { label: '用料', value: `約 ${(stats.volume / 1000).toFixed(1)} ml` },
    { label: '三角形', value: `${faces.toLocaleString('zh-TW')} 個` },
  ];
};

export async function exportModel(
  d: MiniDoc,
  format: string,
  { signal }: ExportContext,
): Promise<ExportOutput> {
  const spec = specOf(d, d.now);
  const plate = plateOf(d, d.now);
  if (format === 'stl') {
    const r = await makeStl(spec, cellOf(d), plate, signal);
    return {
      blob: new Blob([r.bytes], { type: 'model/stl' }),
      fileName: `${nameOf(d.now)}.stl`,
      details: details(r.stats, r.faces),
    };
  }
  const m = await makeMesh(spec, cellOf(d), plate, signal);
  const g = geometryOf(m.mesh);
  g.setAttribute('color', new BufferAttribute(paint(m.mesh, d.now.colors, d.finish, 0.35), 3));
  /* glTF 的長度單位是公尺 */
  g.scale(0.001, 0.001, 0.001);
  const metal = d.finish === 'bronze';
  const material = new MeshStandardMaterial({
    vertexColors: true,
    roughness: metal ? 0.34 : 0.7,
    metalness: metal ? 0.75 : 0,
  });
  const bytes = await exportGlb(new Mesh(g, material));
  g.dispose();
  material.dispose();
  throwIfAborted(signal);
  return {
    blob: new Blob([bytes as Uint8Array<ArrayBuffer>], { type: 'model/gltf-binary' }),
    fileName: `${nameOf(d.now)}.glb`,
    details: details(m.stats, m.mesh.index.length / 3),
  };
}

/** 留下來的棋子一次存成 STL */
export async function partyZip(
  d: MiniDoc,
  { signal, onProgress }: ExportContext,
): Promise<ExportOutput> {
  const { zipSync } = await import('fflate');
  const files: Record<string, Uint8Array> = {};
  let faces = 0;
  let volume = 0;
  for (const [i, p] of d.kept.entries()) {
    const r = await makeStl(specOf(d, p), cellOf(d), plateOf(d, p), signal);
    throwIfAborted(signal);
    files[`${String(i + 1).padStart(2, '0')}-${nameOf(p)}.stl`] = r.bytes;
    faces += r.faces;
    volume += r.stats.volume;
    onProgress((i + 1) / d.kept.length);
  }
  return {
    blob: new Blob([zipSync(files, { level: 6 }) as Uint8Array<ArrayBuffer>], {
      type: 'application/zip',
    }),
    fileName: `${S.file}_${d.kept.length} 個.zip`,
    details: [
      { label: '用料', value: `一共約 ${(volume / 1000).toFixed(1)} ml` },
      { label: '三角形', value: `${faces.toLocaleString('zh-TW')} 個` },
    ],
  };
}

function page(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('這個瀏覽器沒辦法建立畫布。');
  return { canvas, ctx };
}
export async function exportView(
  stage: MiniStage,
  d: MiniDoc,
  set: ExportSettings,
  { signal, onProgress }: ExportContext,
): Promise<ExportOutput> {
  const base = viewSize(d, set.format);
  const width = Math.round(base.width * set.scale);
  const height = Math.round(base.height * set.scale);
  if (Math.max(width, height) > MAX_SIDE)
    throw new Error(`單邊最多 ${MAX_SIDE} px，請把尺寸縮小。`);
  const solid = set.format === 'jpeg' || set.format === 'mp4';
  const back = d.backdrop ? d.back : solid ? '#ffffff' : null;
  const draw = (
    ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
    w: number,
    h: number,
    turn: number,
  ) => {
    if (back) {
      ctx.fillStyle = back;
      ctx.fillRect(0, 0, w, h);
    }
    stage.shoot(ctx, w, h, turn);
  };
  const name = nameOf(d.now);
  lease.busy = true;
  try {
    if (!isMoving(set.format)) {
      const { canvas, ctx } = page(width, height);
      draw(ctx, width, height, 0);
      const blob = await canvasToBlob(canvas, `image/${set.format}`, 0.93);
      return {
        blob,
        fileName: `${name}.${set.format === 'jpeg' ? 'jpg' : set.format}`,
        width,
        height,
      };
    }
    if (set.format === 'mp4') {
      const size = { width: Math.floor(width / 2) * 2, height: Math.floor(height / 2) * 2 };
      const shape = { ...size, fps: set.fps };
      const plan = await findMoviePlan({
        ...shape,
        audio: null,
        videoCodecs: ['avc1'],
        profiles: ['high', 'main', 'baseline'],
      }).catch(() => null);
      if (!plan) throw new Error('這個瀏覽器不能存 MP4，請改用 GIF、WebP 或 APNG。');
      throwIfAborted(signal);
      const frameCount = Math.max(2, Math.round(d.seconds * set.fps));
      const { canvas, ctx } = page(size.width, size.height);
      const blob = await encodeMovie({
        ...shape,
        plan,
        frameCount,
        signal,
        audio: null,
        keyFrameInterval: set.fps,
        renderFrame: (i: number) => {
          draw(ctx, size.width, size.height, (i / frameCount) * 360);
          return canvas;
        },
        onProgress: (done: number, total: number) => onProgress(done / total),
      });
      return {
        blob,
        fileName: `${name}.mp4`,
        ...size,
        frames: frameCount,
        duration: frameCount / set.fps,
      };
    }
    const r = await exportAnimation(
      {
        ...base,
        duration: d.seconds,
        loop: true,
        render: (ctx, t) =>
          stage.shoot(ctx, ctx.canvas.width, ctx.canvas.height, (t / d.seconds) * 360),
      },
      {
        format: set.format as 'gif' | 'webp' | 'apng',
        fps: set.fps,
        plays: set.plays,
        scale: set.scale,
        quantize: set.quantize,
        webpQuality: 0.86,
        background: back,
        fileName: name,
        signal,
        onProgress,
      },
    );
    return {
      blob: r.blob,
      fileName: r.fileName,
      width: r.width,
      height: r.height,
      frames: r.frames,
      duration: r.duration,
    };
  } finally {
    lease.busy = false;
  }
}

/** 可以轉的網頁：從現在的角度繞一圈 */
export async function spinAround(stage: MiniStage, d: MiniDoc, make: MakeSpin) {
  const back = d.backdrop ? d.back : null;
  lease.busy = true;
  try {
    return await make({
      size: viewSize(d, 'webp'),
      page: back,
      seconds: d.seconds,
      draw: (ctx, w, h, turn) => {
        if (back) {
          ctx.fillStyle = back;
          ctx.fillRect(0, 0, w, h);
        }
        stage.shoot(ctx, w, h, -turn);
      },
    });
  } finally {
    lease.busy = false;
  }
}
