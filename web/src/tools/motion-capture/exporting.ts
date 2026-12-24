/** 匯出（規格 3.6）：動圖、影片、停住的一格、動作檔 */
import type { Look, MapKind } from '@/core/doll/stage';
import { throwIfAborted } from '@/core/encode/cancel';
import { safeFileName } from '@/core/files';
import { canvasToBlob } from '@/core/image';
import {
  type AnimationExportFormat,
  type AnimationSource,
  type Ctx2D,
  exportAnimation,
} from '@/core/timeline';
import { encodeAlphaWebm, encodeMovie, findAlphaWebmPlan, findMoviePlan } from '@/core/video';
import type { ExportContext, ExportOutput, ExportSettings } from '@/ui';
import type { Actor, Shot } from './actor';
import { toBvh } from './bvh';
import { offsetBy } from './camera';
import { STANDARD_REST } from './humanoid';
import { type MotionDoc, sizeOf } from './model';
import type { Clip } from './motion';
import { live, patchLive, viewNow } from './session';
import { S, SAMPLE_LABEL } from './strings';
import { momentOf, playLength } from './useMotion';
import { toVrma } from './vrma';

export const nameOf = (d: MotionDoc): string =>
  safeFileName(d.title.trim() || (d.take ? d.take.name : SAMPLE_LABEL[d.sample]) || S.file, {
    fallback: S.file,
    maxLength: 40,
  });
const kindOf = (d: MotionDoc): MapKind => (d.actor === 'vrm' ? 'doll' : viewNow().kind);

/** 把某一秒畫出來的方法 */
function painter(actor: Actor, clip: Clip, d: MotionDoc) {
  const kind = kindOf(d);
  const length = playLength(clip, d);
  const { look, follow } = viewNow();
  const base = look ?? actor.getLook();
  const shot = (t: number): Shot => ({
    moment: momentOf(clip, d, t),
    time: t,
    loop: d.loop ? length : 0,
    doc: d,
    kind,
  });
  const lookAt = (s: Shot): Look => (follow ? offsetBy(base, actor.spot(d, s.moment), 1) : base);
  return {
    kind,
    length,
    /** VRM 角色的描邊很細，小圖先畫大一倍再縮，線才不會斷斷續續 */
    paint(g: Ctx2D, t: number, w: number, h: number, dw = w, dh = h) {
      const s = shot(t);
      const k = d.actor === 'vrm' && Math.max(w, h) <= 1280 ? 2 : 1;
      const picture = actor.shoot(s, lookAt(s), w * k, h * k);
      g.imageSmoothingEnabled = true;
      g.imageSmoothingQuality = 'high';
      g.drawImage(picture, 0, 0, dw, dh);
    },
    /** 頭髮、裙子先晃好：循環的從前一圈的最後開始，不循環的停在第一格 */
    warm() {
      const n = 45;
      actor.warm(
        Array.from({ length: n }, (_, i) => {
          const t = d.loop ? length - (((n - i) / 30) % length) : 0;
          return { ...shot(t), time: (i - n) / 30, loop: 0 };
        }),
      );
    },
  };
}

export async function exportScreen(
  d: MotionDoc,
  clip: Clip,
  still: number,
  set: ExportSettings,
  { signal, onProgress }: ExportContext,
): Promise<ExportOutput> {
  const { actor } = live();
  if (!actor) throw new Error('角色還沒讀好，請等一下再試。');
  patchLive({ exporting: true });
  try {
    /* 讓「匯出中」先畫出來 */
    await new Promise((r) => setTimeout(r, 30));
    const p = painter(actor, clip, d);
    const { width: W, height: H } = sizeOf(d);
    const even = (v: number) => 2 * Math.max(1, Math.round((v * set.scale) / 2));
    const size = { width: even(W), height: even(H) };
    const name = nameOf(d);
    const back = d.backdrop && p.kind === 'doll' ? d.background : null;
    if (set.format === 'png') {
      const c = document.createElement('canvas');
      c.width = size.width;
      c.height = size.height;
      const g = c.getContext('2d')!;
      if (back) {
        g.fillStyle = back;
        g.fillRect(0, 0, c.width, c.height);
      }
      p.warm();
      p.paint(g, still, size.width, size.height);
      return { blob: await canvasToBlob(c, 'image/png'), fileName: `${name}.png`, ...size };
    }
    const frameCount = Math.max(2, Math.round(p.length * set.fps));
    if (set.format === 'mp4' || set.format === 'webm') {
      const c = document.createElement('canvas');
      c.width = size.width;
      c.height = size.height;
      const alpha = set.format === 'webm';
      const g = c.getContext('2d', { willReadFrequently: alpha })!;
      const common = {
        ...size,
        fps: set.fps,
        frameCount,
        signal,
        audio: null,
        keyFrameInterval: set.fps,
        renderFrame: (i: number) => {
          g.clearRect(0, 0, c.width, c.height);
          if (!alpha || back) {
            g.fillStyle = back ?? d.background;
            g.fillRect(0, 0, c.width, c.height);
          }
          p.paint(g, i / set.fps, c.width, c.height);
          return c;
        },
        onProgress: (done: number, total: number) => onProgress(done / total),
      };
      let blob: Blob;
      let ext = 'webm';
      p.warm();
      if (alpha) {
        const plan = await findAlphaWebmPlan({ ...size, fps: set.fps, audio: false }).catch(
          () => null,
        );
        if (!plan)
          throw new Error('這個瀏覽器不能存透明的 WebM，請改用 WebP、APNG，或換成 Chrome、Edge。');
        blob = await encodeAlphaWebm({ ...common, plan });
      } else {
        const plan = await findMoviePlan({
          ...size,
          fps: set.fps,
          audio: null,
          videoCodecs: ['avc1', 'vp09'],
          profiles: ['high', 'main', 'baseline'],
        }).catch(() => null);
        if (!plan) throw new Error('這個瀏覽器不能存 MP4，請改用 WebP、APNG 或 GIF。');
        ext = plan.extension;
        blob = await encodeMovie({ ...common, plan });
      }
      return {
        blob,
        fileName: `${name}.${ext}`,
        ...size,
        frames: frameCount,
        duration: frameCount / set.fps,
      };
    }
    throwIfAborted(signal);
    const source: AnimationSource = {
      width: W,
      height: H,
      duration: p.length,
      loop: true,
      stillTime: 0,
      prepare: async () => p.warm(),
      render: (ctx, t) => {
        const { width, height } = ctx.canvas;
        p.paint(ctx, t, width, height, W, H);
      },
    };
    const r = await exportAnimation(source, {
      format: set.format as AnimationExportFormat,
      fps: set.fps,
      plays: set.plays,
      scale: set.scale,
      quantize: set.quantize,
      background: back,
      webpQuality: 0.88,
      fileName: name,
      signal,
      onProgress,
    });
    return {
      blob: r.blob,
      fileName: r.fileName,
      width: r.width,
      height: r.height,
      frames: r.frames,
      duration: r.duration,
    };
  } finally {
    actor.restore();
    patchLive({ exporting: false });
  }
}

export type MotionFile = 'bvh' | 'vrma';
export function motionFile(
  d: MotionDoc,
  clip: Clip,
  format: MotionFile,
  fps: number,
): { blob: Blob; fileName: string } {
  const who = live().character;
  const rest = d.actor === 'vrm' && who && who.id === d.vrm?.id ? who.who.rest : STANDARD_REST;
  const o = { fps, speed: d.speed / 100, loop: d.loop };
  const blob =
    format === 'bvh'
      ? new Blob([toBvh(clip, rest, o)], { type: 'text/plain' })
      : new Blob([toVrma(clip, rest, { ...o, face: d.face / 100 })], {
          type: 'model/gltf-binary',
        });
  return { blob, fileName: `${nameOf(d)}.${format}` };
}
