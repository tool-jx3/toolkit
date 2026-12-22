import { type Paint, PICTURE_MONO, PICTURE_SERIF, type Picture, type Shape } from '@/core/vector';
import { emblem } from '@/core/vector/emblems';
import {
  alpha,
  arcText,
  circle,
  createRandom,
  fitSize,
  line,
  linear,
  mix,
  paperGrain,
  path,
  polygon,
  radial,
  rect,
  star,
  text,
} from '@/core/vector/kit';
import { band, ringNet, rosette } from './guilloche';
import { type CoinFace, METALS, type MoneyDoc, serialText } from './model';

export type Images = ReadonlyMap<string, CanvasImageSource & { width: number; height: number }>;
const C = 1000;

const ringPath = (r: number) => `M${r} 0A${r} ${r} 0 1 1 ${-r} 0A${r} ${r} 0 1 1 ${r} 0Z`;
const rounded = (r: number, q: number) =>
  `M${-r + q} ${-r}H${r - q}Q${r} ${-r} ${r} ${-r + q}V${r - q}Q${r} ${r} ${r - q} ${r}H${-r + q}Q${-r} ${r} ${-r} ${r - q}V${-r + q}Q${-r} ${-r} ${-r + q} ${-r}Z`;
/** 外形：中心 (0, 0)、半徑 r；k＝往內縮多少 */
function outline(shape: MoneyDoc['coin']['shape'], r: number): string {
  if (shape === 'octagon') return polygon(star(0, 0, r * 1.04, 8, undefined, -67.5));
  if (shape === 'square') return rounded(r * 0.88, r * 0.14);
  if (shape === 'scallop') {
    const n = 12;
    let d = '';
    for (let i = 0; i <= 240; i++) {
      const a = (i / 240) * Math.PI * 2;
      const q = r * (0.955 + 0.045 * Math.abs(Math.cos((a * n) / 2)) * 1.4 - 0.018);
      d += `${i ? 'L' : 'M'}${(Math.cos(a) * q).toFixed(2)} ${(Math.sin(a) * q).toFixed(2)}`;
    }
    return `${d}Z`;
  }
  return ringPath(r);
}

/** 浮雕：左上亮、右下暗、中間是金屬 */
const relief = (make: (p: Paint) => Shape[], m: readonly string[], depth = 1): Shape[] => [
  { type: 'group', x: 5 * depth, y: 6 * depth, items: make({ fill: m[3]! }), opacity: 0.75 },
  { type: 'group', x: -4 * depth, y: -4 * depth, items: make({ fill: m[0]! }), opacity: 0.95 },
  ...make({
    fill: linear(
      -300,
      -300,
      300,
      300,
      [0, mix(m[1]!, m[0]!, 0.45)],
      [0.55, m[1]!],
      [1, mix(m[1]!, m[2]!, 0.55)],
    ),
  }),
];

export function coinPicture(
  d: MoneyDoc,
  side: 'front' | 'back',
  images: Images,
  value = d.coin.value,
): Picture {
  const c = d.coin;
  const f: CoinFace = c[side];
  const m = METALS[c.metal];
  const R = 440;
  const hole = c.shape === 'hole';
  const cut = hole ? 'M-92 -92V92H92V-92Z' : '';
  const body = outline(c.shape, R);
  const inner = outline(c.shape, R * 0.92);
  const items: Shape[] = [
    path(body + cut, {
      fill: linear(-R, -R, R, R, [0, m[0]], [0.35, m[1]], [0.7, m[2]], [1, m[3]]),
    }),
    path(inner + cut, {
      fill: radial(-150, -190, 900, [0, mix(m[1], m[0], 0.62)], [0.5, m[1]], [1, m[2]]),
    }),
    path(inner, { stroke: m[3], width: 5, opacity: 0.65 }),
    path(outline(c.shape, R * 0.905), { stroke: m[0], width: 3, opacity: 0.7 }),
  ];
  if (hole)
    items.push(
      path('M-116 -116H116V116H-116Z M-92 -92V92H92V-92Z', {
        fill: linear(-116, -116, 116, 116, [0, m[0]], [0.5, m[1]], [1, m[3]]),
      }),
    );
  const squareish = c.shape === 'square';
  if (c.beads && c.shape !== 'scallop') {
    const dots: Shape[] = [];
    const n = squareish ? 0 : 84;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const q = c.shape === 'octagon' ? R * 0.845 : R * 0.865;
      const [x, y] = [Math.cos(a) * q, Math.sin(a) * q];
      dots.push(
        circle(x + 1.5, y + 2, 6.5, { fill: m[3], opacity: 0.6 }),
        circle(x, y, 6.5, { fill: m[0] }),
      );
    }
    if (squareish)
      items.push(
        path(rounded(R * 0.74, 30), { stroke: m[0], width: 5, dash: [2, 13], cap: 'round' }),
      );
    items.push(...dots);
  }
  /* 環繞的字 */
  const tr = squareish ? R * 0.62 : R * 0.725;
  const ts = 74;
  const ring = (t: string, at: number, p: Paint) =>
    arcText(t, 0, 0, tr, ts, {
      at,
      span: 168,
      gap: 1.22,
      weight: 900,
      family: PICTURE_SERIF,
      ...(p as { fill: string }),
    });
  for (const [t, at] of [
    [f.top.trim(), -90],
    [f.bottom.trim(), 90],
  ] as const)
    if (t) items.push(...relief((p) => ring(t, at, p), m, 0.6));
  if (f.top.trim() && f.bottom.trim())
    for (const s of [-1, 1])
      items.push(...relief((p) => [path(polygon(star(s * tr, 0, 20, 5, 0.45)), p)], m, 0.5));
  const img = f.image ? images.get(f.image.id) : undefined;
  if (!hole) {
    if (f.center === 'image' && img) {
      const r = R * 0.56;
      const s = (r * 2) / Math.min(img.width, img.height);
      items.push(
        {
          type: 'group',
          clip: ringPath(r),
          items: [
            {
              type: 'image',
              source: img,
              x: (-img.width * s) / 2,
              y: (-img.height * s) / 2,
              w: img.width * s,
              h: img.height * s,
              opacity: 0.85,
            },
            path(ringPath(r), { fill: m[1], opacity: 0.35 }),
          ],
        },
        path(ringPath(r), { stroke: m[2], width: 8 }),
        path(ringPath(r + 5), { stroke: m[0], width: 3 }),
      );
    } else if (f.center === 'value') {
      const size = fitSize(value, 330, R * 1.02);
      items.push(
        ...relief(
          (p) => [
            text(value, 0, 6, size, {
              anchor: 'middle',
              weight: 900,
              family: PICTURE_SERIF,
              ...(p as { fill: string }),
            }),
          ],
          m,
        ),
      );
    } else
      items.push(
        ...relief((p) => [tint(emblem(f.emblem, 0, 0, 400, { fill: '#000000' }), p)], m),
        emblem(f.emblem, 0, 0, 400, { fill: m[1], line: m[3], lineWidth: 3 }),
      );
  } else if (f.center === 'value') {
    /* 有孔的：面額分在左右 */
    const s = fitSize(value, 130, 140);
    for (const x of [-190, 190])
      items.push(
        ...relief(
          (p) => [
            text(value, x, 0, s, {
              anchor: 'middle',
              weight: 900,
              family: PICTURE_SERIF,
              ...(p as { fill: string }),
            }),
          ],
          m,
          0.7,
        ),
      );
  } else
    for (const x of [-190, 190])
      items.push(
        ...relief((p) => [tint(emblem(f.emblem, x, 0, 130, { fill: '#000000' }), p)], m, 0.7),
      );
  /* 磨損：污垢、刮痕、變平 */
  const r = createRandom(`coin-${c.seed}-${side}-${value}`);
  const w = c.wear / 100;
  if (w > 0) {
    const worn: Shape[] = [];
    let thin = '';
    let light = '';
    for (let i = 0; i < 90 * w; i++) {
      const a = r.range(0, Math.PI * 2);
      const q = Math.sqrt(r.next()) * R;
      const l = r.range(12, 130);
      const b = r.range(-0.6, 0.9);
      const s = `M${(Math.cos(a) * q).toFixed(1)} ${(Math.sin(a) * q).toFixed(1)}l${(Math.cos(b) * l).toFixed(1)} ${(Math.sin(b) * l).toFixed(1)}`;
      if (r.next() < 0.5) thin += s;
      else light += s;
    }
    worn.push(
      path(thin, { stroke: m[3], width: 1.8, opacity: 0.45 }),
      path(light, { stroke: m[0], width: 1.8, opacity: 0.55 }),
    );
    for (let i = 0; i < 26 * w; i++) {
      const a = r.range(0, Math.PI * 2);
      const q = R * r.range(0.2, 0.98);
      const s = r.range(30, 130) * (0.6 + w * 0.6);
      const [x, y] = [Math.cos(a) * q, Math.sin(a) * q];
      const dark = c.metal === 'green' ? '#8fc9b0' : c.metal === 'iron' ? '#7a3f1c' : m[3];
      worn.push(
        circle(x, y, s, {
          fill: radial(
            x,
            y,
            s,
            [0, alpha(dark, 0.42)],
            [0.5, alpha(dark, 0.2)],
            [1, alpha(dark, 0)],
          ),
        }),
      );
    }
    let nick = '';
    for (let i = 0; i < 12 * w; i++) {
      const a = r.range(0, Math.PI * 2);
      nick += `M${(Math.cos(a) * R * 0.985).toFixed(1)} ${(Math.sin(a) * R * 0.985).toFixed(1)}l${(-Math.cos(a) * 14).toFixed(1)} ${(-Math.sin(a) * 14).toFixed(1)}`;
    }
    if (nick) worn.push(path(nick, { stroke: m[3], width: 6, cap: 'round', opacity: 0.6 }));
    items.push({ type: 'group', clip: body + cut, items: worn });
  }
  /* 斜斜的一道反光 */
  items.push({
    type: 'group',
    clip: body + cut,
    items: [
      path('M-620 100L100 -620L260 -620L-620 260Z', {
        fill: '#ffffff',
        opacity: 0.13 * (1 - w * 0.7),
      }),
    ],
  });
  const shade: Shape[] = Array.from({ length: 5 }, (_, i) => ({
    type: 'group' as const,
    x: C / 2 + 8,
    y: C / 2 + 14,
    scale: 1 + i * 0.008,
    items: [path(body + cut, { fill: '#000000', opacity: 0.07 })],
  }));
  return { width: C, height: C, items: [...shade, { type: 'group', x: C / 2, y: C / 2, items }] };
}
/** 紋樣整組換成同一個填色 */
function tint(g: Shape, p: Paint): Shape {
  if (g.type === 'group') return { ...g, items: g.items.map((s) => tint(s, { fill: solid(p) })) };
  return g.type === 'path'
    ? { ...g, fill: g.fill ? solid(p) : g.fill, ...(g.stroke ? { stroke: solid(p) } : {}) }
    : g;
}
const solid = (p: Paint): string =>
  typeof p.fill === 'string' ? p.fill : (p.fill?.stops[1]?.[1] ?? '#888888');

const NW = 1700;
const NH = 760;
export function notePicture(
  d: MoneyDoc,
  side: 'front' | 'back',
  images: Images,
  index = 0,
): Picture {
  const n = d.note;
  const [a, b] = side === 'front' ? [n.color, n.color2] : [n.color2, n.color];
  const r = createRandom(`note-${n.seed}`);
  const dark = mix(a, '#000000', 0.35);
  const pale = (c: string, t: number) => mix(c, n.paper, t);
  const items: Shape[] = [
    rect(0, 0, NW, NH, { fill: n.paper }),
    rect(0, 0, NW, NH, {
      fill: linear(0, 0, NW, 0, [0, alpha(a, 0.16)], [0.5, alpha(b, 0.18)], [1, alpha(a, 0.16)]),
    }),
  ];
  const thin = (color: string, width = 1.1, opacity = 0.8): Paint => ({
    stroke: color,
    width,
    opacity,
  });
  /* 底紋 */
  const m = 46;
  const under: Shape[] = [];
  if (n.pattern === 'rosette') {
    const R = r.pick([96, 100, 105, 120]);
    const s = r.pick([28, 33, 38, 44, 52]);
    under.push(
      path(rosette(NW * 0.36, NH / 2, 330, R, s, s * r.range(1.1, 1.9)), thin(pale(b, 0.25))),
      path(
        rosette(NW * 0.36, NH / 2, 230, R + 5, s - 3, s * r.range(1.1, 1.7)),
        thin(pale(a, 0.2)),
      ),
      path(ringNet(NW * 0.7, NH / 2, 160, 320, r.int(7, 13), 12), thin(pale(b, 0.35))),
    );
  } else if (n.pattern === 'waves') {
    for (let i = 0; i < 7; i++)
      under.push(
        path(
          band(m, 30 + i * 100, NW - m * 2, 128, r.range(4, 7), 7, i),
          thin(pale(i % 2 ? a : b, 0.35)),
        ),
      );
  } else {
    let net = '';
    const k = r.int(17, 25);
    for (let y = -NH; y < NH * 2; y += k)
      net += `M0 ${y}Q${NW / 4} ${y + 90} ${NW / 2} ${y}T${NW} ${y}M0 ${y}Q${NW / 4} ${y - 90} ${NW / 2} ${y}T${NW} ${y}`;
    under.push(
      path(net, thin(pale(b, 0.3), 1)),
      path(rosette(NW / 2, NH / 2, 300, 105, r.pick([22, 32, 44]), 60), thin(pale(a, 0.15))),
    );
  }
  items.push({ type: 'group', clip: `M${m} ${m}H${NW - m}V${NH - m}H${m}Z`, items: under });
  /* 邊框：四條線帶＋四角團花 */
  const e = 54;
  items.push(
    path(band(m, m, NW - m * 2, e, 34, 5), thin(a, 1.4)),
    path(band(m, NH - m - e, NW - m * 2, e, 34, 5), thin(a, 1.4)),
    {
      type: 'group',
      x: m + e / 2,
      y: NH / 2,
      rotate: 90,
      items: [path(band(-(NH - m * 2) / 2, -e / 2, NH - m * 2, e, 14, 5), thin(a, 1.4))],
    },
    {
      type: 'group',
      x: NW - m - e / 2,
      y: NH / 2,
      rotate: 90,
      items: [path(band(-(NH - m * 2) / 2, -e / 2, NH - m * 2, e, 14, 5), thin(a, 1.4))],
    },
    rect(m, m, NW - m * 2, NH - m * 2, { stroke: dark, width: 4 }),
    rect(m + e, m + e, NW - (m + e) * 2, NH - (m + e) * 2, { stroke: dark, width: 2 }),
  );
  const val = n.value.trim();
  for (const [x, y] of [
    [m + 84, m + 74],
    [NW - m - 84, m + 74],
    [m + 84, NH - m - 74],
    [NW - m - 84, NH - m - 74],
  ] as const)
    items.push(
      circle(x, y, 78, { fill: n.paper, stroke: dark, width: 3 }),
      path(ringNet(x, y, 52, 75, 14, 7), thin(a, 1.2)),
      text(val, x, y + 1, fitSize(val, 54, 94), {
        anchor: 'middle',
        fill: dark,
        weight: 900,
        family: PICTURE_SERIF,
      }),
    );
  /* 正面：左邊大字、右邊肖像框 */
  const px = side === 'front' ? NW - 420 : NW / 2;
  const pr: [number, number] = side === 'front' ? [185, 226] : [180, 180];
  const oval = (rx: number, ry: number) =>
    `M${px + rx} ${NH / 2}A${rx} ${ry} 0 1 1 ${px - rx} ${NH / 2}A${rx} ${ry} 0 1 1 ${px + rx} ${NH / 2}Z`;
  items.push(
    path(oval(pr[0] + 22, pr[1] + 22), { fill: n.paper, stroke: dark, width: 3 }),
    path(oval(pr[0], pr[1]), { fill: pale(a, 0.72), stroke: dark, width: 4 }),
  );
  const img = side === 'front' && n.image ? images.get(n.image.id) : undefined;
  if (img) {
    const k = Math.max((pr[0] * 2) / img.width, (pr[1] * 2) / img.height);
    items.push({
      type: 'group',
      clip: oval(pr[0], pr[1]),
      items: [
        {
          type: 'image',
          source: img,
          x: px - (img.width * k) / 2,
          y: NH / 2 - (img.height * k) / 2,
          w: img.width * k,
          h: img.height * k,
        },
        path(oval(pr[0], pr[1]), { fill: a, opacity: 0.32 }),
        /* 雕版的橫線 */
        path(
          Array.from(
            { length: 80 },
            (_, i) => `M${px - pr[0]} ${NH / 2 - pr[1] + i * 6}h${pr[0] * 2}`,
          ).join(''),
          { stroke: n.paper, width: 1.4, opacity: 0.45 },
        ),
      ],
    });
  } else
    items.push(
      path(
        ringNet(px, NH / 2, pr[0] * 0.55, pr[0] * 0.98, 18, 10),
        thin(pale(dark, 0.25), 1.1, 0.7),
      ),
      emblem(n.emblem, px, NH / 2, 268, {
        fill: dark,
        outline: pale(a, 0.72),
        outlineWidth: 7,
        line: pale(a, 0.72),
        lineWidth: 3,
      }),
    );
  if (side === 'front') {
    const cx = NW * 0.375;
    const big = n.words.trim() || val;
    items.push(
      text(n.country.trim(), cx, 176, fitSize(n.country.trim(), 58, 700), {
        anchor: 'middle',
        fill: dark,
        weight: 900,
        family: PICTURE_SERIF,
      }),
      text(n.name.trim(), cx, 240, fitSize(n.name.trim(), 34, 620), {
        anchor: 'middle',
        fill: dark,
        family: PICTURE_SERIF,
      }),
      text(big, cx, 392, fitSize(big, 168, 780), {
        anchor: 'middle',
        fill: dark,
        weight: 900,
        family: PICTURE_SERIF,
      }),
      text(n.motto.trim(), cx, 520, fitSize(n.motto.trim(), 30, 700), {
        anchor: 'middle',
        fill: dark,
        family: PICTURE_SERIF,
      }),
    );
    if (n.sign.trim())
      items.push(
        text(n.sign.trim(), cx - 70, 588, fitSize(n.sign.trim(), 24, 260), {
          anchor: 'end',
          fill: dark,
          family: PICTURE_SERIF,
        }),
        path(signature(`sign-${n.seed}`, cx - 48, 592), {
          stroke: mix(dark, '#101030', 0.4),
          width: 3,
          cap: 'round',
          join: 'round',
        }),
      );
    for (const [x, y] of [
      [cx - 370, 640],
      [NW - 420, 640],
    ] as const)
      items.push(
        text(serialText(d, index), x + (x > NW / 2 ? 0 : 60), y, 33, {
          anchor: x > NW / 2 ? 'middle' : 'start',
          fill: '#a3221b',
          weight: 700,
          family: PICTURE_MONO,
        }),
      );
  } else {
    for (const x of [NW * 0.23, NW * 0.77])
      items.push(
        path(rosette(x, NH / 2, 148, 105, r.pick([22, 32, 44]), 58), thin(a, 1.3)),
        text(val, x, NH / 2, fitSize(val, 120, 220), {
          anchor: 'middle',
          fill: dark,
          weight: 900,
          family: PICTURE_SERIF,
        }),
      );
    items.push(
      text(n.country.trim(), NW / 2, 108 + 24, fitSize(n.country.trim(), 40, 700), {
        anchor: 'middle',
        fill: dark,
        weight: 900,
        family: PICTURE_SERIF,
      }),
      text(n.words.trim(), NW / 2, NH - 128, fitSize(n.words.trim(), 40, 700), {
        anchor: 'middle',
        fill: dark,
        weight: 700,
        family: PICTURE_SERIF,
      }),
    );
  }
  /* 舊化 */
  const w = n.wear / 100;
  if (w > 0) {
    const q = createRandom(`note-wear-${n.seed}-${side}-${index}`);
    items.push(...paperGrain(NW, NH, `note-${n.seed}-${index}`, { amount: w * 2 }));
    for (let i = 0; i < 14 * w; i++) {
      const [x, y, s] = [q.range(0, NW), q.range(0, NH), q.range(60, 260)];
      items.push(
        circle(x, y, s, {
          fill: radial(
            x,
            y,
            s,
            [0, alpha('#7a5426', 0.22 * w + 0.05)],
            [0.7, alpha('#7a5426', 0.1 * w)],
            [1, alpha('#7a5426', 0)],
          ),
        }),
      );
    }
    for (const x of [NW / 2, NW / 4, (NW * 3) / 4].slice(0, w > 0.5 ? 3 : 1)) {
      const t = x + q.signed() * 14;
      items.push(
        line(t, 0, t + q.signed() * 8, NH, { stroke: '#ffffff', width: 3, opacity: 0.5 * w + 0.1 }),
        line(t + 3, 0, t + 3, NH, { stroke: '#4d3a1c', width: 2, opacity: 0.35 * w }),
      );
    }
    items.push(
      rect(0, 0, NW, NH, {
        fill: radial(
          NW / 2,
          NH / 2,
          NW * 0.58,
          [0, alpha('#6b4a1e', 0)],
          [0.7, alpha('#6b4a1e', 0.05 * w)],
          [1, alpha('#6b4a1e', 0.5 * w)],
        ),
      }),
    );
  }
  return { width: NW, height: NH, items };
}

/** 亂寫的簽名 */
function signature(seed: string, x: number, y: number): string {
  const r = createRandom(seed);
  let d = `M${x} ${y}`;
  let px = 0;
  for (let i = 0; i < 9; i++) {
    const w = r.range(14, 34);
    const h = r.range(12, 40) * (i === 0 ? 1.4 : 1);
    d += `c${(w * 0.2).toFixed(1)} ${(-h).toFixed(1)} ${(w * 0.9).toFixed(1)} ${(-h * 0.9).toFixed(1)} ${(w * 0.6).toFixed(1)} ${(h * 0.1).toFixed(1)}s${(w * 0.1).toFixed(1)} ${(h * 0.3).toFixed(1)} ${(w * 0.4).toFixed(1)} ${(-h * 0.1).toFixed(1)}`;
    px += w;
  }
  return `${d}q40 -22 90 -6M${x - 10} ${y + 16}q${px * 0.6} -14 ${px * 1.35} -2`;
}
