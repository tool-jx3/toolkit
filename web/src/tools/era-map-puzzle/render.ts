/**
 * 畫一張地圖（規格 3.8）：整張 1440 × 1656——上面是時代的標記、時代名、FILE 代碼、沙漏與標題，中間是地圖
 * （內建平面圖或自己的圖＋疊色）與 6 張地點牌，下面是玩法（角色、四格流程、例子、小字）與頁尾（念第幾位）。
 * 解答圖另外把路線經過的牌框起來、標上順序。預覽、試玩、匯出都用這裡。
 *
 * 分成「底」（牌以外的全部；預覽時快取）與「牌」（拖曳時每一格重畫）。
 *
 * 第三批（3.16～3.18）的順序：紙色 → 紙質（整張）→ 底的其他部分 → 地圖（＋紙質再疊一次）→ 跨時代的記號與痕跡
 * （在牌的下面：放不下而蓋到牌時，牌上的字照樣看得到）→ 牌 → 老化（日曬、污漬、摺痕；紙整張舊了，牌也一起舊）
 * → 解答圖的框與順序 → UV 版時 UV 燈。
 */

import { FALLBACK_STACK } from '@/core/fonts';
import { faceFont } from '@/core/fonts/faces';
import { canvasToBlob, makeCanvas } from '@/core/image';
import type { PaperCache } from '@/core/paperAging';
import { drawCrossMarks } from './crossMarks';
import { drawEmblem } from './emblems';
import { drawFinishAging, drawFinishTexture } from './finish';
import {
  CARD_H,
  CARD_H_TRACE,
  CARD_W,
  type Doc,
  MAP_BOX,
  PLACE_INDEXES,
  SHEET_H,
  SHEET_W,
  type Side,
  sideLetter,
} from './model';
import { drawPlan } from './plans';
import {
  buildCards,
  type CardFace,
  cardCenter,
  cardSize,
  fileCodeOf,
  readsOf,
  routeSteps,
  sheetPlay,
} from './puzzle';
import { S } from './strings';
import { darkPaper, type SheetColors, sheetColors } from './themes';
import { drawUvLight } from './uv';

export type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
export type MapBitmap = ImageBitmap | HTMLCanvasElement | HTMLImageElement | OffscreenCanvas;

/** 字型（Google Fonts 的思源宋體、思源黑體與 Roboto Mono；fonts.ts 先載好） */
export const FACES = {
  serif: (weight: number, px: number) =>
    faceFont(`${weight} ${px}px "Noto Serif TC", ${FALLBACK_STACK}`),
  sans: (weight: number, px: number) =>
    faceFont(`${weight} ${px}px "Noto Sans TC", ${FALLBACK_STACK}`),
  mono: (weight: number, px: number) =>
    `${weight} ${px}px "Roboto Mono", ui-monospace, "Noto Sans TC", monospace`,
};

/** 寫一行字（垂直置中）：太寬時先把字縮小（最小 70%），還放不下再橫向擠 */
function put(
  ctx: Ctx,
  text: string,
  x: number,
  y: number,
  o: {
    face: (px: number) => string;
    px: number;
    color: string;
    max: number;
    align?: CanvasTextAlign;
  },
): number {
  ctx.save();
  ctx.fillStyle = o.color;
  ctx.textAlign = o.align ?? 'left';
  ctx.textBaseline = 'middle';
  let px = o.px;
  ctx.font = o.face(px);
  let w = ctx.measureText(text).width;
  if (w > o.max) {
    px = Math.max(o.px * 0.7, (o.px * o.max) / w);
    ctx.font = o.face(px);
    w = ctx.measureText(text).width;
  }
  ctx.fillText(text, x, y, o.max);
  ctx.restore();
  return Math.min(w, o.max);
}

function roundRect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** 實心的小三角箭頭（尖端在 x, y；angle 0 朝右） */
function arrowHead(ctx: Ctx, x: number, y: number, angle: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-14, -9);
  ctx.lineTo(-14, 9);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** 沙漏：A（現在）的沙大多落在下面，B（過去）的大多還在上面 */
function hourglass(ctx: Ctx, cx: number, cy: number, h: number, side: Side, c: SheetColors) {
  const w = h * 0.6;
  const top = cy - h / 2 + 12;
  const bottom = cy + h / 2 - 12;
  const bulb = cy - top;
  ctx.save();
  ctx.fillStyle = c.line;
  roundRect(ctx, cx - w / 2 - 12, cy - h / 2, w + 24, 12, 4);
  ctx.fill();
  roundRect(ctx, cx - w / 2 - 12, cy + h / 2 - 12, w + 24, 12, 4);
  ctx.fill();
  ctx.fillRect(cx - w / 2 - 6, cy - h / 2 + 10, 5, h - 20);
  ctx.fillRect(cx + w / 2 + 1, cy - h / 2 + 10, 5, h - 20);
  /* 上下的沙 */
  const upper = side === 0 ? 0.28 : 0.72;
  const lower = side === 0 ? 0.55 : 0.16;
  ctx.fillStyle = c.accent;
  ctx.beginPath();
  ctx.moveTo(cx - (w / 2) * upper, cy - bulb * upper);
  ctx.lineTo(cx + (w / 2) * upper, cy - bulb * upper);
  ctx.lineTo(cx, cy - 2);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx - w / 2 + 4, bottom);
  ctx.lineTo(cx + w / 2 - 4, bottom);
  ctx.lineTo(cx + (w / 2) * (1 - lower), bottom - bulb * lower);
  ctx.lineTo(cx - (w / 2) * (1 - lower), bottom - bulb * lower);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(cx - 1.5, cy - 2, 3, bottom - bulb * lower - cy + 2);
  /* 玻璃 */
  ctx.strokeStyle = c.ink;
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - w / 2, top);
  ctx.lineTo(cx + w / 2, top);
  ctx.quadraticCurveTo(cx + w / 2, cy - bulb * 0.35, cx + 6, cy);
  ctx.quadraticCurveTo(cx + w / 2, cy + bulb * 0.35, cx + w / 2, bottom);
  ctx.lineTo(cx - w / 2, bottom);
  ctx.quadraticCurveTo(cx - w / 2, cy + bulb * 0.35, cx - 6, cy);
  ctx.quadraticCurveTo(cx - w / 2, cy - bulb * 0.35, cx - w / 2, top);
  ctx.stroke();
  ctx.restore();
}

/** 地圖範圍：自己的圖（等比放進去置中、疊色）或內建平面圖 */
function drawMapArea(ctx: Ctx, d: Doc, side: Side, image: MapBitmap | null, c: SheetColors) {
  const { x, y, w, h } = MAP_BOX;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  if (image && d.map.images[side]) {
    ctx.fillStyle = c.deep;
    ctx.fillRect(x, y, w, h);
    const iw = (image as { width: number }).width;
    const ih = (image as { height: number }).height;
    const k = Math.min(w / iw, h / ih);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(image, x + (w - iw * k) / 2, y + (h - ih * k) / 2, iw * k, ih * k);
    if (d.map.tint > 0) {
      ctx.globalAlpha = d.map.tint / 100;
      ctx.fillStyle = c.bg;
      ctx.fillRect(x, y, w, h);
      ctx.globalAlpha = 1;
    }
  } else {
    ctx.save();
    ctx.translate(x, y);
    drawPlan(ctx, d.map.plan, c);
    ctx.restore();
  }
  /* 紙質也疊在圖上（F113） */
  drawFinishTexture(ctx, d.paper.finish[side], c, 'map');
  ctx.restore();
  ctx.strokeStyle = c.ink;
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
}

/**
 * 底：紙、框、標題列、地圖、規則與頁尾。code 是 FILE 代碼；answer＝解答圖（頁尾寫答案與步數）。
 */
export function drawSheetBase(
  ctx: Ctx,
  d: Doc,
  side: Side,
  image: MapBitmap | null,
  code: string,
  answer = false,
): void {
  const c = sheetColors(d, side);
  const SW = SHEET_W;
  const SH = SHEET_H;
  ctx.save();
  ctx.fillStyle = c.bg;
  ctx.fillRect(0, 0, SW, SH);
  drawFinishTexture(ctx, d.paper.finish[side], c, 'sheet');
  /* 細點的底紋 */
  ctx.fillStyle = c.muted;
  ctx.globalAlpha = 0.35;
  for (let yy = 18; yy < SH; yy += 36)
    for (let xx = 18; xx < SW; xx += 36) ctx.fillRect(xx - 1, yy - 1, 2, 2);
  ctx.globalAlpha = 1;
  /* 雙線的框與四角的圓點 */
  ctx.strokeStyle = c.line;
  ctx.lineWidth = 2;
  ctx.strokeRect(26, 26, SW - 52, SH - 52);
  ctx.strokeStyle = c.muted;
  ctx.lineWidth = 1;
  ctx.strokeRect(34, 34, SW - 68, SH - 68);
  ctx.fillStyle = c.accent;
  for (const [px, py] of [
    [34, 34],
    [SW - 34, 34],
    [34, SH - 34],
    [SW - 34, SH - 34],
  ]) {
    ctx.beginPath();
    ctx.arc(px, py, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  /* 標題列：A／B 的圓章、時代名、FILE 代碼、沙漏、標題 */
  ctx.fillStyle = c.accent;
  ctx.beginPath();
  ctx.arc(118, 114, 54, 0, Math.PI * 2);
  ctx.fill();
  put(ctx, sideLetter(side), 118, 118, {
    face: (px) => FACES.serif(700, px),
    px: 78,
    color: c.bg,
    max: 90,
    align: 'center',
  });
  put(ctx, d.eras[side] || S.sheet.empty, 198, 98, {
    face: (px) => FACES.serif(600, px),
    px: 48,
    color: c.accent,
    max: 900,
  });
  put(ctx, `${S.sheet.file}  ${code}`, 200, 152, {
    face: (px) => FACES.mono(600, px),
    px: 26,
    color: c.line,
    max: 600,
  });
  hourglass(ctx, 1296, 136, 152, side, c);
  ctx.strokeStyle = c.line;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(64, 196);
  ctx.lineTo(1206, 196);
  ctx.stroke();
  put(ctx, d.title || S.sheet.empty, 64, 252, {
    face: (px) => FACES.serif(700, px),
    px: 64,
    color: c.ink,
    max: SW - 128,
  });
  /* 地圖 */
  drawMapArea(ctx, d, side, image, c);
  /* 玩法：這一張的角色、四格的流程（繞回第 1 格＝換對方）、例子、小字 */
  const play = sheetPlay(d, side);
  ctx.fillStyle = c.panel;
  roundRect(ctx, 58, 1176, 1324, 82, 14);
  ctx.fill();
  ctx.strokeStyle = c.muted;
  ctx.lineWidth = 2;
  ctx.stroke();
  put(ctx, play.role, SW / 2, 1218, {
    face: (px) => FACES.sans(700, px),
    px: 38,
    color: c.accent,
    max: 1260,
    align: 'center',
  });
  const chipW = 286;
  const chipGap = (1324 - chipW * 4) / 3;
  const chipTop = 1290;
  const chipH = 64;
  const chipX = (k: number) => 58 + k * (chipW + chipGap);
  play.cycle.forEach((text, k) => {
    const x = chipX(k);
    ctx.strokeStyle = c.line;
    ctx.lineWidth = 2;
    roundRect(ctx, x, chipTop, chipW, chipH, chipH / 2);
    ctx.stroke();
    /* 編號壓在框的上緣 */
    ctx.fillStyle = c.bg;
    ctx.beginPath();
    ctx.arc(x + chipW / 2, chipTop, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    put(ctx, String(k + 1), x + chipW / 2, chipTop + 1, {
      face: (px) => FACES.mono(600, px),
      px: 22,
      color: c.line,
      max: 26,
      align: 'center',
    });
    put(ctx, text, x + chipW / 2, chipTop + chipH / 2 + 4, {
      face: (px) => FACES.sans(600, px),
      px: 27,
      color: c.ink,
      max: chipW - 30,
      align: 'center',
    });
    if (k < 3) arrowHead(ctx, x + chipW + chipGap / 2 + 6, chipTop + chipH / 2, 0, c.line);
  });
  /* 第 4 格繞回第 1 格 */
  const loopY = chipTop + chipH + 30;
  const loopL = chipX(0) + chipW / 2;
  const loopR = chipX(3) + chipW / 2;
  ctx.strokeStyle = c.line;
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.moveTo(loopR, chipTop + chipH);
  ctx.lineTo(loopR, loopY);
  ctx.lineTo(loopL, loopY);
  ctx.lineTo(loopL, chipTop + chipH + 10);
  ctx.stroke();
  ctx.setLineDash([]);
  arrowHead(ctx, loopL, chipTop + chipH + 6, -Math.PI / 2, c.line);
  ctx.font = FACES.sans(600, 24);
  const loopW = ctx.measureText(play.loop).width + 28;
  ctx.fillStyle = c.bg;
  ctx.fillRect(SW / 2 - loopW / 2, loopY - 16, loopW, 32);
  put(ctx, play.loop, SW / 2, loopY, {
    face: (px) => FACES.sans(600, px),
    px: 24,
    color: c.line,
    max: 200,
    align: 'center',
  });
  put(ctx, play.example, 66, 1446, {
    face: (px) => FACES.sans(500, px),
    px: 31,
    color: c.ink,
    max: SW - 132,
  });
  put(ctx, play.note, SW / 2, 1514, {
    face: (px) => FACES.sans(500, px),
    px: 26,
    color: c.line,
    max: SW - 132,
    align: 'center',
  });
  /* 頁尾 */
  ctx.strokeStyle = c.line;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(64, 1572);
  ctx.lineTo(SW - 64, 1572);
  ctx.stroke();
  const reads = readsOf(d, side);
  put(ctx, answer ? S.sheet.gm(d.answer) : S.sheet.side(sideLetter(side)), 66, 1610, {
    face: (px) => FACES.sans(700, px),
    px: 28,
    color: c.line,
    max: 640,
  });
  put(ctx, answer ? S.sheet.gmSteps(reads) : S.sheet.reads(reads), SW - 66, 1610, {
    face: (px) => FACES.sans(600, px),
    px: 28,
    color: c.accent,
    max: 640,
    align: 'right',
  });
  ctx.restore();
}

/** 一張牌（中心 cx, cy；整張圖的 px） */
export function drawCard(
  ctx: Ctx,
  d: Doc,
  side: Side,
  place: number,
  face: CardFace,
  cx: number,
  cy: number,
): void {
  const c = sheetColors(d, side);
  const k = d.pins.size / 100;
  const half = (d.clue === 'trace' ? CARD_H_TRACE : CARD_H) / 2;
  const hw = CARD_W / 2;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(k, k);
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.24)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 5;
  ctx.fillStyle = c.panel;
  roundRect(ctx, -hw, -half, CARD_W, half * 2, 16);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = c.ink;
  ctx.lineWidth = 2.5;
  roundRect(ctx, -hw, -half, CARD_W, half * 2, 16);
  ctx.stroke();
  ctx.strokeStyle = c.muted;
  ctx.lineWidth = 1.5;
  roundRect(ctx, -hw + 8, -half + 8, CARD_W - 16, half * 2 - 16, 10);
  ctx.stroke();
  let nameY = -28;
  let nextY = 50;
  if (d.clue !== 'position') {
    const top = -half + 46;
    if (d.clue === 'emblem') {
      drawEmblem(ctx, place, -146, top, 22, c.accent, c.panel);
      put(ctx, S.emblems[place], -114, top + 1, {
        face: (px) => FACES.sans(700, px),
        px: 30,
        color: c.accent,
        max: 240,
      });
    } else {
      put(ctx, d.traces[side][place] || S.sheet.empty, 0, top, {
        face: (px) => FACES.sans(700, px),
        px: 34,
        color: c.accent,
        max: 336,
        align: 'center',
      });
    }
    ctx.strokeStyle = c.muted;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-162, top + 30);
    ctx.lineTo(162, top + 30);
    ctx.stroke();
    nameY = top + 72;
    nextY = nameY + 58;
  }
  put(ctx, d.rooms[side][place] || S.sheet.empty, -162, nameY, {
    face: (px) => FACES.serif(700, px),
    px: 48,
    color: c.ink,
    max: 236,
  });
  ctx.fillStyle = c.deep;
  roundRect(ctx, 84, nameY - 38, 78, 74, 10);
  ctx.fill();
  ctx.strokeStyle = c.accent;
  ctx.lineWidth = 2;
  ctx.stroke();
  put(ctx, face.digit, 123, nameY + 1, {
    face: (px) => FACES.mono(700, px),
    px: 58,
    color: c.accent,
    max: 70,
    align: 'center',
  });
  const lw = put(ctx, `${S.sheet.next} →`, -162, nextY, {
    face: (px) => FACES.sans(600, px),
    px: 26,
    color: c.line,
    max: 120,
  });
  const nx = -162 + lw + 12;
  put(ctx, d.rooms[side][face.next] || S.sheet.empty, nx, nextY, {
    face: (px) => FACES.sans(700, px),
    px: 34,
    color: c.ink,
    max: 162 - nx,
  });
  ctx.restore();
}

/** 6 張牌；at 可以換掉某張牌的位置（拖曳中） */
export function drawCards(
  ctx: Ctx,
  d: Doc,
  side: Side,
  cards: [CardFace[], CardFace[]] = buildCards(d),
  at?: (place: number) => [number, number] | null,
): void {
  for (const i of PLACE_INDEXES) {
    const [cx, cy] = at?.(i) ?? cardCenter(d, side, i);
    drawCard(ctx, d, side, i, cards[side][i], cx, cy);
  }
}

/** 解答圖：路線上、這一邊念的牌加粗框，左上角標順序 */
export function drawAnswerMarks(ctx: Ctx, d: Doc, side: Side): void {
  const c = sheetColors(d, side);
  const [w, h] = cardSize(d);
  for (const st of routeSteps(d)) {
    if (st.side !== side) continue;
    const [cx, cy] = cardCenter(d, side, st.place);
    ctx.save();
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 9;
    roundRect(ctx, cx - w / 2 - 6, cy - h / 2 - 6, w + 12, h + 12, 18);
    ctx.stroke();
    const bx = cx - w / 2 + 16;
    const by = cy - h / 2 + 6;
    ctx.fillStyle = c.bg;
    ctx.beginPath();
    ctx.arc(bx, by, 32, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.stroke();
    put(ctx, String(st.k + 1), bx, by + 2, {
      face: (px) => FACES.mono(700, px),
      px: 42,
      color: c.accent,
      max: 50,
      align: 'center',
    });
    ctx.restore();
  }
}

export interface SheetOptions {
  /** 解答圖 */
  answer?: boolean;
  /** UV 版（UV 燈照下去的樣子；F115） */
  uv?: boolean;
  code?: string;
  /** 焦邊圖層的快取 */
  cache?: PaperCache;
}

/** 整張（匯出、試玩、範例的縮圖） */
export function drawSheet(
  ctx: Ctx,
  d: Doc,
  side: Side,
  image: MapBitmap | null,
  { answer = false, uv = false, code = fileCodeOf(d), cache }: SheetOptions = {},
): void {
  drawSheetBase(ctx, d, side, image, code, answer);
  drawCrossMarks(ctx, d, side, darkPaper(d, side));
  drawCards(ctx, d, side);
  drawFinishAging(ctx, d.paper.finish[side], cache);
  if (answer) drawAnswerMarks(ctx, d, side);
  if (uv) drawUvLight(ctx, d, side);
}

/** 畫成一張畫布（scale 1＝1440 × 1656） */
export function renderSheet(
  d: Doc,
  side: Side,
  image: MapBitmap | null,
  { scale = 1, ...opts }: SheetOptions & { scale?: number } = {},
): HTMLCanvasElement | OffscreenCanvas {
  const canvas = makeCanvas(Math.round(SHEET_W * scale), Math.round(SHEET_H * scale));
  const ctx = canvas.getContext('2d') as Ctx;
  ctx.scale(canvas.width / SHEET_W, canvas.height / SHEET_H);
  drawSheet(ctx, d, side, image, opts);
  return canvas;
}

/** 匯出用：PNG */
export async function renderSheetPng(
  d: Doc,
  side: Side,
  image: MapBitmap | null,
  opts: SheetOptions & { scale?: number } = {},
): Promise<{ blob: Blob; width: number; height: number }> {
  const canvas = renderSheet(d, side, image, opts);
  const blob = await canvasToBlob(canvas, 'image/png');
  return { blob, width: canvas.width, height: canvas.height };
}
