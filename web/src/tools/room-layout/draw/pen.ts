/**
 * 畫布的小工具：一次畫好一條折線、一個框、一個點，或在畫布上挖掉一塊（畫完自動還原畫筆的狀態）。
 */
export type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

export interface Ink {
  /** 填色（顏色或漸層） */
  fill?: string | CanvasGradient | CanvasPattern;
  /** 線色 */
  line?: string;
  /** 線寬（px） */
  width?: number;
  /** 虛線的長短（px） */
  dash?: readonly number[];
  /** 不透明度 */
  alpha?: number;
}

/** 照 ink 畫出 trace 描好的路徑（先填色、再描線） */
export function ink(ctx: Ctx, trace: (c: Ctx) => void, k: Ink): void {
  ctx.save();
  if (k.alpha !== undefined) ctx.globalAlpha *= k.alpha;
  ctx.beginPath();
  trace(ctx);
  if (k.fill) {
    ctx.fillStyle = k.fill;
    ctx.fill();
  }
  if (k.line) {
    ctx.strokeStyle = k.line;
    ctx.lineWidth = k.width ?? 1;
    if (k.dash) ctx.setLineDash([...k.dash]);
    ctx.stroke();
  }
  ctx.restore();
}

/** 折線（好幾段時每段一組點：[[x0, y0, x1, y1, …], …]） */
export function polyline(ctx: Ctx, runs: readonly (readonly number[])[], k: Ink): void {
  ink(
    ctx,
    (c) => {
      for (const pts of runs) {
        for (let i = 0; i + 1 < pts.length; i += 2) {
          if (i === 0) c.moveTo(pts[0], pts[1]);
          else c.lineTo(pts[i], pts[i + 1]);
        }
      }
    },
    k,
  );
}

/** 矩形 */
export function box(ctx: Ctx, x: number, y: number, w: number, h: number, k: Ink): void {
  ink(ctx, (c) => c.rect(x, y, w, h), k);
}

/** 圓 */
export function disc(ctx: Ctx, cx: number, cy: number, r: number, k: Ink): void {
  ink(ctx, (c) => c.arc(cx, cy, Math.max(0, r), 0, Math.PI * 2), k);
}

/** 橢圓（外接矩形） */
export function oval(ctx: Ctx, x: number, y: number, w: number, h: number, k: Ink): void {
  ink(
    ctx,
    (c) => c.ellipse(x + w / 2, y + h / 2, Math.abs(w / 2), Math.abs(h / 2), 0, 0, Math.PI * 2),
    k,
  );
}

/** 挖掉 trace 描好的範圍（變透明） */
export function punch(ctx: Ctx, trace: (c: Ctx) => void, width?: number): void {
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.beginPath();
  trace(ctx);
  if (width === undefined) {
    ctx.fillStyle = '#000';
    ctx.fill();
  } else {
    ctx.strokeStyle = '#000';
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
  ctx.restore();
}

/** 在一段裡套用陰影（或其他畫筆狀態），結束後還原 */
export function within(ctx: Ctx, setup: (c: Ctx) => void, paint: () => void): void {
  ctx.save();
  setup(ctx);
  paint();
  ctx.restore();
}
