/** 排版：量每一題多高、分頁、畫出來 */
import { estimateTextWidth, type Picture, type Shape, wrapEstimated } from '@/core/vector';
import {
  type Bitmap,
  circle,
  coverImage,
  fitSize,
  lightness,
  line,
  mix,
  path,
  rect,
  shadow,
  text,
} from '@/core/vector/kit';
import { LOOKS, type Look } from './looks';
import type { Item, PageSize, QaDoc } from './model';

export const W = 1200;
const HEIGHT: Record<PageSize, number> = { auto: 9000, square: 1200, post: 1500, a4: 1697 };
const BOTTOM = 84;
export interface Faces {
  /** 兩位的照片；沒有就是 null */
  photos: readonly (Bitmap | null)[];
}
interface Block {
  h: number;
  draw: (x: number, y: number) => Shape[];
}
const clean = (t: string) => t.replace(/[ \t]+\n/g, '\n').trim();
const wrap = (t: string, size: number, w: number): string[] =>
  clean(t)
    .split('\n')
    .flatMap((r) => (r.trim() ? wrapEstimated(r, size, w) : ['']));
/** 放在底色上看得清楚的字色 */
const readable = (c: string, dark: boolean) =>
  dark
    ? mix(c, '#ffffff', lightness(c) < 0.55 ? 0.5 : 0.1)
    : mix(c, '#000000', lightness(c) > 0.6 ? 0.45 : 0.1);
const isDark = (l: Look) => lightness(l.ink) > 0.6;
const nameOf = (d: QaDoc, i: 0 | 1) => d.people[i].name.trim() || (d.two ? `第 ${i + 1} 位` : '');

/** 圓的、方的小照片 */
function avatar(f: Faces, d: QaDoc, i: 0 | 1, x: number, y: number, s: number): Shape[] {
  const b = f.photos[i];
  const c = d.people[i].color;
  if (!b)
    return [
      circle(x + s / 2, y + s / 2, s / 2, { fill: c }),
      text([...nameOf(d, i)][0] ?? '？', x + s / 2, y + s / 2 + 1, s * 0.46, {
        anchor: 'middle',
        fill: '#ffffff',
        weight: 800,
      }),
    ];
  return [
    {
      type: 'group',
      x,
      y,
      clip: `M0 ${s / 2}a${s / 2} ${s / 2} 0 1 0 ${s} 0a${s / 2} ${s / 2} 0 1 0 ${-s} 0z`,
      items: [rect(0, 0, s, s, { fill: mix(c, '#ffffff', 0.7) }), top(b, 0, 0, s, s)],
    },
    circle(x + s / 2, y + s / 2, s / 2, { stroke: c, width: Math.max(2, s * 0.04) }),
  ];
}
/** 直的立繪取上面（臉在上面），其他置中 */
function top(b: Bitmap, x: number, y: number, w: number, h: number): Shape {
  const s = coverImage(b, x, y, w, h);
  if (s.type !== 'image' || !s.crop || b.height < b.width * 1.15) return s;
  return { ...s, crop: { ...s.crop, y: Math.min(b.height - s.crop.h, b.height * 0.03) } };
}

/* ---------- 一題 ---------- */
interface Env {
  d: QaDoc;
  l: Look;
  f: Faces;
  accent: string;
  blank: boolean;
  /** 字的倍率（這一題太長時會縮小） */
  k: number;
}
const answersOf = (e: Env, it: Item) =>
  (e.d.two ? ([0, 1] as const) : ([0] as const)).map((who) => ({
    who,
    t: e.blank ? '' : clean(it.a[who]),
  }));
/** 題號、題目、回答一段接一段 */
function listBlock(e: Env, it: Item, n: number, w: number): Block {
  const { l, d, accent } = e;
  const pad = l.pad;
  const inner = w - pad * 2;
  const cards = l.layout === 'cards';
  const qs = (cards ? 29 : 35) * e.k;
  const as = (cards ? 27 : 32) * e.k;
  const indent = d.number ? qs * (l === LOOKS.game ? 2.1 : 1.85) : 0;
  const q = wrap(it.q || '（還沒寫題目）', qs, inner - indent - qs * 0.4);
  const qh = qs * 1.42;
  const ah = as * 1.62;
  const parts: { y: number; draw: (x: number, y: number) => Shape[] }[] = [];
  let y = pad + (cards ? 8 : 0);
  const qy = y;
  y += q.length * qh + as * 0.42;
  const left = cards || l.pad ? 0 : indent;
  /* 兩個人的名字佔一樣寬，回答才對得齊 */
  const tag = d.two
    ? Math.min(
        inner * 0.3,
        Math.max(
          as * 3.2,
          ...[0, 1].map((i) => estimateTextWidth(nameOf(d, i as 0 | 1), as * 0.82) + as * 0.9),
        ),
      )
    : 0;
  for (const { who, t } of answersOf(e, it)) {
    const own = readable(d.people[who].color, isDark(l));
    const name = nameOf(d, who);
    const rows = t ? wrap(t, as, inner - left - tag) : null;
    const count = rows?.length ?? (d.two ? 1 : 2);
    const at = y;
    parts.push({
      y: at,
      draw: (x, yy) => [
        ...(d.two
          ? [
              text(name, x + left, yy + ah / 2, fitSize(name, as * 0.82, tag - as * 0.5, 9), {
                fill: own,
                weight: 800,
                family: l.qFamily,
              }),
            ]
          : []),
        ...(rows
          ? rows.map((r, i) =>
              text(r, x + left + tag, yy + ah * (i + 0.5), as, { fill: l.ink, family: l.family }),
            )
          : Array.from({ length: count }, (_, i) =>
              line(x + left + tag, yy + ah * (i + 0.92), x + inner, yy + ah * (i + 0.92), {
                stroke: l.rule,
                width: 2,
                dash: [2, 8],
                cap: 'round',
              }),
            )),
      ],
    });
    y += count * ah + (d.two ? as * 0.25 : 0);
  }
  const h = y + pad;
  return {
    h,
    draw: (x, y0) => [
      ...(l.box?.(x, y0, w, h, n - 1, accent) ?? []),
      ...(d.number ? l.mark(n, x + pad, y0 + qy + qh / 2, qs, accent) : []),
      ...q.map((r, i) =>
        text(r, x + pad + indent, y0 + qy + qh * (i + 0.5), qs, {
          fill:
            l.layout === 'list' && l !== LOOKS.typed && l !== LOOKS.magazine && l !== LOOKS.file
              ? readable(accent, isDark(l))
              : l.ink,
          weight: l.qWeight,
          family: l.qFamily,
        }),
      ),
      ...parts.flatMap((p) => p.draw(x + pad, y0 + p.y)),
    ],
  };
}
/** 聊天：題目在中間，回答是左右的泡泡 */
function chatBlock(e: Env, it: Item, n: number, w: number): Block {
  const { l, d, f } = e;
  const s = 32 * e.k;
  const ah = s * 1.5;
  const pad = s * 0.75;
  const q = wrap(`${d.number ? `Q${n}　` : ''}${it.q || '（還沒寫題目）'}`, s * 0.92, w * 0.74);
  const qh = s * 1.4;
  const qBox = q.length * qh + pad;
  const qw = Math.max(...q.map((r) => estimateTextWidth(r, s * 0.92))) + pad * 2.4;
  let y = qBox + s * 0.7;
  const face = 74;
  const bubbles = answersOf(e, it).map(({ who, t }) => {
    /* 一個人時都在右邊；兩個人時第一位在左邊 */
    const right = !d.two || who === 1;
    const rows = t ? wrap(t, s, w * 0.6) : ['　　　　　　　　'];
    const bw = Math.max(...rows.map((r) => estimateTextWidth(r, s))) + pad * 2.2;
    const label = nameOf(d, who) ? s * 1.05 : 0;
    const bh = rows.length * ah + pad;
    const at = y;
    y += label + Math.max(bh, face - label) + s * 0.6;
    return { who, right, rows, bw, bh, label, at, empty: !t };
  });
  return {
    h: y,
    draw: (x, y0) => [
      rect(x + (w - qw) / 2, y0, qw, qBox, {
        fill: '#33485a',
        opacity: 0.72,
        radius: qBox > qh * 1.9 ? 24 : qBox / 2,
      }),
      ...q.map((r, i) =>
        text(r, x + w / 2, y0 + pad / 2 + qh * (i + 0.5), s * 0.92, {
          anchor: 'middle',
          fill: '#ffffff',
          weight: 600,
          family: l.qFamily,
        }),
      ),
      ...bubbles.flatMap((b): Shape[] => {
        const yy = y0 + b.at;
        const bx = b.right ? x + w - face - 18 - b.bw : x + face + 18;
        const c = b.right
          ? mix(d.two ? d.people[b.who].color : e.accent, '#ffffff', 0.62)
          : '#ffffff';
        const by = yy + b.label;
        const tail = b.right
          ? `M${bx + b.bw - 8} ${by + 14}l20 -4l-14 22z`
          : `M${bx + 8} ${by + 14}l-20 -4l14 22z`;
        return [
          ...avatar(f, d, b.who, b.right ? x + w - face : x, yy, face),
          ...(b.label
            ? [
                text(nameOf(d, b.who), b.right ? bx + b.bw : bx, yy + b.label * 0.38, s * 0.72, {
                  anchor: b.right ? 'end' : 'start',
                  fill: l.soft,
                  weight: 700,
                }),
              ]
            : []),
          path(tail, { fill: c }),
          rect(bx, by, b.bw, b.bh, { fill: c, radius: 24 }),
          ...b.rows.map((r, i) =>
            text(r, bx + pad * 1.1, by + pad / 2 + ah * (i + 0.5), s, {
              fill: l.ink,
              family: l.family,
            }),
          ),
          ...(b.empty
            ? [
                line(bx + pad, by + b.bh * 0.7, bx + b.bw - pad, by + b.bh * 0.7, {
                  stroke: l.rule,
                  width: 2,
                  dash: [2, 8],
                  cap: 'round',
                }),
              ]
            : []),
        ];
      }),
    ],
  };
}

/* ---------- 開頭 ---------- */
function photoFrame(
  l: Look,
  b: Bitmap,
  c: string,
  x: number,
  y: number,
  w: number,
  h: number,
  tilt: number,
): Shape[] {
  if (l.photo === 'round') {
    const s = Math.min(w, h);
    const [ox, oy] = [x + (w - s) / 2, y + (h - s) / 2];
    return [
      circle(ox + s / 2, oy + s / 2, s / 2 + 8, { fill: '#ffffff', opacity: 0.9 }),
      {
        type: 'group',
        x: ox,
        y: oy,
        clip: `M0 ${s / 2}a${s / 2} ${s / 2} 0 1 0 ${s} 0a${s / 2} ${s / 2} 0 1 0 ${-s} 0z`,
        items: [rect(0, 0, s, s, { fill: mix(c, '#ffffff', 0.75) }), top(b, 0, 0, s, s)],
      },
      circle(ox + s / 2, oy + s / 2, s / 2 + 8, { stroke: c, width: 5 }),
    ];
  }
  if (l.photo === 'arch') {
    const d = `M0 ${h}V${w / 2}a${w / 2} ${w / 2} 0 0 1 ${w} 0V${h}z`;
    return [
      {
        type: 'group',
        x,
        y,
        items: [
          path(d, { fill: mix(c, '#f3e2bd', 0.75) }),
          { type: 'group', clip: d, items: [top(b, 0, 0, w, h)] },
          path(d, { stroke: c, width: 8 }),
          path(d, { stroke: '#e3c77f', width: 3 }),
        ],
      },
    ];
  }
  const tilted = l.photo === 'tilt';
  return [
    {
      type: 'group',
      x: x + w / 2,
      y: y + h / 2,
      rotate: tilted ? tilt : 0,
      items: [
        ...shadow(-w / 2, -h / 2, w, h, { size: 18 }),
        rect(-w / 2, -h / 2, w, h, { fill: '#ffffff' }),
        rect(-w / 2 + 10, -h / 2 + 10, w - 20, h - (tilted ? 46 : 20), {
          fill: mix(c, '#ffffff', 0.72),
        }),
        top(b, -w / 2 + 10, -h / 2 + 10, w - 20, h - (tilted ? 46 : 20)),
        ...(tilted
          ? [
              {
                type: 'group' as const,
                y: -h / 2,
                rotate: -4,
                items: [rect(-48, -16, 96, 32, { fill: c, opacity: 0.45 })],
              },
            ]
          : []),
      ],
    },
  ];
}
function header(e: Env, first: boolean): Block {
  const { d, l, f, accent } = e;
  const m = l.margin;
  const inner = W - m * 2;
  const title = d.title.trim();
  if (!first)
    return {
      h: 74,
      draw: (x, y) =>
        title
          ? [
              text(title, x, y + 22, fitSize(title, 24, inner), {
                fill: l.soft,
                weight: 700,
                family: l.qFamily,
              }),
            ]
          : [],
    };
  const who = d.two ? ([0, 1] as const) : ([0] as const);
  const shown = who.filter((i) => f.photos[i]);
  const center = l.head === 'center';
  const band = l.head === 'band';
  const ink = band ? '#ffffff' : l.ink;
  const soft = band ? 'rgba(255,255,255,0.82)' : l.soft;
  const ph = shown.length ? (d.two ? 230 : 300) : 0;
  const pw = l.photo === 'round' ? ph : ph * 0.8;
  const lines = who.map((i) => ({ i, name: nameOf(d, i), sub: d.people[i].sub.trim() }));
  const words = lines.some((x) => x.name || x.sub);
  if (d.two) {
    /* 兩位：左右各一格，標題在上面 */
    const ty = band ? 34 : 6;
    const row = Math.max(ph, words ? 90 : 0);
    const h = ty + 62 + (title ? 64 : 0) + row + (band ? 40 : 34);
    const cell = inner / 2;
    return {
      h: h + (band ? 30 : 10),
      draw: (x, y) => [
        ...(band ? [rect(0, 0, W, y + h, { fill: accent })] : []),
        ...(l.over
          ? [
              text(l.over, x + inner / 2, y + ty + 12, 22, {
                anchor: 'middle',
                fill: band ? soft : accent,
                weight: 700,
                family: l.qFamily,
              }),
            ]
          : []),
        ...(title
          ? [
              text(title, x + inner / 2, y + ty + 68, fitSize(title, 52, inner), {
                anchor: 'middle',
                fill: ink,
                weight: 800,
                family: l.qFamily,
              }),
            ]
          : []),
        ...lines.flatMap(({ i, name, sub }): Shape[] => {
          const b = f.photos[i];
          const x0 = x + cell * i + (i ? 12 : 0);
          const y0 = y + ty + 62 + (title ? 50 : 0);
          const tx = x0 + (b ? pw + 24 : 0);
          const room = cell - 12 - (b ? pw + 24 : 0);
          const c = band ? '#ffffff' : readable(d.people[i].color, isDark(l));
          const rows = sub ? wrap(sub, 21, room).slice(0, 3) : [];
          const mid = y0 + row / 2 - rows.length * 14;
          return [
            ...(b ? photoFrame(l, b, d.people[i].color, x0, y0, pw, ph, i ? 2.5 : -3) : []),
            text(name, tx, mid, fitSize(name, 36, room, 12), {
              fill: c,
              weight: 800,
              family: l.qFamily,
            }),
            ...rows.map((r, n) =>
              text(r, tx, mid + 40 + n * 30, 21, { fill: soft, family: l.family }),
            ),
          ];
        }),
      ],
    };
  }
  const { name, sub } = lines[0]!;
  const room = center ? inner : inner - (ph ? pw + 44 : 0);
  const rows = sub ? wrap(sub, 25, room).slice(0, 3) : [];
  const tall = (l.over ? 40 : 0) + (title ? 76 : 0) + (name ? 62 : 0) + rows.length * 36;
  const h = center ? ph + (ph ? 24 : 0) + tall + 34 : Math.max(ph, tall) + (band ? 70 : 34);
  return {
    h: h + (band ? 34 : 16),
    draw: (x, y) => {
      const b = f.photos[0];
      const out: Shape[] = [];
      if (band) out.push(rect(0, 0, W, y + h - 10, { fill: accent }));
      if (b)
        out.push(
          ...photoFrame(
            l,
            b,
            d.people[0].color,
            center ? x + (inner - pw) / 2 : x + inner - pw,
            y + (band ? 14 : 4),
            pw,
            ph,
            3,
          ),
        );
      let yy = center ? y + ph + (ph ? 24 : 0) : y + (band ? 14 : 0) + Math.max(0, (ph - tall) / 2);
      const tx = center ? x + inner / 2 : x;
      const anchor = center ? ('middle' as const) : ('start' as const);
      if (l.over) {
        out.push(
          text(l.over, tx, yy + 14, 24, {
            anchor,
            fill: band ? soft : readable(accent, isDark(l)),
            weight: 700,
            family: l.qFamily,
          }),
        );
        yy += 40;
      }
      if (title) {
        out.push(
          text(title, tx, yy + 36, fitSize(title, 60, room), {
            anchor,
            fill: ink,
            weight: 800,
            family: l.qFamily,
          }),
        );
        yy += 76;
      }
      if (name) {
        out.push(
          text(name, tx, yy + 28, fitSize(name, 38, room), {
            anchor,
            fill: band ? '#ffffff' : readable(d.people[0].color, isDark(l)),
            weight: 800,
            family: l.qFamily,
          }),
        );
        yy += 62;
      }
      rows.forEach((r, i) => {
        out.push(text(r, tx, yy + 12 + i * 36, 25, { anchor, fill: soft, family: l.family }));
      });
      return out;
    },
  };
}

/* ---------- 一頁一頁 ---------- */
export function qaPages(d: QaDoc, f: Faces, blank = false): Picture[] {
  const l = LOOKS[d.look];
  const accent = d.tinted ? d.accent : l.accent;
  const env: Env = { d, l, f, accent, blank, k: d.size / 100 };
  const max = HEIGHT[d.page];
  const m = l.margin;
  const inner = W - m * 2;
  const cols = l.layout === 'cards' ? 2 : 1;
  const gapX = 28;
  const cw = (inner - gapX * (cols - 1)) / cols;
  const gap = l.pad && l.layout !== 'chat' ? 26 : l.layout === 'chat' ? 14 : 34;
  const top0 = l.head === 'band' ? 0 : l === LOOKS.gothic ? 96 : 72;
  const make = (it: Item, i: number, k: number) =>
    (l.layout === 'chat' ? chatBlock : listBlock)({ ...env, k }, it, i + 1, cw);
  const room = max - top0 - 74 - BOTTOM;
  /* 一題就放不下一整頁時，字縮小 */
  const blocks = d.items.map((it, i) => {
    let k = env.k;
    let b = make(it, i, k);
    while (b.h > room && k > 0.3) {
      k *= 0.9;
      b = make(it, i, k);
    }
    return b;
  });
  interface Page {
    head: Block;
    places: { b: Block; col: number; y: number }[];
    ends: number[];
  }
  const pages: Page[] = [];
  const open = (): Page => {
    const head = header(env, pages.length === 0);
    const p: Page = { head, places: [], ends: Array.from({ length: cols }, () => top0 + head.h) };
    pages.push(p);
    return p;
  };
  let page = open();
  for (const b of blocks) {
    let col = page.ends.indexOf(Math.min(...page.ends));
    if (page.ends[col]! + b.h > max - BOTTOM) {
      page = open();
      col = 0;
    }
    page.places.push({ b, col, y: page.ends[col]! });
    page.ends[col] = page.ends[col]! + b.h + gap;
  }
  return pages.map((p, n) => {
    const used = Math.max(...p.ends) - gap;
    const h = d.page === 'auto' ? Math.max(700, Math.round(used + BOTTOM)) : max;
    /* 固定高度時把剩下的空間分給題目之間（一欄的樣子） */
    const slack =
      d.page !== 'auto' && cols === 1 && p.places.length > 1
        ? Math.min(40, Math.max(0, h - BOTTOM - used) / (p.places.length - 1))
        : 0;
    const foot = [d.footer.trim(), pages.length > 1 ? `${n + 1} / ${pages.length}` : '']
      .filter(Boolean)
      .join('　');
    return {
      width: W,
      height: h,
      items: [
        ...l.back(W, h, accent),
        ...p.head.draw(m, top0),
        ...p.places.flatMap((x, i) => x.b.draw(m + x.col * (cw + gapX), x.y + slack * i)),
        ...(foot
          ? [
              text(foot, W / 2, h - (l === LOOKS.gothic ? 72 : 44), fitSize(foot, 21, inner), {
                anchor: 'middle',
                fill: l.soft,
                weight: 600,
                family: l.qFamily,
              }),
            ]
          : []),
      ],
    };
  });
}
