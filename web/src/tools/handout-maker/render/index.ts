/**
 * 畫一張線索道具（預覽與匯出同一段程式，規格 3.3）：依主題剪出外形，畫底、內容與框。
 * 整張以畫面 px 排版，畫布大小＝寬高 × 倍率。
 */
import { makeCanvas } from '@/core/image';
import { renderQrEmbed } from '@/core/qr';
import { agingActive } from '../evidence';
import { DECOR_SANS, DECOR_SERIF, FONT_SPECS, type FontNeed } from '../fonts';
import { parseSms, plainText } from '../markup';
import { type Handout, PAPER_THEMES, qrBox, resolveFontId, THEME_FIELDS } from '../model';
import { S } from '../strings';
import { paintAging } from './aging';
import type { AnyCanvas, Ctx } from './canvas';
import { chatFontNeeds } from './chat';
import { drawMarks, markFontNeeds, uvOverlay } from './marks';
import { type PaintEnv, Painter, type PaintResult } from './painter';
import { THEME_PAINTERS, terminalHeader } from './themes';

export type { AnyCanvas, Ctx } from './canvas';
export type { PaintEnv, PaintResult } from './painter';
export { terminalHeader } from './themes';

/** 畫在 ctx 上（ctx 已經是 W × scale、H × scale 的畫布；這裡會清空並設定倍率） */
export function paintHandout(ctx: Ctx, h: Handout, env: PaintEnv): PaintResult {
  const painter = THEME_PAINTERS[h.theme];
  let overflow: boolean;
  let reused = false;
  if (env.under) {
    /* 預覽有證據小物時：小物底下那一層畫在另一張畫布（key 相同時不重畫），整塊貼上來，剪裁照舊 */
    const under = underLayer(ctx, h, env, env.under);
    if (!under) return { overflow: false };
    reused = under.reused;
    overflow = env.under.layer.overflow;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'copy';
    ctx.drawImage(under.canvas, 0, 0);
    ctx.restore();
    ctx.save();
    ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0);
    ctx.beginPath();
    painter.shape(ctx, h.width, h.height, h);
    ctx.clip();
  } else {
    ctx.save();
    overflow = paintBase(ctx, h, env);
  }
  /* 2026-12-07：證據小物；UV・魯米諾時整張暗下來再畫發光的東西。沒有時和以前相同 */
  const state = env.state ?? 'found';
  if (h.marks?.length) drawMarks(ctx, h, env.scale, state, 'normal');
  drawQr(ctx, h, env);
  if (state === 'uv') {
    uvOverlay(ctx, h.width, h.height);
    drawMarks(ctx, h, env.scale, state, 'glow');
  }
  ctx.restore();
  return reused ? { overflow, reused } : { overflow };
}

/**
 * 小物底下的那一層：設定倍率、清空、剪出外形，畫主題的內容與紙張老化（紙類的主題）。
 * 剪裁與倍率留著（呼叫端接著畫小物，最後 restore）。
 */
function paintBase(ctx: Ctx, h: Handout, env: PaintEnv): boolean {
  const painter = THEME_PAINTERS[h.theme];
  ctx.setTransform(env.scale, 0, 0, env.scale, 0, 0);
  ctx.clearRect(0, 0, h.width, h.height);
  ctx.beginPath();
  painter.shape(ctx, h.width, h.height, h);
  ctx.clip();
  const p = new Painter(ctx, h, env);
  painter.paint(p);
  if (agingActive(h.aging) && PAPER_THEMES.has(h.theme))
    paintAging(ctx, h.aging, h.width, h.height, h.bgColor, env.cache);
  return p.overflow;
}

/** 存著的那一層（key 與大小相同時直接用；不同時在同一張畫布上重畫） */
function underLayer(
  ctx: Ctx,
  h: Handout,
  env: PaintEnv,
  under: NonNullable<PaintEnv['under']>,
): { canvas: AnyCanvas; reused: boolean } | null {
  const { width, height } = ctx.canvas;
  const { layer } = under;
  const sized = layer.canvas?.width === width && layer.canvas.height === height;
  if (layer.canvas && sized && layer.key === under.key)
    return { canvas: layer.canvas, reused: true };
  const c = layer.canvas && sized ? layer.canvas : makeCanvas(width, height);
  const g = c.getContext('2d') as Ctx | null;
  if (!g) return null;
  g.save();
  layer.overflow = paintBase(g, h, env);
  g.restore();
  layer.canvas = c;
  layer.key = under.key;
  return { canvas: c, reused: false };
}

/**
 * QR 碼（2026-12-06，規格 1.7、3.10）：疊在最上面（外形的剪裁之內）。依輸出的像素大小另外畫一張（點的大小取整數、邊緣銳利），
 * 再以畫面 px 的位置貼上（位置與邊長是整數，匯出 1／2／3 倍時一格對一格）。沒有打開時什麼都不做。
 */
function drawQr(ctx: Ctx, h: Handout, env: PaintEnv): void {
  const box = qrBox(h);
  if (!box || !h.qr) return;
  const px = qrPixelBox(box, env.scale);
  const r = renderQrEmbed(h.qr, px.size, env.qrIcon ?? null);
  if (!r) return;
  if (!snapsPixels(env)) {
    ctx.drawImage(r.canvas, box.x, box.y, box.size, box.size);
    return;
  }
  /* 匯出 1.5 倍（2026-12-07 補充）：位置與邊長對齊輸出的像素，一格對一格貼上（不重新取樣） */
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(r.canvas, px.x, px.y);
  ctx.restore();
}

/** 這次要不要對齊輸出的像素：匯出非整數倍（1.5 倍）時；整數倍與縮圖照以前 */
export const snapsPixels = (env: Pick<PaintEnv, 'scale' | 'pixelSnap'>): boolean =>
  !!env.pixelSnap && !Number.isInteger(env.scale);

/**
 * QR 碼在輸出的像素裡的位置與邊長：整數倍時就是畫面 px × 倍率；1.5 倍這種非整數倍時各自四捨五入
 * （QR 碼依這個邊長另外畫，貼上時一格對一格）。讀得出來的檢查（qrcheck）用同一個邊長。
 */
export function qrPixelBox(
  box: { x: number; y: number; size: number },
  scale: number,
): { x: number; y: number; size: number } {
  if (Number.isInteger(scale))
    return { x: box.x * scale, y: box.y * scale, size: box.size * scale };
  return {
    x: Math.round(box.x * scale),
    y: Math.round(box.y * scale),
    size: Math.max(1, Math.round(box.size * scale)),
  };
}

/** 輸出的像素大小 */
export const outputSize = (h: Pick<Handout, 'width' | 'height'>, scale: number) => ({
  width: Math.max(1, Math.round(h.width * scale)),
  height: Math.max(1, Math.round(h.height * scale)),
});

/** 畫成一張新的畫布 */
export function renderHandout(
  h: Handout,
  env: PaintEnv,
): { canvas: AnyCanvas; result: PaintResult } {
  const size = outputSize(h, env.scale);
  const canvas = makeCanvas(size.width, size.height);
  const ctx = canvas.getContext('2d') as Ctx | null;
  if (!ctx) throw new Error('無法建立畫布');
  const result = paintHandout(ctx, h, env);
  return { canvas, result };
}

/** 這張用到的字（字型只下載這些字需要的部分） */
export function fontNeeds(h: Handout): FontNeed[] {
  const spec = FONT_SPECS[resolveFontId(h)];
  const fields = THEME_FIELDS[h.theme];
  const body =
    h.theme === 'sms'
      ? parseSms(h.body)
          .map((m) => m.text)
          .join('')
      : plainText(h.body);
  const boldBody = h.theme === 'status' || h.theme === 'wanted';
  const regular = [
    boldBody ? '' : body,
    h.theme === 'terminal' ? `${terminalHeader(h.extra.prompt, h.title)}> _` : '',
    h.theme === 'newspaper' ? h.extra.dateline : '',
    /* 號數・版面（2026-12-07 補充；沒有時是空字串，字型的請求和以前相同） */
    h.theme === 'newspaper' ? (h.news?.issue ?? '') : '',
    h.theme === 'status' ? h.extra.label : '',
    h.theme === 'email'
      ? `${h.extra.from}${h.extra.to}${h.extra.date}${S.mailFrom}${S.mailTo}${S.mailDate}`
      : '',
  ].join('');
  const bold = [
    fields.title ? h.title : '',
    boldBody ? body : '',
    h.theme === 'sms' ? h.extra.contact : '',
    h.theme === 'email' ? (Array.from(h.extra.from)[0] ?? '').toUpperCase() : '',
  ].join('');
  const needs: FontNeed[] = [];
  if (regular.trim()) needs.push({ family: spec.family, weight: spec.regular, text: regular });
  if (bold.trim()) needs.push({ family: spec.family, weight: spec.bold, text: bold });
  if (h.theme === 'window' && h.title.trim())
    needs.push({ family: DECOR_SANS, weight: 600, text: h.title });
  if (h.theme === 'newspaper' && h.extra.masthead.trim())
    needs.push({ family: DECOR_SERIF, weight: 900, text: h.extra.masthead });
  if (h.theme === 'newspaper' && h.title.trim())
    needs.push({ family: spec.family, weight: 900, text: h.title });
  if (h.theme === 'wanted' && h.extra.heading.trim())
    needs.push({ family: DECOR_SERIF, weight: 900, text: h.extra.heading });
  if (h.theme === 'polaroid' && !h.image)
    needs.push({ family: DECOR_SANS, weight: 400, text: S.noPhoto });
  /* 2026-12-07：證據小物、古文書・手記、報紙直書、簡訊的演出用到的字 */
  if (h.marks?.length) needs.push(...markFontNeeds(h));
  needs.push(...evidenceTextNeeds(h, spec));
  return needs;
}

/** 古文書・手記、報紙直書、簡訊的演出多出來的字（沒用到時什麼都不加） */
function evidenceTextNeeds(
  h: Handout,
  spec: (typeof FONT_SPECS)[keyof typeof FONT_SPECS],
): FontNeed[] {
  const out: FontNeed[] = [];
  if (h.theme === 'manuscript' && h.doc) {
    const d = h.doc;
    if (d.tag.trim()) out.push({ family: spec.family, weight: spec.bold, text: d.tag });
    const reg = `${d.date}${d.signature}`;
    if (reg.trim()) out.push({ family: spec.family, weight: spec.regular, text: reg });
    if (d.rubric && d.signature.trim())
      out.push({ family: spec.family, weight: spec.bold, text: Array.from(d.signature.trim())[0] });
  }
  if (h.theme === 'manuscript' && h.doc?.rubric !== false && h.body.trim()) {
    const first = Array.from(plainText(h.body))[0] ?? '';
    if (first.trim()) out.push({ family: spec.family, weight: spec.bold, text: first });
  }
  if (h.theme === 'newspaper' && h.vertical && h.news) {
    if (h.news.subhead.trim())
      out.push({ family: spec.family, weight: spec.bold, text: h.news.subhead });
    if (h.news.caption.trim())
      out.push({ family: spec.family, weight: spec.regular, text: h.news.caption });
  }
  if (h.theme === 'sms' && h.chat) out.push(...chatFontNeeds(h, spec));
  return out;
}

/** 縮圖：長邊 longSide px 的畫布（清單、範例用；cache＝焦邊等圖層的快取，2026-12-07 修正輪） */
export function renderThumb(
  h: Handout,
  longSide: number,
  image: PaintEnv['image'] = null,
  bgImage: PaintEnv['bgImage'] = null,
  qrIcon: PaintEnv['qrIcon'] = null,
  cache?: PaintEnv['cache'],
): AnyCanvas {
  const scale = longSide / Math.max(h.width, h.height);
  return renderHandout(
    h,
    cache ? { scale, image, bgImage, qrIcon, cache } : { scale, image, bgImage, qrIcon },
  ).canvas;
}
