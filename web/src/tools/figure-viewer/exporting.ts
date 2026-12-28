/** 匯出（規格 3.9）：停住的一格、動圖、影片、GLB */

import { type Material, type Mesh, MeshStandardMaterial, Quaternion, Vector3 } from 'three';
import { throwIfAborted } from '@/core/encode/cancel';
import { safeFileName } from '@/core/files';
import { canvasToBlob } from '@/core/image';
import { exportGlb } from '@/core/three';
import {
  type AnimationExportFormat,
  type AnimationSource,
  type Ctx2D,
  exportAnimation,
} from '@/core/timeline';
import { encodeAlphaWebm, encodeMovie, findAlphaWebmPlan, findMoviePlan } from '@/core/video';
import type { ExportContext, ExportOutput, ExportSettings } from '@/ui';
import type { MakeSpin } from '@/ui/SpinPageButton';
import { type FigureDoc, sizeOf } from './model';
import type { Move } from './moves';
import { applyPose } from './rig';
import { live, patchLive } from './session';
import { isGlass } from './shading';
import type { FigureStage } from './stage';
import { S } from './strings';

export const nameOf = (d: Pick<FigureDoc, 'title'>): string =>
  safeFileName(d.title.trim() || live().body?.name || S.file, { fallback: S.file, maxLength: 40 });

/** 一格一格照順序算：頭髮、重力都要照經過多久來動 */
function painter(stage: FigureStage, d: FigureDoc, move: Move) {
  const look = stage.getLook();
  let at = -1;
  /** 走到第 t 秒，一步不超過 1／30 秒 */
  const go = (t: number) => {
    if (t < at - 1e-6) at = -1;
    if (at < 0) {
      stage.restand();
      /* 先晃好：從前一圈的最後開始 */
      const free = { ...d, gravity: false };
      for (let i = 24; i > 0; i--)
        stage.pose(free, move, Math.max(0, move.seconds - ((i / 30) % move.seconds)));
      at = 0;
      stage.pose(d, move, 0);
    }
    const n = Math.max(1, Math.ceil((t - at) * 30 - 1e-6));
    const from = at;
    if (t > at) for (let i = 1; i <= n; i++) stage.pose(d, move, from + ((t - from) * i) / n);
    at = t;
  };
  return (g: Ctx2D, t: number, w: number, h: number, dw = w, dh = h) => {
    go(t);
    stage.setScene(d);
    /* 髮絲很細：小圖先畫大一倍再縮，才不會斷斷續續 */
    const k = Math.max(w, h) <= 1280 ? 2 : 1;
    const picture = stage.shoot(look, w * k, h * k);
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'high';
    g.drawImage(picture, 0, 0, dw, dh);
  };
}
/** played：有往前播過，存完要從頭站好；只拍現在這一格的就維持原樣（癱倒的還是癱著） */
async function taking<T>(played: boolean, run: (stage: FigureStage) => Promise<T>): Promise<T> {
  const { stage } = live();
  if (!stage?.body) throw new Error('角色還沒讀好，請等一下再試。');
  const look = stage.getLook();
  const { width, height } = stage.view.size;
  patchLive({ exporting: true });
  try {
    /* 讓「匯出中」先畫出來 */
    await new Promise((r) => setTimeout(r, 30));
    return await run(stage);
  } finally {
    stage.setLook(look);
    stage.resize(width, height);
    if (played) stage.restand();
    patchLive({ exporting: false });
  }
}

export const exportScreen = (
  d: FigureDoc,
  move: Move,
  set: ExportSettings,
  { signal, onProgress }: ExportContext,
): Promise<ExportOutput> =>
  taking(set.format !== 'png', async (stage) => {
    const { width: W, height: H } = sizeOf(d);
    const even = (v: number) => 2 * Math.max(1, Math.round((v * set.scale) / 2));
    const size = { width: even(W), height: even(H) };
    const name = nameOf(d);
    const back = d.backdrop ? d.background : null;
    const page = (alpha: boolean) => {
      const c = document.createElement('canvas');
      c.width = size.width;
      c.height = size.height;
      return { c, g: c.getContext('2d', { willReadFrequently: alpha })! };
    };
    if (set.format === 'png') {
      /* 現在畫面上的樣子：癱倒到一半的也照樣存 */
      const { c, g } = page(false);
      if (back) {
        g.fillStyle = back;
        g.fillRect(0, 0, c.width, c.height);
      }
      const k = Math.max(c.width, c.height) <= 2048 ? 2 : 1;
      g.imageSmoothingQuality = 'high';
      g.drawImage(stage.shoot(stage.getLook(), c.width * k, c.height * k), 0, 0, c.width, c.height);
      return { blob: await canvasToBlob(c, 'image/png'), fileName: `${name}.png`, ...size };
    }
    const paint = painter(stage, d, move);
    const frameCount = Math.max(2, Math.round(move.seconds * set.fps));
    if (set.format === 'mp4' || set.format === 'webm') {
      const alpha = set.format === 'webm';
      const { c, g } = page(alpha);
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
          paint(g, i / set.fps, c.width, c.height);
          return c;
        },
        onProgress: (done: number, total: number) => onProgress(done / total),
      };
      let blob: Blob;
      let ext = 'webm';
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
      duration: move.seconds,
      loop: true,
      stillTime: 0,
      render: (ctx, t) => {
        const { width, height } = ctx.canvas;
        paint(ctx, t, width, height, W, H);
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
  });

/** 整個人存成一個 GLB：站在原本的站姿，骨架和貼圖都在裡面 */
export const saveGlb = (d: FigureDoc): Promise<{ blob: Blob; fileName: string }> =>
  taking(true, async (stage) => {
    const body = stage.body!;
    body.toRest();
    body.settle(0);
    /* 角膜是「只留反光」的特別畫法，GLB 沒有：換成幾乎透明的玻璃 */
    const swapped: [Mesh, Material | Material[]][] = [];
    const clear = new MeshStandardMaterial({
      name: 'glass',
      transparent: true,
      opacity: 0.06,
      roughness: 0.05,
    });
    for (const p of body.parts)
      for (const m of p.meshes) {
        const list = [m.material].flat();
        if (!list.some(isGlass)) continue;
        swapped.push([m, m.material]);
        m.material = list.map((x) => (isGlass(x) ? clear : x));
      }
    try {
      body.scene.updateMatrixWorld(true);
      const bytes = await exportGlb(body.scene, { maxTextureSize: 2048 });
      return {
        blob: new Blob([bytes as Uint8Array<ArrayBuffer>], { type: 'model/gltf-binary' }),
        fileName: `${nameOf(d)}.glb`,
      };
    } finally {
      for (const [m, x] of swapped) m.material = x as Mesh['material'];
      clear.dispose();
    }
  });

/** 裝了骨架的模型存成 VRM：手腳轉成 T 字再固定下來，骨架換成 VRM 要的樣子（規格 3.10） */
export const saveVrm = (d: FigureDoc, author: string): Promise<{ blob: Blob; fileName: string }> =>
  taking(true, async (stage) => {
    const { body, rig } = stage;
    if (!body || !rig) throw new Error(S.noBones);
    const [{ skinned, weightsOf }, { toVrm }] = await Promise.all([
      import('./fit/build'),
      import('./fit/vrm'),
    ]);
    body.toRest();
    applyPose(rig, {
      world: new Map([...rig.rest.keys()].map((b) => [b, new Quaternion()])),
      hips: rig.rest.get('hips')!.clone(),
    });
    body.scene.updateMatrixWorld(true);
    const at = new Map(
      [...rig.rest.keys()].map((b) => [
        b,
        body.human.get(b)!.getWorldPosition(new Vector3()).toArray(),
      ]),
    );
    const made = skinned(body.scene, at, weightsOf(body.scene));
    const glb = await exportGlb(made, { maxTextureSize: 2048 });
    const name = nameOf(d);
    const bytes = toVrm(glb, [...at.keys()], { name, author });
    return {
      blob: new Blob([bytes as Uint8Array<ArrayBuffer>], { type: 'model/gltf-binary' }),
      fileName: `${name}.vrm`,
    };
  });

/** 可以轉的網頁：現在這個姿勢繞一圈 */
export const spinAround = (d: FigureDoc, make: MakeSpin) =>
  taking(false, (stage) => {
    const home = stage.getLook();
    stage.setScene(d);
    return make({
      size: sizeOf(d),
      page: d.backdrop ? d.background : null,
      draw: (ctx, w, h, turn) => {
        ctx.drawImage(stage.shoot({ ...home, yaw: home.yaw - turn }, w * 2, h * 2), 0, 0, w, h);
      },
    });
  });
