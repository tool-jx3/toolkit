/** 簽名：文字或圖片畫成一張剛好的小圖，預覽和匯出用同一個畫法 */
import { fontFamilyCss } from '@/core/fonts';
import { type Canvas, ctxOf, sheet } from './canvas';
import type { Sign } from './model';

export type Pic = CanvasImageSource & { width: number; height: number };

/** 簽名的高（圖的像素） */
export const signHeight = (s: Sign, w: number, h: number): number =>
  Math.max(4, (Math.min(w, h) * s.size) / 100);

const textFont = (s: Sign, px: number) =>
  `${s.font.weight ?? 400} ${px}px ${fontFamilyCss(s.font.family)}`;

/** 白底黑字的簽名圖：越白越透明，顏色還原成沒有白底的樣子 */
export function whiteToClear(rgba: Uint8ClampedArray): void {
  for (let p = 0; p < rgba.length; p += 4) {
    const low = Math.min(rgba[p]!, rgba[p + 1]!, rgba[p + 2]!);
    /* 掃描的白紙不是全白：很亮的都當成紙 */
    const a = Math.min(1, Math.max(0, (246 - low) / 225));
    if (a > 0)
      for (let c = 0; c < 3; c++)
        rgba[p + c] = Math.max(0, 255 - (255 - rgba[p + c]!) / Math.max(a, 0.004));
    rgba[p + 3] = rgba[p + 3]! * a;
  }
}

/** 沒有字、沒有圖的時候是 null */
export function drawSign(s: Sign, height: number, picture: Pic | null): Canvas | null {
  const px = Math.max(4, height);
  const pad = Math.ceil(px * (s.edge === 'none' ? 0.08 : 0.3));
  let ink: Canvas;
  if (s.kind === 'image') {
    if (!picture?.width || !picture.height) return null;
    const w = Math.max(1, Math.round((px * picture.width) / picture.height));
    ink = sheet(w + pad * 2, px + pad * 2);
    const g = ctxOf(ink, s.dropWhite);
    g.imageSmoothingQuality = 'high';
    g.drawImage(picture, pad, pad, w, px);
    if (s.dropWhite) {
      const d = g.getImageData(0, 0, ink.width, ink.height);
      whiteToClear(d.data);
      g.putImageData(d, 0, 0);
    }
    if (s.tint) {
      g.globalCompositeOperation = 'source-in';
      g.fillStyle = s.color;
      g.fillRect(0, 0, ink.width, ink.height);
    }
  } else {
    const text = s.text.trim();
    if (!text) return null;
    const probe = ctxOf(sheet(1, 1));
    probe.font = textFont(s, px);
    const m = probe.measureText(text);
    /* 手寫字會超出字框：照實際的墨水範圍留位置 */
    const left = Math.max(0, m.actualBoundingBoxLeft || 0);
    const right = Math.max(m.width, m.actualBoundingBoxRight || 0);
    const up = Math.max(px * 0.8, m.actualBoundingBoxAscent || 0);
    const down = Math.max(px * 0.2, m.actualBoundingBoxDescent || 0);
    ink = sheet(Math.ceil(left + right) + pad * 2, Math.ceil(up + down) + pad * 2);
    const g = ctxOf(ink);
    g.font = textFont(s, px);
    g.fillStyle = s.color;
    g.textBaseline = 'alphabetic';
    g.fillText(text, pad + left, pad + up);
  }
  if (s.edge === 'none') return ink;
  const out = sheet(ink.width, ink.height);
  const g = ctxOf(out);
  if (s.edge === 'shadow') {
    g.shadowColor = s.edgeColor;
    g.shadowBlur = px * 0.16;
    g.shadowOffsetY = px * 0.03;
    g.drawImage(ink, 0, 0);
    g.shadowColor = 'transparent';
  } else {
    /* 描邊：把染成邊色的形狀往一圈的方向各畫一次 */
    const line = sheet(ink.width, ink.height);
    const q = ctxOf(line);
    q.drawImage(ink, 0, 0);
    q.globalCompositeOperation = 'source-in';
    q.fillStyle = s.edgeColor;
    q.fillRect(0, 0, line.width, line.height);
    const r = Math.max(1, px * 0.055);
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2;
      g.drawImage(line, Math.cos(a) * r, Math.sin(a) * r);
    }
  }
  g.drawImage(ink, 0, 0);
  return out;
}

/** 畫到成品上（w × h 是成品的大小） */
export function stampSign(
  ctx: CanvasRenderingContext2D,
  s: Sign,
  w: number,
  h: number,
  picture: Pic | null,
): void {
  const art = s.on ? drawSign(s, signHeight(s, w, h), picture) : null;
  if (!art) return;
  ctx.save();
  ctx.globalAlpha = s.opacity / 100;
  ctx.translate(s.x * w, s.y * h);
  ctx.rotate((s.turn * Math.PI) / 180);
  ctx.drawImage(art, -art.width / 2, -art.height / 2);
  ctx.restore();
}
