/**
 * 匯出（規格 1.8、3.10～3.12）：動圖（共用的 exportAnimation）、影片（MP4，不行時 WebM）、各角度的 PNG、GM 的解答圖、
 * 玩家的 HTML、GLB、STL。畫面都由 SolidStage 以平行投影畫。
 */
import { throwIfAborted } from '@/core/encode/cancel';
import { safeFileName } from '@/core/files';
import { canvasToBlob } from '@/core/image';
import { type AnimationSource, exportAnimation } from '@/core/timeline';
import {
  encodeAlphaWebm,
  encodeMovie,
  findAlphaWebmPlan,
  findMoviePlan,
  VideoEncodeError,
} from '@/core/video';
import type { ExportBatchOutput, ExportContext, ExportOutput, ExportSettings } from '@/ui';
import type { BuiltSolid } from './build';
import { answerList, type Doc, usedFaces } from './model';
import { type FramedPose, fitView, type MotionStage, poseAt } from './motion';
import { buildPlayerHtml, sealAnswers } from './playerHtml';
import { drawSheet } from './sheet';
import type { SolidStage } from './stage';
import { solidStl } from './stl';
import { S } from './strings';
import { FACE_POSE, type Pose } from './views';

const T = S.exp;

/** 100% 的邊長（px） */
export const PICTURE = 640;
/** 寬 × 高 × 格數的上限 */
export const PIXEL_BUDGET = 260_000_000;
/** 沒有透明的影片鋪的底 */
const VIDEO_DARK = '#17161b';

export interface ExportJob {
  doc: Doc;
  solid: BuiltSolid;
  riddle: Pose;
  /** 沒有 WebGL 時 null（只剩 HTML 與 STL 能做） */
  stage: SolidStage | null;
}

/** 檔名的開頭：標題，沒有標題時是工具名 */
export const fileBase = (d: Doc): string =>
  safeFileName(d.riddle.title.trim() || T.base, { fallback: T.base, maxLength: 40 });

const fillColor = (d: Doc): string | null =>
  d.look.backdrop === 'color' ? d.look.backdropColor : null;

function needStage(job: ExportJob): SolidStage {
  if (!job.stage) throw new Error(T.needWebgl);
  return job.stage;
}

function motionOf(job: ExportJob): MotionStage {
  const { nx, ny, nz } = job.solid.volume;
  return { riddle: job.riddle, faces: usedFaces(job.doc), dims: [nx, ny, nz] };
}

export const frameTotal = (d: Doc, fps: number): number =>
  Math.max(2, Math.round(d.motion.seconds * fps));

async function animated(
  job: ExportJob,
  set: ExportSettings,
  ctx: ExportContext,
): Promise<ExportOutput> {
  const stage = needStage(job);
  const { doc: d } = job;
  const where = motionOf(job);
  const source: AnimationSource = {
    width: PICTURE,
    height: PICTURE,
    duration: d.motion.seconds,
    loop: true,
    render: (c, t) => {
      /* 直接照輸出的大小畫，不經過縮放 */
      const size = c.canvas.width;
      c.setTransform(1, 0, 0, 1, 0, 0);
      stage.shoot(c, poseAt(d.motion, t / d.motion.seconds, where), size);
    },
  };
  const r = await exportAnimation(source, {
    format: set.format as 'apng' | 'gif' | 'webp',
    fps: set.fps,
    plays: set.plays,
    scale: set.scale,
    quantize: set.quantize,
    background: fillColor(d),
    fileName: `${fileBase(d)}_${S.motion.kinds[d.motion.kind]}`,
    signal: ctx.signal,
    onProgress: ctx.onProgress,
  });
  return {
    blob: r.blob,
    fileName: r.fileName,
    width: r.width,
    height: r.height,
    frames: r.frames,
    storedFrames: r.storedFrames,
    duration: r.duration,
    details: [{ label: T.details.motion, value: S.motion.kinds[d.motion.kind] }],
  };
}

/** 影片：先試 MP4（H.264），不行時 WebM；都沒有透明 */
async function video(
  job: ExportJob,
  set: ExportSettings,
  { signal, onProgress }: ExportContext,
): Promise<ExportOutput> {
  const stage = needStage(job);
  const { doc: d } = job;
  const size = Math.round((PICTURE * set.scale) / 2) * 2;
  const shape = { width: size, height: size, fps: set.fps };
  const frameCount = frameTotal(d, set.fps);
  const mp4 = await findMoviePlan({
    ...shape,
    audio: null,
    videoCodecs: ['avc1'],
    profiles: ['high', 'main', 'baseline'],
  }).catch(() => null);
  const webm = mp4 ? null : await findAlphaWebmPlan({ ...shape, opaque: true }).catch(() => null);
  if (!mp4 && !webm) throw new Error(T.noVideo);
  throwIfAborted(signal);
  const page = document.createElement('canvas');
  page.width = size;
  page.height = size;
  const c = page.getContext('2d', { willReadFrequently: !!webm });
  if (!c) throw new Error('無法建立畫布');
  const where = motionOf(job);
  const common = {
    ...shape,
    frameCount,
    signal,
    keyFrameInterval: set.fps,
    audio: null,
    renderFrame: (i: number) => {
      c.fillStyle = fillColor(d) ?? VIDEO_DARK;
      c.fillRect(0, 0, size, size);
      stage.shoot(c, poseAt(d.motion, i / frameCount, where), size);
      return page;
    },
    onProgress: (done: number, total: number) => onProgress(done / total, T.drawing(done, total)),
  };
  try {
    const blob = mp4
      ? await encodeMovie({ ...common, plan: mp4 })
      : await encodeAlphaWebm({ ...common, plan: webm as NonNullable<typeof webm> });
    return {
      blob,
      fileName: `${fileBase(d)}_${S.motion.kinds[d.motion.kind]}.${mp4 ? 'mp4' : 'webm'}`,
      width: size,
      height: size,
      frames: frameCount,
      duration: frameCount / set.fps,
      details: [{ label: T.details.motion, value: S.motion.kinds[d.motion.kind] }],
    };
  } catch (e) {
    if (e instanceof VideoEncodeError && (e.code === 'encoder' || e.code === 'unsupported'))
      throw new Error(T.noVideo);
    throw e;
  }
}

/** 謎面與用到的每一面各一張 */
async function pictures(
  job: ExportJob,
  set: ExportSettings,
  { signal, onProgress }: ExportContext,
): Promise<ExportBatchOutput> {
  const stage = needStage(job);
  const { doc: d } = job;
  const size = Math.round(PICTURE * set.scale);
  const shots: { name: string; pose: Pose }[] = [
    { name: T.parts.riddle, pose: job.riddle },
    ...usedFaces(d).map((f) => ({ name: S.face[f], pose: FACE_POSE[f] })),
  ];
  const files: ExportOutput[] = [];
  for (const [i, shot] of shots.entries()) {
    throwIfAborted(signal);
    onProgress(i / shots.length, shot.name);
    const page = document.createElement('canvas');
    page.width = size;
    page.height = size;
    const c = page.getContext('2d');
    if (!c) throw new Error('無法建立畫布');
    const fill = fillColor(d);
    if (fill) {
      c.fillStyle = fill;
      c.fillRect(0, 0, size, size);
    }
    const framed: FramedPose = { ...shot.pose, view: fitView(shot.pose, stage.dims()) };
    stage.shoot(c, framed, size);
    files.push({
      blob: await canvasToBlob(page, 'image/png'),
      fileName: `${fileBase(d)}_${shot.name}.png`,
      width: size,
      height: size,
    });
  }
  onProgress(1);
  return { files, zipName: `${fileBase(d)}_${T.parts.zip}` };
}

/** 玩家的 HTML 的內容（匯出與「開新視窗試玩」用同一份） */
export async function playerHtml(job: Omit<ExportJob, 'stage'>): Promise<string> {
  return buildPlayerHtml({
    doc: job.doc,
    solid: job.solid,
    riddle: job.riddle,
    sealed: await sealAnswers(job.doc),
  });
}

const dimsText = (job: ExportJob): string => {
  const { nx, ny, nz } = job.solid.volume;
  const k = job.doc.longest / Math.max(nx, ny, nz);
  return T.details.mm(nx * k, ny * k, nz * k);
};

const modelDetails = (job: ExportJob) => [
  { label: T.details.size, value: dimsText(job) },
  {
    label: T.details.triangles,
    value: (job.solid.surface.index.length / 3).toLocaleString('zh-TW'),
  },
];

export async function exportAs(
  job: ExportJob,
  set: ExportSettings,
  ctx: ExportContext,
): Promise<ExportOutput | ExportBatchOutput> {
  const { doc: d, solid } = job;
  const { nx, ny, nz } = solid.volume;
  switch (set.format) {
    case 'video':
      return video(job, set, ctx);
    case 'png':
      return pictures(job, set, ctx);
    case 'sheet': {
      const page = await drawSheet(needStage(job), d, solid, job.riddle);
      return {
        blob: await canvasToBlob(page, 'image/png'),
        fileName: `${fileBase(d)}_${T.parts.sheet}.png`,
        width: page.width,
        height: page.height,
      };
    }
    case 'html': {
      ctx.onProgress(0.2, T.sealing);
      const html = await playerHtml(job);
      return {
        blob: new Blob([html], { type: 'text/html;charset=utf-8' }),
        fileName: `${fileBase(d)}_${T.parts.player}.html`,
        details: [
          {
            label: T.details.answers,
            value: T.details.answersValue(answerList(d.riddle.answer).length),
          },
        ],
      };
    }
    case 'glb': {
      const bytes = await needStage(job).glb(d.look, d.longest);
      return {
        blob: new Blob([bytes as Uint8Array<ArrayBuffer>], { type: 'model/gltf-binary' }),
        fileName: `${fileBase(d)}.glb`,
        details: modelDetails(job),
      };
    }
    case 'stl':
      return {
        blob: new Blob([solidStl(solid.surface, [nx, ny, nz], d.longest)], { type: 'model/stl' }),
        fileName: `${fileBase(d)}.stl`,
        details: modelDetails(job),
      };
    default:
      return animated(job, set, ctx);
  }
}
