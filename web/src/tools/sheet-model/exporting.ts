/** 存檔（規格 3.10）：草模 GLB、給 dollkit 的設定、輪廓表 */
import { zipFiles } from '@/core/files';
import { canvasToBlob } from '@/core/image';
import { exportGlb } from '@/core/three';
import { canvasOf, penFor } from '@/tools/spin-viewer/pictures';
import type { ExportOutput } from '@/ui';
import { reach } from './check';
import type { SheetDoc } from './model';
import type { PlateSet } from './plates';
import { GRID, gapOf, HIGH, heightAt, LOW, nameOfYaw } from './space';
import { S } from './strings';
import type { Work } from './useWork';

const baseOf = (d: SheetDoc): string => d.title.trim() || S.name;
const TALL_M = 1.6;

export async function draftGlb(d: SheetDoc, w: Work): Promise<ExportOutput> {
  if (!w.draft || !w.subject) throw new Error('草模還沒捏好，等一下再存。');
  const root = w.subject.group;
  /* 檔案裡用公尺：身高 1.6 m */
  root.scale.setScalar(TALL_M);
  root.updateMatrixWorld(true);
  try {
    const bytes = await exportGlb(root, { maxTextureSize: 4096 });
    return {
      blob: new Blob([bytes as Uint8Array<ArrayBuffer>], { type: 'model/gltf-binary' }),
      fileName: `${baseOf(d)}_草模.glb`,
      details: [
        { label: '三角形', value: `${w.subject.health.faces.toLocaleString('zh-TW')} 個` },
        { label: '高度', value: `${TALL_M} 公尺` },
      ],
    };
  } finally {
    root.scale.setScalar(1);
    root.updateMatrixWorld(true);
  }
}

/** 每個角度、每 1% 身高：左右邊緣離中心軸多遠 */
export function outlineCsv(set: PlateSet): string {
  const rows = ['角度,度數,離地高度(%),往畫面左(%),往畫面右(%),寬(%)'];
  for (const p of set.list) {
    const { left, right } = reach(p.mask);
    const step = GRID / 100;
    for (let i = 100; i >= 0; i--) {
      const r = Math.round((HIGH - i / 100) * GRID - 0.5);
      if (r < 0 || r + step > p.mask.h) continue;
      const [a, b] = [left[r]! * 100, right[r]! * 100];
      if (!a && !b) continue;
      rows.push(
        [
          nameOfYaw(p.view.yaw),
          p.view.yaw,
          Math.round(heightAt(r) * 100),
          a.toFixed(1),
          b.toFixed(1),
          (a + b).toFixed(1),
        ].join(','),
      );
    }
  }
  return `﻿${rows.join('\r\n')}\r\n`;
}

/** dollkit 的 views.json：八個角度用它的名字，全部重新排在一張圖上（同一條地面、同樣大小） */
export function dollkitName(yaw: number, i: number): string {
  if (gapOf(yaw, 0) < 1) return 'front';
  if (gapOf(yaw, 90) < 23 || gapOf(yaw, 270) < 1)
    return gapOf(yaw, 90) < 23 ? 'side' : 'side_right';
  if (gapOf(yaw, 180) < 1) return 'back';
  if (gapOf(yaw, 45) < 23) return 'quarter';
  return `view${i + 1}`;
}
export function dollkitViews(
  set: PlateSet,
  px: { w: number; h: number; tall: number; ground: number },
): Record<string, unknown> {
  const used = new Set<string>();
  const views: Record<string, unknown> = {};
  set.list.forEach((p, i) => {
    let name = dollkitName(p.view.yaw, i);
    if (used.has(name)) name = `view${i + 1}`;
    used.add(name);
    const yaw = p.view.yaw > 180 ? p.view.yaw - 360 : p.view.yaw;
    views[name] = {
      cx: Math.round((i + 0.5) * px.w * 10) / 10,
      yaw: Math.round(yaw * 10) / 10,
      box: [i * px.w, 0, (i + 1) * px.w, px.h],
    };
  });
  return {
    image: 'ref.png',
    ground: px.ground,
    scale: Math.round((TALL_M / px.tall) * 1e6) / 1e6,
    dist: null,
    eye: Math.round(px.tall / 2),
    side_faces: 'left',
    views,
  };
}
export async function dollkitZip(d: SheetDoc, w: Work): Promise<ExportOutput> {
  const { list } = w.plates;
  if (!list.length) throw new Error('還沒有設定圖。');
  const first = list[0]!.canvas;
  const tall = first.height / (HIGH - LOW);
  const px = { w: first.width, h: first.height, tall, ground: Math.round(HIGH * tall) };
  const c = canvasOf(px.w * list.length, px.h);
  const g = penFor(c);
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, c.width, c.height);
  list.forEach((p, i) => {
    g.drawImage(p.canvas, i * px.w, 0);
  });
  const text = new TextEncoder();
  const png = new Uint8Array(await (await canvasToBlob(c, 'image/png')).arrayBuffer());
  const bytes = zipFiles([
    { name: 'ref.png', data: png },
    {
      name: 'views.json',
      data: text.encode(`${JSON.stringify(dollkitViews(w.plates, px), null, 1)}\n`),
    },
    { name: '輪廓表.csv', data: text.encode(outlineCsv(w.plates)) },
  ]);
  return {
    blob: new Blob([bytes], { type: 'application/zip' }),
    fileName: `${baseOf(d)}_dollkit.zip`,
    details: [{ label: '視圖', value: `${list.length} 個` }],
  };
}
