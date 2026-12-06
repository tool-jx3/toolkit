/**
 * 說明文字的排版（規格 3.3）：文字與圖示（關鍵字、硬幣）排在同一行、超過寬度換行。
 * - 中日韓的字一個字一個單位，英文以單字為單位（比一整行長才從中間斷）；
 * - 句讀與閉括號不放在行首（留在上一行，可以稍微超出）；行首的空白拿掉；
 * - 關鍵字的圖示和它後面的第一個字黏在一起（不會圖示在行尾、名字在下一行）。
 * 量字寬由呼叫端傳入，Node 也能測。
 */
import { keywordIndex, type MarkContext, parseMarks, resolveMark } from './markup';
import type { IconRef } from './model';

export type InlineIcon =
  | { kind: 'ref'; ref: IconRef; fallbackShape: string | null; color: string }
  | { kind: 'coin'; n: number };

export interface TextStyle {
  color: string | null;
  bold: boolean;
  underline: boolean;
}

export type Unit =
  | ({
      t: 'text';
      text: string;
      w: number;
      space: boolean;
      noStart: boolean;
      glue: boolean;
    } & TextStyle)
  | { t: 'icon'; icon: InlineIcon; w: number; glue: boolean }
  | { t: 'br' };

export type MeasureFn = (text: string, bold: boolean) => number;

export interface PlacedUnit {
  x: number;
  unit: Exclude<Unit, { t: 'br' }>;
}

export interface LaidLine {
  units: PlacedUnit[];
  width: number;
}

const WIDE = /[⺀-鿿　-〿가-힯豈-﫿︰-﹏＀-￯]/;
/** 不放在行首的字 */
export const NO_LINE_START = new Set([...'，。、！？：；）」』】》〉〕｝,.!?:;)]}%％…‥—～ー']);

/** 一段文字切成單位：中日韓逐字、英文以單字、空白各自一個 */
export function textUnits(text: string, style: TextStyle, measure: MeasureFn): Unit[] {
  const out: Unit[] = [];
  let word = '';
  const push = (s: string, space = false) => {
    out.push({
      t: 'text',
      text: s,
      w: measure(s, style.bold),
      space,
      noStart: [...s].length === 1 && NO_LINE_START.has(s),
      glue: false,
      ...style,
    });
  };
  const flush = () => {
    if (word) push(word);
    word = '';
  };
  for (const ch of text) {
    if (ch === ' ' || ch === '\t') {
      flush();
      push(' ', true);
    } else if (WIDE.test(ch) || NO_LINE_START.has(ch)) {
      flush();
      push(ch);
    } else word += ch;
  }
  flush();
  return out;
}

export interface DescStyle {
  /** 一般文字的顏色（null＝畫的時候的預設色） */
  color: string | null;
  /** 圖示的寬度（含右邊的間隔） */
  iconWidth: number;
  /** 預設的關鍵字顏色 */
  keywordColor: string;
  /** 素材包的狀態效果用的顏色 */
  packColor: string;
}

/**
 * 說明文字（含 [名字] 標記）→ 排版單位。
 * - 硬幣：圖示（沒有字）；
 * - 關鍵字：圖示（有的話）＋名字（關鍵字的顏色，有圖示時加底線）；
 * - 素材包的狀態效果：圖示＋名字；
 * - 找不到的標記照原樣。
 */
export function descUnits(
  desc: string,
  ctx: MarkContext,
  style: DescStyle,
  measure: MeasureFn,
  packStatusIcon: (key: string) => IconRef | null = (k) => `pack:${k}`,
  keywordIcon: (kw: { icon: IconRef; name: string }) => IconRef | null = (k) => k.icon || null,
): Unit[] {
  const out: Unit[] = [];
  const plain: TextStyle = { color: style.color, bold: false, underline: false };
  const index = keywordIndex(ctx.keywords);
  for (const tok of parseMarks(desc)) {
    if (tok.kind === 'newline') {
      out.push({ t: 'br' });
      continue;
    }
    if (tok.kind === 'text') {
      out.push(...textUnits(tok.text, plain, measure));
      continue;
    }
    const r = resolveMark(tok.name, ctx, index);
    if (!r) {
      out.push(...textUnits(tok.raw, plain, measure));
      continue;
    }
    if (r.kind === 'coin') {
      out.push({ t: 'icon', icon: { kind: 'coin', n: r.n }, w: style.iconWidth, glue: false });
      continue;
    }
    const name = r.kind === 'keyword' ? r.keyword.name : r.status.name;
    const color = r.kind === 'keyword' ? r.keyword.color : style.packColor;
    const icon = r.kind === 'keyword' ? keywordIcon(r.keyword) : packStatusIcon(r.status.key);
    if (icon)
      out.push({
        t: 'icon',
        icon: { kind: 'ref', ref: icon, fallbackShape: null, color },
        w: style.iconWidth,
        glue: true,
      });
    out.push(...textUnits(name, { color, bold: false, underline: !!icon }, measure));
  }
  return out;
}

/** 比一整行還寬的英文單字拆成一個字一個單位 */
function splitWide(units: readonly Unit[], maxWidth: number, measure: MeasureFn): Unit[] {
  const out: Unit[] = [];
  for (const u of units) {
    if (u.t === 'text' && !u.space && u.w > maxWidth && [...u.text].length > 1) {
      for (const ch of u.text)
        out.push({ ...u, text: ch, w: measure(ch, u.bold), noStart: NO_LINE_START.has(ch) });
    } else out.push(u);
  }
  return out;
}

/** 排成好幾行（maxWidth 以內；不能斷的地方可以稍微超出） */
export function layoutUnits(
  units: readonly Unit[],
  maxWidth: number,
  measure: MeasureFn,
): LaidLine[] {
  const lines: LaidLine[] = [];
  let cur: Exclude<Unit, { t: 'br' }>[] = [];
  let width = 0;
  const finish = () => {
    while (
      cur.length &&
      cur[cur.length - 1].t === 'text' &&
      (cur[cur.length - 1] as { space: boolean }).space
    ) {
      width -= cur[cur.length - 1].w;
      cur.pop();
    }
    let x = 0;
    lines.push({
      units: cur.map((unit) => {
        const p = { x, unit };
        x += unit.w;
        return p;
      }),
      width: Math.max(0, width),
    });
    cur = [];
    width = 0;
  };
  for (const u of splitWide(units, maxWidth, measure)) {
    if (u.t === 'br') {
      finish();
      continue;
    }
    const isSpace = u.t === 'text' && u.space;
    if (isSpace && !cur.length && lines.length && !lines[lines.length - 1].units.length) continue;
    if (isSpace && !cur.length) continue;
    if (cur.length && width + u.w > maxWidth) {
      if (isSpace) {
        finish();
        continue;
      }
      if (u.t === 'text' && u.noStart) {
        cur.push(u);
        width += u.w;
        continue;
      }
      /* 黏在一起的（圖示＋名字的第一個字）一起換到下一行 */
      const carry: Exclude<Unit, { t: 'br' }>[] = [];
      while (cur.length > 1 && cur[cur.length - 1].glue) {
        const last = cur.pop() as Exclude<Unit, { t: 'br' }>;
        width -= last.w;
        carry.unshift(last);
      }
      finish();
      for (const c of carry) {
        cur.push(c);
        width += c.w;
      }
    }
    cur.push(u);
    width += u.w;
  }
  if (cur.length || !lines.length || units[units.length - 1]?.t === 'br') finish();
  /* 結尾的換行不多留一行空白 */
  while (lines.length > 1 && !lines[lines.length - 1].units.length) lines.pop();
  return lines;
}
