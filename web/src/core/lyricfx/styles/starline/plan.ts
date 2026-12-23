/** 「星線連字」的排位置：每句切成一塊一塊，像星座一樣散開，照順序連線。純函式。 */
import { createRng, hash32 } from '../../random';
import type { LyricFxLine, LyricMeasureEnv, LyricPlanOptions, LyricSize } from '../../types';
import { faceCss, piecesOf, stageSize, widthOf } from '../common';
import type { StarlineSettings } from './settings';

export interface StarNode {
  text: string;
  /** 中心（基準畫面） */
  x: number;
  y: number;
  size: number;
  /** 佔的寬高（已含拉長） */
  w: number;
  h: number;
  /** 這個字亮起來的時間（秒） */
  at: number;
  /** 0～1：色影偏哪一個顏色 */
  hue: number;
}
export interface StarLine {
  key: string;
  nodes: StarNode[];
  start: number;
  /** 從這時候開始離開；最後一句是 Infinity */
  end: number;
  tr: string;
  seed: number;
}
export interface StarPlan {
  width: number;
  height: number;
  lines: StarLine[];
  byKey: Map<string, StarLine>;
}
const MOST_PIECES = 11;
/** 離開的動作幾秒 */
export const LEAVE = 0.34;

type Box = { x: number; y: number; w: number; h: number };
const overlap = (a: Box, b: Box, gap: number): number => {
  const dx = (a.w + b.w) / 2 + gap - Math.abs(a.x - b.x);
  const dy = (a.h + b.h) / 2 + gap - Math.abs(a.y - b.y);
  return dx > 0 && dy > 0 ? Math.min(dx, dy) : 0;
};
/** 線段離方框中心多近（穿過去時是負的） */
function crosses(p: Box, q: Box, b: Box): number {
  const [vx, vy] = [q.x - p.x, q.y - p.y];
  const len = vx * vx + vy * vy || 1;
  const k = Math.min(1, Math.max(0, ((b.x - p.x) * vx + (b.y - p.y) * vy) / len));
  const d = Math.hypot(p.x + vx * k - b.x, p.y + vy * k - b.y);
  return Math.max(0, Math.min(b.w, b.h) / 2 - d);
}

export function planStarline(
  lines: readonly LyricFxLine[],
  s: StarlineSettings,
  seed: number,
  size: LyricSize,
  env: LyricMeasureEnv,
  options?: LyricPlanOptions,
): StarPlan {
  const { width, height } = stageSize(size);
  const region = options?.region ?? null;
  const avoid: Box | null = region && {
    x: (region.x + region.width / 2) * width,
    y: (region.y + region.height / 2) * height,
    w: region.width * width,
    h: region.height * height,
  };
  const out: StarLine[] = [];
  for (const line of lines) {
    const lineSeed = hash32(seed, 'starline', line.key, line.reroll);
    const rng = createRng(lineSeed);
    const pieces = piecesOf(line.text, MOST_PIECES);
    if (!pieces.length) continue;
    /* 挑一個最大的字、一個次大的；其他的大小也稍微不同 */
    const rank = pieces
      .map((p, i) => ({
        i,
        v: p.weight + rng.random() * 0.45 - ([...p.text].length > 2 ? 0.3 : 0),
      }))
      .sort((a, b) => b.v - a.v);
    const hero = rank[0]!.i;
    const second = rank.length > 3 ? rank[1]!.i : -1;
    const grow = s.contrast / 100;
    const tall = s.tall / 100;
    const spanX = (width * 0.92 * s.spread) / 100;
    const spanY = (height * 0.86 * s.spread) / 100;
    const boxes: (Box & { size: number; text: string })[] = [];
    const sizes = pieces.map((_, i) => {
      const k =
        i === hero ? grow : i === second ? 1 + (grow - 1) * 0.38 : 0.82 + rng.random() * 0.36;
      return s.fontSize * (pieces.length === 1 ? Math.max(k, 1.6) : k);
    });
    /* 字太多、太大時整句縮小到放得下 */
    const area = pieces.reduce(
      (sum, p, i) => sum + widthOf(p.text, faceCss(s.font, sizes[i]!), env) * sizes[i]! * tall,
      0,
    );
    const room = spanX * spanY - (avoid ? avoid.w * avoid.h : 0);
    const shrink = Math.min(1, Math.sqrt((room * 0.3) / Math.max(1, area)));
    const step = Math.min(520, Math.max(170, Math.sqrt((spanX * spanY) / pieces.length) * 0.92));
    pieces.forEach((p, i) => {
      let fs = sizes[i]! * shrink;
      let w = widthOf(p.text, faceCss(s.font, fs), env);
      const most = spanX * 0.8;
      if (w > most) {
        fs *= most / w;
        w = most;
      }
      const h = fs * tall;
      let best: Box | null = null;
      let bestCost = Number.POSITIVE_INFINITY;
      const prev = boxes[i - 1];
      for (let n = 0; n < 90; n++) {
        const b: Box = {
          x: width / 2 + (rng.random() - 0.5) * Math.max(0, spanX - w),
          y: height / 2 + (rng.random() - 0.5) * Math.max(0, spanY - h),
          w,
          h,
        };
        /* 讀的順序：大致由左上往右下 */
        const u = (b.x - (width - spanX) / 2) / spanX;
        const v = (b.y - (height - spanY) / 2) / spanY;
        const want = pieces.length === 1 ? 0.5 : i / (pieces.length - 1);
        let cost = Math.abs(u * 0.55 + v * 0.45 - (0.14 + want * 0.72)) * 520;
        if (prev) {
          const d = Math.hypot(b.x - prev.x, b.y - prev.y);
          const near = step + (Math.max(w, h) + Math.max(prev.w, prev.h)) * 0.18;
          cost += Math.abs(d - near) * 0.75;
          if (b.x < prev.x && b.y < prev.y) cost += 160;
        }
        for (const o of boxes) {
          cost += overlap(b, o, 34) * 14;
          if (prev && o !== prev) cost += crosses(prev, b, o) * 3;
        }
        for (let j = 1; j < boxes.length; j++) cost += crosses(boxes[j - 1]!, boxes[j]!, b) * 3;
        if (avoid) cost += overlap(b, avoid, 10) * 30;
        if (cost < bestCost) {
          bestCost = cost;
          best = b;
        }
      }
      boxes.push({ ...best!, size: fs, text: p.text });
    });
    const end = Number.isFinite(line.end) ? Math.max(line.t + 0.4, line.end) : line.end;
    const gap = Math.min(s.pace / 1000, ((end - line.t) * 0.62) / boxes.length);
    out.push({
      key: line.key,
      start: line.t,
      end,
      tr: line.tr,
      seed: lineSeed,
      nodes: boxes.map((b, i) => ({
        text: b.text,
        x: b.x,
        y: b.y,
        size: b.size,
        w: b.w,
        h: b.h,
        at: line.t + Math.min(0.24, gap) + i * gap,
        hue: rng.random(),
      })),
    });
  }
  return { width, height, lines: out, byKey: new Map(out.map((l) => [l.key, l])) };
}
