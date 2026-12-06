/**
 * 預覽上的提示層（只在預覽，不會匯出）：
 * - 魔術棒、筆刷工具時：外框開口外面被藏起來的圖片淡淡地顯示（看得出還有哪些部分可以出框）、選取範圍上淡紅色；
 * - 選取範圍的外框（黑白斜紋，可以關掉）；
 * - 筆刷的圓圈（畫是綠、擦是紅）、魔術棒上次點的位置、正在圈的套索與磁性套索（錨點）、鍵盤的游標（十字）；
 * - 「出框」分頁、打開了把一段出框藏到外框後面時：藏起來的範圍（淡青色）、外框上的那一段弧與兩個圓把手；
 * - 檢視遮罩：整個預覽換成黑底、遮罩畫成白色（半透明＝灰）；
 * - 參考輪廓（剪影剪在開口裡、參考圖整張）與輔助線；
 * - 拖曳名字、徽章時可以吸附的位置。
 */
import { makeCanvas } from '@/core/image';
import type { Ctx2D } from './frames';
import { type HideSide, handleAngles } from './hide';
import { type OverlayKind, SNAPS } from './labels';
import type { Geom, ImageTransform, LabelStyle, Look } from './model';
import { drawGuides, drawRefShape, type Guides, type RefKind } from './reference';
import { clipToCutout, cutoutPath, type Drawable, withImageTransform } from './render';

type AnyCanvas = HTMLCanvasElement | OffscreenCanvas;

export interface OverlayInput {
  N: number;
  geom: Geom;
  look: Look;
  transform: ImageTransform | null;
  size: { width: number; height: number } | null;
  image: Drawable | null;
  /** 選取範圍（遮罩 > 0 的地方不透明） */
  selection: Drawable | null;
  tool: 'move' | 'wand' | 'lasso' | 'magnet' | 'brush';
  showOutline: boolean;
  /** 魔術棒剛點過（淡紅色深一點） */
  wandActive: boolean;
  wandPoint: { x: number; y: number } | null;
  /** 筆刷的圓圈（棋子座標）；mode：畫或擦 */
  cursor: { x: number; y: number; r: number; erase: boolean } | null;
  /** 正在圈的套索（棋子座標） */
  lasso?: { pts: readonly { x: number; y: number }[]; erase: boolean } | null;
  /** 正在描的磁性套索（棋子座標）：線與錨點（第一個是起點） */
  magnet?: {
    pts: readonly { x: number; y: number }[];
    anchors: readonly { x: number; y: number }[];
    erase: boolean;
  } | null;
  /** 把一段出框藏到外框後面：設定與開始藏的半徑（R 為單位）；把手的大小依舞台的縮放（棋子的 px） */
  hide?: { side: HideSide; start: number; handle: number } | null;
  /** 鍵盤的游標（棋子座標；魔術棒時畫十字） */
  keyCursor?: { x: number; y: number } | null;
  /** 檢視遮罩：打開時（maskViewOn）黑底＋這張遮罩（白色＋不透明度，柔邊後；沒有遮罩時 null＝全黑） */
  maskView?: Drawable | null;
  maskViewOn?: boolean;
  /** 自訂遮罩（開口的形狀） */
  customMask?: Drawable | null;
  /** 參考輪廓與輔助線 */
  ref?: { kind: RefKind; image: Drawable | null; opacity: number; guides: Guides } | null;
  /** 正在拖曳名字或徽章：可以吸附的位置（R 為單位） */
  snap?: { which: OverlayKind; style: LabelStyle; at: [number, number] } | null;
}

const scratchMap = new Map<string, AnyCanvas>();
function scratch(name: string, N: number): { canvas: AnyCanvas; ctx: Ctx2D } {
  const key = `${name}:${N}`;
  let c = scratchMap.get(key);
  if (!c) {
    c = makeCanvas(N, N);
    scratchMap.set(key, c);
  }
  const ctx = c.getContext('2d') as Ctx2D;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.clearRect(0, 0, N, N);
  return { canvas: c, ctx };
}

let stripe: AnyCanvas | null = null;
function stripePattern(ctx: Ctx2D): CanvasPattern | null {
  if (!stripe) {
    const p = makeCanvas(16, 16);
    const x = p.getContext('2d') as Ctx2D;
    x.fillStyle = '#ffffff';
    x.fillRect(0, 0, 16, 16);
    x.fillStyle = '#111111';
    x.beginPath();
    x.moveTo(0, 8);
    x.lineTo(8, 0);
    x.lineTo(16, 0);
    x.lineTo(0, 16);
    x.closePath();
    x.fill();
    x.beginPath();
    x.moveTo(16, 8);
    x.lineTo(8, 16);
    x.lineTo(16, 16);
    x.closePath();
    x.fill();
    stripe = p;
  }
  return ctx.createPattern(stripe as CanvasImageSource, 'repeat');
}

export function drawOverlay(ctx: Ctx2D, o: OverlayInput): void {
  const { N, transform: t, size } = o;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, N, N);
  const editing = o.tool !== 'move';
  if (o.maskViewOn) {
    /* 檢視遮罩：黑底、白色的遮罩（看得出洞、雜點與半透明的邊） */
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, N, N);
    if (t && size && o.maskView)
      withImageTransform(ctx, t, size, () =>
        ctx.drawImage(o.maskView as Drawable, 0, 0, size.width, size.height),
      );
  }
  if (t && size && o.image && editing && !o.maskViewOn) {
    /* 被外框藏起來的部分：圖片淡淡地畫在開口外面 */
    const { ctx: g, canvas } = scratch('ghost', N);
    g.globalAlpha = 0.35;
    withImageTransform(g, t, size, () =>
      g.drawImage(o.image as Drawable, 0, 0, size.width, size.height),
    );
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'destination-out';
    if (o.customMask) {
      const { c, R } = o.geom;
      g.drawImage(o.customMask, c - R, c - R, 2 * R, 2 * R);
    } else {
      g.fillStyle = '#000';
      cutoutPath(g, o.look, o.geom);
      g.fill();
    }
    g.globalCompositeOperation = 'source-over';
    ctx.drawImage(canvas, 0, 0);
  }
  const ref = o.ref;
  if (ref && ref.kind !== 'off') {
    const a = ref.opacity / 100;
    if (ref.kind === 'custom') {
      if (ref.image) {
        /* 參考圖整張蓋在棋子的範圍上（可能自己就有外框，不剪） */
        ctx.globalAlpha = a;
        ctx.drawImage(ref.image, 0, 0, N, N);
        ctx.globalAlpha = 1;
      }
    } else {
      const { ctx: r, canvas } = scratch('ref', N);
      drawRefShape(r, o.geom, ref.kind, a);
      clipToCutout(r, o.look, o.geom, o.customMask ?? null);
      ctx.drawImage(canvas, 0, 0);
    }
  }
  if (t && size && o.selection && !o.maskViewOn) {
    if (editing) {
      const { ctx: s, canvas } = scratch('tint', N);
      withImageTransform(s, t, size, () =>
        s.drawImage(o.selection as Drawable, 0, 0, size.width, size.height),
      );
      s.globalCompositeOperation = 'source-in';
      s.fillStyle = '#ff2d55';
      s.fillRect(0, 0, N, N);
      s.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = o.wandActive ? 0.38 : 0.2;
      ctx.drawImage(canvas, 0, 0);
      ctx.globalAlpha = 1;
    }
    if (o.showOutline) {
      /* 外框：選取範圍往八個方向錯開 → 扣掉本身＝一圈，填斜紋 */
      const { ctx: s, canvas } = scratch('outline', N);
      const lw = Math.max(1.6, N / 420) / t.scale;
      withImageTransform(s, t, size, () => {
        for (const [dx, dy] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
          [0.7, 0.7],
          [-0.7, 0.7],
          [0.7, -0.7],
          [-0.7, -0.7],
        ])
          s.drawImage(o.selection as Drawable, dx * lw, dy * lw, size.width, size.height);
      });
      s.globalCompositeOperation = 'destination-out';
      withImageTransform(s, t, size, () =>
        s.drawImage(o.selection as Drawable, 0, 0, size.width, size.height),
      );
      s.globalCompositeOperation = 'source-in';
      const pat = stripePattern(s);
      if (pat) s.fillStyle = pat;
      s.fillRect(0, 0, N, N);
      s.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = editing ? 1 : 0.7;
      ctx.drawImage(canvas, 0, 0);
      ctx.globalAlpha = 1;
    }
  }
  if (ref && ref.guides !== 'off') drawGuides(ctx, o.geom, ref.opacity / 100, ref.guides);
  if (o.snap) drawSnaps(ctx, o.geom, o.snap);
  if (o.wandPoint && o.tool === 'wand') {
    const r = N / 70;
    ctx.beginPath();
    ctx.arc(o.wandPoint.x, o.wandPoint.y, r, 0, Math.PI * 2);
    ctx.lineWidth = r * 0.5;
    ctx.strokeStyle = 'rgba(0,0,0,.65)';
    ctx.stroke();
    ctx.lineWidth = r * 0.25;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(o.wandPoint.x, o.wandPoint.y, r * 0.3, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
  }
  if (o.lasso && o.lasso.pts.length > 1 && o.tool === 'lasso')
    drawLoop(ctx, N, o.lasso.pts, o.lasso.erase, true);
  if (o.magnet && o.tool === 'magnet') {
    /* 磁性套索還沒收起來：線不畫回起點 */
    if (o.magnet.pts.length > 1) drawLoop(ctx, N, o.magnet.pts, o.magnet.erase, false);
    const dotUnit = (N / 1024) * 1.4;
    const rim = Math.max(1, N / 850);
    o.magnet.anchors.forEach((p, i) => {
      const first = i === 0;
      dot(
        ctx,
        p,
        first ? 5.5 * dotUnit : 3.2 * dotUnit,
        first ? START_DOT : '#ffffff',
        DOT_RIM,
        rim,
      );
    });
  }
  if (o.hide) drawHide(ctx, o.geom, o.hide);
  if (o.keyCursor && o.tool === 'wand') {
    const k = o.keyCursor;
    const r = N / 45;
    ctx.lineCap = 'round';
    for (const [w, col] of [
      [Math.max(2.4, N / 320), 'rgba(0,0,0,.7)'],
      [Math.max(1.2, N / 680), '#ffffff'],
    ] as const) {
      ctx.lineWidth = w;
      ctx.strokeStyle = col;
      ctx.beginPath();
      ctx.moveTo(k.x - r, k.y);
      ctx.lineTo(k.x + r, k.y);
      ctx.moveTo(k.x, k.y - r);
      ctx.lineTo(k.x, k.y + r);
      ctx.stroke();
    }
    ctx.lineCap = 'butt';
  }
  if (o.cursor && o.tool === 'brush') {
    const c = o.cursor;
    ctx.beginPath();
    ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
    ctx.fillStyle = c.erase ? 'rgba(255,69,58,.22)' : 'rgba(48,209,88,.22)';
    ctx.fill();
    ctx.lineWidth = Math.max(2, N / 400);
    ctx.strokeStyle = 'rgba(0,0,0,.6)';
    ctx.stroke();
    ctx.lineWidth = Math.max(1, N / 850);
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
  }
}

/** 套索圈起來的範圍：加＝綠、減＝紅 */
const LOOP_TINT = { add: 'rgba(48, 209, 88, 0.18)', erase: 'rgba(255, 69, 58, 0.18)' };
/** 磁性套索的起點、錨點的外圈 */
const START_DOT = '#30d158';
const DOT_RIM = 'rgba(0, 0, 0, 0.7)';
/** 藏起來的範圍與外框上那一段弧、把手 */
const HIDE_TINT = 'rgba(13, 127, 120, 0.16)';
const HIDE_ACCENT = '#3cc2b8';

/** 點連成的路徑（還沒畫） */
function pathThrough(ctx: Ctx2D, pts: readonly { x: number; y: number }[]): void {
  ctx.beginPath();
  pts.forEach((p, i) => {
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  });
}

/** 正在圈的範圍（淡色）與線（黑邊＋白線）；closed＝線也畫回起點 */
function drawLoop(
  ctx: Ctx2D,
  N: number,
  pts: readonly { x: number; y: number }[],
  erase: boolean,
  closed: boolean,
): void {
  pathThrough(ctx, pts);
  ctx.closePath();
  ctx.fillStyle = erase ? LOOP_TINT.erase : LOOP_TINT.add;
  ctx.fill();
  if (!closed) pathThrough(ctx, pts);
  ctx.lineJoin = 'round';
  const passes: [number, string][] = [
    [Math.max(2, N / 340), 'rgba(0, 0, 0, 0.65)'],
    [Math.max(1, N / 730), '#ffffff'],
  ];
  for (const [width, colour] of passes) {
    ctx.lineWidth = width;
    ctx.strokeStyle = colour;
    ctx.stroke();
  }
}

/** 實心的圓點加一圈外框 */
function dot(
  ctx: Ctx2D,
  at: { x: number; y: number },
  r: number,
  fill: string,
  rim: string,
  rimWidth: number,
): void {
  ctx.beginPath();
  ctx.arc(at.x, at.y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = rimWidth;
  ctx.strokeStyle = rim;
  ctx.stroke();
}

/**
 * 把一段出框藏到外框後面：藏起來的範圍（開始藏的半徑到外框 1.9 倍之間的扇形，淡青色）、外框外緣上的那一段弧、
 * 兩端的圓把手（拖曳改變弧的寬與方向）。
 */
function drawHide(ctx: Ctx2D, g: Geom, h: NonNullable<OverlayInput['hide']>): void {
  const ends = handleAngles(h.side);
  const from = (ends.start / 180) * Math.PI;
  const to = (ends.end / 180) * Math.PI;
  const scale = h.handle / 9;
  const { c, R } = g;
  ctx.save();
  ctx.beginPath();
  ctx.arc(c, c, 1.9 * R, from, to);
  ctx.arc(c, c, Math.max(0, h.start * R), to, from, true);
  ctx.closePath();
  ctx.fillStyle = HIDE_TINT;
  ctx.fill();
  /* 外框上的那一段：先粗的暗邊，再細的青色 */
  ctx.beginPath();
  ctx.arc(c, c, R, from, to);
  ctx.lineWidth = 5 * scale;
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.stroke();
  ctx.lineWidth = 2.4 * scale;
  ctx.strokeStyle = HIDE_ACCENT;
  ctx.stroke();
  for (const a of [from, to]) {
    const at = { x: c + R * Math.cos(a), y: c + R * Math.sin(a) };
    dot(ctx, at, h.handle, HIDE_ACCENT, '#ffffff', 2 * scale);
  }
  ctx.restore();
}

/** 拖曳名字、徽章時：可以吸附的位置（小圓圈）與目前的位置 */
function drawSnaps(ctx: Ctx2D, g: Geom, s: NonNullable<OverlayInput['snap']>): void {
  const u = g.N / 512;
  const pts: [number, number][] =
    s.which === 'label' && s.style === 'arc'
      ? Array.from({ length: 8 }, (_, i) => [
          Math.cos((i * Math.PI) / 4) * 0.8,
          Math.sin((i * Math.PI) / 4) * 0.8,
        ])
      : SNAPS[s.which];
  ctx.save();
  ctx.lineWidth = 1.5 * u;
  for (const [x, y] of pts) {
    const on = Math.abs(x - s.at[0]) < 1e-3 && Math.abs(y - s.at[1]) < 1e-3;
    ctx.beginPath();
    ctx.arc(g.c + x * g.R, g.c + y * g.R, (on ? 7 : 5) * u, 0, Math.PI * 2);
    ctx.fillStyle = on ? 'rgba(0,240,255,.9)' : 'rgba(0,0,0,.35)';
    ctx.strokeStyle = 'rgba(255,255,255,.9)';
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}
