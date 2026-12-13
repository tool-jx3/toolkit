/**
 * 範例圖（本站自己畫：黑線、平塗、透明背景的小貓與二十面骰）。只用圖形、不用字，每台電腦畫出來都一樣。
 */
import { canvasToBlob } from '@/core/image';

export const SAMPLE_SIZE = 640;

type Ctx = CanvasRenderingContext2D;

const LINE = '#22201d';

function stroke(ctx: Ctx, width: number) {
  ctx.lineWidth = width;
  ctx.strokeStyle = LINE;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.stroke();
}

function star(ctx: Ctx, cx: number, cy: number, r: number, color: string) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (Math.PI / 4) * i - Math.PI / 2;
    const rr = i % 2 ? r * 0.38 : r;
    ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  stroke(ctx, 5);
}

function cat(ctx: Ctx) {
  /* 耳朵 */
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(250 + dir * 95, 230);
    ctx.lineTo(250 + dir * 120, 120);
    ctx.lineTo(250 + dir * 30, 190);
    ctx.closePath();
    ctx.fillStyle = '#f6c17c';
    ctx.fill();
    stroke(ctx, 8);
    ctx.beginPath();
    ctx.moveTo(250 + dir * 92, 205);
    ctx.lineTo(250 + dir * 108, 150);
    ctx.lineTo(250 + dir * 55, 192);
    ctx.closePath();
    ctx.fillStyle = '#f2938f';
    ctx.fill();
  }
  /* 身體與頭 */
  ctx.beginPath();
  ctx.ellipse(250, 470, 120, 95, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#f6c17c';
  ctx.fill();
  stroke(ctx, 8);
  ctx.beginPath();
  ctx.ellipse(250, 290, 165, 135, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#f6c17c';
  ctx.fill();
  stroke(ctx, 8);
  /* 額頭的花紋 */
  ctx.beginPath();
  for (const dx of [-40, 0, 40]) {
    ctx.moveTo(250 + dx, 170);
    ctx.lineTo(250 + dx * 0.8, 205);
  }
  stroke(ctx, 7);
  /* 臉頰 */
  ctx.fillStyle = 'rgba(242, 120, 120, 0.55)';
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(250 + dir * 100, 330, 26, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  /* 眼睛（固定筆刷的示範：塗這裡就不抖） */
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(250 + dir * 58, 285, 20, 28, 0, 0, Math.PI * 2);
    ctx.fillStyle = LINE;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(250 + dir * 58 + 7, 274, 7, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
  }
  /* 嘴 */
  ctx.beginPath();
  ctx.arc(232, 330, 18, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.moveTo(286, 336);
  ctx.arc(268, 330, 18, 0.15 * Math.PI, 0.85 * Math.PI);
  stroke(ctx, 6);
  /* 鬍鬚 */
  ctx.beginPath();
  for (const dir of [-1, 1]) {
    ctx.moveTo(250 + dir * 135, 300);
    ctx.lineTo(250 + dir * 200, 285);
    ctx.moveTo(250 + dir * 135, 320);
    ctx.lineTo(250 + dir * 205, 325);
  }
  stroke(ctx, 5);
  /* 手 */
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(250 + dir * 70, 540, 34, 26, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#fbe3c0';
    ctx.fill();
    stroke(ctx, 7);
  }
}

/** 依序連起來（第一點 moveTo） */
function path(ctx: Ctx, pts: readonly [number, number][]) {
  for (let i = 0; i < pts.length; i++) {
    if (i) ctx.lineTo(pts[i][0], pts[i][1]);
    else ctx.moveTo(pts[i][0], pts[i][1]);
  }
}

function d20(ctx: Ctx) {
  const cx = 505;
  const cy = 430;
  const r = 92;
  const pts: [number, number][] = [];
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i - Math.PI / 2;
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  ctx.beginPath();
  path(ctx, pts);
  ctx.closePath();
  ctx.fillStyle = '#8fc6e8';
  ctx.fill();
  stroke(ctx, 7);
  /* 正面的三角形與連到外框的稜線 */
  const tri: [number, number][] = [
    [cx, cy - r * 0.48],
    [cx + r * 0.46, cy + r * 0.3],
    [cx - r * 0.46, cy + r * 0.3],
  ];
  ctx.beginPath();
  path(ctx, tri);
  ctx.closePath();
  ctx.fillStyle = '#c9e5f6';
  ctx.fill();
  stroke(ctx, 6);
  ctx.beginPath();
  const links: [number, number][] = [
    [0, 0],
    [0, 1],
    [0, 5],
    [1, 1],
    [1, 2],
    [1, 3],
    [2, 3],
    [2, 4],
    [2, 5],
  ];
  for (const [t, p] of links) {
    ctx.moveTo(tri[t][0], tri[t][1]);
    ctx.lineTo(pts[p][0], pts[p][1]);
  }
  stroke(ctx, 5);
}

/** 畫範例圖（640 × 640，透明背景） */
export function drawSample(ctx: Ctx): void {
  ctx.clearRect(0, 0, SAMPLE_SIZE, SAMPLE_SIZE);
  cat(ctx);
  d20(ctx);
  star(ctx, 500, 150, 46, '#ffe27a');
  star(ctx, 575, 255, 24, '#ffe27a');
  star(ctx, 90, 470, 22, '#ffe27a');
}

/** 範例圖的 PNG */
export async function samplePng(): Promise<Blob> {
  const c = document.createElement('canvas');
  c.width = SAMPLE_SIZE;
  c.height = SAMPLE_SIZE;
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('無法建立畫布');
  drawSample(ctx);
  return canvasToBlob(c, 'image/png');
}
