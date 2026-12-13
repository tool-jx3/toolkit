/**
 * 內建平面圖（規格 3.6；本站自己設計的三種格局）：
 * - 洋樓：三排房間，兩條直走廊與一條橫迴廊十字交叉，中央上方是大樓梯、下方是玄關；
 * - 學校：上下兩排教室各有一條外側的走廊，中間是中庭（樹、噴水池、兩端的遮雨廊）；
 * - 車站：上面是站房（剪票口在前），中間第一月台、兩條鐵軌、第二月台，跨線橋連起來，下面是月台上的小屋。
 * 每一種的 6 個房間都落在牌的預設位置（3 欄 × 2 列）底下。座標是地圖範圍裡的 px（1324 × 844）。
 */
import { FALLBACK_STACK } from '@/core/fonts';
import { MAP_BOX, type PlanKind } from './model';
import { S } from './strings';
import type { SheetColors } from './themes';

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

interface Ink {
  fill?: string;
  line?: string;
  width?: number;
  dash?: number[];
  alpha?: number;
}

function box(ctx: Ctx, x: number, y: number, w: number, h: number, ink: Ink) {
  ctx.save();
  if (ink.alpha !== undefined) ctx.globalAlpha = ink.alpha;
  if (ink.fill) {
    ctx.fillStyle = ink.fill;
    ctx.fillRect(x, y, w, h);
  }
  if (ink.line) {
    ctx.strokeStyle = ink.line;
    ctx.lineWidth = ink.width ?? 2;
    ctx.setLineDash(ink.dash ?? []);
    ctx.strokeRect(x, y, w, h);
  }
  ctx.restore();
}

function seg(ctx: Ctx, pts: readonly number[], ink: Ink) {
  ctx.save();
  if (ink.alpha !== undefined) ctx.globalAlpha = ink.alpha;
  ctx.strokeStyle = ink.line ?? '#000';
  ctx.lineWidth = ink.width ?? 2;
  ctx.lineCap = 'round';
  ctx.setLineDash(ink.dash ?? []);
  ctx.beginPath();
  for (let i = 0; i + 1 < pts.length; i += 2) {
    if (i === 0) ctx.moveTo(pts[i], pts[i + 1]);
    else ctx.lineTo(pts[i], pts[i + 1]);
  }
  ctx.stroke();
  ctx.restore();
}

function ring(ctx: Ctx, x: number, y: number, r: number, ink: Ink) {
  ctx.save();
  if (ink.alpha !== undefined) ctx.globalAlpha = ink.alpha;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  if (ink.fill) {
    ctx.fillStyle = ink.fill;
    ctx.fill();
  }
  if (ink.line) {
    ctx.strokeStyle = ink.line;
    ctx.lineWidth = ink.width ?? 2;
    ctx.setLineDash(ink.dash ?? []);
    ctx.stroke();
  }
  ctx.restore();
}

/** 牆上的門：把牆開一個口（地板色），畫門板與開門的弧。len 是沿著牆的長度（負的往左／上），swing 是門板開向哪一側 */
function door(
  ctx: Ctx,
  x: number,
  y: number,
  along: 'h' | 'v',
  len: number,
  swing: 1 | -1,
  c: SheetColors,
  floor: string,
) {
  const r = Math.abs(len);
  const wall: [number, number] = along === 'h' ? [Math.sign(len), 0] : [0, Math.sign(len)];
  const leaf: [number, number] = along === 'h' ? [0, swing] : [swing, 0];
  seg(ctx, [x, y, x + wall[0] * r, y + wall[1] * r], { line: floor, width: 7 });
  seg(ctx, [x, y, x + leaf[0] * r, y + leaf[1] * r], { line: c.line, width: 2.5 });
  const a0 = Math.atan2(leaf[1], leaf[0]);
  const a1 = Math.atan2(wall[1], wall[0]);
  let sweep = a1 - a0;
  while (sweep <= -Math.PI) sweep += Math.PI * 2;
  while (sweep > Math.PI) sweep -= Math.PI * 2;
  ctx.save();
  ctx.strokeStyle = c.line;
  ctx.lineWidth = 1.5;
  ctx.globalAlpha = 0.7;
  ctx.beginPath();
  ctx.arc(x, y, r, a0, a1, sweep < 0);
  ctx.stroke();
  ctx.restore();
}

/** 外牆上的窗：一小段雙線 */
function windowMark(ctx: Ctx, x: number, y: number, along: 'h' | 'v', len: number, c: SheetColors) {
  if (along === 'h') {
    box(ctx, x, y - 4, len, 8, { fill: c.panel, line: c.line, width: 1.5 });
    seg(ctx, [x, y, x + len, y], { line: c.line, width: 1 });
  } else {
    box(ctx, x - 4, y, 8, len, { fill: c.panel, line: c.line, width: 1.5 });
    seg(ctx, [x, y, x, y + len], { line: c.line, width: 1 });
  }
}

/** 樓梯：rect 裡畫 n 道踏面，arrow 是上樓的方向 */
function stairs(
  ctx: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  n: number,
  along: 'h' | 'v',
  c: SheetColors,
) {
  box(ctx, x, y, w, h, { fill: c.panel, line: c.line, width: 2 });
  const pts: number[][] = [];
  for (let i = 1; i < n; i++) {
    if (along === 'h') pts.push([x, y + (h * i) / n, x + w, y + (h * i) / n]);
    else pts.push([x + (w * i) / n, y, x + (w * i) / n, y + h]);
  }
  for (const p of pts) seg(ctx, p, { line: c.line, width: 1.5, alpha: 0.8 });
}

function label(ctx: Ctx, text: string, x: number, y: number, size: number, color: string) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.font = `600 ${size}px "Noto Serif TC", ${FALLBACK_STACK}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
  ctx.restore();
}

/* ---------- 洋樓 ---------- */

function manor(ctx: Ctx, c: SheetColors) {
  const MW = MAP_BOX.w;
  const MH = MAP_BOX.h;
  const cols: [number, number][] = [
    [16, 420],
    [468, 856],
    [904, MW - 16],
  ];
  const top: [number, number] = [16, 396];
  const bottom: [number, number] = [448, MH - 16];
  /* 建築的地板（走廊色），再鋪房間 */
  box(ctx, 16, 16, MW - 32, MH - 32, { fill: c.panel });
  for (const [x0, x1] of cols)
    for (const [y0, y1] of [top, bottom]) box(ctx, x0, y0, x1 - x0, y1 - y0, { fill: c.bg });
  /* 走廊中間的長地毯 */
  for (const x of [444, 880])
    seg(ctx, [x, 24, x, MH - 24], { line: c.accent, width: 3, dash: [14, 10], alpha: 0.45 });
  seg(ctx, [24, 422, MW - 24, 422], { line: c.accent, width: 3, dash: [14, 10], alpha: 0.45 });
  /* 家具：壁爐、書架、圓地毯、鋼琴、餐桌的一角 */
  box(ctx, 16, 150, 24, 92, { fill: c.deep, line: c.line, width: 2 });
  for (let k = 0; k < 4; k++)
    seg(ctx, [20, 160 + k * 22, 36, 172 + k * 22], { line: c.muted, width: 2 });
  box(ctx, MW - 40, 590, 24, 92, { fill: c.deep, line: c.line, width: 2 });
  for (let k = 0; k < 4; k++)
    seg(ctx, [MW - 36, 600 + k * 22, MW - 20, 612 + k * 22], { line: c.muted, width: 2 });
  box(ctx, 34, MH - 44, 368, 20, { fill: c.deep, line: c.line, width: 1.5 });
  for (let x = 34 + 46; x < 402; x += 46)
    seg(ctx, [x, MH - 44, x, MH - 24], { line: c.muted, width: 1.5 });
  ring(ctx, 1106, 206, 176, { line: c.muted, width: 3, dash: [6, 8] });
  ring(ctx, 1106, 206, 160, { line: c.muted, width: 1.5, alpha: 0.6 });
  box(ctx, 742, 742, 96, 70, { fill: c.deep, line: c.line, width: 2 });
  seg(ctx, [752, 748, 828, 748], { line: c.muted, width: 6 });
  box(ctx, 60, 470, 300, 46, { line: c.muted, width: 2, alpha: 0.8 });
  for (let x = 72; x < 360; x += 40) ring(ctx, x, 528, 7, { line: c.muted, width: 2 });
  /* 中央的大樓梯（往上兩段）與玄關的台階 */
  stairs(ctx, 556, 24, 92, 70, 6, 'h', c);
  stairs(ctx, 676, 24, 92, 70, 6, 'h', c);
  seg(ctx, [602, 88, 602, 36, 596, 44], { line: c.accent, width: 2.5 });
  seg(ctx, [722, 88, 722, 36, 716, 44], { line: c.accent, width: 2.5 });
  /* 牆：房間的牆、外牆 */
  for (const [x0, x1] of cols)
    for (const [y0, y1] of [top, bottom])
      box(ctx, x0, y0, x1 - x0, y1 - y0, { line: c.line, width: 4 });
  box(ctx, 16, 16, MW - 32, MH - 32, { line: c.ink, width: 7 });
  /* 門：左右兩排對著直走廊，中間一排對著橫迴廊；玄關在下方外牆 */
  door(ctx, 420, 318, 'v', 52, -1, c, c.panel);
  door(ctx, 420, 470, 'v', 52, -1, c, c.panel);
  door(ctx, 904, 318, 'v', 52, 1, c, c.panel);
  door(ctx, 904, 470, 'v', 52, 1, c, c.panel);
  door(ctx, 520, 396, 'h', 52, -1, c, c.panel);
  door(ctx, 804, 448, 'h', -52, 1, c, c.panel);
  door(ctx, 612, MH - 16, 'h', 50, -1, c, c.bg);
  door(ctx, 712, MH - 16, 'h', -50, -1, c, c.bg);
  for (let k = 0; k < 2; k++)
    seg(ctx, [590 - k * 10, MH - 10 + k * 5, 734 + k * 10, MH - 10 + k * 5], {
      line: c.line,
      width: 1.5,
    });
  /* 外牆的窗 */
  for (const [x0, x1] of cols)
    for (let x = x0 + 46; x + 60 < x1; x += 122) {
      windowMark(ctx, x, 16, 'h', 52, c);
      if (!(x0 === 468 && x > 560 && x < 760)) windowMark(ctx, x, MH - 16, 'h', 52, c);
    }
  for (const y of [70, 270, 520, 720]) {
    windowMark(ctx, 16, y, 'v', 52, c);
    windowMark(ctx, MW - 16, y, 'v', 52, c);
  }
  label(ctx, S.planLabels.manor, 662, 422, 24, c.line);
}

/* ---------- 學校 ---------- */

function school(ctx: Ctx, c: SheetColors) {
  const MW = MAP_BOX.w;
  const MH = MAP_BOX.h;
  const cols: [number, number][] = [
    [16, 441],
    [441, 883],
    [883, MW - 16],
  ];
  /* 走廊、教室 */
  box(ctx, 16, 16, MW - 32, 56, { fill: c.panel });
  box(ctx, 16, MH - 72, MW - 32, 56, { fill: c.panel });
  for (const [x0, x1] of cols) {
    box(ctx, x0, 72, x1 - x0, 258, { fill: c.bg });
    box(ctx, x0, 514, x1 - x0, 258, { fill: c.bg });
  }
  /* 中庭：草、樹、噴水池、兩端的遮雨廊 */
  for (let y = 346; y < 506; y += 18)
    for (let x = 92 + ((y / 18) % 2) * 9; x < MW - 92; x += 18)
      seg(ctx, [x, y, x + 4, y - 6], { line: c.muted, width: 1.5, alpha: 0.6 });
  box(ctx, 16, 330, 56, 184, { fill: c.panel, line: c.line, width: 2 });
  box(ctx, MW - 72, 330, 56, 184, { fill: c.panel, line: c.line, width: 2 });
  for (let y = 344; y < 510; y += 28) {
    ring(ctx, 30, y, 3, { fill: c.line });
    ring(ctx, MW - 30, y, 3, { fill: c.line });
  }
  seg(ctx, [72, 410, 600, 410], { line: c.panel, width: 18 });
  seg(ctx, [724, 410, MW - 72, 410], { line: c.panel, width: 18 });
  ring(ctx, 662, 410, 46, { fill: c.panel, line: c.line, width: 3 });
  ring(ctx, 662, 410, 28, { line: c.accent, width: 3 });
  ring(ctx, 662, 410, 9, { fill: c.accent });
  for (const [x, y] of [
    [170, 372],
    [300, 462],
    [440, 372],
    [884, 462],
    [1024, 372],
    [1154, 462],
  ]) {
    ring(ctx, x, y, 30, { fill: c.muted, alpha: 0.55 });
    ring(ctx, x, y, 30, { line: c.line, width: 1.5, alpha: 0.7 });
    ring(ctx, x, y, 4, { fill: c.line });
  }
  label(ctx, S.planLabels.school, 662, 482, 22, c.line);
  /* 教室：黑板、講桌；下排是圖書室的書架、實驗桌、音樂教室的階梯 */
  for (const [x0] of cols) {
    seg(ctx, [x0 + 8, 108, x0 + 8, 300], { line: c.accent, width: 6, alpha: 0.75 });
    box(ctx, x0 + 22, 176, 18, 56, { line: c.muted, width: 2 });
  }
  for (let x = 40; x < 420; x += 40) box(ctx, x, 528, 10, 28, { fill: c.muted, alpha: 0.7 });
  for (let x = 40; x < 420; x += 40) box(ctx, x, 744, 10, 22, { fill: c.muted, alpha: 0.7 });
  for (const x of [470, 600, 730]) {
    box(ctx, x, 526, 110, 26, { line: c.muted, width: 2 });
    ring(ctx, x + 20, 539, 6, { line: c.muted, width: 1.5 });
  }
  for (const x of [470, 600, 730]) box(ctx, x, 744, 110, 22, { line: c.muted, width: 2 });
  for (let k = 0; k < 4; k++) {
    ctx.save();
    ctx.strokeStyle = c.muted;
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.7;
    ctx.beginPath();
    ctx.arc(1096, 470, 300 - k * 26, Math.PI * 0.32, Math.PI * 0.68);
    ctx.stroke();
    ctx.restore();
  }
  box(ctx, MW - 84, 526, 52, 30, { fill: c.deep, line: c.line, width: 2 });
  /* 樓梯：上排走廊的左端、下排走廊的右端 */
  stairs(ctx, 22, 22, 72, 44, 7, 'v', c);
  stairs(ctx, MW - 94, MH - 66, 72, 44, 7, 'v', c);
  /* 置物櫃 */
  for (let x = 120; x < MW - 120; x += 26)
    box(ctx, x, MH - 34, 22, 14, { line: c.muted, width: 1.5 });
  /* 牆 */
  for (const [x0, x1] of cols) {
    box(ctx, x0, 72, x1 - x0, 258, { line: c.line, width: 4 });
    box(ctx, x0, 514, x1 - x0, 258, { line: c.line, width: 4 });
  }
  box(ctx, 16, 16, MW - 32, 314, { line: c.ink, width: 7 });
  box(ctx, 16, 514, MW - 32, 314, { line: c.ink, width: 7 });
  /* 教室的前後門（拉門：口與一小段門板） */
  for (const [x0, x1] of cols) {
    for (const x of [x0 + 60, x1 - 120]) {
      seg(ctx, [x, 72, x + 60, 72], { line: c.panel, width: 7 });
      seg(ctx, [x + 4, 78, x + 40, 78], { line: c.line, width: 3 });
      seg(ctx, [x, 772, x + 60, 772], { line: c.panel, width: 7 });
      seg(ctx, [x + 20, 766, x + 56, 766], { line: c.line, width: 3 });
    }
  }
  /* 走廊外側的窗 */
  for (let x = 120; x < MW - 80; x += 110) {
    windowMark(ctx, x, 16, 'h', 64, c);
    windowMark(ctx, x, MH - 16, 'h', 64, c);
  }
  for (const [x0, x1] of cols)
    for (let x = x0 + 90; x + 80 < x1; x += 120) {
      windowMark(ctx, x, 330, 'h', 60, c);
      windowMark(ctx, x, 514, 'h', 60, c);
    }
}

/* ---------- 車站 ---------- */

function station(ctx: Ctx, c: SheetColors) {
  const MW = MAP_BOX.w;
  const MH = MAP_BOX.h;
  const cols: [number, number][] = [
    [16, 441],
    [441, 883],
    [883, MW - 16],
  ];
  /* 站房、第一月台、鐵軌、第二月台、月台上的小屋 */
  for (const [x0, x1] of cols) box(ctx, x0, 16, x1 - x0, 312, { fill: c.bg });
  box(ctx, 16, 328, MW - 32, 60, { fill: c.panel });
  for (let y = 396; y < 496; y += 10)
    for (let x = 22 + ((y / 10) % 2) * 6; x < MW - 16; x += 12)
      ring(ctx, x, y, 1.4, { fill: c.muted, alpha: 0.5 });
  for (const [r1, r2] of [
    [404, 428],
    [460, 484],
  ]) {
    for (let x = 22; x < MW - 22; x += 24)
      box(ctx, x, r1 - 6, 9, r2 - r1 + 12, { fill: c.muted, alpha: 0.8 });
    seg(ctx, [16, r1, MW - 16, r1], { line: c.line, width: 4 });
    seg(ctx, [16, r2, MW - 16, r2], { line: c.line, width: 4 });
  }
  box(ctx, 16, 500, MW - 32, 60, { fill: c.panel });
  for (const [x0, x1] of cols) box(ctx, x0 + 20, 560, x1 - x0 - 40, MH - 576, { fill: c.bg });
  /* 月台邊的警示線、長椅、站名牌 */
  seg(ctx, [16, 378, MW - 16, 378], { line: c.accent, width: 4, dash: [12, 8], alpha: 0.85 });
  seg(ctx, [16, 506, MW - 16, 506], { line: c.accent, width: 4, dash: [12, 8], alpha: 0.85 });
  for (const x of [260, 1000, 1140]) box(ctx, x, 340, 70, 14, { line: c.muted, width: 2 });
  for (const x of [240, 960, 1100]) box(ctx, x, 534, 70, 14, { line: c.muted, width: 2 });
  label(ctx, S.planLabels.platform1, 110, 358, 20, c.line);
  label(ctx, S.planLabels.platform2, 110, 522, 18, c.line);
  /* 號誌 */
  for (const [x, y] of [
    [MW - 60, 392],
    [60, 492],
  ]) {
    seg(ctx, [x, y, x, y - 18], { line: c.line, width: 3 });
    ring(ctx, x, y - 24, 7, { fill: c.accent, line: c.line, width: 2 });
  }
  /* 站房裡：售票窗口的櫃台、候車的長椅、辦公桌；剪票口在站房前面 */
  box(ctx, 40, 40, 140, 26, { line: c.muted, width: 2 });
  for (let x = 52; x < 180; x += 32) ring(ctx, x, 53, 5, { line: c.muted, width: 1.5 });
  for (const y of [40, 290]) box(ctx, 470, y, 380, 16, { line: c.muted, width: 2, alpha: 0.8 });
  for (const [x, y] of [
    [920, 40],
    [1060, 40],
    [1200, 40],
  ])
    box(ctx, x, y, 80, 40, { line: c.muted, width: 2 });
  for (let k = 0; k < 5; k++) {
    const x = 560 + k * 46;
    box(ctx, x, 316, 10, 24, { fill: c.line });
  }
  /* 月台上的小屋：倉庫的木箱、茶攤的櫃台、信號房的拉桿 */
  for (let x = 50; x < 400; x += 60) box(ctx, x, 770, 44, 36, { line: c.muted, width: 2 });
  box(ctx, 470, 770, 380, 24, { line: c.muted, width: 2 });
  for (let x = 930; x < MW - 50; x += 28)
    seg(ctx, [x, 800, x + 8, 770], { line: c.muted, width: 3 });
  /* 牆 */
  for (const [x0, x1] of cols) {
    box(ctx, x0, 16, x1 - x0, 312, { line: c.line, width: 4 });
    box(ctx, x0 + 20, 560, x1 - x0 - 40, MH - 576, { line: c.line, width: 4 });
  }
  box(ctx, 16, 16, MW - 32, 312, { line: c.ink, width: 7 });
  /* 站房的出入口、往月台的門 */
  door(ctx, 16, 210, 'v', 60, 1, c, c.bg);
  door(ctx, 160, 328, 'h', 56, -1, c, c.panel);
  door(ctx, 1040, 328, 'h', 56, -1, c, c.panel);
  door(ctx, 140, 560, 'h', 56, 1, c, c.panel);
  door(ctx, 560, 560, 'h', 56, 1, c, c.panel);
  door(ctx, 1120, 560, 'h', 56, 1, c, c.panel);
  for (const x of [80, 260, 980, 1160]) windowMark(ctx, x, 16, 'h', 70, c);
  /* 跨線橋：鐵軌上方，兩端有樓梯 */
  box(ctx, 606, 300, 112, 292, { fill: c.panel, line: c.line, width: 3 });
  seg(ctx, [618, 342, 618, 550], { line: c.line, width: 1.5 });
  seg(ctx, [706, 342, 706, 550], { line: c.line, width: 1.5 });
  stairs(ctx, 618, 302, 88, 40, 6, 'h', c);
  stairs(ctx, 618, 550, 88, 40, 6, 'h', c);
}

/** 在地圖範圍（已經移到地圖左上角）畫內建平面圖 */
export function drawPlan(ctx: Ctx, kind: PlanKind, c: SheetColors): void {
  box(ctx, 0, 0, MAP_BOX.w, MAP_BOX.h, { fill: c.deep });
  if (kind === 'school') school(ctx, c);
  else if (kind === 'station') station(ctx, c);
  else manor(ctx, c);
}
