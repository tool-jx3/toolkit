/** 匯出（規格 3.8）：選幾種圖、幾個角度，一張一個檔或排成一張；OpenPose 的 JSON。 */

import { type AngleId, angleOf } from '@/core/doll/angles';
import { mirrored } from '@/core/doll/edit';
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
  /** 左右相反的也存一份 */
  mirror: boolean;
}
export interface Shot {
  angle: AngleId;
  look: Look;
  doc: DollDoc;
  mirror: boolean;
}
/**
 * 整個場面左右相反：人換手、站到另一邊，光也換邊。不是把圖翻過來，所以骨架的左右手顏色還是對的。
 */
export const mirrorDoc = (d: DollDoc): DollDoc => ({
  ...d,
  figures: d.figures.map((f) => ({ ...mirrored(f), x: -f.x || 0, turn: -f.turn || 0 })),
  things: d.things.map((t) => ({ ...t, x: -t.x || 0, turn: -t.turn || 0 })),
  sun: (360 - d.sun) % 360,
});
const mirrorLook = (l: Look): Look => ({
  ...l,
  yaw: -l.yaw || 0,
  at: [-l.at[0] || 0, l.at[1], l.at[2]],
});
/** 檔名與標籤：哪一個角度、是不是左右相反 */
const shotName = (s: Shot, many: boolean): string =>
  [many ? ANGLE_LABEL[s.angle] : '', s.mirror ? '左右相反' : ''].filter(Boolean).join('・');
export function shotsOf(stage: DollStage, d: DollDoc, p: Plan): Shot[] {
  const one = (doc: DollDoc, mirror: boolean): Shot[] =>
    p.angles.map((angle) => {
      const a = angleOf(angle, p.flip);
      const look = a
        ? stage.fit(d.figures, { ...a, fov: p.look.fov }, aspectOf(d.aspect), p.crop)
        : p.look;
      return { angle, look: mirror ? mirrorLook(look) : look, doc, mirror };
    });
  return p.mirror ? [...one(d, false), ...one(mirrorDoc(d), true)] : one(d, false);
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
  const many = plan.angles.length > 1;
  if (set.format === 'json') {
    const files = shots.map((shot): ExportOutput => {
      const people = stage
        .bones(shot.doc, shot.doc.figures, shot.look, size.width, size.height)
        .map((p) => ({ body: p.body, hands: d.boneHands ? p.hands : null }));
      return {
        blob: new Blob([poseJson(people, size.width, size.height)], { type: 'application/json' }),
        fileName: `${[name, shotName(shot, many), '骨架'].filter(Boolean).join('_')}.json`,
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
        : plan.mirror && plan.angles.length <= 6
          ? [plan.angles.length, 2]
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
    for (const one of shots)
      for (const kind of plan.kinds) {
        const x = (i % cols) * s.cell.width;
        const y = Math.floor(i / cols) * (s.cell.height + s.head);
        const shot = stage.shoot({
          kind,
          doc: one.doc,
          figures: one.doc.figures,
          look: one.look,
          ...s.cell,
        });
        ctx.drawImage(shot, x, y + s.head);
        if (s.head) {
          ctx.fillStyle = '#2b2622';
          ctx.fillRect(x, y, s.cell.width, s.head);
          ctx.fillStyle = '#ffffff';
          ctx.font = `600 ${Math.round(s.head * 0.55)}px "Noto Sans TC", sans-serif`;
          const label = [shotName(one, many), plan.kinds.length > 1 ? KIND_LABEL[kind] : ''].filter(
            Boolean,
          );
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
  for (const one of shots)
    for (const kind of plan.kinds) {
      const { doc, look } = one;
      const shot = stage.shoot({ kind, doc, figures: doc.figures, look, ...size });
      const part = [
        shotName(one, many),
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
