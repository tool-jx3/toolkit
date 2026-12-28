/** 匯出：這個角度的圖片、一整組表情、會動的圖、GLB 與 VRM。 */

import { throwIfAborted } from '@/core/encode/cancel';
import { safeFileName } from '@/core/files';
import { canvasToBlob } from '@/core/image';
import { exportAnimation } from '@/core/timeline';
import { encodeMovie, findMoviePlan } from '@/core/video';
import type { ExportContext, ExportOutput, ExportSettings } from '@/ui';
import type { MakeSpin } from '@/ui/SpinPageButton';
import { createFilm, makingSeconds } from './making';
import { type Aspect, type AvatarDoc, aspectOf, type Motion } from './model';
import { makeGlb, makeVrm, type Source } from './modeling';
import { faceOf, moodOf } from './moods';
import { wornPieces } from './pieces/shelf';
import { matricesOf } from './posing';
import { lease } from './session';
import { motionName, S } from './strings';
import type { Studio } from './studio';
import { loadTrack } from './tracks';

const STILL = 1600;
const MOVING = 640;
const MOOD = 1000;
export const MAX_SIDE = 4096;
type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

const boxOf = (a: number, long: number) =>
  a >= 1
    ? { width: long, height: Math.round(long / a) }
    : { width: Math.round(long * a), height: long };
export const sizeOf = (aspect: Aspect, kind: 'image' | 'moods' | 'motion') =>
  boxOf(aspectOf(aspect), kind === 'image' ? STILL : kind === 'moods' ? MOOD : MOVING);
export const nameOf = (d: Pick<AvatarDoc, 'now'>): string =>
  safeFileName(d.now.name.trim() || S.file, { fallback: S.file, maxLength: 40 });

function page(width: number, height: number) {
  if (Math.max(width, height) > MAX_SIDE)
    throw new Error(`單邊最多 ${MAX_SIDE} px，請把尺寸縮小。`);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('這個瀏覽器沒辦法建立畫布。');
  return { canvas, ctx };
}
/** 匯出時預覽先不要畫；做完回到原本的樣子 */
async function taking<T>(studio: Studio, d: AvatarDoc, run: () => Promise<T>): Promise<T> {
  if (!studio.ready) throw new Error(S.wait);
  const home = studio.stage.getCamera();
  lease.busy = true;
  try {
    return await run();
  } finally {
    studio.rest(d);
    studio.stage.setCamera(home);
    lease.busy = false;
  }
}
const backOf = (d: AvatarDoc, solid: boolean) =>
  d.scene.backdrop ? d.scene.back : solid ? '#ffffff' : null;
function shot(studio: Studio, ctx: Ctx, w: number, h: number, back: string | null) {
  ctx.clearRect(0, 0, w, h);
  if (back) {
    ctx.fillStyle = back;
    ctx.fillRect(0, 0, w, h);
  }
  studio.stage.shoot(ctx, w, h);
}

export const exportImage = (
  studio: Studio,
  d: AvatarDoc,
  set: ExportSettings,
): Promise<ExportOutput> =>
  taking(studio, d, async () => {
    const base = sizeOf(d.scene.aspect, 'image');
    const [width, height] = [
      Math.round(base.width * set.scale),
      Math.round(base.height * set.scale),
    ];
    const { canvas, ctx } = page(width, height);
    studio.rest(d);
    shot(studio, ctx, width, height, backOf(d, set.format === 'jpeg'));
    return {
      blob: await canvasToBlob(canvas, `image/${set.format}`, 0.93),
      fileName: `${nameOf(d)}.${set.format === 'jpeg' ? 'jpg' : set.format}`,
      width,
      height,
    };
  });

/** 一整組表情：鏡頭、姿勢都一樣，只有臉不一樣；最後附一張總覽 */
export const exportMoods = (
  studio: Studio,
  d: AvatarDoc,
  set: ExportSettings,
  { signal, onProgress }: ExportContext,
): Promise<ExportOutput> =>
  taking(studio, d, async () => {
    if (!d.set.length) throw new Error('先選要存哪些表情。');
    const { zipSync } = await import('fflate');
    const base = sizeOf(d.scene.aspect, 'moods');
    const [width, height] = [
      Math.round(base.width * set.scale),
      Math.round(base.height * set.scale),
    ];
    const { canvas, ctx } = page(width, height);
    const cols = Math.ceil(Math.sqrt(d.set.length));
    const small = boxOf(aspectOf(d.scene.aspect), 360);
    const label = 34;
    const sheet = page(cols * small.width, Math.ceil(d.set.length / cols) * (small.height + label));
    sheet.ctx.fillStyle = '#ffffff';
    sheet.ctx.fillRect(0, 0, sheet.canvas.width, sheet.canvas.height);
    const files: Record<string, Uint8Array> = {};
    const name = nameOf(d);
    studio.rest(d);
    for (const [i, id] of d.set.entries()) {
      throwIfAborted(signal);
      studio.mood(faceOf(id), d);
      shot(studio, ctx, width, height, backOf(d, false));
      const title = moodOf(id).name;
      files[`${name}_${title}.png`] = new Uint8Array(
        await (await canvasToBlob(canvas, 'image/png')).arrayBuffer(),
      );
      const [x, y] = [(i % cols) * small.width, Math.floor(i / cols) * (small.height + label)];
      sheet.ctx.drawImage(canvas, x, y, small.width, small.height);
      sheet.ctx.fillStyle = '#2b2a33';
      sheet.ctx.font = '500 20px "Noto Sans TC", sans-serif';
      sheet.ctx.textAlign = 'center';
      sheet.ctx.fillText(title, x + small.width / 2, y + small.height + 23);
      onProgress((i + 1) / (d.set.length + 1));
    }
    files[`${name}_總覽.png`] = new Uint8Array(
      await (await canvasToBlob(sheet.canvas, 'image/png')).arrayBuffer(),
    );
    return {
      blob: new Blob([zipSync(files, { level: 0 }) as Uint8Array<ArrayBuffer>], {
        type: 'application/zip',
      }),
      fileName: `${name}_表情 ${d.set.length} 種.zip`,
      details: [
        { label: '每張', value: `${width} × ${height} px` },
        { label: '張數', value: `${d.set.length} 種表情＋1 張總覽` },
      ],
    };
  });

/** 會動的圖或影片；draw 畫第 t 秒 */
async function film(
  d: AvatarDoc,
  set: ExportSettings,
  { signal, onProgress }: ExportContext,
  {
    name,
    seconds,
    draw,
  }: {
    name: string;
    seconds: number;
    draw: (ctx: Ctx, w: number, h: number, t: number, fill: string | null) => void;
  },
): Promise<ExportOutput> {
  const base = sizeOf(d.scene.aspect, 'motion');
  const back = backOf(d, set.format === 'mp4');
  if (set.format === 'mp4') {
    const even = (v: number) => Math.floor((v * set.scale) / 2) * 2;
    const size = { width: even(base.width), height: even(base.height) };
    const shape = { ...size, fps: set.fps };
    const plan = await findMoviePlan({
      ...shape,
      audio: null,
      videoCodecs: ['avc1'],
      profiles: ['high', 'main', 'baseline'],
    }).catch(() => null);
    if (!plan) throw new Error('這個瀏覽器不能存 MP4，請改用 GIF、WebP 或 APNG。');
    throwIfAborted(signal);
    const frameCount = Math.max(2, Math.round(seconds * set.fps));
    const { canvas, ctx } = page(size.width, size.height);
    const blob = await encodeMovie({
      ...shape,
      plan,
      frameCount,
      signal,
      audio: null,
      keyFrameInterval: set.fps,
      renderFrame: (i: number) => {
        draw(ctx, size.width, size.height, i / set.fps, back);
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
      duration: seconds,
      loop: true,
      render: (ctx, t) => draw(ctx, ctx.canvas.width, ctx.canvas.height, t, back),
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
}

const fileOf = (d: AvatarDoc, act: string) =>
  `${nameOf(d)}_${safeFileName(act, { fallback: '動作', maxLength: 30 })}`;
const needTrack = async (d: AvatarDoc, motion: Motion) => {
  if (motion === 'own' && !(await loadTrack(d))) throw new Error('送來的動作不見了，請再送一次。');
};
export const exportMotion = (
  studio: Studio,
  d: AvatarDoc,
  set: ExportSettings,
  ctx: ExportContext,
): Promise<ExportOutput> =>
  taking(studio, d, async () => {
    await needTrack(d, d.motion);
    const home = studio.stage.getCamera();
    return film(d, set, ctx, {
      name: fileOf(d, motionName(d)),
      seconds: d.seconds,
      draw: (to, w, h, t, fill) => {
        const turn = studio.move(d.motion, t / d.seconds, d.seconds, d);
        studio.stage.setCamera({ ...home, yaw: home.yaw + turn });
        shot(studio, to, w, h, fill);
      },
    });
  });
/** 建模過程短片 */
export const exportMaking = (
  studio: Studio,
  d: AvatarDoc,
  set: ExportSettings,
  ctx: ExportContext,
): Promise<ExportOutput> =>
  taking(studio, d, async () => {
    await needTrack(d, d.making.motion);
    const home = studio.stage.getCamera();
    const made = await createFilm(studio, d, d.making);
    try {
      throwIfAborted(ctx.signal);
      return await film(d, set, ctx, {
        name: fileOf(d, '建模過程'),
        seconds: makingSeconds(d.making),
        draw: (to, w, h, t, back) => made.draw(to, w, h, t, back, home),
      });
    } finally {
      made.dispose();
    }
  });

/** 用了哪些載入的髮型、服裝檔：出處與條件要寫進檔案 */
const sourcesOf = (d: AvatarDoc): Source[] =>
  wornPieces(d.now).map((p) => ({
    name: p.name,
    authors: p.terms?.authors ?? [],
    notes: p.terms?.notes ?? [],
    url: p.terms?.url ?? '',
  }));
export const exportModel = (
  studio: Studio,
  d: AvatarDoc,
  format: string,
  { signal, onProgress }: ExportContext,
  /** 最多幾個三角形；0＝照原本 */
  most = 0,
): Promise<ExportOutput> =>
  taking(studio, d, async () => {
    const { worn, rig } = studio;
    if (!worn || !rig || !studio.stand) throw new Error(S.wait);
    studio.rest(d);
    const name = nameOf(d);
    let r: Awaited<ReturnType<typeof makeGlb>>;
    const more: { label: string; value: string }[] = [];
    if (format === 'vrm') {
      /* 封面：正面的臉 */
      const cam = studio.frame('bust', 0, 2, { ...d, scene: { ...d.scene, aspect: '1:1' } });
      if (cam) studio.stage.setCamera(cam);
      const { canvas, ctx } = page(512, 512);
      shot(studio, ctx, 512, 512, d.scene.backdrop ? d.scene.back : '#eef1f6');
      const cover = new Uint8Array(await (await canvasToBlob(canvas, 'image/png')).arrayBuffer());
      onProgress(0.2);
      const v = await makeVrm(d.now, worn.order, worn.wardrobe, d.scene, {
        name: d.now.name.trim() || S.file,
        author: d.author.trim(),
        cover,
        sources: sourcesOf(d),
        most,
      });
      more.push({ label: '會搖的', value: v.chains ? `${v.chains} 串` : '沒有' });
      r = v;
    } else {
      studio.straight();
      const parts = studio.stage.parts().filter((p) => p.id !== 'pick');
      r = await makeGlb(
        parts,
        rig,
        matricesOf(studio.stand, d.pose, worn.order.body),
        name,
        sourcesOf(d),
        most,
        {
          Face: studio.stage.parts('head'),
          Hair: studio.stage.parts('hair'),
          Accessory: studio.stage.parts('gear'),
        },
      );
    }
    throwIfAborted(signal);
    return {
      blob: new Blob([r.bytes], { type: 'model/gltf-binary' }),
      fileName: `${name}${most ? '-low' : ''}.${format}`,
      details: [{ label: '三角形', value: `${r.faces.toLocaleString('zh-TW')} 個` }, ...more],
    };
  });

/** 可以轉的網頁：照現在的姿勢與表情繞一圈 */
export async function spinAround(studio: Studio, d: AvatarDoc, make: MakeSpin) {
  /* 一打開就按：等衣服做好 */
  for (let i = 0; i < 150 && !studio.ready; i++) await new Promise((r) => setTimeout(r, 200));
  return taking(studio, d, () => {
    const home = studio.stage.getCamera();
    const back = backOf(d, false);
    studio.rest(d);
    return make({
      size: sizeOf(d.scene.aspect, 'image'),
      page: back,
      draw: (ctx, w, h, turn) => {
        studio.stage.setCamera({ ...home, yaw: home.yaw - turn });
        shot(studio, ctx, w, h, back);
      },
    });
  });
}
