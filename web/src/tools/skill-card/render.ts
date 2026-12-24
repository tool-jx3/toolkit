/**
 * 畫卡片（預覽與匯出同一套畫法；規格 3.2～3.4）。
 *
 * 版面（數值是 1 倍時的 px）：
 * - 橫式：高度固定（700～3000），左邊是立繪（寬＝高 × 0.6，往右淡出），右邊是名字、技能欄、數值列；
 *   技能由上往下排成一欄一欄（每欄 480 寬、間隔 24），放不下就往右開新的一欄，卡片的寬度跟著長。
 * - 直式：寬度固定（900～3200），上面是立繪的橫幅（寬 × 5/12，往下淡出），名字疊在橫幅下緣，
 *   接著數值列（放不下時換行）與技能（欄數依寬度，每一格放進目前最短的那一欄）。
 * - 奧義卡另外有「消耗」欄（技能的右邊）與 7 個屬性的倍率（最下面）。
 *
 * 所有圖片從 env.image 取（素材包、上傳的圖）；沒有時畫本站自己的圖形。
 */
import { faceFont } from '@/core/fonts/faces';
import { DEFAULT_PLACEMENT, drawPlaced } from '@/core/image';
import {
  type DescStyle,
  descUnits,
  type InlineIcon,
  type LaidLine,
  layoutUnits,
  type MeasureFn,
} from './layout';
import { type MarkContext, markKey, type PackStatus } from './markup';
import {
  ATTACK_TYPES,
  ATTR_IDS,
  type AttackType,
  type AttrId,
  type Attribute,
  attrOf,
  type Card,
  COINS_DRAWN,
  GRADE_CARD_COLORS,
  type Grade,
  type GuardKind,
  type IconRef,
  type Keyword,
  type PackSin,
  ratioText,
  resistGrade,
  type Skill,
  signed,
  usesAttackType,
} from './model';
import { PACK_KEYS, type PackManifest, packFind } from './pack';
import { CARD_SHAPES, drawShape, type ShapeDef, shapeDef } from './shapes';
import { S } from './strings';

export type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
export type Img = ImageBitmap | HTMLCanvasElement | OffscreenCanvas | HTMLImageElement;

export interface RenderEnv {
  attrs: readonly Attribute[];
  keywords: readonly Keyword[];
  /** 用素材包時的對照表（不用時 null） */
  pack: PackManifest | null;
  packStatus: ReadonlyMap<string, PackStatus>;
  /** 取解碼好的圖（還沒讀好或沒有時 null） */
  image: (ref: IconRef) => Img | null;
  /** 立繪（資產庫的 id） */
  portrait: (id: string) => Img | null;
  /** 字型（family） */
  font: string;
}

/* ---------- 尺寸 ---------- */

export const PAD = 36;
/** 立繪框的比例（寬／高）：橫式＝高 × 0.6 的直條、直式＝寬 × 5/12 的橫幅 */
export const PORTRAIT_ASPECT = { horizontal: 0.6, vertical: 12 / 5 } as const;
export const COL_W = 480;
export const GAP = 24;
const LABEL_H = 22;
const EMBLEM = 116;
const LEFT_W = 132;
const DESC_SIZE = 17;
const DESC_LINE = Math.round(DESC_SIZE * 1.5);
const ICON_INLINE = 20;
const COST_W = 96;
const RESIST_CELL = 112;

const BG = '#131015';
const INK = '#f3ece0';
const MUTED = '#a99f92';
const KEYWORD_DEFAULT = '#e0d6c2';
const PACK_STATUS_COLOR = '#c9a56a';
const GRADE_COLORS: Record<Grade, string> = {
  1: '#9aa5ad',
  2: '#6fbf6a',
  3: '#e2bf3c',
  4: '#e5833b',
  5: '#d8453a',
  0: '#8f86a8',
};
const GRADE_TEXT: Record<Grade, string> = { 1: 'I', 2: 'II', 3: 'III', 4: 'IV', 5: 'V', 0: '?' };

/* ---------- 字 ---------- */

const widthCache = new Map<string, number>();
export function clearWidths(): void {
  widthCache.clear();
}

function fontStr(env: RenderEnv, px: number, bold = false): string {
  return faceFont(
    `${bold ? 700 : 400} ${px}px "${env.font}", "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif`,
  );
}

function measurer(ctx: Ctx, env: RenderEnv, px: number): MeasureFn {
  return (text, bold) => {
    const f = fontStr(env, px, bold);
    const k = `${f}|${text}`;
    let w = widthCache.get(k);
    if (w === undefined) {
      ctx.font = f;
      w = ctx.measureText(text).width;
      widthCache.set(k, w);
    }
    return w;
  };
}

const textW = (ctx: Ctx, env: RenderEnv, text: string, px: number, bold = false) =>
  measurer(ctx, env, px)(text, bold);

function fillText(
  ctx: Ctx,
  env: RenderEnv,
  text: string,
  x: number,
  y: number,
  px: number,
  color: string,
  {
    bold = false,
    align = 'left' as CanvasTextAlign,
    maxWidth,
  }: { bold?: boolean; align?: CanvasTextAlign; maxWidth?: number } = {},
): void {
  ctx.font = fontStr(env, px, bold);
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  if (maxWidth !== undefined) ctx.fillText(text, x, y, maxWidth);
  else ctx.fillText(text, x, y);
}

/** 文字放不下時截短加「…」 */
function ellipsize(
  ctx: Ctx,
  env: RenderEnv,
  text: string,
  px: number,
  max: number,
  bold = false,
): string {
  const m = measurer(ctx, env, px);
  if (m(text, bold) <= max) return text;
  const chars = [...text];
  while (chars.length && m(`${chars.join('')}…`, bold) > max) chars.pop();
  return `${chars.join('')}…`;
}

/* ---------- 顏色 ---------- */

function rgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  return [0, 2, 4].map((i) => Number.parseInt(h.slice(i, i + 2), 16) || 0) as [
    number,
    number,
    number,
  ];
}
const luminance = (hex: string) => {
  const [r, g, b] = rgb(hex).map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
/** 底色上的字色 */
export const inkOn = (hex: string) => (luminance(hex) > 0.36 ? '#1b1510' : '#fff8ee');
export function shade(hex: string, k: number): string {
  const c = rgb(hex).map((v) => Math.round(k >= 0 ? v + (255 - v) * k : v * (1 + k)));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}
const alpha = (hex: string, a: number) => {
  const [r, g, b] = rgb(hex);
  return `rgba(${r},${g},${b},${a})`;
};

/* ---------- 圖 ---------- */

function packRef(env: RenderEnv, keys: readonly string[]): IconRef | null {
  const k = packFind(env.pack, keys);
  return k ? `pack:${k}` : null;
}

function packImage(env: RenderEnv, keys: readonly string[]): Img | null {
  const r = packRef(env, keys);
  return r ? env.image(r) : null;
}

function drawImageIn(
  ctx: Ctx,
  img: Img,
  x: number,
  y: number,
  w: number,
  h: number,
  fit: 'contain' | 'cover' = 'contain',
) {
  const iw = img.width;
  const ih = img.height;
  if (!iw || !ih) return;
  const s = fit === 'contain' ? Math.min(w / iw, h / ih) : Math.max(w / iw, h / ih);
  const dw = iw * s;
  const dh = ih * s;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
}

/** IconRef（shape: 或圖片）畫在方框裡；什麼都沒有時回傳 false */
function drawRef(
  ctx: Ctx,
  env: RenderEnv,
  ref: IconRef,
  x: number,
  y: number,
  size: number,
  color: string,
): boolean {
  if (!ref) return false;
  if (ref.startsWith('shape:')) {
    const def = shapeDef(ref.slice(6));
    if (!def) return false;
    drawShape(ctx, def, x, y, size, color);
    return true;
  }
  const img = env.image(ref);
  if (!img) return false;
  drawImageIn(ctx, img, x, y, size, size);
  return true;
}

function attrPackSin(env: RenderEnv, attr: AttrId): PackSin | 'none' | null {
  const a = attrOf(env.attrs, attr);
  if (a.pack === 'none') return 'none';
  return a.pack || null;
}

/** 屬性的圖示（素材包的圖，或本站畫的圓形＋屬性名的第一個字） */
function drawAttrIcon(ctx: Ctx, env: RenderEnv, attr: AttrId, x: number, y: number, size: number) {
  const sin = attrPackSin(env, attr);
  if (sin && sin !== 'none') {
    const img = packImage(env, PACK_KEYS.attr(sin));
    if (img) {
      drawImageIn(ctx, img, x, y, size, size);
      return;
    }
  }
  const a = attrOf(env.attrs, attr);
  const r = size / 2;
  const cx = x + r;
  const cy = y + r;
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const ang = (Math.PI / 3) * i - Math.PI / 2;
    const px = cx + Math.cos(ang) * r * 0.98;
    const py = cy + Math.sin(ang) * r * 0.98;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  const g = ctx.createLinearGradient(x, y, x, y + size);
  g.addColorStop(0, shade(a.color, 0.25));
  g.addColorStop(1, shade(a.color, -0.25));
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = Math.max(1, size * 0.06);
  ctx.strokeStyle = shade(a.color, -0.55);
  ctx.stroke();
  ctx.restore();
  const ch = [...(a.name || '・')][0];
  fillText(ctx, env, ch, cx, cy + size * 0.02, Math.round(size * 0.52), '#fffaf0', {
    bold: true,
    align: 'center',
  });
}

function cardShape(name: keyof typeof CARD_SHAPES): ShapeDef {
  return CARD_SHAPES[name];
}

const ATTACK_SHAPE: Record<AttackType, keyof typeof CARD_SHAPES> = {
  slash: 'slash',
  pierce: 'pierce',
  blunt: 'blunt',
};
const DEFENSE_SHAPE: Record<GuardKind, keyof typeof CARD_SHAPES> = {
  guard: 'guard',
  evade: 'evade',
  counter: 'counter',
  'clash-counter': 'clashCounter',
  'clash-guard': 'clashGuard',
};

function drawAttackIcon(
  ctx: Ctx,
  env: RenderEnv,
  t: AttackType,
  x: number,
  y: number,
  size: number,
  color = INK,
) {
  const img = packImage(env, PACK_KEYS.attack(t));
  if (img) drawImageIn(ctx, img, x, y, size, size);
  else drawShape(ctx, cardShape(ATTACK_SHAPE[t]), x, y, size, color);
}

function drawDefenseIcon(
  ctx: Ctx,
  env: RenderEnv,
  t: GuardKind,
  x: number,
  y: number,
  size: number,
  color = INK,
) {
  const img = packImage(env, PACK_KEYS.defense(t));
  if (img) drawImageIn(ctx, img, x, y, size, size);
  else drawShape(ctx, cardShape(DEFENSE_SHAPE[t]), x, y, size, color);
}

function drawStatIcon(
  ctx: Ctx,
  env: RenderEnv,
  kind: 'speed' | 'hp' | 'defenseLevel' | 'attackSkillLevel' | 'defenseSkillLevel' | 'mind',
  x: number,
  y: number,
  size: number,
  color: string,
) {
  const keys = PACK_KEYS[kind]();
  const img = packImage(env, keys);
  if (img) {
    drawImageIn(ctx, img, x, y, size, size);
    return;
  }
  const shape: Record<typeof kind, keyof typeof CARD_SHAPES> = {
    speed: 'speed',
    hp: 'hp',
    defenseLevel: 'defenseLevel',
    attackSkillLevel: 'attackLevel',
    defenseSkillLevel: 'defenseSkillLevel',
    mind: 'mind',
  };
  drawShape(ctx, cardShape(shape[kind]), x, y, size, color);
}

/** 硬幣（素材包的 Coin，或本站畫的金色硬幣） */
function drawCoin(ctx: Ctx, env: RenderEnv, x: number, y: number, size: number, n?: number) {
  const img = n ? packImage(env, PACK_KEYS.coinMark(n)) : packImage(env, PACK_KEYS.coin());
  if (img) {
    drawImageIn(ctx, img, x, y, size, size);
    return;
  }
  const r = size / 2;
  const cx = x + r;
  const cy = y + r;
  ctx.save();
  const g = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.35, r * 0.1, cx, cy, r);
  g.addColorStop(0, '#fff3c2');
  g.addColorStop(0.55, '#e6b94a');
  g.addColorStop(1, '#a8761c');
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.96, 0, Math.PI * 2);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = Math.max(1, size * 0.08);
  ctx.strokeStyle = '#6b4a12';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.62, 0, Math.PI * 2);
  ctx.lineWidth = Math.max(0.8, size * 0.05);
  ctx.strokeStyle = 'rgba(107,74,18,0.6)';
  ctx.stroke();
  ctx.restore();
  if (n)
    fillText(ctx, env, String(n), cx, cy + size * 0.03, Math.round(size * 0.62), '#3b2706', {
      bold: true,
      align: 'center',
    });
}

/** 斜邊的橫幅（名字、稱號、技能名） */
function banner(
  ctx: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string | CanvasGradient,
  skew = h * 0.28,
) {
  ctx.beginPath();
  ctx.moveTo(x + skew, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w - skew, y + h);
  ctx.lineTo(x, y + h);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function roundRect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/* ---------- 說明文字 ---------- */

function descStyle(): DescStyle {
  return {
    color: null,
    iconWidth: ICON_INLINE + 3,
    keywordColor: KEYWORD_DEFAULT,
    packColor: PACK_STATUS_COLOR,
  };
}

function markCtx(env: RenderEnv): MarkContext {
  return { keywords: env.keywords, packStatus: env.packStatus };
}

/** 關鍵字的圖示：自己設的優先，沒有時用素材包裡同名的狀態效果 */
function keywordIconRef(env: RenderEnv, kw: { icon: IconRef; name: string }): IconRef | null {
  if (kw.icon) return kw.icon.startsWith('pack:') && !env.pack ? null : kw.icon;
  if (!env.pack) return null;
  const st = env.packStatus.get(markKey(kw.name));
  return st ? `pack:${st.key}` : null;
}

function layoutDesc(ctx: Ctx, env: RenderEnv, desc: string, width: number): LaidLine[] {
  if (!desc.trim()) return [];
  const m = measurer(ctx, env, DESC_SIZE);
  const units = descUnits(
    desc,
    markCtx(env),
    descStyle(),
    m,
    (key) => (env.pack ? `pack:${key}` : null),
    (kw) => keywordIconRef(env, kw),
  );
  return layoutUnits(units, width, m);
}

function drawInlineIcon(ctx: Ctx, env: RenderEnv, icon: InlineIcon, x: number, cy: number) {
  const y = cy - ICON_INLINE / 2;
  if (icon.kind === 'coin') {
    drawCoin(ctx, env, x, y, ICON_INLINE, icon.n);
    return;
  }
  drawRef(ctx, env, icon.ref, x, y, ICON_INLINE, icon.color);
}

function drawDesc(
  ctx: Ctx,
  env: RenderEnv,
  lines: readonly LaidLine[],
  x: number,
  y: number,
  color = INK,
) {
  lines.forEach((line, i) => {
    const cy = y + i * DESC_LINE + DESC_LINE / 2;
    for (const p of line.units) {
      const u = p.unit;
      if (u.t === 'icon') {
        drawInlineIcon(ctx, env, u.icon, x + p.x, cy);
        continue;
      }
      if (u.space) continue;
      const c = u.color ?? color;
      fillText(ctx, env, u.text, x + p.x, cy + 1, DESC_SIZE, c, { bold: u.bold });
      if (u.underline) {
        ctx.fillStyle = c;
        ctx.fillRect(x + p.x, cy + DESC_SIZE * 0.62, u.w, 1.2);
      }
    }
  });
}

/* ---------- 技能格 ---------- */

export interface Block {
  skill: Skill;
  x: number;
  y: number;
  w: number;
  h: number;
}

interface Measured {
  h: number;
  lines: LaidLine[];
}

const ACTIVE_LEFT_H = EMBLEM + 8 + 40 + 4 + 22;

function measureBlock(ctx: Ctx, env: RenderEnv, s: Skill, w: number): Measured {
  switch (s.kind) {
    case 'attack':
    case 'defense': {
      const lines = layoutDesc(ctx, env, s.desc, w - LEFT_W);
      const right = 30 + 4 + 38 + 6 + 24 + (lines.length ? 6 + lines.length * DESC_LINE : 0);
      return { h: LABEL_H + Math.max(ACTIVE_LEFT_H, right) + 10, lines };
    }
    case 'passive': {
      const lines = layoutDesc(ctx, env, s.desc, w - 24);
      const reqRows = s.reqs.filter((r) => r.counts.some((c) => c > 0)).length;
      const head = Math.max(36, reqRows * 26);
      return { h: LABEL_H + head + (lines.length ? 10 + lines.length * DESC_LINE : 0) + 12, lines };
    }
    case 'keyword': {
      const kw = env.keywords.find((k) => k.id === s.keywordId);
      const lines = layoutDesc(ctx, env, kw?.desc ?? '', w - 32);
      return { h: 14 + 34 + (lines.length ? 8 + lines.length * DESC_LINE : 0) + 14, lines };
    }
    default: {
      const lines = layoutDesc(ctx, env, s.desc, w - 24);
      return { h: LABEL_H + 36 + (lines.length ? 10 + lines.length * DESC_LINE : 0) + 12, lines };
    }
  }
}

function drawLabel(ctx: Ctx, env: RenderEnv, text: string, x: number, y: number, w: number) {
  if (!text) return;
  fillText(ctx, env, ellipsize(ctx, env, text, 14, w, true), x, y + LABEL_H / 2, 14, MUTED, {
    bold: true,
  });
}

function panel(ctx: Ctx, b: { x: number; y: number; w: number; h: number }, accent: string) {
  ctx.save();
  roundRect(ctx, b.x, b.y, b.w, b.h, 8);
  ctx.fillStyle = 'rgba(255,255,255,0.035)';
  ctx.fill();
  ctx.fillStyle = accent;
  ctx.fillRect(b.x, b.y + 8, 3, b.h - 16);
  ctx.restore();
}

/** 技能名的橫幅（屬性色＋斜紋） */
function nameBanner(
  ctx: Ctx,
  env: RenderEnv,
  text: string,
  x: number,
  y: number,
  w: number,
  color: string,
) {
  const h = 36;
  const g = ctx.createLinearGradient(x, y, x + w, y);
  g.addColorStop(0, shade(color, -0.1));
  g.addColorStop(0.75, color);
  g.addColorStop(1, alpha(color, 0));
  banner(ctx, x, y, w, h, g, 10);
  ctx.save();
  ctx.globalAlpha = 0.35;
  for (let i = 0; i < 3; i++) banner(ctx, x + w * 0.78 + i * 14, y, 8, h, shade(color, 0.2), 8);
  ctx.restore();
  const t = ellipsize(ctx, env, text || ' ', 22, w - 40, true);
  fillText(ctx, env, t, x + 16, y + h / 2 + 1, 22, inkOn(color), { bold: true });
}

/** 技能的圖示區：圓形的圖＋框（素材包的技能框或本站畫的框） */
function drawEmblem(ctx: Ctx, env: RenderEnv, s: Skill, x: number, y: number) {
  const size = EMBLEM;
  const cx = x + size / 2;
  const cy = y + size / 2;
  const r = size * 0.35;
  const a = attrOf(env.attrs, s.attr);
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  const g = ctx.createRadialGradient(cx, cy - r * 0.4, r * 0.1, cx, cy, r);
  g.addColorStop(0, shade(a.color, 0.2));
  g.addColorStop(1, shade(a.color, -0.45));
  ctx.fillStyle = g;
  ctx.fill();
  ctx.clip();
  const img = s.image ? env.image(s.image) : null;
  if (img) drawImageIn(ctx, img, cx - r, cy - r, r * 2, r * 2, 'cover');
  else if (s.image.startsWith('shape:'))
    drawRef(ctx, env, s.image, cx - r * 0.7, cy - r * 0.7, r * 1.4, '#fffaf0');
  else if (s.kind === 'defense' && s.defenseIcon)
    drawDefenseIcon(
      ctx,
      env,
      s.defense,
      cx - r * 0.75,
      cy - r * 0.75,
      r * 1.5,
      'rgba(255,250,240,0.9)',
    );
  else if (s.attr !== 'none') {
    ctx.globalAlpha = 0.45;
    drawAttrIcon(ctx, env, s.attr, cx - r * 0.7, cy - r * 0.7, r * 1.4);
  }
  ctx.restore();
  if (s.kind === 'defense' && s.defenseIcon && img)
    drawDefenseIcon(ctx, env, s.defense, x + size - 40, y + size - 40, 34);

  const sin = attrPackSin(env, s.attr);
  const frame = sin ? packImage(env, PACK_KEYS.frame(sin, s.frame)) : null;
  if (frame) {
    drawImageIn(ctx, frame, x, y, size, size);
    return;
  }
  /* 本站的框：1 一圈、2 兩圈加刻痕、3 粗框加八個尖角 */
  const ring = shade(a.color, 0.35);
  ctx.save();
  ctx.lineWidth = 6;
  ctx.strokeStyle = 'rgba(0,0,0,0.6)';
  ctx.beginPath();
  ctx.arc(cx, cy, r + 5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = s.frame === 3 ? 6 : 4;
  ctx.strokeStyle = ring;
  ctx.stroke();
  if (s.frame >= 2) {
    ctx.lineWidth = 2;
    ctx.strokeStyle = shade(a.color, 0.55);
    ctx.beginPath();
    ctx.arc(cx, cy, r + 13, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 4; i++) {
      const ang = (Math.PI / 2) * i - Math.PI / 4;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * (r + 9), cy + Math.sin(ang) * (r + 9));
      ctx.lineTo(cx + Math.cos(ang) * (r + 19), cy + Math.sin(ang) * (r + 19));
      ctx.stroke();
    }
  }
  if (s.frame === 3) {
    ctx.fillStyle = '#e8c45c';
    ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 8; i++) {
      const ang = (Math.PI / 4) * i - Math.PI / 2;
      const tip = r + (i % 2 ? 20 : 26);
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * tip, cy + Math.sin(ang) * tip);
      ctx.lineTo(cx + Math.cos(ang + 0.13) * (r + 6), cy + Math.sin(ang + 0.13) * (r + 6));
      ctx.lineTo(cx + Math.cos(ang - 0.13) * (r + 6), cy + Math.sin(ang - 0.13) * (r + 6));
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawActive(ctx: Ctx, env: RenderEnv, b: Block, m: Measured) {
  const s = b.skill;
  const a = attrOf(env.attrs, s.attr);
  panel(ctx, b, a.color);
  drawLabel(ctx, env, s.label, b.x + 12, b.y + 2, b.w - 24);
  const top = b.y + LABEL_H;
  /* 左：圖示、威力、等級 */
  drawEmblem(ctx, env, s, b.x + 8, top);
  const py = top + EMBLEM + 8 + 20;
  const base = String(s.basePower);
  const coin = signed(s.coinPower);
  const bw = textW(ctx, env, base, 32, true);
  const cw = textW(ctx, env, coin, 26, true);
  const total = bw + 6 + 28 + 6 + cw;
  let px = b.x + 8 + (EMBLEM - total) / 2;
  fillText(ctx, env, base, px, py, 32, INK, { bold: true });
  px += bw + 6;
  if (usesAttackType(s)) drawAttackIcon(ctx, env, s.attack, px, py - 14, 28);
  else drawDefenseIcon(ctx, env, s.defense, px, py - 14, 28);
  px += 34;
  fillText(ctx, env, coin, px, py, 26, '#f0c75e', { bold: true });
  const ly = py + 20 + 4 + 11;
  const lvl = `${S.draw.level} ${signed(s.level)}`;
  const lw = textW(ctx, env, lvl, 15, true);
  const lx = b.x + 8 + (EMBLEM - (18 + 4 + lw)) / 2;
  drawStatIcon(
    ctx,
    env,
    usesAttackType(s) ? 'attackSkillLevel' : 'defenseSkillLevel',
    lx,
    ly - 9,
    18,
    MUTED,
  );
  fillText(ctx, env, lvl, lx + 22, ly, 15, MUTED, { bold: true });

  /* 右：屬性、硬幣、技能名、權重與數量、說明 */
  const rx = b.x + LEFT_W;
  const rw = b.w - LEFT_W - 12;
  let y = top + 2;
  let cx = rx;
  if (s.attr !== 'none') {
    drawAttrIcon(ctx, env, s.attr, cx, y, 28);
    cx += 34;
  }
  const n = Math.max(0, s.coins);
  const drawn = n > COINS_DRAWN ? 1 : n;
  for (let i = 0; i < drawn; i++) drawCoin(ctx, env, cx + i * 23, y + 4, 20);
  if (n > COINS_DRAWN) fillText(ctx, env, `× ${n}`, cx + 26, y + 14, 16, INK, { bold: true });
  y += 30 + 4;
  nameBanner(ctx, env, s.name, rx - 4, y, Math.min(rw + 8, 360), a.color);
  y += 38 + 6;
  const meta = `${S.draw.weight} ${s.weight}　${S.draw.amount} ×${s.amount}`;
  fillText(ctx, env, ellipsize(ctx, env, meta, 15, rw), rx, y + 12, 15, MUTED);
  y += 24 + 6;
  drawDesc(ctx, env, m.lines, rx, y);
}

function drawReqs(ctx: Ctx, env: RenderEnv, s: Skill, right: number, y: number) {
  let row = 0;
  for (const req of s.reqs) {
    const active = req.counts.map((c, i) => ({ c, i })).filter((x) => x.c > 0);
    if (!active.length) continue;
    const cy = y + row * 26 + 13;
    /* 由右往左畫 */
    let x = right;
    for (let k = active.length - 1; k >= 0; k--) {
      const { c, i } = active[k];
      x -= 22;
      drawAttrIcon(ctx, env, ATTR_IDS[i], x, cy - 11, 22);
      const t = String(c);
      const tw = textW(ctx, env, t, 16, true);
      x -= tw + 3;
      fillText(ctx, env, t, x, cy, 16, INK, { bold: true });
      x -= 8;
    }
    const lab = req.label;
    const lw = textW(ctx, env, lab, 14, true);
    x -= lw;
    fillText(ctx, env, lab, x, cy, 14, MUTED, { bold: true });
    row++;
  }
}

function drawPassive(ctx: Ctx, env: RenderEnv, b: Block, m: Measured) {
  const s = b.skill;
  panel(ctx, b, attrOf(env.attrs, 'none').color);
  drawLabel(ctx, env, s.label, b.x + 12, b.y + 2, b.w - 24);
  const top = b.y + LABEL_H;
  const reqRows = s.reqs.filter((r) => r.counts.some((c) => c > 0)).length;
  nameBanner(
    ctx,
    env,
    s.name,
    b.x + 10,
    top,
    Math.min(300, b.w * 0.62),
    attrOf(env.attrs, 'none').color,
  );
  drawReqs(ctx, env, s, b.x + b.w - 12, top);
  const head = Math.max(36, reqRows * 26);
  drawDesc(ctx, env, m.lines, b.x + 14, top + head + 10);
}

function drawKeywordBlock(ctx: Ctx, env: RenderEnv, b: Block, m: Measured) {
  const kw = env.keywords.find((k) => k.id === b.skill.keywordId);
  const color = kw?.color ?? KEYWORD_DEFAULT;
  panel(ctx, b, color);
  const top = b.y + 14;
  let x = b.x + 16;
  const icon = kw ? keywordIconRef(env, kw) : null;
  if (icon && drawRef(ctx, env, icon, x, top + 2, 30, color)) x += 38;
  const name = kw ? kw.name : S.draw.noKeyword;
  fillText(
    ctx,
    env,
    ellipsize(ctx, env, name, 22, b.w - (x - b.x) - 16, true),
    x,
    top + 17,
    22,
    color,
    { bold: true },
  );
  drawDesc(ctx, env, m.lines, b.x + 16, top + 34 + 8);
}

function drawNote(ctx: Ctx, env: RenderEnv, b: Block, m: Measured) {
  const s = b.skill;
  const none = attrOf(env.attrs, 'none').color;
  panel(ctx, b, none);
  drawLabel(ctx, env, s.label, b.x + 12, b.y + 2, b.w - 24);
  const top = b.y + LABEL_H;
  let x = b.x + 10;
  if (s.image && drawRef(ctx, env, s.image, x, top, 36, INK)) x += 44;
  nameBanner(ctx, env, s.name, x, top, Math.min(300, b.w - (x - b.x) - 12), none);
  drawDesc(ctx, env, m.lines, b.x + 14, top + 36 + 10);
}

function drawBlock(ctx: Ctx, env: RenderEnv, b: Block, m: Measured) {
  if (b.skill.kind === 'attack' || b.skill.kind === 'defense') drawActive(ctx, env, b, m);
  else if (b.skill.kind === 'passive') drawPassive(ctx, env, b, m);
  else if (b.skill.kind === 'keyword') drawKeywordBlock(ctx, env, b, m);
  else drawNote(ctx, env, b, m);
}

/* ---------- 名字、數值 ---------- */

interface HeaderLayout {
  w: number;
  h: number;
  titleW: number;
  traitWs: number[];
  nameW: number;
}

const TRAIT_H = 28;

function measureHeader(ctx: Ctx, env: RenderEnv, c: Card): HeaderLayout {
  const titleW = c.title ? textW(ctx, env, c.title, 20, true) + 40 : 0;
  const traitWs =
    c.kind === 'character' ? c.traits.map((t) => textW(ctx, env, t.text, 15) + 24) : [];
  const nameW = textW(ctx, env, c.name || ' ', 40, true) + 64;
  const row1 =
    titleW + (c.kind === 'ultimate' ? 64 : 0) + traitWs.reduce((a, w) => a + w + 8, 0) + 12;
  const markW = c.kind === 'character' ? 16 + c.rarity * 26 : 0;
  const hasRow1 = !!c.title || traitWs.length > 0 || c.kind === 'ultimate';
  const mindRow = c.kind === 'ultimate' ? 36 : 0;
  return {
    w: Math.max(row1, nameW + markW, c.kind === 'ultimate' ? 260 : 0),
    h: (hasRow1 ? 34 + 8 : 0) + 60 + mindRow,
    titleW,
    traitWs,
    nameW,
  };
}

function drawRarity(ctx: Ctx, env: RenderEnv, c: Card, x: number, cy: number) {
  const img = packImage(env, PACK_KEYS.rarity(c.rarity));
  if (img) {
    const h = 34;
    const w = (img.width / img.height) * h;
    ctx.drawImage(img, x, cy - h / 2, w, h);
    return;
  }
  for (let i = 0; i < c.rarity; i++) {
    const dx = x + i * 26;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(dx + 11, cy - 14);
    ctx.lineTo(dx + 22, cy);
    ctx.lineTo(dx + 11, cy + 14);
    ctx.lineTo(dx, cy);
    ctx.closePath();
    ctx.fillStyle = '#e8c45c';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#5a4210';
    ctx.stroke();
    ctx.restore();
  }
}

function drawGrade(ctx: Ctx, env: RenderEnv, g: Grade, x: number, y: number) {
  const img = packImage(env, PACK_KEYS.grade(g));
  if (img) {
    const h = 30;
    ctx.drawImage(img, x, y + 2, (img.width / img.height) * h, h);
    return;
  }
  const color = GRADE_COLORS[g];
  roundRect(ctx, x, y + 2, 56, 30, 6);
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = color;
  ctx.stroke();
  fillText(ctx, env, GRADE_TEXT[g], x + 28, y + 18, 18, color, { bold: true, align: 'center' });
}

function drawHeader(ctx: Ctx, env: RenderEnv, c: Card, hl: HeaderLayout, x: number, y: number) {
  let yy = y;
  const hasRow1 = !!c.title || hl.traitWs.length > 0 || c.kind === 'ultimate';
  if (hasRow1) {
    let xx = x;
    if (c.title) {
      banner(ctx, xx, yy, hl.titleW, 34, c.color, 10);
      fillText(ctx, env, c.title, xx + 20, yy + 18, 20, inkOn(c.color), { bold: true });
      xx += hl.titleW + 12;
    }
    if (c.kind === 'ultimate') {
      drawGrade(ctx, env, c.grade, xx, yy);
      xx += 64;
    }
    c.traits.forEach((t, i) => {
      const w = hl.traitWs[i] ?? 0;
      if (!w) return;
      roundRect(ctx, xx, yy + 3, w, TRAIT_H, TRAIT_H / 2);
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = alpha(c.color, 0.8);
      ctx.stroke();
      fillText(ctx, env, t.text, xx + 12, yy + 3 + TRAIT_H / 2 + 1, 15, t.crossed ? MUTED : INK);
      if (t.crossed) {
        ctx.fillStyle = '#e05a4a';
        ctx.fillRect(xx + 8, yy + 3 + TRAIT_H / 2, w - 16, 2);
      }
      xx += w + 8;
    });
    yy += 34 + 8;
  }
  const g = ctx.createLinearGradient(x, yy, x + hl.nameW, yy);
  g.addColorStop(0, shade(c.color, -0.08));
  g.addColorStop(1, c.color);
  banner(ctx, x, yy, hl.nameW, 60, g, 16);
  fillText(ctx, env, c.name, x + 30, yy + 31, 40, inkOn(c.color), { bold: true });
  if (c.kind === 'character') drawRarity(ctx, env, c, x + hl.nameW + 16, yy + 30);
  yy += 60;
  if (c.kind === 'ultimate') {
    drawStatIcon(ctx, env, 'mind', x + 4, yy + 8, 26, '#9fc6e8');
    fillText(ctx, env, `${S.draw.mindCost} ${c.mindCost}`, x + 38, yy + 22, 20, INK, {
      bold: true,
    });
  }
}

/** 數值列的一格 */
interface StatCell {
  w: number;
  draw: (x: number, y: number) => void;
}

const STAT_ROW_H = 60;

function characterStats(ctx: Ctx, env: RenderEnv, c: Card): StatCell[] {
  const cells: StatCell[] = [];
  const simple = (kind: 'speed' | 'hp' | 'defenseLevel', text: string) => {
    const tw = textW(ctx, env, text, 22, true);
    cells.push({
      w: 32 + 8 + tw,
      draw: (x, y) => {
        drawStatIcon(ctx, env, kind, x, y + STAT_ROW_H / 2 - 16, 32, c.color);
        fillText(ctx, env, text, x + 40, y + STAT_ROW_H / 2 + 1, 22, INK, { bold: true });
      },
    });
  };
  simple('speed', `${c.speedMin} - ${c.speedMax}`);
  simple('hp', String(c.hp));
  simple('defenseLevel', String(c.defense));
  {
    const lab = S.draw.stagger;
    const w = Math.max(textW(ctx, env, lab, 13, true), textW(ctx, env, c.stagger || '-', 20, true));
    cells.push({
      w,
      draw: (x, y) => {
        fillText(ctx, env, lab, x, y + 18, 13, MUTED, { bold: true });
        fillText(ctx, env, c.stagger || '-', x, y + 40, 20, INK, { bold: true });
      },
    });
  }
  ATTACK_TYPES.forEach((t, i) => {
    const v = c.resist[i] ?? 1;
    const tier = resistGrade(v);
    const lab = S.resist[tier];
    const val = ratioText(v);
    const w = 34 + 8 + Math.max(textW(ctx, env, lab, 17, true), textW(ctx, env, val, 15));
    cells.push({
      w,
      draw: (x, y) => {
        drawAttackIcon(ctx, env, t, x, y + STAT_ROW_H / 2 - 17, 34);
        fillText(ctx, env, lab, x + 42, y + 20, 17, GRADE_CARD_COLORS[tier], { bold: true });
        fillText(ctx, env, val, x + 42, y + 41, 15, GRADE_CARD_COLORS[tier]);
      },
    });
  });
  return cells;
}

const CELL_GAP = 30;

/** 數值格排成幾列（maxWidth 以內；null＝一列） */
function flowCells(
  cells: readonly StatCell[],
  maxWidth: number | null,
): { rows: StatCell[][]; w: number; h: number } {
  const rows: StatCell[][] = [];
  let cur: StatCell[] = [];
  let w = 0;
  let maxW = 0;
  for (const cell of cells) {
    const add = (cur.length ? CELL_GAP : 0) + cell.w;
    if (maxWidth !== null && cur.length && w + add > maxWidth) {
      rows.push(cur);
      maxW = Math.max(maxW, w);
      cur = [];
      w = 0;
    }
    w += (cur.length ? CELL_GAP : 0) + cell.w;
    cur.push(cell);
  }
  if (cur.length) rows.push(cur);
  maxW = Math.max(maxW, w);
  return { rows, w: maxW + 32, h: 12 + rows.length * STAT_ROW_H + 8 };
}

function drawStats(
  ctx: Ctx,
  c: Card,
  flow: ReturnType<typeof flowCells>,
  x: number,
  y: number,
  w: number,
) {
  /* 上緣的斜紋帶 */
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, 8);
  ctx.clip();
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(x, y, w, 8);
  ctx.fillStyle = c.color;
  for (let sx = x - 16; sx < x + w + 16; sx += 18) {
    ctx.beginPath();
    ctx.moveTo(sx, y + 8);
    ctx.lineTo(sx + 8, y);
    ctx.lineTo(sx + 16, y);
    ctx.lineTo(sx + 8, y + 8);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(x, y + 8, w, flow.h - 8);
  flow.rows.forEach((row, ri) => {
    let xx = x + 16;
    for (const cell of row) {
      cell.draw(xx, y + 12 + ri * STAT_ROW_H);
      xx += cell.w + CELL_GAP;
    }
  });
}

function measureCosts(): { w: number; h: number } {
  return { w: COST_W, h: 40 + ATTR_IDS.length * 38 + 8 };
}

function drawCosts(ctx: Ctx, env: RenderEnv, c: Card, x: number, y: number) {
  const m = measureCosts();
  roundRect(ctx, x, y, m.w, m.h, 8);
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.fill();
  fillText(ctx, env, S.draw.cost, x + m.w / 2, y + 20, 16, MUTED, { bold: true, align: 'center' });
  ATTR_IDS.forEach((id, i) => {
    const v = c.costs[i] ?? 0;
    const yy = y + 40 + i * 38;
    ctx.save();
    if (!v) ctx.globalAlpha = 0.4;
    drawAttrIcon(ctx, env, id, x + 14, yy + 2, 30);
    ctx.restore();
    fillText(ctx, env, String(v), x + 56, yy + 18, 20, v ? '#f0d3a8' : '#77706a', { bold: true });
  });
}

function attrResistCells(ctx: Ctx, env: RenderEnv, c: Card): StatCell[] {
  return ATTR_IDS.map((id, i) => {
    const v = c.attrResist[i] ?? 1;
    const tier = resistGrade(v);
    const lab = S.resist[tier];
    const val = ratioText(v);
    const w = Math.max(
      RESIST_CELL,
      36 + 8 + Math.max(textW(ctx, env, lab, 17, true), textW(ctx, env, val, 15)),
    );
    return {
      w,
      draw: (x: number, y: number) => {
        drawAttrIcon(ctx, env, id, x, y + STAT_ROW_H / 2 - 18, 36);
        fillText(ctx, env, lab, x + 44, y + 20, 17, GRADE_CARD_COLORS[tier], { bold: true });
        fillText(ctx, env, val, x + 44, y + 41, 15, GRADE_CARD_COLORS[tier]);
      },
    };
  });
}

/* ---------- 整張的版面 ---------- */

export interface CardLayout {
  width: number;
  height: number;
  blocks: Block[];
  /** 有技能超出卡片的範圍（橫式：高度不夠） */
  overflow: boolean;
}

interface Plan extends CardLayout {
  measured: Map<string, Measured>;
  portrait: { x: number; y: number; w: number; h: number } | null;
  header: { hl: HeaderLayout; x: number; y: number };
  stats: { flow: ReturnType<typeof flowCells>; x: number; y: number; w: number } | null;
  costs: { x: number; y: number } | null;
  resist: { flow: ReturnType<typeof flowCells>; x: number; y: number; w: number } | null;
  skillsRect: { x: number; y: number; w: number; h: number };
  icon: { x: number; y: number; size: number } | null;
}

function planHorizontal(ctx: Ctx, env: RenderEnv, c: Card): Plan {
  const H = c.height;
  const hasPortrait = !!c.portrait.id;
  const PW = hasPortrait ? Math.round(H * PORTRAIT_ASPECT.horizontal) : 0;
  const x0 = PW ? PW - 24 : PAD;
  const hl = measureHeader(ctx, env, c);
  const statsFlow = c.kind === 'character' ? flowCells(characterStats(ctx, env, c), null) : null;
  const resistFlow = c.kind === 'ultimate' ? flowCells(attrResistCells(ctx, env, c), null) : null;
  const bottomH = (statsFlow?.h ?? 0) + (resistFlow?.h ?? 0);
  const top = PAD + hl.h + 18;
  const areaH = Math.max(160, H - top - bottomH - 20 - PAD);
  const measured = new Map<string, Measured>();
  const cols: { y: number; items: Skill[] }[] = [];
  let overflow = false;
  for (const s of c.skills) {
    const m = measureBlock(ctx, env, s, COL_W);
    measured.set(s.id, m);
    const col = cols[cols.length - 1];
    if (!col || (col.items.length && col.y + m.h > areaH)) cols.push({ y: 0, items: [] });
    const cur = cols[cols.length - 1];
    cur.items.push(s);
    cur.y += m.h + GAP;
    if (cur.y - GAP > areaH) overflow = true;
  }
  const nCols = Math.max(1, cols.length);
  const skillsW = nCols * COL_W + (nCols - 1) * GAP;
  const costsW = c.kind === 'ultimate' ? COST_W + GAP : 0;
  const contentW = Math.max(skillsW + costsW, hl.w, statsFlow?.w ?? 0, resistFlow?.w ?? 0, 560);
  const width = Math.ceil(x0 + contentW + PAD);
  const blocks: Block[] = [];
  cols.forEach((col, ci) => {
    let y = top;
    for (const s of col.items) {
      const m = measured.get(s.id) as Measured;
      blocks.push({ skill: s, x: x0 + ci * (COL_W + GAP), y, w: COL_W, h: m.h });
      y += m.h + GAP;
    }
  });
  const statsY = H - PAD - bottomH;
  return {
    width,
    height: H,
    blocks,
    overflow,
    measured,
    portrait: PW ? { x: 0, y: 0, w: PW, h: H } : null,
    header: { hl, x: x0, y: PAD },
    stats: statsFlow ? { flow: statsFlow, x: x0, y: statsY, w: contentW } : null,
    costs: c.kind === 'ultimate' ? { x: x0 + skillsW + GAP, y: top } : null,
    resist: resistFlow
      ? { flow: resistFlow, x: x0, y: statsY + (statsFlow?.h ?? 0), w: contentW }
      : null,
    skillsRect: { x: x0, y: top, w: skillsW, h: areaH },
    icon: c.icon ? { x: x0 + Math.max(hl.w, 420) - 120, y: PAD - 30, size: 200 } : null,
  };
}

function planVertical(ctx: Ctx, env: RenderEnv, c: Card): Plan {
  const W = c.width;
  const hasPortrait = !!c.portrait.id;
  const bannerH = hasPortrait ? Math.round(W / PORTRAIT_ASPECT.vertical) : 0;
  const hl = measureHeader(ctx, env, c);
  const headerY = hasPortrait ? Math.max(PAD, bannerH - hl.h - 20) : PAD;
  let y = headerY + hl.h + 22;
  const innerW = W - PAD * 2;
  const statsFlow =
    c.kind === 'character' ? flowCells(characterStats(ctx, env, c), innerW - 32) : null;
  const stats = statsFlow ? { flow: statsFlow, x: PAD, y, w: innerW } : null;
  if (statsFlow) y += statsFlow.h + 24;
  const costsW = c.kind === 'ultimate' ? COST_W + GAP : 0;
  const areaW = innerW - costsW;
  const nCols = Math.max(1, Math.floor((areaW + GAP) / (COL_W + GAP)));
  const colW = Math.floor((areaW - (nCols - 1) * GAP) / nCols);
  const heights = Array(nCols).fill(0);
  const measured = new Map<string, Measured>();
  const blocks: Block[] = [];
  for (const s of c.skills) {
    const m = measureBlock(ctx, env, s, colW);
    measured.set(s.id, m);
    let ci = 0;
    for (let i = 1; i < nCols; i++) if (heights[i] < heights[ci] - 0.5) ci = i;
    blocks.push({ skill: s, x: PAD + ci * (colW + GAP), y: y + heights[ci], w: colW, h: m.h });
    heights[ci] += m.h + GAP;
  }
  const skillsH = Math.max(0, Math.max(...heights) - GAP);
  const costsH = c.kind === 'ultimate' ? measureCosts().h : 0;
  const skillsTop = y;
  y += Math.max(skillsH, costsH, 80) + 24;
  const resistFlow =
    c.kind === 'ultimate' ? flowCells(attrResistCells(ctx, env, c), innerW - 32) : null;
  const resist = resistFlow ? { flow: resistFlow, x: PAD, y, w: innerW } : null;
  if (resistFlow) y += resistFlow.h + 12;
  return {
    width: W,
    height: Math.ceil(y + PAD - 12),
    blocks,
    overflow: false,
    measured,
    portrait: hasPortrait ? { x: 0, y: 0, w: W, h: bannerH } : null,
    header: { hl, x: PAD, y: headerY },
    stats,
    costs: c.kind === 'ultimate' ? { x: PAD + areaW + GAP, y: skillsTop } : null,
    resist,
    skillsRect: { x: PAD, y: skillsTop, w: areaW, h: skillsH },
    icon: c.icon ? { x: W - PAD - 220, y: Math.max(8, headerY - 60), size: 220 } : null,
  };
}

function plan(ctx: Ctx, env: RenderEnv, c: Card): Plan {
  return c.layout === 'vertical' ? planVertical(ctx, env, c) : planHorizontal(ctx, env, c);
}

/** 只算版面（不畫）：卡片大小、每一格的位置 */
export function layoutCard(ctx: Ctx, env: RenderEnv, c: Card): CardLayout {
  const p = plan(ctx, env, c);
  return { width: p.width, height: p.height, blocks: p.blocks, overflow: p.overflow };
}

function drawPortrait(
  ctx: Ctx,
  env: RenderEnv,
  c: Card,
  box: { x: number; y: number; w: number; h: number },
  vertical: boolean,
) {
  const img = c.portrait.id ? env.portrait(c.portrait.id) : null;
  ctx.save();
  ctx.beginPath();
  ctx.rect(box.x, box.y, box.w, box.h);
  ctx.clip();
  if (img)
    drawPlaced(
      ctx,
      img,
      { width: img.width, height: img.height },
      { x: box.x, y: box.y, width: box.w, height: box.h },
      c.portrait.place ?? DEFAULT_PLACEMENT,
    );
  else {
    ctx.fillStyle = alpha(c.color, 0.12);
    ctx.fillRect(box.x, box.y, box.w, box.h);
  }
  const g = vertical
    ? ctx.createLinearGradient(0, box.y + box.h * 0.55, 0, box.y + box.h)
    : ctx.createLinearGradient(box.x + box.w * 0.62, 0, box.x + box.w, 0);
  g.addColorStop(0, 'rgba(19,16,21,0)');
  g.addColorStop(1, BG);
  ctx.fillStyle = g;
  ctx.fillRect(box.x, box.y, box.w, box.h);
  if (!vertical) {
    const gb = ctx.createLinearGradient(0, box.y + box.h * 0.8, 0, box.y + box.h);
    gb.addColorStop(0, 'rgba(19,16,21,0)');
    gb.addColorStop(1, 'rgba(19,16,21,0.85)');
    ctx.fillStyle = gb;
    ctx.fillRect(box.x, box.y, box.w, box.h);
  }
  ctx.restore();
}

/**
 * 畫整張卡：ctx 已經依匯出倍率縮放好（畫的時候用 1 倍的座標）。回傳版面。
 */
export function drawCard(ctx: Ctx, env: RenderEnv, c: Card): CardLayout {
  const p = plan(ctx, env, c);
  ctx.save();
  ctx.fillStyle = BG;
  ctx.fillRect(0, 0, p.width, p.height);
  const tint = ctx.createLinearGradient(0, 0, 0, p.height);
  tint.addColorStop(0, alpha(c.color, 0.1));
  tint.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = tint;
  ctx.fillRect(0, 0, p.width, p.height);
  if (p.portrait) drawPortrait(ctx, env, c, p.portrait, c.layout === 'vertical');
  if (p.icon && c.icon) {
    ctx.save();
    ctx.globalAlpha = 0.22;
    drawRef(ctx, env, c.icon, p.icon.x, p.icon.y, p.icon.size, c.color);
    ctx.restore();
  }
  drawHeader(ctx, env, c, p.header.hl, p.header.x, p.header.y);
  ctx.save();
  if (c.layout === 'horizontal') {
    ctx.beginPath();
    ctx.rect(p.skillsRect.x - 4, p.skillsRect.y - 4, p.skillsRect.w + 8, p.skillsRect.h + 8);
    ctx.clip();
  }
  for (const b of p.blocks) drawBlock(ctx, env, b, p.measured.get(b.skill.id) as Measured);
  ctx.restore();
  if (p.costs) drawCosts(ctx, env, c, p.costs.x, p.costs.y);
  if (p.stats) drawStats(ctx, c, p.stats.flow, p.stats.x, p.stats.y, p.stats.w);
  if (p.resist) drawStats(ctx, c, p.resist.flow, p.resist.x, p.resist.y, p.resist.w);
  ctx.restore();
  return { width: p.width, height: p.height, blocks: p.blocks, overflow: p.overflow };
}

/** 這張卡用到的所有文字（先載字型用） */
export function cardText(c: Card, env: Pick<RenderEnv, 'keywords' | 'attrs'>): string {
  const parts = [
    c.name,
    c.title,
    ...c.traits.map((t) => t.text),
    c.stagger,
    ...c.skills.flatMap((s) => [s.label, s.name, s.desc, ...s.reqs.map((r) => r.label)]),
    ...env.keywords.flatMap((k) => [k.name, k.desc]),
    ...env.attrs.map((a) => a.name),
    Object.values(S.draw).join(''),
    Object.values(S.resist).join(''),
    '0123456789+-×%…',
  ];
  return parts.join('');
}
