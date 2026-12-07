/**
 * 簡訊的演出（2026-12-07，規格 F58～F62、3.16；畫法本站自己設計）：有 `chat` 欄位的簡訊用這一段畫；
 * 沒有的照舊用 themes.ts 的 sms（輸出逐位元組不變）。
 *
 * 狀態列（時間、訊號、電量）→ 對話對象與副標 → 附圖 → 訊息（本文一行一則，或逐則編輯的清單：
 * 對方〔頭像、名字〕、自己〔已讀、時間〕、系統〔置中的小字〕、收回、損壞）→ 輸入欄 → 手機的橫條 → 畫面裂痕 → 液晶雜訊。
 */
import { createRandom } from '@/core/timeline';
import {
  type ChatMessage,
  type ChatScreen,
  type ChatSettings,
  garbledOf,
  newMessage,
  type ViewState,
} from '../evidence';
import type { FontSpec } from '../fonts';
import { bubbleLayout } from '../layout';
import { parseSms } from '../markup';
import type { Handout } from '../model';
import { S } from '../strings';
import {
  type Ctx,
  drawRows,
  fontOf,
  luminance,
  measurer,
  rgba,
  roundRectPath,
  rowHeight,
  type TextStyle,
} from './canvas';
import type { Painter } from './painter';
import { hline, type Region, surface } from './surface';

export const PHONE_BEZEL = 12;
export const PHONE_RADIUS = 40;

export interface ChatPalette {
  sent: string;
  sentText: string;
  received: string;
  receivedText: string;
  /** 泡泡的框（暗號終端） */
  border?: string;
  system: string;
  systemText: string;
  /** 時間、已讀、名字 */
  meta: string;
  input: string;
  badge: string;
}

/** 三種畫面主題的配色（亮＝以前的樣子） */
export const CHAT_PALETTES: Record<ChatScreen, ChatPalette> = {
  light: {
    sent: '#0b93f6',
    sentText: '#ffffff',
    received: '#e5e5ea',
    receivedText: '#000000',
    system: 'rgba(0, 0, 0, 0.06)',
    systemText: 'rgba(0, 0, 0, 0.55)',
    meta: 'rgba(0, 0, 0, 0.45)',
    input: 'rgba(0, 0, 0, 0.06)',
    badge: '#d93025',
  },
  dark: {
    sent: '#2f6fde',
    sentText: '#ffffff',
    received: '#2a2c33',
    receivedText: '#e8e8ec',
    system: 'rgba(255, 255, 255, 0.08)',
    systemText: 'rgba(255, 255, 255, 0.6)',
    meta: 'rgba(255, 255, 255, 0.45)',
    input: 'rgba(255, 255, 255, 0.08)',
    badge: '#ff6b5e',
  },
  cipher: {
    sent: '#0e3a1c',
    sentText: '#7dff9b',
    received: '#07160c',
    receivedText: '#4cff7a',
    border: '#1f8a3e',
    system: 'rgba(76, 255, 122, 0.08)',
    systemText: 'rgba(76, 255, 122, 0.7)',
    meta: 'rgba(76, 255, 122, 0.55)',
    input: 'rgba(76, 255, 122, 0.08)',
    badge: '#ffd84c',
  },
};

/** 畫面主題的預設背景與文字顏色（換畫面主題時，兩個顏色還是預設的話一起換） */
export const CHAT_SCREEN_COLORS: Record<ChatScreen, { bg: string; text: string }> = {
  light: { bg: '#ffffff', text: '#333333' },
  dark: { bg: '#111216', text: '#e8e8ec' },
  cipher: { bg: '#030805', text: '#4cff7a' },
};

/** 要畫的訊息：逐則編輯時是清單，否則從本文轉（一行一則、`||` 是自己發的） */
export function chatMessages(h: Pick<Handout, 'body' | 'chat'>): ChatMessage[] {
  if (h.chat?.list) return h.chat.messages;
  return parseSms(h.body).map((m, i) => newMessage(`t${i}`, m.sent ? 'self' : 'other', m.text));
}

/** 這則在這個狀態顯示的字（與它的標籤） */
export function messageText(
  m: ChatMessage,
  state: ViewState,
): { text: string; kind: 'normal' | 'garbled' | 'recalled' | 'restored' | 'decoded' } {
  if (m.recalled)
    return state === 'decoded'
      ? { text: m.text, kind: 'restored' }
      : { text: '', kind: 'recalled' };
  if (m.corrupt)
    return state === 'decoded'
      ? { text: m.text, kind: 'decoded' }
      : { text: garbledOf(m), kind: 'garbled' };
  return { text: m.text, kind: 'normal' };
}

/** 手機的外形：有外框時圓角，沒有時是長方形 */
export function chatShape(ctx: Ctx, W: number, H: number, c: ChatSettings): void {
  if (c.frame) roundRectPath(ctx, 0, 0, W, H, PHONE_RADIUS);
  else ctx.rect(0, 0, W, H);
}

export function chatPhone(p: Painter, c: ChatSettings): void {
  const { ctx, W, H, h } = p;
  const pal = CHAT_PALETTES[c.screen];
  const bezel = c.frame ? PHONE_BEZEL : 0;
  if (c.frame) {
    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(0, 0, W, H);
  }
  const inner: Region = { x: bezel, y: bezel, w: W - bezel * 2, h: H - bezel * 2 };
  ctx.save();
  ctx.beginPath();
  if (c.frame) roundRectPath(ctx, inner.x, inner.y, inner.w, inner.h, PHONE_RADIUS - PHONE_BEZEL);
  else ctx.rect(inner.x, inner.y, inner.w, inner.h);
  ctx.clip();
  surface(p, inner);
  const bar = luminance(h.bgColor) > 0.6 ? '#000000' : h.textColor;
  statusBar(p, c, inner, bar);
  let y = inner.y + 40;
  const contact = h.extra.contact.trim();
  const sub = c.sub.trim();
  if (contact || sub) {
    const cs = p.style({ size: 15, lineHeight: 1.4, weight: p.font.bold, color: bar });
    if (contact) y += p.title(contact, inner.x + 20, y, inner.w - 40, cs, 'center');
    if (sub) {
      const ss = p.style({ size: 11, lineHeight: 1.4, color: rgba(bar, 0.6) });
      y += p.title(sub, inner.x + 20, y, inner.w - 40, ss, 'center');
    }
    y += 8;
    hline(ctx, inner.x, y, inner.w, 1, rgba(bar, 0.12));
    y += 1;
  }
  y += 10;
  const x = inner.x + 20;
  const w = inner.w - 40;
  const inputH = c.input.trim() ? 36 : 0;
  const bottomPad = c.frame ? 22 : 12;
  const inputTop = inner.y + inner.h - bottomPad - inputH;
  const bottom = inputH ? inputTop - 10 : inner.y + inner.h - 40;
  const ih = p.imageBlock(x, y, w, { radius: 8 });
  if (ih) y += ih + 10;
  messages(p, c, pal, x, y, w, bottom);
  if (inputH) inputBar(p, c, pal, inner, inputTop, inputH);
  if (c.frame) {
    ctx.fillStyle = rgba(bar, 0.35);
    ctx.beginPath();
    roundRectPath(ctx, W / 2 - 55, inner.y + inner.h - 10, 110, 4, 2);
    ctx.fill();
  }
  if (c.crack > 0) crack(ctx, c, inner, p.env.scale);
  if (c.noise > 0) lcdNoise(ctx, c, inner, p.env.scale);
  ctx.restore();
}

/* ---------- 狀態列 ---------- */

function statusBar(p: Painter, c: ChatSettings, inner: Region, color: string): void {
  const { ctx } = p;
  const cy = inner.y + 22;
  const time = c.time.trim();
  if (time) {
    ctx.save();
    ctx.font = fontOf({ family: p.font.family, weight: p.font.bold, size: 13 });
    ctx.fillStyle = color;
    ctx.textBaseline = 'middle';
    ctx.fillText(time, inner.x + 26, cy + 0.5);
    ctx.restore();
  }
  let right = inner.x + inner.w - 24;
  ctx.save();
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  /* 電池（電量；20% 以下紅色） */
  const bx = right - 22;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(bx + 0.5, cy - 5.5, 19, 11, 3);
  ctx.stroke();
  ctx.fillRect(bx + 20.5, cy - 2, 1.5, 4);
  const low = c.battery <= 20;
  ctx.fillStyle = low ? '#ff453a' : color;
  ctx.beginPath();
  ctx.roundRect(bx + 2.5, cy - 3.5, Math.max(1, (15 * c.battery) / 100), 7, 1.5);
  ctx.fill();
  ctx.fillStyle = color;
  right = bx - 6;
  if (c.signal === 'none') {
    ctx.font = fontOf({ family: p.font.family, weight: p.font.bold, size: 11 });
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ff453a';
    ctx.fillText(S.chatNoService, right, cy + 0.5);
    ctx.restore();
    return;
  }
  /* Wi-Fi */
  const wx = right - 8;
  const wy = cy + 5;
  ctx.lineWidth = 1.8;
  ctx.lineCap = 'round';
  for (const [i, r] of [3.6, 7.2, 10.8].entries()) {
    ctx.globalAlpha = c.signal === 'low' && i > 0 ? 0.3 : 1;
    ctx.beginPath();
    ctx.arc(wx, wy, r, (-Math.PI * 3) / 4, -Math.PI / 4);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.beginPath();
  ctx.arc(wx, wy, 1.2, 0, Math.PI * 2);
  ctx.fill();
  /* 訊號：四格（微弱時只亮一格） */
  const sx = right - 20 - 22;
  for (let i = 0; i < 4; i++) {
    const hgt = 3.5 + i * 2.5;
    ctx.globalAlpha = c.signal === 'low' && i > 0 ? 0.3 : 1;
    ctx.beginPath();
    ctx.roundRect(sx + i * 4.5, cy + 5 - hgt, 3, hgt, 1);
    ctx.fill();
  }
  ctx.restore();
}

/* ---------- 訊息 ---------- */

const AVATAR = 28;
const AVATAR_GAP = 8;

function messages(
  p: Painter,
  c: ChatSettings,
  pal: ChatPalette,
  x: number,
  y0: number,
  w: number,
  bottom: number,
): void {
  const { ctx, h } = p;
  const s = p.style({ size: h.fontSize, lineHeight: 1.4 });
  const measure = measurer(ctx, s);
  const meta = p.style({ size: 10.5, lineHeight: 1.3, color: pal.meta });
  const metaMeasure = measurer(ctx, meta);
  const list = chatMessages(h);
  const avatars = !!c.list && list.some((m) => m.side === 'other');
  let y = y0;
  let prev: ChatMessage | null = null;
  for (const m of list) {
    const shown = messageText(m, p.state);
    /* 系統訊息、收回（發現時）：置中的小字 */
    if (m.side === 'system' || shown.kind === 'recalled') {
      const text =
        shown.kind === 'recalled'
          ? m.side === 'self'
            ? S.chatRecalledSelf
            : S.chatRecalledOther
          : m.text.trim();
      if (!text) continue;
      const ss = p.style({ size: 11.5, lineHeight: 1.35, color: pal.systemText });
      const b = bubbleLayout(text, {
        maxWidth: w * 0.86,
        padX: 10,
        padY: 4,
        lineHeight: rowHeight(ss),
        measure: measurer(ctx, ss),
      });
      if (y + b.height > bottom + 0.5) {
        p.overflow = true;
        return;
      }
      const bx = x + (w - b.width) / 2;
      ctx.beginPath();
      roundRectPath(ctx, bx, y, b.width, b.height, Math.min(10, b.height / 2));
      ctx.fillStyle = pal.system;
      ctx.fill();
      drawRows(ctx, b.rows, bx + 10, y + 4, ss, p.env.scale);
      y += b.height + 10;
      prev = m;
      continue;
    }
    const sent = m.side === 'self';
    const indent = !sent && avatars ? AVATAR + AVATAR_GAP : 0;
    const showName =
      !sent &&
      c.list &&
      !!m.name.trim() &&
      !(prev && prev.side === 'other' && prev.name === m.name);
    const badge =
      shown.kind === 'decoded'
        ? S.chatBadgeDecoded
        : shown.kind === 'restored'
          ? S.chatBadgeRestored
          : '';
    const top0 = y;
    const nameH = showName ? rowHeight(meta) + 2 : 0;
    const badgeH = badge ? rowHeight(meta) + 2 : 0;
    const b = bubbleLayout(shown.text, {
      maxWidth: (w - indent) * 0.8,
      padX: 16,
      padY: 10,
      lineHeight: rowHeight(s),
      measure,
    });
    if (y + nameH + badgeH + b.height > bottom + 0.5) {
      p.overflow = true;
      return;
    }
    if (showName) {
      p.drawRows(p.flowPlain(m.name, meta, w - indent).slice(0, 1), x + indent + 4, y, meta);
      y += nameH;
    }
    if (badge) {
      const bs = { ...meta, color: pal.badge, weight: p.font.bold };
      const bw = Math.min(w, Math.max(...Array.from(badge).map(() => 0), measurer(ctx, bs)(badge)));
      p.drawRows(p.flowPlain(badge, bs, w), sent ? x + w - bw - 4 : x + indent + 4, y, bs);
      y += badgeH;
    }
    const bx = sent ? x + w - b.width : x + indent;
    ctx.save();
    ctx.beginPath();
    roundRectPath(ctx, bx, y, b.width, b.height, sent ? [18, 18, 2, 18] : [18, 18, 18, 2]);
    ctx.shadowColor = 'rgba(0, 0, 0, 0.08)';
    ctx.shadowBlur = 2 * p.env.scale;
    ctx.shadowOffsetY = 1 * p.env.scale;
    ctx.fillStyle = sent ? pal.sent : pal.received;
    ctx.fill();
    ctx.restore();
    if (pal.border || shown.kind !== 'normal') {
      ctx.save();
      ctx.beginPath();
      roundRectPath(
        ctx,
        bx + 0.5,
        y + 0.5,
        b.width - 1,
        b.height - 1,
        sent ? [17.5, 17.5, 2, 17.5] : [17.5, 17.5, 17.5, 2],
      );
      ctx.strokeStyle = shown.kind === 'normal' ? (pal.border ?? '') : pal.badge;
      ctx.lineWidth = 1;
      if (shown.kind === 'decoded' || shown.kind === 'restored') ctx.setLineDash([4, 3]);
      ctx.stroke();
      ctx.restore();
    }
    const textStyle: TextStyle = { ...s, color: sent ? pal.sentText : pal.receivedText };
    drawRows(ctx, b.rows, bx + 16, y + 10, textStyle, p.env.scale);
    if (shown.kind === 'garbled')
      glitchBubble(ctx, m, bx, y, b.width, b.height, sent ? pal.sentText : pal.receivedText);
    /* 頭像（對方、逐則編輯時） */
    if (!sent && avatars) avatar(p, m, x, y + b.height - AVATAR);
    /* 時間、已讀：自己的在泡泡左邊、對方的在右邊 */
    const metas = [sent && m.read ? S.chatRead : '', m.time.trim()].filter(Boolean);
    if (metas.length) {
      const mw = Math.max(
        ...metas.map((t) => Array.from(t).reduce((a, ch) => a + metaMeasure(ch), 0)),
      );
      const mh = rowHeight(meta);
      metas.forEach((t, i) => {
        const my = y + b.height - mh * (metas.length - i);
        const rows = p.flowPlain(t, meta, mw + 2, sent ? 'right' : 'left');
        p.drawRows(rows.slice(0, 1), sent ? bx - 6 - mw - 2 : bx + b.width + 6, my, meta);
      });
    }
    y += b.height + 10;
    prev = m;
    void top0;
  }
}

function avatar(p: Painter, m: ChatMessage, x: number, y: number): void {
  const { ctx } = p;
  ctx.save();
  ctx.beginPath();
  ctx.arc(x + AVATAR / 2, y + AVATAR / 2, AVATAR / 2, 0, Math.PI * 2);
  ctx.fillStyle = m.color;
  ctx.fill();
  const initial = Array.from(m.name.trim())[0] ?? '';
  if (initial) {
    ctx.font = fontOf({ family: p.font.family, weight: p.font.bold, size: 13 });
    ctx.fillStyle = luminance(m.color) > 0.6 ? '#000000' : '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(initial.toUpperCase(), x + AVATAR / 2, y + AVATAR / 2 + 0.5);
  }
  ctx.restore();
}

/** 損壞的泡泡：幾條錯開的雜訊線 */
function glitchBubble(
  ctx: Ctx,
  m: ChatMessage,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
): void {
  const r = createRandom(`glitch-${m.id}-${m.text.length}`);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = rgba(color.startsWith('#') ? color : '#ffffff', 0.18 + r.next() * 0.2);
    ctx.fillRect(
      x + r.next() * w * 0.5,
      y + r.next() * h,
      w * (0.2 + r.next() * 0.5),
      1 + r.next() * 1.5,
    );
  }
  ctx.restore();
}

function inputBar(
  p: Painter,
  c: ChatSettings,
  pal: ChatPalette,
  inner: Region,
  top: number,
  hgt: number,
): void {
  const { ctx } = p;
  const x = inner.x + 14;
  const w = inner.w - 28;
  ctx.beginPath();
  roundRectPath(ctx, x, top, w, hgt, hgt / 2);
  ctx.fillStyle = pal.input;
  ctx.fill();
  const st = p.style({ size: 13, lineHeight: 1.3, color: pal.meta });
  const rows = p.flowPlain(c.input, st, w - 32).slice(0, 1);
  p.drawRows(rows, x + 16, top + (hgt - rowHeight(st)) / 2, st);
}

/* ---------- 裂痕與雜訊 ---------- */

/** 畫面裂痕：從撞擊點往外的裂紋與分岔、撞擊點周圍的蛛網 */
function crack(ctx: Ctx, c: ChatSettings, inner: Region, scale: number): void {
  const r = createRandom(c.seed * 31 + 7);
  const k = c.crack / 100;
  const ix = inner.x + inner.w * (0.25 + r.next() * 0.5);
  const iy = inner.y + inner.h * (0.2 + r.next() * 0.5);
  const diag = Math.hypot(inner.w, inner.h);
  const paths: [number, number][][] = [];
  const main = 4 + Math.round(k * 10);
  const grow = (x0: number, y0: number, ang: number, len: number, depth: number) => {
    const pts: [number, number][] = [[x0, y0]];
    let x = x0;
    let y = y0;
    let a = ang;
    let left = len;
    while (left > 0) {
      const seg = Math.min(left, 10 + r.next() * 30);
      a += r.signed() * 0.35;
      x += Math.cos(a) * seg;
      y += Math.sin(a) * seg;
      pts.push([x, y]);
      left -= seg;
      if (depth < 2 && r.next() < 0.18 * (0.5 + k))
        grow(x, y, a + r.signed() * 1.1, left * (0.3 + r.next() * 0.4), depth + 1);
    }
    paths.push(pts);
  };
  for (let i = 0; i < main; i++)
    grow(
      ix,
      iy,
      (i / main) * Math.PI * 2 + r.signed() * 0.4,
      diag * (0.12 + k * (0.25 + r.next() * 0.45)),
      0,
    );
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  for (const [color, width] of [
    ['rgba(0, 0, 0, 0.35)', 2.2],
    ['rgba(255, 255, 255, 0.8)', 0.9],
  ] as const) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    for (const pts of paths)
      pts.forEach(([x, y], i) => {
        if (i) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
      });
    /* 蛛網 */
    const rings = 1 + Math.round(k * 2);
    for (let j = 1; j <= rings; j++) {
      const rad = 8 + j * (8 + k * 10);
      ctx.moveTo(ix + rad, iy);
      for (let a = 0; a <= 12; a++) {
        const t = (a / 12) * Math.PI * 2;
        const rr = rad * (0.85 + r.next() * 0.3);
        ctx.lineTo(ix + Math.cos(t) * rr, iy + Math.sin(t) * rr);
      }
    }
    ctx.stroke();
  }
  /* 撞擊點的白霧 */
  const g = ctx.createRadialGradient(ix, iy, 0, ix, iy, 10 + k * 14);
  g.addColorStop(0, 'rgba(255, 255, 255, 0.55)');
  g.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(ix - 30, iy - 30, 60, 60);
  ctx.restore();
  void scale;
}

/** 液晶雜訊：彩色的直線、錯位的橫條、雜點 */
function lcdNoise(ctx: Ctx, c: ChatSettings, inner: Region, scale: number): void {
  const r = createRandom(c.seed * 31 + 11);
  const k = c.noise / 100;
  const colors = ['#00ff66', '#ff00aa', '#00ccff', '#ffffff', '#ffee00'];
  ctx.save();
  /* 錯位的橫條：把那一條畫面往旁邊挪 */
  const bands = Math.round(k * 5);
  for (let i = 0; i < bands; i++) {
    const by = inner.y + r.next() * inner.h;
    const bh = 2 + r.next() * 10;
    const dx = r.signed() * (4 + k * 18);
    const sx = Math.round(inner.x * scale);
    const sy = Math.round(by * scale);
    const sw = Math.round(inner.w * scale);
    const sh = Math.max(1, Math.round(bh * scale));
    try {
      ctx.drawImage(ctx.canvas as CanvasImageSource, sx, sy, sw, sh, inner.x + dx, by, inner.w, bh);
    } catch {
      /* 畫布不能讀時略過 */
    }
    ctx.fillStyle = rgba(r.pick(colors), 0.12 + r.next() * 0.15);
    ctx.fillRect(inner.x, by, inner.w, bh);
  }
  /* 直線（壞掉的像素行） */
  const lines = Math.round(k * 6);
  for (let i = 0; i < lines; i++) {
    ctx.fillStyle = rgba(r.pick(colors), 0.35 + r.next() * 0.45);
    const lx = inner.x + r.next() * inner.w;
    const top = r.next() < 0.5 ? inner.y : inner.y + r.next() * inner.h * 0.5;
    ctx.fillRect(lx, top, 1 + Math.round(r.next() * 2), inner.y + inner.h - top);
  }
  /* 雜點 */
  const dots = Math.round((k * inner.w * inner.h) / 60);
  for (let i = 0; i < dots; i++) {
    ctx.fillStyle = r.next() < 0.5 ? 'rgba(255, 255, 255, 0.35)' : 'rgba(0, 0, 0, 0.35)';
    ctx.fillRect(inner.x + r.next() * inner.w, inner.y + r.next() * inner.h, 1, 1);
  }
  ctx.restore();
}

/** 簡訊的演出要的字 */
export function chatFontNeeds(
  h: Handout,
  spec: FontSpec,
): { family: string; weight: number; text: string }[] {
  const c = h.chat;
  if (!c) return [];
  const regular: string[] = [c.sub, c.input];
  const bold: string[] = [c.time];
  if (c.signal === 'none') bold.push(S.chatNoService);
  for (const m of chatMessages(h)) {
    regular.push(m.time, m.text);
    if (m.side === 'system') regular.push(m.text);
    if (m.corrupt) regular.push(garbledOf(m));
    if (m.recalled) regular.push(S.chatRecalledOther, S.chatRecalledSelf);
    if (c.list && m.name.trim()) {
      regular.push(m.name);
      bold.push(Array.from(m.name.trim())[0]?.toUpperCase() ?? '');
    }
    if (m.read) regular.push(S.chatRead);
    if (m.corrupt || m.recalled) bold.push(S.chatBadgeDecoded, S.chatBadgeRestored);
  }
  const out: { family: string; weight: number; text: string }[] = [];
  const reg = regular.join('');
  const bo = bold.join('');
  if (reg.trim()) out.push({ family: spec.family, weight: spec.regular, text: reg });
  if (bo.trim()) out.push({ family: spec.family, weight: spec.bold, text: bo });
  return out;
}
