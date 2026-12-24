/**
 * 畫面上的名字與地標：位置由引擎的 marks 算好，這裡排開、畫字，也負責「點到誰」。
 *
 * `labelKit` 是自給自足的函式（匯出時用 toString() 放進玩家的 HTML），裡面不可以用到函式外面的東西；型別除外。
 */
import type { Mark } from './engine';

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
export interface LabelLook {
  /** ctx.font 的字型部分：粗細、家族 */
  weight: number;
  family: string;
  /** 100 是平常大 */
  size: number;
  /** 看著的那一顆：先排它的名字 */
  focus: string;
}
export interface LabelBox {
  mark: Mark;
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface LabelKit {
  /** 畫名字，回傳每個名字的框（px） */
  draw(ctx: Ctx, w: number, h: number, marks: readonly Mark[], look: LabelLook): LabelBox[];
  /** 點到哪一顆；x、y 是 0～1；reach 是手指多寬（px） */
  pick(
    marks: readonly Mark[],
    boxes: readonly LabelBox[],
    x: number,
    y: number,
    w: number,
    h: number,
    reach: number,
  ): Mark | null;
}

export function labelKit(): LabelKit {
  return {
    draw(ctx, w, h, marks, look) {
      const base = Math.max(9, (Math.min(h, w * 0.8) / 44) * (look.size / 100));
      const isMoon = (m: Mark) => marks.some((o) => o.id === m.parent && o.type === 'world');
      const rank = (m: Mark) =>
        m.spot >= 0
          ? 1
          : m.id === look.focus
            ? 0
            : m.type === 'star'
              ? 2
              : isMoon(m)
                ? m.parent === look.focus
                  ? 1.5
                  : 5
                : m.type === 'world'
                  ? 3
                  : 4;
      const out: LabelBox[] = [];
      const list = marks
        .filter((m) => m.name && m.x > -0.05 && m.x < 1.05 && m.y > -0.05 && m.y < 1.05)
        .sort((a, b) => rank(a) - rank(b) || a.far - b.far);
      ctx.save();
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      for (const m of list) {
        const spot = m.spot >= 0;
        const moon = !spot && isMoon(m);
        /* 大到佔滿畫面的那一顆不用再寫名字 */
        if (!spot && m.r > 0.34) continue;
        const size = base * (spot ? 0.92 : m.type === 'star' ? 1.1 : moon ? 0.84 : 1);
        ctx.font = `${look.weight} ${size}px ${look.family}`;
        const tw = ctx.measureText(m.name).width;
        const x = m.x * w;
        const y = m.y * h;
        const r = Math.max(m.r * h, 2);
        const gap = size * 0.55;
        /* 先放下面，再試上、右、左 */
        const tries: [number, number][] = spot
          ? [
              [x + gap * 1.4, y - gap],
              [x - tw - gap * 1.4, y - gap],
              [x + gap * 1.4, y + gap],
              [x - tw - gap * 1.4, y + gap],
            ]
          : [
              [x - tw / 2, y + r + gap + size * 0.4],
              [x - tw / 2, y - r - gap - size * 0.4],
              [x + r + gap, y],
              [x - r - gap - tw, y],
            ];
        const pad = size * 0.16;
        const spotAt = tries.find(([lx, ly]) => {
          const box = { x: lx - pad, y: ly - size * 0.6, w: tw + pad * 2, h: size * 1.2 };
          return (
            box.x > 1 &&
            box.x + box.w < w - 1 &&
            box.y > 1 &&
            box.y + box.h < h - 1 &&
            !out.some(
              (o) =>
                box.x < o.x + o.w &&
                o.x < box.x + box.w &&
                box.y < o.y + o.h &&
                o.y < box.y + box.h,
            )
          );
        });
        if (!spotAt) continue;
        const [lx, ly] = spotAt;
        ctx.lineWidth = size * 0.24;
        ctx.strokeStyle = 'rgba(3,5,14,.72)';
        ctx.globalAlpha = 1;
        if (spot) {
          const right = lx > x;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(right ? lx - size * 0.15 : lx + tw + size * 0.15, ly);
          ctx.stroke();
          ctx.save();
          ctx.lineWidth = Math.max(1, size * 0.08);
          ctx.strokeStyle = m.color;
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(x, y, size * 0.24, 0, Math.PI * 2);
          ctx.fillStyle = m.color;
          ctx.fill();
          ctx.restore();
        }
        ctx.strokeText(m.name, lx, ly);
        ctx.fillStyle =
          m.type === 'star' ? '#ffe9c2' : spot ? '#ffffff' : moon ? '#c4cee6' : '#eef2fc';
        ctx.fillText(m.name, lx, ly);
        out.push({ mark: m, x: lx - pad, y: ly - size * 0.6, w: tw + pad * 2, h: size * 1.2 });
      }
      ctx.restore();
      return out;
    },
    pick(marks, boxes, x, y, w, h, reach) {
      const px = x * w;
      const py = y * h;
      const box = boxes.find((b) => px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h);
      if (box) return box.mark;
      let best: Mark | null = null;
      let low = Infinity;
      for (const m of marks) {
        const d = Math.hypot(m.x * w - px, m.y * h - py);
        const r = m.r * h;
        if (d > Math.max(r, reach)) continue;
        /* 小的、近的優先 */
        const score = d <= r ? m.far * 1e-9 + r : d + r * 0.2;
        if (score < low) {
          low = score;
          best = m;
        }
      }
      return best;
    },
  };
}
