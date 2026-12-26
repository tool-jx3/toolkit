/** 面板裡的字與格子排在哪裡（純計算；量字寬由外面給） */
import { layoutRich, type RichDoc, type RichLine } from '@/core/richtext';
import type { FrameId, Page, PopupDoc, RatioId } from './model';

export type FontRole = 'title' | 'body' | 'code';
export type Ink = 'ink' | 'main' | 'alert' | 'dim' | 'base';
export type Measure = (role: FontRole, text: string, size: number, bold: boolean) => number;
export type Item =
  | {
      kind: 'text';
      x: number;
      /** 字的中線 */
      y: number;
      text: string;
      role: FontRole;
      size: number;
      ink: Ink;
      bold: boolean;
      align: 'left' | 'center' | 'right';
      /** 第幾行打出來（0＝一開始就在） */
      order: number;
    }
  | { kind: 'rule'; x: number; y: number; w: number; strong: boolean; order: number }
  | { kind: 'dot'; x: number; y: number; r: number; ink: Ink; order: number }
  | { kind: 'row'; x: number; y: number; w: number; h: number; order: number }
  | { kind: 'slot'; x: number; y: number; w: number; h: number; order: number }
  | {
      kind: 'button';
      x: number;
      y: number;
      w: number;
      h: number;
      text: string;
      size: number;
      strong: boolean;
      order: number;
    }
  | { kind: 'bar'; x: number; y: number; w: number; h: number; order: number };
export interface Layout {
  w: number;
  h: number;
  /** 一單位（設計寬度 720） */
  u: number;
  items: Item[];
  /** 要打出來的字有幾行 */
  lines: number;
}

/** 內容離外框多遠；bar＝上面那一條的高度（小標放在裡面） */
export const INSETS: Record<
  FrameId,
  { left: number; right: number; top: number; bottom: number; bar?: number; barLeft?: number }
> = {
  cut: { left: 48, right: 48, top: 44, bottom: 44 },
  window: { left: 44, right: 44, top: 84, bottom: 40, bar: 52, barLeft: 44 },
  bracket: { left: 50, right: 50, top: 48, bottom: 48 },
  tab: { left: 46, right: 46, top: 88, bottom: 42, bar: 54, barLeft: 46 },
  double: { left: 56, right: 56, top: 54, bottom: 54 },
  notch: { left: 50, right: 50, top: 60, bottom: 58 },
  hex: { left: 78, right: 78, top: 48, bottom: 48 },
  bars: { left: 40, right: 40, top: 86, bottom: 56, bar: 54, barLeft: 40 },
  glass: { left: 48, right: 48, top: 46, bottom: 46 },
  circuit: { left: 64, right: 64, top: 58, bottom: 58 },
  warn: { left: 46, right: 46, top: 100, bottom: 76 },
  scope: { left: 66, right: 50, top: 50, bottom: 66 },
};
const RATIO: Record<Exclude<RatioId, 'auto'>, number> = {
  '3:4': 4 / 3,
  '1:1': 1,
  '4:3': 3 / 4,
  '16:9': 9 / 16,
  '9:16': 16 / 9,
};

/** `**粗體**` 變成主色的粗體；行首的 ! 是警告、# 是小標、- 是項目、--- 是分隔線 */
export type LineRole = 'plain' | 'alert' | 'head' | 'item' | 'rule';
export function parseBody(body: string): { role: LineRole; line: RichLine }[] {
  return body
    .replace(/\s+$/, '')
    .split('\n')
    .map((raw) => {
      const text = raw.trimEnd();
      if (/^-{3,}$/.test(text)) return { role: 'rule' as const, line: { runs: [] } };
      const m = /^([!！#＃-])\s*(?=\S)/.exec(text);
      const role: LineRole = !m
        ? 'plain'
        : '!！'.includes(m[1]!)
          ? 'alert'
          : m[1] === '-'
            ? 'item'
            : 'head';
      const runs = text
        .slice(m?.[0].length ?? 0)
        .split(/\*\*(.+?)\*\*/)
        .map((t, i) => ({ text: t, bold: i % 2 === 1, color: '' }))
        .filter((r) => r.text);
      return { role, line: { runs } };
    });
}
export const rowsOf = (rows: string): { name: string; value: string }[] =>
  rows
    .split('\n')
    .map((r) => r.trim())
    .filter(Boolean)
    .map((r) => {
      const at = r.search(/[：:]/);
      return at < 0
        ? { name: '', value: r }
        : { name: r.slice(0, at).trim(), value: r.slice(at + 1).trim() };
    });
export const buttonsOf = (text: string): string[] =>
  text
    .split(/[｜|]/)
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, 4);

function arrange(
  p: Page,
  d: Pick<PopupDoc, 'frame' | 'width'>,
  measure: Measure,
  scale: number,
  fixed: number | null,
): Layout {
  const W = d.width;
  const u = W / 720;
  const s = u * scale;
  const inset = INSETS[d.frame];
  const left = inset.left * u;
  const right = W - inset.right * u;
  const wide = right - left;
  const items: Item[] = [];
  let order = 0;
  let y = inset.top * u;
  const text = (
    o: Pick<Extract<Item, { kind: 'text' }>, 'text' | 'x' | 'y' | 'role' | 'size'> &
      Partial<Extract<Item, { kind: 'text' }>>,
  ) => items.push({ kind: 'text', ink: 'ink', bold: false, align: 'left', order: 0, ...o });
  /** 把一段字折成好幾行，回傳用掉的高度 */
  const flow = (
    line: RichLine,
    o: {
      x: number;
      y: number;
      w: number;
      role: FontRole;
      size: number;
      ink: Ink;
      lead: number;
      typed: boolean;
    },
  ): number => {
    const doc: RichDoc = { lines: [line] };
    const rows = layoutRich(doc, {
      width: o.w,
      wrap: 'word',
      advance: (ch, bold) => measure(o.role, ch, o.size, bold),
    });
    rows.forEach((row, i) => {
      if (o.typed) order++;
      let x = o.x;
      for (const run of row.runs) {
        text({
          text: run.text,
          x,
          y: o.y + (i + 0.5) * o.size * o.lead,
          role: o.role,
          size: o.size,
          bold: run.bold,
          ink: run.bold && o.ink === 'ink' ? 'main' : o.ink,
          order: o.typed ? order : 0,
        });
        x += run.width;
      }
    });
    return rows.length * o.size * o.lead;
  };
  const plain = (t: string): RichLine => ({ runs: [{ text: t, bold: false, color: '' }] });
  /** 一行放不下就縮小 */
  const shrinkTo = (role: FontRole, t: string, size: number, room: number) =>
    size * Math.min(1, room / Math.max(1, measure(role, t, size, false)));

  const tag = p.tag.trim();
  if (tag) {
    if (inset.bar) {
      const room = W * (d.frame === 'tab' ? 0.44 : 0.62);
      text({
        text: tag,
        x: (inset.barLeft ?? inset.left) * u,
        y: (inset.bar / 2) * u,
        role: 'code',
        size: shrinkTo('code', tag, 21 * u, room),
        ink: d.frame === 'bars' ? 'base' : 'main',
      });
    } else {
      const size = shrinkTo('code', tag, 20 * s, wide * 0.92);
      items.push({ kind: 'dot', x: left + 5 * s, y: y + 10 * s, r: 5 * s, ink: 'main', order: 0 });
      text({ text: tag, x: left + 20 * s, y: y + 10 * s, role: 'code', size, ink: 'main' });
      y += 34 * s;
    }
  }
  if (p.title.trim()) {
    /* 稍微長一點的標題縮小成一行，再長就換行 */
    const one = 46 * s;
    const long = measure('title', p.title.trim(), one, false);
    const size = long > wide ? Math.max(one * 0.72, (one * wide) / long - 0.5) : one;
    y += flow(plain(p.title.trim()), {
      x: left,
      y,
      w: wide,
      role: 'title',
      size,
      ink: 'ink',
      lead: 1.28,
      typed: false,
    });
    y += 8 * s;
    items.push({ kind: 'rule', x: left, y, w: wide, strong: true, order: 0 });
    y += 22 * s;
  } else if (tag && !inset.bar) y += 4 * s;

  /* 圖與資料列：兩個都有時左右並排 */
  const rows = rowsOf(p.rows);
  const hasSlot = p.slot !== 'none';
  const slotAt = items.length;
  if (hasSlot || rows.length) {
    const top = y;
    const sideBySide = hasSlot && rows.length > 0;
    /* 字縮小時圖也跟著小，橫的比例才不會被圖撐高、字越縮越小 */
    const sw = sideBySide ? Math.min(wide * 0.4, 236 * s) : wide;
    const gap = 22 * s;
    const x = sideBySide ? left + sw + gap : left;
    const w = right - x;
    const size = 22 * s;
    let ry = top;
    for (const r of rows) {
      const nameW = r.name
        ? Math.min(w * 0.42, measure('body', r.name, size * 0.82, false) + 18 * s)
        : 0;
      const at = items.length;
      const o0 = order;
      const high = flow(plain(r.value || '—'), {
        x: x + nameW + 12 * s,
        y: ry + 8 * s,
        w: Math.max(size * 2, w - nameW - 24 * s),
        role: 'body',
        size,
        ink: 'ink',
        lead: 1.4,
        typed: true,
      });
      const h = high + 16 * s;
      const first = Math.min(order, o0 + 1);
      items.splice(at, 0, { kind: 'row', x, y: ry, w, h: h - 5 * s, order: first });
      if (r.name)
        text({
          text: r.name,
          x: x + 12 * s,
          y: ry + 8 * s + size * 0.7,
          role: 'body',
          size: shrinkTo('body', r.name, size * 0.82, nameW - 8 * s),
          ink: 'main',
          order: first,
        });
      ry += h;
    }
    const sh = sideBySide ? Math.max(ry - top - 5 * s, sw * 0.86) : hasSlot ? sw * 0.5 : 0;
    if (hasSlot) items.splice(slotAt, 0, { kind: 'slot', x: left, y: top, w: sw, h: sh, order: 0 });
    y = Math.max(ry, top + sh) + 22 * s;
  }

  if (p.body.trim()) {
    const size = 25 * s;
    for (const { role, line } of parseBody(p.body)) {
      if (role === 'rule') {
        order++;
        items.push({ kind: 'rule', x: left, y: y + 12 * s, w: wide, strong: false, order });
        y += 26 * s;
      } else if (!line.runs.length) y += size * 0.75;
      else if (role === 'head') {
        y += 4 * s;
        y += flow(line, {
          x: left,
          y,
          w: wide,
          role: 'title',
          size: size * 1.08,
          ink: 'main',
          lead: 1.5,
          typed: true,
        });
      } else {
        const inner = role === 'item' ? 24 * s : 0;
        if (role === 'item')
          items.push({
            kind: 'dot',
            x: left + 8 * s,
            y: y + size * 0.8,
            r: 4 * s,
            ink: 'main',
            order: order + 1,
          });
        y += flow(line, {
          x: left + inner,
          y,
          w: wide - inner,
          role: 'body',
          size,
          ink: role === 'alert' ? 'alert' : 'ink',
          lead: 1.6,
          typed: true,
        });
      }
    }
    y += 14 * s;
  }

  /* 按鈕與最下面的小字：固定比例時靠下 */
  const buttons = buttonsOf(p.buttons);
  const foot = p.foot.trim();
  const tail = (buttons.length ? 74 * s : 0) + (foot ? 30 * s : 0);
  const need = y + tail + inset.bottom * u;
  const h = fixed ?? Math.max(W * 0.3, need);
  let ty = Math.max(y, h - inset.bottom * u - tail);
  if (buttons.length) {
    order++;
    const gap = 16 * s;
    const bw = (wide - gap * (buttons.length - 1)) / buttons.length;
    ty += 8 * s;
    buttons.forEach((t, i) => {
      items.push({
        kind: 'button',
        x: left + i * (bw + gap),
        y: ty,
        w: bw,
        h: 52 * s,
        text: t,
        size: shrinkTo('body', t, 24 * s, bw - 24 * s),
        strong: i === 0,
        order,
      });
    });
    ty += 66 * s;
  }
  if (foot) {
    const size = shrinkTo('code', foot, 17 * s, wide * 0.6);
    text({ text: foot, x: left, y: ty + 18 * s, role: 'code', size, ink: 'dim' });
    items.push({
      kind: 'bar',
      x: right - wide * 0.28,
      y: ty + 13 * s,
      w: wide * 0.28,
      h: 10 * s,
      order: 0,
    });
  }
  return { w: W, h: Math.round(need > h ? need : h), u, items, lines: order };
}

/** 固定比例放不下時字縮小；縮到最小還是放不下就讓面板變高，字不會被切掉 */
export function layoutPanel(
  p: Page,
  d: Pick<PopupDoc, 'frame' | 'width' | 'ratio' | 'size'>,
  measure: Measure,
): Layout {
  const k = d.size / 100;
  if (d.ratio === 'auto') return arrange(p, d, measure, k, null);
  const h = d.width * RATIO[d.ratio];
  for (let s = k; s > 0.42; s *= 0.94) {
    const l = arrange(p, d, measure, s, h);
    if (l.h <= Math.round(h)) return l;
  }
  return arrange(p, d, measure, 0.42, h);
}
