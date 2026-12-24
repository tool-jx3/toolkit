/** 匯出（規格 3.8）：選幾種圖、幾個角度，一張一個檔或排成一張；OpenPose 的 JSON。 */

import { type AngleId, angleOf } from '@/core/doll/angles';
import { poseJson } from '@/core/doll/openpose';
import type { Crop, DollStage, Look, MapKind } from '@/core/doll/stage';
import { throwIfAborted } from '@/core/encode/cancel';
import { safeFileName } from '@/core/files';
import { canvasToBlob } from '@/core/image';
import type { ExportBatchOutput, ExportContext, ExportOutput, ExportSettings } from '@/ui';
import { aspectOf, type DollDoc, frameSize } from './model';
import { ANGLE_LABEL, KIND_LABEL, S } from './strings';

/** 單邊最大（顯示卡的畫布上限以內） */
export const MAX_SIDE = 4096;
export const FORMATS = ['png', 'jpeg', 'webp', 'json'] as const;

export interface Plan {
  kinds: readonly MapKind[];
  angles: readonly AngleId[];
  flip: boolean;
  /** 其他角度照這個範圍取景 */
  crop: Crop;
  /** 現在的角度 */
  look: Look;
  sheet: boolean;
  names: boolean;
}
export interface Shot {
  angle: AngleId;
  look: Look;
}
export function shotsOf(stage: DollStage, d: DollDoc, p: Plan): Shot[] {
  return p.angles.map((angle) => {
    const a = angleOf(angle, p.flip);
    return {
      angle,
      look: a
        ? stage.fit(d.figures, { ...a, fov: p.look.fov }, aspectOf(d.aspect), p.crop)
        : p.look,
    };
  });
}
const baseName = (d: DollDoc) =>
  safeFileName(d.title.trim() || S.file, { fallback: S.file, maxLength: 40 });

/** 排成一張時，每一格多大 */
export function sheetSize(
  size: { width: number; height: number },
  cols: number,
  rows: number,
  names: boolean,
): { width: number; height: number; cell: { width: number; height: number }; head: number } {
  const k = Math.min(
    1,
    MAX_SIDE / (size.width * cols),
    (MAX_SIDE - rows * 60) / (size.height * rows),
  );
  const cell = { width: Math.floor(size.width * k), height: Math.floor(size.height * k) };
  const head = names ? Math.round(Math.max(22, Math.min(60, cell.width * 0.07))) : 0;
  return { width: cell.width * cols, height: (cell.height + head) * rows, cell, head };
}
const flatten = (c: HTMLCanvasElement, color: string): HTMLCanvasElement => {
  const out = document.createElement('canvas');
  out.width = c.width;
  out.height = c.height;
  const ctx = out.getContext('2d');
  if (!ctx) throw new Error(S.noCanvas);
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(c, 0, 0);
  return out;
};

export async function exportPictures(
  stage: DollStage,
  d: DollDoc,
  plan: Plan,
  set: ExportSettings,
  { signal, onProgress }: Pick<ExportContext, 'signal' | 'onProgress'>,
): Promise<ExportOutput | ExportBatchOutput> {
  const base = frameSize(d);
  const size = {
    width: Math.round((base.width * set.scale) / 8) * 8,
    height: Math.round((base.height * set.scale) / 8) * 8,
  };
  if (Math.max(size.width, size.height) > MAX_SIDE)
    throw new Error(`單邊最多 ${MAX_SIDE} px，請把尺寸縮小。`);
  const shots = shotsOf(stage, d, plan);
  const name = baseName(d);
  if (set.format === 'json') {
    const files = shots.map(({ angle, look }): ExportOutput => {
      const people = stage
        .bones(d, d.figures, look, size.width, size.height)
        .map((p) => ({ body: p.body, hands: d.boneHands ? p.hands : null }));
      return {
        blob: new Blob([poseJson(people, size.width, size.height)], { type: 'application/json' }),
        fileName: `${name}${shots.length > 1 ? `_${ANGLE_LABEL[angle]}` : ''}_骨架.json`,
        details: [{ label: '畫布', value: `${size.width} × ${size.height} px` }],
      };
    });
    return files.length === 1 ? files[0]! : { files, zipName: name };
  }
  const type = `image/${set.format}`;
  const ext = set.format === 'jpeg' ? 'jpg' : set.format;
  const total = shots.length * plan.kinds.length;
  let done = 0;
  /** 每一張畫完都讓畫面喘一口氣，進度才會動、也才能取消 */
  const step = async () => {
    onProgress(++done / total);
    await new Promise((r) => setTimeout(r));
    throwIfAborted(signal);
  };
  if (plan.sheet && total > 1) {
    const [cols, rows] =
      plan.kinds.length > 1
        ? [plan.kinds.length, shots.length]
        : [Math.min(shots.length, 4), Math.ceil(shots.length / 4)];
    const s = sheetSize(size, cols, rows, plan.names);
    const canvas = document.createElement('canvas');
    canvas.width = s.width;
    canvas.height = s.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error(S.noCanvas);
    ctx.fillStyle = d.background;
    ctx.fillRect(0, 0, s.width, s.height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    let i = 0;
    for (const { angle, look } of shots)
      for (const kind of plan.kinds) {
        const x = (i % cols) * s.cell.width;
        const y = Math.floor(i / cols) * (s.cell.height + s.head);
        const shot = stage.shoot({ kind, doc: d, figures: d.figures, look, ...s.cell });
        ctx.drawImage(shot, x, y + s.head);
        if (s.head) {
          ctx.fillStyle = '#2b2622';
          ctx.fillRect(x, y, s.cell.width, s.head);
          ctx.fillStyle = '#ffffff';
          ctx.font = `600 ${Math.round(s.head * 0.55)}px "Noto Sans TC", sans-serif`;
          const label = [
            shots.length > 1 ? ANGLE_LABEL[angle] : '',
            plan.kinds.length > 1 ? KIND_LABEL[kind] : '',
          ].filter(Boolean);
          ctx.fillText(label.join('・'), x + s.cell.width / 2, y + s.head / 2, s.cell.width - 8);
        }
        i++;
        await step();
      }
    return {
      blob: await canvasToBlob(canvas, type, 0.94),
      fileName: `${name}_總表.${ext}`,
      width: s.width,
      height: s.height,
    };
  }
  const files: ExportOutput[] = [];
  for (const { angle, look } of shots)
    for (const kind of plan.kinds) {
      const shot = stage.shoot({ kind, doc: d, figures: d.figures, look, ...size });
      const part = [
        shots.length > 1 ? ANGLE_LABEL[angle] : '',
        plan.kinds.length > 1 || kind !== 'doll' ? KIND_LABEL[kind] : '',
      ].filter(Boolean);
      files.push({
        blob: await canvasToBlob(
          set.format === 'jpeg' ? flatten(shot, d.background) : shot,
          type,
          0.94,
        ),
        fileName: `${[name, ...part].join('_')}.${ext}`,
        ...size,
      });
      await step();
    }
  return files.length === 1 ? files[0]! : { files, zipName: name };
}
