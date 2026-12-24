/** 把動畫存成動圖、一格一張的 PNG 或影片（規格 3.13）。 */
import type { DollStage, Look, MapKind } from '@/core/doll/stage';
import { safeFileName } from '@/core/files';
import { type AnimationExportFormat, exportAnimation } from '@/core/timeline';
import type { ExportContext, ExportOutput, ExportSettings } from '@/ui';
import type { PictureClip } from '@/ui/PictureMotion';
import { filmAt, filmLoops, filmTiming, type PoseDoc } from './film';
import { aspectOf } from './model';
import { KIND_LABEL, S } from './strings';

/** 會動的圖長邊多大 */
const LONG = 640;
export function filmSize(d: Pick<PoseDoc, 'aspect'>): { width: number; height: number } {
  const a = aspectOf(d.aspect);
  const even = (v: number) => Math.round(v / 2) * 2;
  return a >= 1 ? { width: LONG, height: even(LONG / a) } : { width: even(LONG * a), height: LONG };
}
export const FILM_FORMATS = ['webp', 'gif', 'apng', 'zip', 'mp4'] as const;

export async function exportFilm(
  stage: DollStage,
  d: PoseDoc,
  o: { kind: MapKind; look: Look },
  set: ExportSettings,
  ctx: ExportContext,
): Promise<ExportOutput> {
  const size = filmSize(d);
  const movie = set.format === 'mp4';
  const clip: PictureClip = {
    ...size,
    duration: filmTiming(d.film).total,
    loop: filmLoops(d.film),
    frame: () => ({ ...size, items: [] }),
    render: (g, t) => {
      const { width, height } = g.canvas;
      const now = { ...d, ...filmAt(d, t) };
      const shot = stage.shoot({
        kind: o.kind,
        doc: now,
        figures: now.figures,
        look: o.look,
        width,
        height,
      });
      g.setTransform(1, 0, 0, 1, 0, 0);
      if (movie) {
        g.fillStyle = '#ffffff';
        g.fillRect(0, 0, width, height);
      }
      g.drawImage(shot, 0, 0);
    },
  };
  const title = d.title.trim() || S.file;
  const name = safeFileName(`${title}_${o.kind === 'doll' ? '動畫' : KIND_LABEL[o.kind]}`, {
    fallback: S.file,
    maxLength: 50,
  });
  if (movie) {
    const { exportClipMovie } = await import('@/ui/clipMovie');
    return exportClipMovie(
      clip,
      null,
      { format: 'mp4', fps: set.fps, name, fallback: S.file, scale: set.scale },
      ctx,
    );
  }
  const { width, height, duration, loop } = clip;
  const r = await exportAnimation(
    { width, height, duration, loop, render: clip.render! },
    {
      format: set.format as AnimationExportFormat,
      fps: set.fps,
      plays: set.plays,
      scale: set.scale,
      quantize: set.quantize,
      webpQuality: 0.88,
      fileName: name,
      signal: ctx.signal,
      onProgress: ctx.onProgress,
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
}
