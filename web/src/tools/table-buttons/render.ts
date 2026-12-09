/**
 * 按鈕圖的畫法（規格 3.5、3.6）。匯出的圖 W × H px＝寬（格）× 每格 px、高（格）× 每格 px；樣式的長度以「每格 24 px」為準，
 * 每格 48 px 時乘 2（u＝每格 px ÷ 24）。
 *
 * 順序：底（純色／漸層／透明）→ 底圖（裁在圓角裡、不透明度）→ 邊框（實線／雙線／虛線）→ 圖示＋文字（整組置中）。
 * 主文字放不下時逐步縮小字級（每次 × 0.92，最小 6 px × u），還放不下時回報 tooSmall。
 */
import { fontCss } from '@/core/fonts';
import { canvasGradient } from '@/core/gradient';
import { parseDice } from './dice';
import { drawIcon, iconNode } from './icons';
import { type ButtonStyle, buttonLabel, type RollTable } from './model';

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

export interface RenderEnv {
  /** 底圖（還沒讀好或讀不到時 null） */
  image: (CanvasImageSource & { width: number; height: number }) | null;
  /** 表名與按鈕的字都空白時畫的字 */
  fallbackLabel: string;
}

export interface RenderInfo {
  /** 實際的字級（CCFOLIA px，換算回每格 24 px） */
  fontSize: number;
  /** 字級被自動縮小了 */
  shrunk: boolean;
  /** 縮到最小還是放不下 */
  tooSmall: boolean;
  lines: string[];
}

export function buttonPixelSize(style: Pick<ButtonStyle, 'w' | 'h'>, cellPx: number) {
  return { width: Math.round(style.w * cellPx), height: Math.round(style.h * cellPx) };
}

/** 副標那一行：副標＋骰子算式（中間全形空白） */
export function subLine(t: Pick<RollTable, 'sub' | 'showDice' | 'dice'>): string {
  const dice = t.showDice ? (parseDice(t.dice)?.code ?? t.dice.trim()) : '';
  return [t.sub.trim(), dice].filter(Boolean).join('　');
}

function roundRectPath(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  if (rr > 0) ctx.roundRect(x, y, w, h, rr);
  else ctx.rect(x, y, w, h);
}

/** 斷行：中日韓文字一個字一段、英數連在一起的字一段；超過寬度就換行（一個字比寬度還寬時單獨一行） */
export function wrapText(ctx: Ctx, text: string, maxWidth: number): string[] {
  const out: string[] = [];
  for (const para of text.split('\n')) {
    const tokens = para.match(/[A-Za-z0-9'’.,!?\-_/]+|\s+|./gu) ?? [];
    let line = '';
    for (const tok of tokens) {
      const next = line + tok;
      if (line && ctx.measureText(next).width > maxWidth) {
        out.push(line.trimEnd());
        line = /^\s+$/.test(tok) ? '' : tok;
      } else line = next;
    }
    out.push(line.trimEnd());
  }
  return out;
}

export function drawButton(
  ctx: Ctx,
  t: Pick<RollTable, 'name' | 'label' | 'sub' | 'showDice' | 'dice' | 'icon' | 'style'>,
  cellPx: number,
  env: RenderEnv,
): RenderInfo {
  const s = t.style;
  const u = cellPx / 24;
  const { width: W, height: H } = buttonPixelSize(s, cellPx);
  ctx.save();
  ctx.clearRect(0, 0, W, H);
  const b = Math.min(s.border * u, Math.min(W, H) / 2);
  const inset = b / 2;
  const sx = inset;
  const sy = inset;
  const sw = Math.max(0, W - b);
  const sh = Math.max(0, H - b);
  const r = s.radius * u;

  /* 底 */
  roundRectPath(ctx, sx, sy, sw, sh, r);
  if (s.bg === 'solid') {
    ctx.fillStyle = s.bgColor;
    ctx.fill();
  } else if (s.bg === 'gradient') {
    ctx.fillStyle = canvasGradient(ctx, s.gradient, 0, 0, W, H);
    ctx.fill();
  }

  /* 底圖 */
  const img = env.image;
  if (img && img.width > 0 && img.height > 0 && s.imageOpacity > 0) {
    ctx.save();
    roundRectPath(ctx, sx, sy, sw, sh, r);
    ctx.clip();
    const k =
      s.imageFit === 'cover'
        ? Math.max(W / img.width, H / img.height)
        : Math.min(W / img.width, H / img.height);
    const dw = img.width * k;
    const dh = img.height * k;
    ctx.globalAlpha = s.imageOpacity;
    ctx.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
    ctx.restore();
  }

  /* 邊框 */
  if (b > 0) {
    ctx.save();
    ctx.strokeStyle = s.borderColor;
    if (s.borderStyle === 'double') {
      const lw = Math.max(1, b / 3);
      ctx.lineWidth = lw;
      roundRectPath(ctx, lw / 2, lw / 2, W - lw, H - lw, r + inset - lw / 2);
      ctx.stroke();
      const d = b - lw / 2;
      roundRectPath(ctx, d, d, W - d * 2, H - d * 2, Math.max(0, r - inset));
      ctx.stroke();
    } else {
      ctx.lineWidth = b;
      if (s.borderStyle === 'dashed') ctx.setLineDash([b * 3, b * 2]);
      roundRectPath(ctx, sx, sy, sw, sh, r);
      ctx.stroke();
    }
    ctx.restore();
  }

  /* 內容區 */
  const pad = s.padding * u;
  const cx0 = b + pad;
  const cy0 = b + pad;
  const cw = W - cx0 * 2;
  const ch = H - cy0 * 2;
  const label = buttonLabel(t, env.fallbackLabel);
  const sub = subLine(t);
  const info: RenderInfo = { fontSize: s.fontSize, shrunk: false, tooSmall: false, lines: [] };
  if (cw <= 1 || ch <= 1) {
    ctx.restore();
    return { ...info, tooSmall: true };
  }
  const hasIcon = t.icon !== 'none' && iconNode(t.icon) !== null;
  const left = s.iconPos === 'left';
  let iconPx = hasIcon ? Math.min(s.iconSize * u, left ? ch : cw) : 0;
  let gap = hasIcon ? iconPx * (left ? 0.3 : 0.15) : 0;
  if (hasIcon && !left && iconPx + gap > ch * 0.6) {
    iconPx = (ch * 0.6) / 1.15;
    gap = iconPx * 0.15;
  }
  const textW = left ? cw - iconPx - gap : cw;
  const textH = left ? ch : ch - iconPx - gap;

  /* 主文字：放不下時縮小 */
  const minPx = 6 * u;
  let fontPx = s.fontSize * u;
  let lines: string[] = [];
  let subPx = 0;
  let blockH = 0;
  let blockW = 0;
  for (;;) {
    subPx = (fontPx * s.subScale) / 100;
    ctx.font = fontCss(s.font, fontPx);
    lines = wrapText(ctx, label, Math.max(1, textW));
    const widths = lines.map((l) => ctx.measureText(l).width);
    const lineH = fontPx * 1.25;
    ctx.font = fontCss(s.font, subPx);
    const subW = sub ? ctx.measureText(sub).width : 0;
    blockH = lines.length * lineH + (sub ? subPx * 0.35 + subPx * 1.2 : 0);
    blockW = Math.max(0, ...widths, subW);
    const fits = blockH <= textH + 0.5 && blockW <= textW + 0.5;
    if (fits) break;
    if (fontPx * 0.92 < minPx) {
      info.tooSmall = true;
      break;
    }
    fontPx *= 0.92;
    info.shrunk = true;
  }
  info.fontSize = Math.round((fontPx / u) * 10) / 10;
  info.lines = lines;

  /* 整組（圖示＋文字）置中 */
  const groupW = left ? iconPx + (iconPx ? gap : 0) + blockW : Math.max(iconPx, blockW);
  const groupH = left ? Math.max(iconPx, blockH) : iconPx + (iconPx ? gap : 0) + blockH;
  const gx = cx0 + (cw - groupW) / 2;
  const gy = cy0 + (ch - groupH) / 2;
  ctx.save();
  ctx.beginPath();
  ctx.rect(cx0 - 1, cy0 - 1, cw + 2, ch + 2);
  ctx.clip();
  const iconColor = s.iconFollow ? s.textColor : s.iconColor;
  let textX: number;
  let textY: number;
  if (left) {
    if (hasIcon) drawIcon(ctx, t.icon, gx, gy + (groupH - iconPx) / 2, iconPx, iconColor);
    textX = gx + (hasIcon ? iconPx + gap : 0) + blockW / 2;
    textY = gy + (groupH - blockH) / 2;
  } else {
    if (hasIcon) drawIcon(ctx, t.icon, gx + (groupW - iconPx) / 2, gy, iconPx, iconColor);
    textX = gx + groupW / 2;
    textY = gy + (hasIcon ? iconPx + gap : 0);
  }
  const outline = s.outline * u;
  const paint = (text: string, x: number, y: number) => {
    if (outline > 0) {
      ctx.lineWidth = outline * 2;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = s.outlineColor;
      ctx.strokeText(text, x, y);
    }
    ctx.fillText(text, x, y);
  };
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = s.textColor;
  ctx.font = fontCss(s.font, fontPx);
  const lineH = fontPx * 1.25;
  lines.forEach((l, i) => {
    paint(l, textX, textY + lineH * (i + 0.5));
  });
  if (sub) {
    ctx.font = fontCss(s.font, subPx);
    ctx.globalAlpha = 0.85;
    paint(sub, textX, textY + lines.length * lineH + subPx * 0.35 + subPx * 0.6);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  ctx.restore();
  return info;
}

/** 畫到一張新的 canvas（HTMLCanvasElement；匯出 PNG 用） */
export function renderButtonCanvas(
  t: Parameters<typeof drawButton>[1],
  cellPx: number,
  env: RenderEnv,
): { canvas: HTMLCanvasElement; info: RenderInfo } {
  const { width, height } = buttonPixelSize(t.style, cellPx);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, width);
  canvas.height = Math.max(1, height);
  const ctx = canvas.getContext('2d') as CanvasRenderingContext2D;
  const info = drawButton(ctx, t, cellPx, env);
  return { canvas, info };
}
