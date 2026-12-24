/**
 * 畫證件與票券（預覽與匯出同一套畫法，規格 3.1、3.3）：
 * - 證件：一面畫在成品（卡片：裁掉出血、圓角外透明）或含出血（印刷：58 × 90 mm、白底）的畫布上；
 * - 票券：票本身畫在透明的圖層上，再放到墊紙上（墊紙：四邊 46、圓角 34）；
 * - 畫的時候順便記下可以點的範圍（Region）與用到的字型。
 */

import { peekSample } from '@/core/figure/sample';
import { DEFAULT_PLACEMENT, makeCanvas } from '@/core/image';
import { qrMatrix } from '@/core/qr/encode';
import { mix, rgbOf, tint } from './colors';
import { employee, highschool, press, university } from './faces/cards1';
import { detective, member, police } from './faces/cards2';
import type { GroundHole, IdEnv, IdFaces } from './faces/common';
import { TICKET_DRAWINGS, type TicketEnv, ticketPalette } from './faces/tickets';
import {
  type Ctx,
  ctxScale,
  type DrawEnv,
  type FontUse,
  fontUses,
  type PhotoSource,
  type Region,
  rrect,
} from './kit';
import { drawStrap, ID_STRAP_U, idSlot, idStrapColor, slotPoly, strapGeometry } from './lanyard';
import {
  BLEED_U,
  CARD_RADIUS_U,
  captionOf,
  cardUnits,
  formatAmount,
  type IdExportMode,
  type IdTicketState,
  type Photo,
  receiptTotals,
  SAFE_U,
  type Side,
  UNITS_PER_MM,
} from './model';
import { type GroundPaint, paintElements, paintWatermark } from './sf/draw';
import { polyPath } from './sf/geom';
import { sfFontUses } from './sf/render';
import {
  ID_DEFAULTS,
  ID_TEMPLATES,
  type IdTemplate,
  type IdTemplateId,
  idTemplate,
  QR_KEY,
  SAMPLE_PHOTO,
  TICKET_TEMPLATES,
  type TicketTemplate,
  ticketTemplate,
} from './templates';

export type AnyCanvas = HTMLCanvasElement | OffscreenCanvas;

export const FACES: Record<IdTemplateId, IdFaces> = {
  employee,
  highschool,
  university,
  press,
  police,
  member,
  detective,
};

/** 既有證件的照片效果：網點大小 1 ＝ 0.3 設計單位（約 0.055 mm，和 SF 證件的原生像素差不多） */
export const ID_DOT_UNIT = 0.3;

/** 預覽畫布的解析度（設計單位的幾倍） */
export const PREVIEW_SCALE = 3;
/** 票券預覽的解析度 */
export const TICKET_PREVIEW_SCALE = 2;
/** 墊紙：票的四周留 46、圓角 34（票券單位） */
export const MAT_PAD = 46;
export const MAT_RADIUS = 34;

/** 重用一張畫布：大小不同時改大小；相同時清空並把狀態（變換、裁切、樣式）歸零 */
function reuseCanvas(c: AnyCanvas, width: number, height: number): AnyCanvas {
  if (c.width !== width || c.height !== height) {
    c.width = width;
    c.height = height;
    return c;
  }
  const ctx = ctx2d(c) as Ctx & { reset?: () => void };
  if (typeof ctx.reset === 'function') ctx.reset();
  else c.width = width;
  return c;
}

const ctx2d = (c: AnyCanvas): Ctx => {
  const ctx = c.getContext('2d') as Ctx | null;
  if (!ctx) throw new Error('無法建立畫布');
  return ctx;
};

/** 證件上的照片：還沒放照片、名字也還是範例時，放示範人物 */
function idPhotoSource(s: IdTicketState, bitmap: CanvasImageSource | null): PhotoSource | null {
  if (s.idPhoto || s.idValues.name !== ID_DEFAULTS.name) return photoSource(s.idPhoto, bitmap);
  const c = peekSample(SAMPLE_PHOTO);
  return c && { bitmap: c, width: c.width, height: c.height, place: DEFAULT_PLACEMENT };
}

function photoSource(
  photo: Photo | null | undefined,
  bitmap: CanvasImageSource | null,
): PhotoSource | null {
  if (!photo || !bitmap) return null;
  return { bitmap, width: photo.image.width, height: photo.image.height, place: photo.place };
}

/* ======================================================================
 * 證件
 * ==================================================================== */

/** 會員卡的自動漸層（主題色算出來的上、下兩色） */
export const autoGradient = (c: string): [string, string] => [
  tint(c, 0.55),
  mix(tint(c, 0.85), '#fff8ec', 0.5),
];

/** 欄位的名稱（任何一款證件有這個欄位就用那一款的名稱） */
function idLabel(key: string, tpl: IdTemplate): string {
  const own = tpl.fields.find((f) => f.key === key);
  if (own) return own.label;
  for (const t of ID_TEMPLATES) {
    const f = t.fields.find((x) => x.key === key);
    if (f) return f.label;
  }
  return key;
}

export function idQrContent(s: IdTicketState, tpl: IdTemplate = idTemplate(s.idTemplate)): string {
  return (
    (s.idValues[QR_KEY] ?? '').trim() || (s.idValues[tpl.codeKey] ?? '').trim() || tpl.qrFallback
  );
}

export interface FaceDrawOptions {
  preview: boolean;
  photo: CanvasImageSource | null;
  fonts?: Map<string, Set<string>>;
  /** 打了掛繩孔（證件：上緣的字避開孔，D32） */
  slot?: boolean;
  /** 讀好的圖（證件的浮水印與裝飾圖；不給時不畫圖片的浮水印與裝飾圖） */
  image?: (id: string) => CanvasImageSource | null;
}

/** 證件浮水印的單位：SF 證件的 1 原生像素＝0.3 設計單位（同照片效果的網點，ID_DOT_UNIT） */
export const ID_GROUND_UNIT = 0.3;

/** 這一面有沒有浮水印或裝飾圖（沒有時不給 ground，畫法和以前逐指令相同） */
export function idHasGround(s: IdTicketState, side: Side): boolean {
  const d = s.idDecor;
  const wm = d.watermark;
  const wmOn = wm.mode !== 'off' && !!wm.amount && (d.side === 'both' || d.side === side);
  return wmOn || d.elements[s.idTemplate][side].length > 0;
}

/** 浮水印與裝飾圖（「底」畫完之後；faces/common.ts 的 ground） */
function idGround(
  env: IdEnv,
  s: IdTicketState,
  side: Side,
  o: FaceDrawOptions,
): (hole: GroundHole | null) => void {
  const d = s.idDecor;
  const style = s.idStyles[s.idTemplate];
  const { W, H, B } = env;
  return (hole) => {
    const g: GroundPaint = {
      W,
      H,
      area: (ctx) => ctx.rect(-B, -B, W + B * 2, H + B * 2),
      hole: hole ? (ctx) => rrect(ctx, hole.x, hole.y, hole.w, hole.h, hole.r) : null,
      ink: style.dark ? '#f1f2f4' : '#17181c',
      accent: style.color,
      card: style.dark ? '#15171c' : '#ffffff',
      unit: ID_GROUND_UNIT,
      font: 'sans',
      k: ctxScale(env.ctx),
      image: o.image ?? (() => null),
    };
    if (d.side === 'both' || d.side === side) paintWatermark(env as DrawEnv, d.watermark, g);
    const list = d.elements[s.idTemplate][side];
    if (list.length) paintElements(env.ctx, list, g, d.photoOverElements);
  };
}

/** 在 ctx 目前的變換下（原點＝成品左上角、單位＝設計單位）畫一面；回傳可以點的範圍 */
export function drawIdFace(ctx: Ctx, s: IdTicketState, side: Side, o: FaceDrawOptions): Region[] {
  const tpl = idTemplate(s.idTemplate);
  const style = s.idStyles[tpl.id];
  const { w, h } = cardUnits(tpl.orientation);
  const auto = autoGradient(style.color);
  const regions: Region[] = [];
  const env: IdEnv = {
    ctx,
    preview: o.preview,
    value: (k) => s.idValues[k] ?? '',
    label: (k) => idLabel(k, tpl),
    photo: idPhotoSource(s, o.photo),
    regions,
    fonts: o.fonts,
    baseInverse: ctx.getTransform().inverse(),
    W: w,
    H: h,
    B: BLEED_U,
    S: SAFE_U,
    c: style.color,
    dk: style.dark,
    g1: style.g1 ?? auto[0],
    g2: style.g2 ?? auto[1],
    tpl,
    qrContent: idQrContent(s, tpl),
    code: s.idValues[tpl.codeKey] ?? '',
    slot: o.slot ? idSlot(tpl.orientation) : null,
    photoFx:
      s.idPhotoFx && s.idPhotoFx.fx !== 'none'
        ? {
            fx: s.idPhotoFx,
            ink: style.dark ? '#f1f2f4' : '#17181c',
            card: style.dark ? '#15171c' : '#ffffff',
            dotUnit: ID_DOT_UNIT,
          }
        : undefined,
  };
  if (idHasGround(s, side)) env.ground = idGround(env, s, side, o);
  ctx.save();
  FACES[tpl.id][side](env);
  ctx.restore();
  return regions;
}

/** 掛繩孔與掛繩（lanyard.ts）：hole＝打洞；strap＝往上延伸畫出掛繩（只在「卡片」） */
export interface FaceLanyard {
  hole: boolean;
  strap: boolean;
}

/** 往上延伸的掛繩幾 px（沒有時 0；印刷用不畫掛繩） */
export const idStrapExtent = (
  scale: number,
  mode: IdExportMode,
  lanyard: FaceLanyard | undefined,
): number => (lanyard?.strap && mode === 'card' ? Math.round(ID_STRAP_U * scale) : 0);

/**
 * 一面的畫布：
 * - 'card'：成品大小、圓角外透明；
 * - 'print'：含出血、白底（印刷廠裁切用）。
 * scale＝每個設計單位幾個像素（匯出 600 dpi ≈ 4.295、預覽 3）。
 * lanyard：掛繩孔（卡片是透明的洞、印刷是白的）、掛繩（卡片往上延伸 20 mm）；不給＝以前的畫法。
 */
export function renderIdFace(
  s: IdTicketState,
  side: Side,
  scale: number,
  mode: IdExportMode,
  o: FaceDrawOptions,
  size?: { width: number; height: number },
  into?: AnyCanvas,
  lanyard?: FaceLanyard,
): { canvas: AnyCanvas; regions: Region[] } {
  const tpl = idTemplate(s.idTemplate);
  const { w, h } = cardUnits(tpl.orientation);
  const bleed = mode === 'print' ? BLEED_U : 0;
  const width = size?.width ?? Math.round((w + bleed * 2) * scale);
  const faceH = size?.height ?? Math.round((h + bleed * 2) * scale);
  const top = idStrapExtent(scale, mode, lanyard);
  const height = faceH + top;
  const canvas = into ? reuseCanvas(into, width, height) : makeCanvas(width, height);
  const ctx = ctx2d(canvas);
  if (!lanyard?.hole && !top) {
    const regions = paintIdFace(ctx, s, side, scale, mode, o, { width, height });
    return { canvas, regions };
  }
  ctx.save();
  ctx.translate(0, top);
  const regions = paintIdFace(
    ctx,
    s,
    side,
    scale,
    mode,
    { ...o, slot: !!lanyard?.hole },
    {
      width,
      height: faceH,
    },
  );
  ctx.restore();
  const slot = idSlot(tpl.orientation);
  ctx.save();
  ctx.translate(0, top);
  ctx.scale(scale, scale);
  ctx.translate(bleed, bleed);
  if (lanyard?.hole) {
    polyPath(ctx, slotPoly(slot));
    if (mode === 'card') ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
  }
  if (top)
    drawStrap(ctx, strapGeometry(slot, 0, -ID_STRAP_U), idStrapColor(s.idStyles[tpl.id].color));
  ctx.restore();
  return { canvas, regions };
}

/**
 * 測試與對等驗證用：這一面在掛繩孔的範圍裡、和那裡最多的顏色差很多（RGB 差的總和 > 90）的像素比例（%）。
 * 照「打了孔」（slot）或沒打孔的版面畫、但不打穿，看孔的位置有沒有字或圖（3 倍、沒有照片）。
 */
export function slotInk(s: IdTicketState, side: Side, slot: boolean): number {
  const tpl = idTemplate(s.idTemplate);
  const { w, h } = cardUnits(tpl.orientation);
  const k = 3;
  const size = { width: Math.round(w * k), height: Math.round(h * k) };
  const ctx = ctx2d(makeCanvas(size.width, size.height));
  paintIdFace(ctx, s, side, k, 'card', { preview: false, photo: null, slot }, size);
  const r = idSlot(tpl.orientation);
  const d = ctx.getImageData(
    Math.round(r.x * k),
    Math.round(r.y * k),
    Math.round(r.w * k),
    Math.round(r.h * k),
  ).data;
  const count = new Map<number, number>();
  for (let p = 0; p < d.length; p += 4) {
    const key = ((d[p] >> 3) << 10) | ((d[p + 1] >> 3) << 5) | (d[p + 2] >> 3);
    count.set(key, (count.get(key) ?? 0) + 1);
  }
  const top = [...count].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 0;
  const tc = [((top >> 10) & 31) * 8 + 4, ((top >> 5) & 31) * 8 + 4, (top & 31) * 8 + 4];
  let far = 0;
  for (let p = 0; p < d.length; p += 4)
    if (Math.abs(d[p] - tc[0]) + Math.abs(d[p + 1] - tc[1]) + Math.abs(d[p + 2] - tc[2]) > 90)
      far++;
  return (far / (d.length / 4)) * 100;
}

/**
 * 預覽用的掛繩圖層（卡片翻面時不動）：寬＝卡片、高＝掛繩＋到孔的下緣；原點在畫布的左上角。
 */
export function renderIdStrap(s: IdTicketState, scale: number, into?: AnyCanvas): AnyCanvas {
  const tpl = idTemplate(s.idTemplate);
  const { w } = cardUnits(tpl.orientation);
  const slot = idSlot(tpl.orientation);
  const hu = ID_STRAP_U + slot.y + slot.h;
  const width = Math.round(w * scale);
  const height = Math.round(hu * scale);
  const canvas = into ? reuseCanvas(into, width, height) : makeCanvas(width, height);
  const ctx = ctx2d(canvas);
  ctx.save();
  ctx.scale(scale, scale);
  ctx.translate(0, ID_STRAP_U);
  drawStrap(ctx, strapGeometry(slot, 0, -ID_STRAP_U), idStrapColor(s.idStyles[tpl.id].color));
  ctx.restore();
  return canvas;
}

/** renderIdFace 的畫法：畫在已經準備好大小的畫布上（測試用記錄指令的 context 比對） */
export function paintIdFace(
  ctx: Ctx,
  s: IdTicketState,
  side: Side,
  scale: number,
  mode: IdExportMode,
  o: FaceDrawOptions,
  size: { width: number; height: number },
): Region[] {
  const tpl = idTemplate(s.idTemplate);
  const { w, h } = cardUnits(tpl.orientation);
  const bleed = mode === 'print' ? BLEED_U : 0;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  if (mode === 'print') {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, size.width, size.height);
  }
  ctx.scale(scale, scale);
  ctx.translate(bleed, bleed);
  if (mode === 'card') {
    ctx.beginPath();
    rrect(ctx, 0, 0, w, h, CARD_RADIUS_U);
    ctx.clip();
  }
  return drawIdFace(ctx, s, side, o);
}

/** 畫一次（不顯示）收集用到的字型與字：預覽與匯出前先載好 */
export function idFontUses(s: IdTicketState): FontUse[] {
  const fonts = new Map<string, Set<string>>();
  const c = makeCanvas(1, 1);
  const ctx = ctx2d(c);
  for (const side of ['front', 'back'] as const) {
    ctx.save();
    drawIdFace(ctx, s, side, { preview: true, photo: null, fonts });
    ctx.restore();
  }
  return fontUses(fonts);
}

/* ======================================================================
 * 票券
 * ==================================================================== */

export function ticketSize(
  s: IdTicketState,
  tpl: TicketTemplate = ticketTemplate(s.ticketTemplate),
) {
  const d = TICKET_DRAWINGS[tpl.id];
  return {
    width: d.width,
    height: d.height({ items: s.receiptItems.length, receiptPhoto: s.receiptPhoto }),
  };
}

/** 含墊紙（或不含）的大小 */
export function ticketStageSize(s: IdTicketState, mat: boolean) {
  const t = ticketSize(s);
  const pad = mat ? MAT_PAD * 2 : 0;
  return { width: t.width + pad, height: t.height + pad };
}

export function ticketQrContent(s: IdTicketState, tpl: TicketTemplate): string {
  const v = s.ticketValues[tpl.id] ?? {};
  return (v[QR_KEY] ?? '').trim() || (v[tpl.codeKey] ?? '').trim() || 'TICKET';
}

/** 證件印出來 QR code 每格至少幾 mm（再小手機多半掃不到） */
export const QR_MIN_MODULE_MM = 0.3;
/** 票券 1 倍時 QR code 每格至少幾 px */
export const QR_MIN_MODULE_PX = 2;

export interface QrDensity {
  /** 一邊幾格 */
  modules: number;
  /** 每格多大：證件是印出來的 mm，票券是 1 倍時的 px */
  module: number;
  unit: 'mm' | 'px';
  /** 太密（可能掃不到） */
  dense: boolean;
}

/** 目前這一款的 QR code 有多密；沒有 QR code 的範本 null */
export function qrDensity(s: IdTicketState): QrDensity | null {
  /* SF 證件的 QR code 照原作畫在條碼的位置（大小跟著範本與裝飾開關），不另外提醒 */
  if (s.kind === 'sf') return null;
  const id = s.kind === 'id';
  const tpl = id ? idTemplate(s.idTemplate) : ticketTemplate(s.ticketTemplate);
  if (!tpl.qr) return null;
  const content = id
    ? idQrContent(s, tpl as IdTemplate)
    : ticketQrContent(s, tpl as TicketTemplate);
  const m = qrMatrix(content);
  if (!m) return null;
  const inner = (tpl.qr.size - tpl.qr.pad * 2) / m.size;
  const module = id ? inner / UNITS_PER_MM : inner;
  return {
    modules: m.size,
    module,
    unit: id ? 'mm' : 'px',
    dense: module < (id ? QR_MIN_MODULE_MM : QR_MIN_MODULE_PX),
  };
}

/** 在 ctx 目前的變換下（原點＝票的左上角、單位＝票券單位）畫票；回傳可以點的範圍 */
export function drawTicket(ctx: Ctx, s: IdTicketState, o: FaceDrawOptions): Region[] {
  const tpl = ticketTemplate(s.ticketTemplate);
  const values = s.ticketValues[tpl.id] ?? {};
  const regions: Region[] = [];
  const env: TicketEnv = {
    ctx,
    preview: o.preview,
    value: (k) => values[k] ?? '',
    label: (k) => tpl.fields.find((f) => f.key === k)?.label ?? k,
    photo: tpl.photo ? photoSource(s.ticketPhotos[tpl.id], o.photo) : null,
    regions,
    fonts: o.fonts,
    baseInverse: ctx.getTransform().inverse(),
    tpl,
    p: ticketPalette(s.theme.c1, s.theme.c2),
    caption: (k) => captionOf(s, tpl, k),
    code: values[tpl.codeKey] ?? '',
    qrContent: ticketQrContent(s, tpl),
    items: s.receiptItems,
    totals: receiptTotals(s.receiptItems, values.rc_discount ?? ''),
    receiptPhoto: s.receiptPhoto,
    fmt: formatAmount,
  };
  ctx.save();
  TICKET_DRAWINGS[tpl.id].draw(env);
  ctx.restore();
  return regions;
}

/** 票本身（四周透明）的畫布 */
export function renderTicketLayer(
  s: IdTicketState,
  scale: number,
  o: FaceDrawOptions,
  into?: AnyCanvas,
): { canvas: AnyCanvas; regions: Region[] } {
  const { width, height } = ticketSize(s);
  const cw = Math.round(width * scale);
  const ch = Math.round(height * scale);
  const canvas = into ? reuseCanvas(into, cw, ch) : makeCanvas(cw, ch);
  const ctx = ctx2d(canvas);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.scale(scale, scale);
  const regions = drawTicket(ctx, s, o);
  return { canvas, regions };
}

/** 墊紙的顏色 */
export const matColor = (s: IdTicketState): string => ticketPalette(s.theme.c1, s.theme.c2).mat;

/** 票放到墊紙上（mat＝false 時只有票、四周透明） */
export function composeTicket(
  s: IdTicketState,
  layer: AnyCanvas,
  scale: number,
  mat: boolean,
  into?: AnyCanvas,
): AnyCanvas {
  if (!mat && !into) return layer;
  const pad = mat ? Math.round(MAT_PAD * scale) : 0;
  const ow = layer.width + pad * 2;
  const oh = layer.height + pad * 2;
  const out = into ? reuseCanvas(into, ow, oh) : makeCanvas(ow, oh);
  const ctx = ctx2d(out);
  if (!mat) {
    ctx.drawImage(layer, 0, 0);
    return out;
  }
  ctx.beginPath();
  rrect(ctx, 0, 0, out.width, out.height, MAT_RADIUS * scale);
  ctx.fillStyle = matColor(s);
  ctx.fill();
  ctx.drawImage(layer, pad, pad);
  return out;
}

export function ticketFontUses(s: IdTicketState): FontUse[] {
  const fonts = new Map<string, Set<string>>();
  const ctx = ctx2d(makeCanvas(1, 1));
  drawTicket(ctx, s, { preview: true, photo: null, fonts });
  return fontUses(fonts);
}

/** 範本縮圖用到的字型（每一款證件的正面、每一款票券） */
export function thumbFontUses(s: IdTicketState, kind: IdTicketState['kind']): FontUse[] {
  const fonts = new Map<string, Set<string>>();
  const ctx = ctx2d(makeCanvas(1, 1));
  if (kind === 'id')
    for (const t of ID_TEMPLATES)
      drawIdFace(ctx, { ...s, idTemplate: t.id }, 'front', { preview: false, photo: null, fonts });
  else
    for (const t of TICKET_TEMPLATES)
      drawTicket(ctx, { ...s, ticketTemplate: t.id }, { preview: false, photo: null, fonts });
  return fontUses(fonts);
}

/** 目前類別用到的字型 */
export const fontUsesOf = (s: IdTicketState): FontUse[] =>
  s.kind === 'id' ? idFontUses(s) : s.kind === 'sf' ? sfFontUses(s.sf) : ticketFontUses(s);

/* ======================================================================
 * GIF：票微微浮起、一道光掃過（規格 3.5）
 * ==================================================================== */

export const GIF_FRAMES = 48;
export const GIF_DELAY_MS = 70;

/** 第 i 格的狀態：上下位移（像素，往上為負）、陰影、光的位置（0～1，null＝沒有光） */
export function gifFrameState(i: number, scale: number) {
  const t = i / GIF_FRAMES;
  const wave = Math.sin(t * Math.PI * 2);
  const lift = Math.max(3, Math.round(4 * scale));
  const sweep = t / 0.5;
  return {
    dy: -Math.round(wave * lift),
    shadowAlpha: 0.2 - wave * 0.03,
    shadowBlur: Math.round((30 + wave * 6) * scale),
    shadowY: Math.round((16 + wave * 4) * scale),
    /* 前半段光從左上掃到右下（平滑的 S 形） */
    shine: sweep <= 1 ? sweep * sweep * (3 - 2 * sweep) : null,
  };
}

/** GIF 長邊的選項（px） */
export const GIF_LONG_OPTIONS = [1400, 1000, 700] as const;

export interface GifLayout {
  /** 票的倍率 */
  scale: number;
  /** 票的圖層（倍率後四捨五入） */
  layer: { width: number; height: number };
  /** 墊紙的白邊（四周各 round(46 × 倍率)） */
  pad: number;
  /** 整張 GIF */
  width: number;
  height: number;
}

/**
 * GIF 的大小：倍率＝min(2, 長邊 ÷ 含墊紙的長邊)；票與白邊各自四捨五入後長邊超過時，
 * 倍率每次減 0.5 ÷ 票的長邊（約半個 px）直到不超過（長邊一律 ≤ 選的長邊）。
 */
export function gifLayout(s: IdTicketState, long: number): GifLayout {
  const t = ticketSize(s);
  const tLong = Math.max(t.width, t.height);
  const at = (scale: number): GifLayout => {
    const layer = { width: Math.round(t.width * scale), height: Math.round(t.height * scale) };
    const pad = Math.round(MAT_PAD * scale);
    return { scale, layer, pad, width: layer.width + pad * 2, height: layer.height + pad * 2 };
  };
  let L = at(Math.min(2, long / (tLong + MAT_PAD * 2)));
  for (let i = 0; i < 16 && Math.max(L.width, L.height) > long; i++) L = at(L.scale - 0.5 / tLong);
  return L;
}

/** GIF 裡的大片單色（墊紙、票面的紙色、線、字、淡色底）：一定放進調色盤、不抖色 */
export function gifSolidColors(s: IdTicketState): [number, number, number][] {
  const p = ticketPalette(s.theme.c1, s.theme.c2);
  const out: [number, number, number][] = [];
  for (const c of [p.mat, p.paper, p.line, p.ink, p.soft1, p.soft2]) {
    const [r, g, b] = rgbOf(c);
    if (!out.some((o) => o[0] === r && o[1] === g && o[2] === b)) out.push([r, g, b]);
  }
  return out;
}

/**
 * 畫 GIF 的一格到 out（out 的大小＝含墊紙的大小 × 倍率）：墊紙底（方角）→ 陰影 → 票（浮起、有光的那幾格加上光）。
 */
export function drawGifFrame(
  out: Ctx,
  width: number,
  height: number,
  s: IdTicketState,
  layer: AnyCanvas,
  shine: AnyCanvas,
  scale: number,
  i: number,
): void {
  const st = gifFrameState(i, scale);
  const sctx = ctx2d(shine);
  sctx.globalCompositeOperation = 'source-over';
  sctx.clearRect(0, 0, shine.width, shine.height);
  sctx.drawImage(layer, 0, 0);
  if (st.shine !== null) {
    const tw = shine.width;
    const th = shine.height;
    const L = tw + th;
    const c = -0.25 * L + st.shine * 1.5 * L;
    const band = 0.09 * L;
    const g = sctx.createLinearGradient(c - band, (c - band) * 0.35, c + band, (c + band) * 0.35);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.5, 'rgba(255,255,255,0.42)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    sctx.globalCompositeOperation = 'source-atop';
    sctx.fillStyle = g;
    sctx.fillRect(0, 0, tw, th);
    sctx.globalCompositeOperation = 'source-over';
  }
  out.save();
  out.fillStyle = matColor(s);
  out.fillRect(0, 0, width, height);
  out.shadowColor = `rgba(60,40,30,${st.shadowAlpha.toFixed(3)})`;
  out.shadowBlur = st.shadowBlur;
  out.shadowOffsetY = st.shadowY;
  const pad = Math.round(MAT_PAD * scale);
  out.drawImage(shine, pad, pad + st.dy);
  out.restore();
}
