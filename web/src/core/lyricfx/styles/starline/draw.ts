/** 「星線連字」的畫法：鏡頭、連線、引路的星光、錯開的色影、字、小星屑 */
import { mix32 } from '../../random';
import type { LyricCtx, LyricRect } from '../../types';
import { clamp01, easeInOut, easeOut, faceCss, fitStage, mixColor } from '../common';
import { LEAVE, type StarLine, type StarPlan } from './plan';
import type { StarlineSettings } from './settings';

const rand = (a: number, b: number) => mix32(a, b) / 4294967296;
/** 星光從上一個字走到這個字要幾秒 */
const TRAVEL = 0.34;

interface Camera {
  x: number;
  y: number;
  zoom: number;
}
/** 鏡頭：一個字一個字地跟過去，甩出去時越來越快 */
function cameraAt(line: StarLine, t: number, s: StarlineSettings, width: number): Camera {
  const follow = (s.camera / 100) * 0.3;
  const { nodes } = line;
  let x = nodes[0]!.x;
  let y = nodes[0]!.y;
  for (let i = 1; i < nodes.length; i++) {
    const k = easeInOut((t - nodes[i]!.at + 0.35) / 0.8);
    x += (nodes[i]!.x - nodes[i - 1]!.x) * k;
    y += (nodes[i]!.y - nodes[i - 1]!.y) * k;
  }
  const age = t - line.start;
  const settle = 1 - easeOut(age / 0.7);
  const drift = (s.camera / 100) * 14;
  let left = 0;
  if (s.whip && Number.isFinite(line.end)) {
    const k = clamp01((t - (line.end - LEAVE)) / LEAVE);
    left = k ** 3 * width * 0.9;
  }
  return {
    x: x * follow + Math.sin(age * 0.9) * drift + left - settle * 160 * (s.camera / 100),
    y: y * follow + Math.cos(age * 0.7) * drift * 0.6,
    zoom: 1 + (s.camera / 100) * (0.035 * easeOut(age / 4) - 0.05 * settle),
  };
}
function star(ctx: LyricCtx, x: number, y: number, r: number, turn = 0): void {
  if (r <= 0) return;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = turn + (i * Math.PI) / 4;
    const d = i % 2 ? r * 0.13 : r;
    ctx.lineTo(x + Math.sin(a) * d, y - Math.cos(a) * d);
  }
  ctx.closePath();
  ctx.fill();
}

function drawLine(ctx: LyricCtx, t: number, line: StarLine, plan: StarPlan, s: StarlineSettings) {
  const { width, height } = plan;
  const { nodes } = line;
  const cam = cameraAt(line, t, s, width);
  const past = cameraAt(line, t - 0.07, s, width);
  const midX = nodes.reduce((a, n) => a + n.x, 0) / nodes.length;
  const midY = nodes.reduce((a, n) => a + n.y, 0) / nodes.length;
  const base = (s.camera / 100) * 0.3;
  const place = (c: Camera, depth = 1) => {
    ctx.translate(width / 2, height / 2);
    ctx.scale(c.zoom, c.zoom);
    ctx.translate(
      -width / 2 - (c.x - midX * base) * depth,
      -height / 2 - (c.y - midY * base) * depth,
    );
  };
  const out =
    Number.isFinite(line.end) && t > line.end - LEAVE
      ? 1 - clamp01((t - (line.end - LEAVE)) / LEAVE) ** (s.whip ? 4 : 1)
      : 1;
  ctx.globalAlpha *= out;
  const alpha = ctx.globalAlpha;

  /* 小星屑：離鏡頭遠近不同，移動的幅度也不同 */
  const count = Math.round((s.sparks / 100) * 46);
  ctx.fillStyle = s.lineColor;
  for (let i = 0; i < count; i++) {
    const depth = 0.4 + rand(line.seed, i * 7 + 1) * 1.1;
    const born = line.start + rand(line.seed, i * 7 + 2) * 0.8;
    const blink = 0.5 + 0.5 * Math.sin(t * (2 + rand(line.seed, i * 7 + 3) * 4) + i);
    const near = nodes[i % nodes.length]!;
    const x = near.x + (rand(line.seed, i * 7 + 4) - 0.5) * (260 + near.w * 1.6);
    const y = near.y + (rand(line.seed, i * 7 + 5) - 0.5) * (200 + near.h * 1.5);
    ctx.save();
    place(cam, depth);
    ctx.globalAlpha = alpha * clamp01((t - born) * 4) * (0.12 + 0.6 * blink);
    if (i % 4 === 0) star(ctx, x, y, 7 + rand(line.seed, i * 7 + 6) * 9);
    else if (i % 4 === 1) ctx.fillRect(x, y, 10 + rand(line.seed, i * 7 + 6) * 12, 1.6);
    else {
      ctx.beginPath();
      ctx.arc(x, y, 1.2 + rand(line.seed, i * 7 + 6) * 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  /* 色影先畫（鏡頭稍早的位置），再畫線與字 */
  for (const layer of s.shade > 0 ? (['shade', 'main'] as const) : (['main'] as const)) {
    ctx.save();
    if (layer === 'shade') {
      const breathe = 0.75 + 0.25 * Math.sin((t - line.start) * 1.7);
      ctx.translate(s.shade * breathe, s.shade * 0.45);
      ctx.translate((cam.x - past.x) * 2.2, (cam.y - past.y) * 2.2);
    }
    place(cam);
    if (s.lineWidth > 0) {
      ctx.lineCap = 'round';
      ctx.lineWidth = s.lineWidth;
      for (let i = 1; i < nodes.length; i++) {
        const [a, b] = [nodes[i - 1]!, nodes[i]!];
        const k = easeInOut((t - (b.at - TRAVEL)) / TRAVEL);
        if (k <= 0) continue;
        /* 線不要壓到字：兩端各退開一點 */
        const [dx, dy] = [b.x - a.x, b.y - a.y];
        const d = Math.hypot(dx, dy) || 1;
        const edge = (n: { w: number; h: number }) =>
          Math.min(
            n.w / 2 / Math.max(0.001, Math.abs(dx / d)),
            n.h / 2 / Math.max(0.001, Math.abs(dy / d)),
          ) * 0.82;
        const from = Math.min(0.45, edge(a) / d);
        const to = Math.max(0.55, 1 - edge(b) / d);
        const head = from + (to - from) * k;
        ctx.globalAlpha = alpha * (layer === 'shade' ? 0.4 : 0.62);
        ctx.strokeStyle = layer === 'shade' ? mixColor(s.shadeA, s.shadeB, b.hue) : s.lineColor;
        ctx.beginPath();
        ctx.moveTo(a.x + dx * from, a.y + dy * from);
        ctx.lineTo(a.x + dx * head, a.y + dy * head);
        ctx.stroke();
      }
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const n of nodes) {
      const age = t - n.at;
      if (age < 0) continue;
      const k = easeOut(age / 0.28);
      ctx.save();
      ctx.translate(n.x, n.y);
      ctx.scale(0.7 + 0.3 * k, (s.tall / 100) * (1.25 - 0.25 * k));
      ctx.globalAlpha =
        alpha * (layer === 'shade' ? 0.95 * clamp01(age / 0.1) : clamp01(age / 0.06));
      ctx.fillStyle = layer === 'shade' ? mixColor(s.shadeA, s.shadeB, n.hue) : s.textColor;
      ctx.font = faceCss(s.font, n.size);
      ctx.fillText(n.text, 0, 0);
      ctx.restore();
    }
    if (s.stars) drawGuide(ctx, t, line, s, layer === 'shade', alpha);
    ctx.restore();
  }
  if (line.tr) {
    ctx.save();
    ctx.globalAlpha = alpha * clamp01((t - line.start - 0.3) * 2.5) * 0.86;
    ctx.fillStyle = s.textColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = faceCss({ ...s.font, weight: Math.min(s.font.weight, 500) }, 34);
    ctx.fillText(line.tr, width / 2, height * 0.93, width * 0.9);
    ctx.restore();
  }
}
/** 引路的星光：沿著線走，到了就縮成一點、字亮起來 */
function drawGuide(
  ctx: LyricCtx,
  t: number,
  line: StarLine,
  s: StarlineSettings,
  shade: boolean,
  alpha: number,
): void {
  const { nodes } = line;
  nodes.forEach((n, i) => {
    const age = t - n.at;
    if (age < -TRAVEL || age > 0.32) return;
    const from = nodes[i - 1];
    const k = easeInOut((age + TRAVEL) / TRAVEL);
    const x = from ? from.x + (n.x - from.x) * k : n.x;
    const y = from ? from.y + (n.y - from.y) * k : n.y;
    const big = Math.min(150, 34 + n.h * 0.38);
    const grow = from ? 0.35 + 0.65 * k : easeOut((age + TRAVEL) / 0.2);
    const gone = age > 0 ? 1 - easeOut(age / 0.32) : 1;
    ctx.fillStyle = shade ? mixColor(s.shadeA, s.shadeB, n.hue) : s.lineColor;
    ctx.strokeStyle = ctx.fillStyle;
    ctx.globalAlpha = alpha * (shade ? 0.8 : 1) * Math.min(1, gone * 1.4);
    star(ctx, x, y, big * grow * (0.35 + 0.65 * gone) * 0.8, (1 - gone) * 0.9);
    ctx.lineWidth = Math.max(1, s.lineWidth);
    ctx.beginPath();
    ctx.arc(x, y, big * grow * (age > 0 ? 1 + easeOut(age / 0.32) * 0.5 : 1), 0, Math.PI * 2);
    ctx.stroke();
  });
}

export function drawStarline(
  ctx: LyricCtx,
  t: number,
  plan: StarPlan,
  s: StarlineSettings,
  rect: LyricRect,
): void {
  if (rect.width <= 0 || rect.height <= 0) return;
  for (const line of plan.lines) {
    if (t < line.start - TRAVEL * 0.2 || t >= line.end) continue;
    ctx.save();
    fitStage(ctx, plan, rect);
    drawLine(ctx, t, line, plan, s);
    ctx.restore();
  }
}
