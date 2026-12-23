/**
 * 配對結果的圖片（規格 F45、3.8）：先排版成一串畫圖指令（量字寬由外面給，單元測試可以不用 DOM），再畫到 canvas。
 * 固定用淺色的紙張配色（貼到 Discord 的深色、淺色主題都看得清楚）；字型 Noto Sans TC（Google Fonts，用到的字才下載）。
 */

import { ensureFont, fontFamilyCss } from '@/core/fonts';
import { faceFont } from '@/core/fonts/faces';
import type { CastResult } from './assign';
import type { CastData } from './model';
import { S } from './strings';
import { playerLabel, roleLabel, summaryLine } from './text';

export const IMAGE_WIDTH = 720;
export const IMAGE_FONT = 'Noto Sans TC';
const PAD = 32;
const ROW_H = 48;

export const IMAGE_COLORS = {
  bg: '#fbf8f3',
  text: '#2b2522',
  muted: '#74685f',
  line: '#e4dbcf',
  stripe: '#f3ede4',
  accent: '#8c2f3c',
  accentSoft: '#f3dfe2',
  ng: '#a3261c',
  ngSoft: '#f7dcd8',
  plain: '#ebe5dc',
};

export type MeasureFn = (text: string, size: number, bold: boolean) => number;

export type ImageOp =
  | { kind: 'rect'; x: number; y: number; w: number; h: number; color: string; radius?: number }
  | {
      kind: 'text';
      x: number;
      y: number;
      text: string;
      size: number;
      bold: boolean;
      color: string;
      align?: 'left' | 'right' | 'center';
    };

export interface ImageLayout {
  width: number;
  height: number;
  ops: ImageOp[];
}

/** 放不下時從後面截掉、加「…」 */
export function fitText(
  text: string,
  max: number,
  size: number,
  bold: boolean,
  measure: MeasureFn,
) {
  if (measure(text, size, bold) <= max) return text;
  const chars = Array.from(text);
  let lo = 0;
  let hi = chars.length;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (measure(`${chars.slice(0, mid).join('')}…`, size, bold) <= max) lo = mid;
    else hi = mid - 1;
  }
  return `${chars.slice(0, lo).join('')}…`;
}

/** 名字、角色、徽章，一列一位玩家；之後是沒人演的角色與摘要 */
export function layoutImage(
  d: CastData,
  r: CastResult,
  { showRank }: { showRank: boolean },
  measure: MeasureFn,
): ImageLayout {
  const C = IMAGE_COLORS;
  const W = IMAGE_WIDTH;
  const ops: ImageOp[] = [];
  let y = PAD;
  const title = d.title.trim();
  ops.push({
    kind: 'text',
    x: PAD,
    y: y + 28,
    text: fitText(title || S.image.head, W - PAD * 2, 28, true, measure),
    size: 28,
    bold: true,
    color: C.text,
  });
  y += 40;
  ops.push({
    kind: 'text',
    x: PAD,
    y: y + 18,
    text: title
      ? `${S.image.head}${S.text.summarySep}${S.image.methods[r.method]}`
      : S.image.methods[r.method],
    size: 14,
    bold: false,
    color: C.muted,
  });
  y += 34;
  ops.push({ kind: 'rect', x: PAD, y, w: W - PAD * 2, h: 2, color: C.accent });
  y += 10;

  const badgeW = showRank ? 108 : 0;
  const nameW = 200;
  const roleX = PAD + 16 + nameW + 28;
  const roleW = W - PAD - 16 - badgeW - (showRank ? 12 : 0) - roleX;
  r.rows.forEach((row, i) => {
    if (i % 2 === 1)
      ops.push({ kind: 'rect', x: PAD, y, w: W - PAD * 2, h: ROW_H, color: C.stripe });
    const mid = y + ROW_H / 2;
    ops.push({
      kind: 'text',
      x: PAD + 16,
      y: mid + 6,
      text: fitText(playerLabel(d, row.playerId), nameW, 17, false, measure),
      size: 17,
      bold: false,
      color: C.text,
    });
    ops.push({
      kind: 'text',
      x: PAD + 16 + nameW + 6,
      y: mid + 6,
      text: '→',
      size: 17,
      bold: false,
      color: C.muted,
    });
    const audience = row.roleId === null;
    ops.push({
      kind: 'text',
      x: roleX,
      y: mid + 7,
      text: fitText(
        audience ? S.text.audience : roleLabel(d, row.roleId as string),
        roleW,
        19,
        !audience,
        measure,
      ),
      size: 19,
      bold: !audience,
      color: audience ? C.muted : C.text,
    });
    if (showRank && !audience) {
      const label =
        row.status === 'ranked' && row.rank !== null
          ? S.text.rank(row.rank)
          : row.status === 'ng'
            ? S.text.ng
            : S.text.unranked;
      const first = row.status === 'ranked' && row.rank === 1;
      const ng = row.status === 'ng';
      const bx = W - PAD - 16 - badgeW;
      ops.push({
        kind: 'rect',
        x: bx,
        y: mid - 14,
        w: badgeW,
        h: 28,
        radius: 14,
        color: first ? C.accent : ng ? C.ngSoft : row.status === 'ranked' ? C.accentSoft : C.plain,
      });
      ops.push({
        kind: 'text',
        x: bx + badgeW / 2,
        y: mid + 5,
        text: label,
        size: 14,
        bold: first,
        color: first ? '#ffffff' : ng ? C.ng : row.status === 'ranked' ? C.accent : C.muted,
        align: 'center',
      });
    }
    y += ROW_H;
  });
  ops.push({ kind: 'rect', x: PAD, y, w: W - PAD * 2, h: 1, color: C.line });
  y += 12;

  const foot = (text: string) => {
    ops.push({
      kind: 'text',
      x: PAD,
      y: y + 18,
      text: fitText(text, W - PAD * 2, 15, false, measure),
      size: 15,
      bold: false,
      color: C.muted,
    });
    y += 26;
  };
  if (r.unplayed.length)
    foot(`${S.text.unplayed}${r.unplayed.map((id) => roleLabel(d, id)).join(S.text.sep)}`);
  if (showRank && r.summary.playing) foot(summaryLine(r));
  y += PAD - 12;
  return { width: W, height: Math.ceil(y), ops };
}

/** 排版裡用到的字（載入字型用） */
export const imageText = (l: ImageLayout): string =>
  l.ops.map((o) => (o.kind === 'text' ? o.text : '')).join('');

const FAMILY = fontFamilyCss(IMAGE_FONT);
export const fontString = (size: number, bold: boolean) =>
  faceFont(`${bold ? 700 : 400} ${size}px ${FAMILY}`);

export function canvasMeasure(ctx: CanvasRenderingContext2D): MeasureFn {
  const cache = new Map<string, number>();
  return (text, size, bold) => {
    const key = `${size}${bold ? 'b' : ''}\u0000${text}`;
    let w = cache.get(key);
    if (w === undefined) {
      ctx.font = fontString(size, bold);
      w = ctx.measureText(text).width;
      cache.set(key, w);
    }
    return w;
  };
}

export function paintImage(ctx: CanvasRenderingContext2D, l: ImageLayout, scale: number) {
  ctx.save();
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.fillStyle = IMAGE_COLORS.bg;
  ctx.fillRect(0, 0, l.width, l.height);
  for (const op of l.ops) {
    if (op.kind === 'rect') {
      ctx.fillStyle = op.color;
      if (op.radius) {
        ctx.beginPath();
        ctx.roundRect(op.x, op.y, op.w, op.h, op.radius);
        ctx.fill();
      } else ctx.fillRect(op.x, op.y, op.w, op.h);
    } else {
      ctx.font = fontString(op.size, op.bold);
      ctx.fillStyle = op.color;
      ctx.textAlign = op.align ?? 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(op.text, op.x, op.y);
    }
  }
  ctx.restore();
}

/** 用到的字的字型（逾時就用備用字型） */
export async function loadImageFonts(l: ImageLayout): Promise<void> {
  const chars = imageText(l);
  await Promise.all([
    ensureFont(IMAGE_FONT, 400, chars, { timeoutMs: 5000 }),
    ensureFont(IMAGE_FONT, 700, chars, { timeoutMs: 5000 }),
  ]);
}

let probe: CanvasRenderingContext2D | null = null;
/** 量字用的 canvas（共用一個） */
export function measureContext(): CanvasRenderingContext2D {
  if (!probe) probe = document.createElement('canvas').getContext('2d');
  if (!probe) throw new Error('無法建立畫布');
  return probe;
}

/** 匯出的倍率 */
export const IMAGE_SCALE = 2;

export function renderCanvas(l: ImageLayout, scale = IMAGE_SCALE): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = Math.round(l.width * scale);
  c.height = Math.round(l.height * scale);
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('無法建立畫布');
  paintImage(ctx, l, scale);
  return c;
}
