import {
  estimateTextWidth,
  PICTURE_FONT,
  PICTURE_SERIF,
  type Picture,
  type Shape,
  wrapEstimated,
} from '@/core/vector';
import {
  alpha,
  circle,
  createRandom,
  fitSize,
  lightness,
  line,
  mix,
  path,
  radial,
  rect,
  shadow,
  text,
} from '@/core/vector/kit';
import { type Card, type ClueDoc, SIZES } from './model';

export const HAND = `"LXGW WenKai TC", ${PICTURE_FONT}`;
export type Images = ReadonlyMap<string, CanvasImageSource & { width: number; height: number }>;

const INK = '#2b2620';

/** 卡片的內容（以左上角為原點）與高度 */
export function cardFace(c: Card, images: Images): { height: number; items: Shape[] } {
  const w = c.width;
  const k = w / 240;
  const items: Shape[] = [];
  const img = c.image ? images.get(c.image.id) : undefined;
  const rows = (
    t: string,
    size: number,
    x: number,
    y: number,
    max: number,
    p: object,
    gap = 1.45,
  ) => {
    let yy = y;
    for (const r of t.trim() ? wrapEstimated(t.trim(), size, max) : []) {
      items.push(text(r, x, yy + size * 0.7, size, p));
      yy += size * gap;
    }
    return yy;
  };
  if (c.kind === 'photo' || c.kind === 'polaroid') {
    const pad = (c.kind === 'photo' ? 9 : 14) * k;
    const pw = w - pad * 2;
    const ratio = img ? img.height / img.width : c.kind === 'photo' ? 0.7 : 0.95;
    const ph = pw * (c.kind === 'polaroid' ? 0.95 : Math.min(1.5, Math.max(0.5, ratio)));
    if (img) {
      /* 填滿：多的裁掉 */
      const s = Math.max(pw / img.width, ph / img.height);
      const cw = pw / s;
      const ch = ph / s;
      items.push({
        type: 'image',
        source: img,
        x: pad,
        y: pad,
        w: pw,
        h: ph,
        crop: { x: (img.width - cw) / 2, y: (img.height - ch) / 2, w: cw, h: ch },
      });
    } else
      items.push(
        rect(pad, pad, pw, ph, { fill: '#5b5a57' }),
        ...(c.kind === 'polaroid'
          ? [
              circle(w / 2, pad + ph * 0.42, ph * 0.17, { fill: '#8b8983' }),
              path(
                `M${w / 2 - ph * 0.32} ${pad + ph}a${ph * 0.32} ${ph * 0.34} 0 0 1 ${ph * 0.64} 0z`,
                { fill: '#8b8983' },
              ),
            ]
          : [
              path(
                `M${pad} ${pad + ph}v${-ph * 0.4}l${pw * 0.25} ${-ph * 0.12}v${-ph * 0.18}h${pw * 0.1}v${ph * 0.15}l${pw * 0.3} ${ph * 0.1}h${pw * 0.35}v${ph * 0.45}z`,
                { fill: '#33322f' },
              ),
              circle(w * 0.78, pad + ph * 0.24, ph * 0.09, { fill: '#a9a69c' }),
            ]),
      );
    let y = pad + ph + 8 * k;
    y = rows(c.title, 19 * k, pad + 2, y, pw - 4, { fill: INK, weight: 700, family: HAND });
    y = rows(c.text, 16 * k, pad + 2, y, pw - 4, { fill: '#4b443a', family: HAND });
    const height = Math.max(y + 8 * k, pad + ph + (c.kind === 'polaroid' ? 56 * k : pad));
    return { height, items: [rect(0, 0, w, height, { fill: c.color, radius: 2 }), ...items] };
  }
  if (c.kind === 'note') {
    const kk = w / 210;
    let y = 30 * kk;
    y = rows(c.title, 24 * kk, 18 * kk, y, w - 36 * kk, {
      fill: ink(c.color),
      weight: 700,
      family: HAND,
    });
    y = rows(c.text, 22 * kk, 18 * kk, y, w - 36 * kk, { fill: ink(c.color), family: HAND }, 1.5);
    const height = Math.max(w * 0.9, y + 18 * kk);
    const f = 22 * kk;
    return {
      height,
      items: [
        path(`M0 0H${w}V${height - f}L${w - f} ${height}H0Z`, { fill: c.color }),
        path(`M${w} ${height - f}L${w - f} ${height}V${height - f}Z`, {
          fill: mix(c.color, '#000000', 0.18),
        }),
        ...items,
      ],
    };
  }
  if (c.kind === 'tag') {
    const kk = w / 220;
    const size = fitSize(c.title.trim(), 30 * kk, w - 34 * kk);
    items.push(
      text(c.title.trim(), w / 2, 40 * kk, size, {
        anchor: 'middle',
        fill: ink(c.color),
        weight: 700,
        family: PICTURE_FONT,
      }),
    );
    const y = rows(c.text, 16 * kk, 17 * kk, 64 * kk, w - 34 * kk, {
      fill: ink(c.color),
      family: HAND,
    });
    const height = Math.max(76 * kk, y + 14 * kk);
    return {
      height,
      items: [
        rect(0, 0, w, height, { fill: c.color, radius: 5 }),
        rect(6 * kk, 6 * kk, w - 12 * kk, height - 12 * kk, {
          stroke: alpha(RULE, 0.7),
          width: 1.5,
          radius: 3,
        }),
        ...items,
      ],
    };
  }
  const kk = w / 290;
  const pad = 20 * kk;
  const inner = w - pad * 2;
  const news = c.kind === 'clip';
  let y = (news ? 32 : 34) * kk;
  y = rows(
    c.title,
    (news ? 27 : 21) * kk,
    pad,
    y,
    inner,
    {
      fill: ink(c.color),
      weight: 900,
      family: news ? PICTURE_SERIF : PICTURE_FONT,
    },
    1.32,
  );
  if (c.title.trim()) {
    y += 5 * kk;
    items.push(line(pad, y, w - pad, y, { stroke: RULE, width: news ? 2.5 : 1.2 }));
    y += 9 * kk;
  }
  y = rows(c.text, 16.5 * kk, pad, y, inner, { fill: ink(c.color), family: PICTURE_SERIF }, 1.6);
  const height = y + 16 * kk;
  /* 剪報的邊剪得不直 */
  const r = createRandom(`clip-${c.id}`);
  const j = () => (news ? r.signed() * 3 : 0);
  const edge = `M${j()} ${j()}L${w * 0.5} ${j()}L${w + j()} ${j()}L${w + j()} ${height * 0.5}L${w + j()} ${height + j()}L${w * 0.4} ${height + j()}L${j()} ${height + j()}Z`;
  return { height, items: [path(edge, { fill: c.color }), ...items] };
}
const RULE = '#6d6250';
const ink = (bg: string) => (lightness(bg) > 0.45 ? INK : '#f5f1e6');

/** 圖釘的位置（卡片上緣中間，跟著轉） */
export function pinOf(c: Card, height: number): [number, number] {
  const a = (c.rotate * Math.PI) / 180;
  const dy = -height / 2 + 12;
  return [c.x - Math.sin(a) * dy, c.y + Math.cos(a) * dy];
}

export function boardPicture(d: ClueDoc, images: Images, step: number): Picture {
  const { width: W, height: H } = SIZES[d.size];
  const cards = d.cards.filter((c) => c.step <= step);
  const items: Shape[] = [...boardBack(d, W, H)];
  if (d.title.trim()) {
    const size = fitSize(d.title.trim(), 38, W * 0.5);
    const w = estimateTextWidth(d.title.trim(), size) + 56;
    items.push(
      ...shadow(W / 2 - w / 2, 26, w, 62, { size: 10 }),
      rect(W / 2 - w / 2, 26, w, 62, { fill: '#efe7d2', radius: 3 }),
      text(d.title.trim(), W / 2, 58, size, {
        anchor: 'middle',
        fill: INK,
        weight: 700,
        family: HAND,
      }),
    );
  }
  const pins = new Map<string, [number, number]>();
  for (const c of cards) {
    const f = cardFace(c, images);
    pins.set(c.id, pinOf(c, f.height));
    items.push({
      type: 'group',
      x: c.x,
      y: c.y,
      rotate: c.rotate,
      items: [
        ...shadow(-c.width / 2, -f.height / 2, c.width, f.height, {
          size: 16,
          opacity: 0.4,
          dy: 7,
        }),
        { type: 'group', x: -c.width / 2, y: -f.height / 2, items: f.items },
      ],
    });
  }
  for (const l of d.links) {
    const a = pins.get(l.from);
    const b = pins.get(l.to);
    if (!a || !b) continue;
    const sag = Math.min(34, Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.05);
    const mx = (a[0] + b[0]) / 2;
    const my = (a[1] + b[1]) / 2;
    const curve = (o: number) =>
      `M${a[0]} ${a[1] + o}Q${mx} ${my + sag * 2 + o} ${b[0]} ${b[1] + o}`;
    items.push(
      path(curve(6), { stroke: '#000000', width: 4, opacity: 0.25, cap: 'round' }),
      path(curve(0), {
        stroke: l.color,
        width: 4,
        cap: 'round',
        ...(l.dashed ? { dash: [14, 10] } : {}),
      }),
    );
    if (!l.dashed)
      items.push(
        path(curve(-1), { stroke: mix(l.color, '#ffffff', 0.45), width: 1, dash: [4, 5] }),
      );
    if (l.label.trim()) {
      const w = estimateTextWidth(l.label.trim(), 21) + 24;
      items.push(
        rect(mx - w / 2, my + sag - 17, w, 34, {
          fill: '#fbf7ea',
          stroke: alpha('#000000', 0.25),
          radius: 3,
        }),
        text(l.label.trim(), mx, my + sag + 1, 21, { anchor: 'middle', fill: INK, family: HAND }),
      );
    }
  }
  for (const c of cards) {
    const [x, y] = pins.get(c.id)!;
    items.push(
      circle(x + 4, y + 7, 9, { fill: '#000000', opacity: 0.3 }),
      circle(x, y, 10.5, {
        fill: radial(
          x - 3,
          y - 4,
          14,
          [0, mix(c.pin, '#ffffff', 0.65)],
          [0.45, c.pin],
          [1, mix(c.pin, '#000000', 0.45)],
        ),
      }),
    );
  }
  return { width: W, height: H, items };
}

function boardBack(d: ClueDoc, W: number, H: number): Shape[] {
  const r = createRandom(`board-${d.seed}-${d.board}`);
  const specks = (
    n: number,
    colors: string[],
    min: number,
    max: number,
    opacity: number,
  ): Shape[] =>
    colors.map((c) => {
      let p = '';
      for (let i = 0; i < n; i++) {
        const s = r.range(min, max);
        p += `M${r.range(0, W).toFixed(1)} ${r.range(0, H).toFixed(1)}l${s.toFixed(1)} ${(s * r.range(0.2, 0.9)).toFixed(1)}l${(-s * r.next()).toFixed(1)} ${(s * 0.7).toFixed(1)}z`;
      }
      return path(p, { fill: c, opacity });
    });
  const vignette = rect(0, 0, W, H, {
    fill: radial(
      W / 2,
      H / 2,
      Math.hypot(W, H) / 2,
      [0, 'rgba(0,0,0,0)'],
      [0.6, 'rgba(0,0,0,0)'],
      [1, 'rgba(0,0,0,0.38)'],
    ),
  });
  const base = (c: string) => rect(0, 0, W, H, { fill: c });
  if (d.board === 'cork')
    return [
      base('#c08f58'),
      ...specks(1500, ['#8a5a2b', '#e0b67e', '#6d441d', '#d8a567'], 3, 10, 0.55),
      vignette,
      rect(9, 9, W - 18, H - 18, { stroke: '#5c3a1c', width: 18 }),
      rect(19, 19, W - 38, H - 38, { stroke: '#2f1c0c', width: 3, opacity: 0.6 }),
    ];
  if (d.board === 'black')
    return [
      base('#23332c'),
      ...specks(160, ['#dfe8e2'], 30, 190, 0.025),
      ...specks(500, ['#ffffff'], 1, 3, 0.12),
      vignette,
      rect(9, 9, W - 18, H - 18, { stroke: '#7a5a37', width: 18 }),
    ];
  if (d.board === 'kraft')
    return [base('#b8956a'), ...specks(900, ['#8e6c44', '#d3b48b'], 2, 9, 0.4), vignette];
  let cracks = '';
  for (let i = 0; i < 7; i++) {
    let x = r.range(0, W);
    let y = r.range(0, H);
    cracks += `M${x.toFixed(1)} ${y.toFixed(1)}`;
    for (let k = 0; k < 9; k++) {
      x += r.signed() * 46;
      y += r.range(4, 40);
      cracks += `L${x.toFixed(1)} ${y.toFixed(1)}`;
    }
  }
  return [
    base('#8b8d8c'),
    ...specks(900, ['#6d6f6f', '#a6a8a6', '#777a79'], 2, 16, 0.3),
    path(cracks, { stroke: '#4d4f4f', width: 1.6, opacity: 0.5 }),
    vignette,
  ];
}
