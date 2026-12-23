import type { Picture, Shape } from '@/core/vector';
import {
  type Bitmap,
  circle,
  fitSize,
  lightness,
  line,
  mix,
  num,
  type Pt,
  path,
  polygon,
  rect,
  smooth,
  text,
} from '@/core/vector/kit';
import type { Body, Pc, RosterDoc } from './model';
import { type SortKey, STATS, sorted, statOf, summary } from './stats';
import { KEY_LABEL, SHORT } from './strings';

export type Images = ReadonlyMap<string, Bitmap>;
const theme = (d: RosterDoc) =>
  d.dark
    ? {
        bg: '#191b20',
        card: '#22252c',
        ink: '#f0ede6',
        soft: '#a7a49c',
        rule: '#383c46',
        low: '#7fb2e5',
      }
    : {
        bg: '#f7f3ea',
        card: '#ffffff',
        ink: '#26221d',
        soft: '#7a7368',
        rule: '#ddd5c6',
        low: '#2f6ea5',
      };
type Theme = ReturnType<typeof theme>;
const nameOf = (p: Pc) => p.name.trim() || '沒有名字';
/** 小數最多一位 */
const show = (v: number): string => String(Math.round(v * 10) / 10);
export const unitOf = (k: SortKey): string => (k === 'height' ? ' cm' : k === 'age' ? ' 歲' : '');
const strong = (d: RosterDoc) =>
  d.dark && lightness(d.accent) < 0.5 ? mix(d.accent, '#ffffff', 0.35) : d.accent;
export const listOf = (d: RosterDoc): Pc[] => sorted(d.people, d.sort, d.down, d.unit);

function face(p: Pc, img: Bitmap | undefined, x: number, y: number, s: number): Shape[] {
  const clip = `M${num(x)} ${num(y + s / 2)}a${num(s / 2)} ${num(s / 2)} 0 1 0 ${num(s)} 0a${num(s / 2)} ${num(s / 2)} 0 1 0 ${num(-s)} 0Z`;
  if (img) {
    /* 立繪取最上面的正方形（頭的位置） */
    const w = Math.min(img.width, img.height);
    const side = img.height > img.width * 1.3 ? w * 0.72 : w;
    return [
      {
        type: 'group',
        clip,
        items: [
          rect(x, y, s, s, { fill: mix(p.color, '#ffffff', 0.7) }),
          {
            type: 'image',
            source: img.source,
            x,
            y,
            w: s,
            h: s,
            crop: { x: (img.width - side) / 2, y: 0, w: side, h: side },
          },
        ],
      },
    ];
  }
  const first = [...nameOf(p)][0] ?? '？';
  return [
    path(clip, { fill: p.color }),
    text(first, x + s / 2, y + s / 2, s * 0.5, {
      anchor: 'middle',
      weight: 700,
      fill: lightness(p.color) > 0.62 ? '#26221d' : '#ffffff',
    }),
  ];
}
function heading(d: RosterDoc, t: Theme, title: string, w: number, note = ''): Shape[] {
  return [
    rect(0, 0, 14, 96, { fill: d.accent }),
    text(title, 48, 60, fitSize(title, 44, w * 0.62), { weight: 900, fill: t.ink }),
    ...(note ? [text(note, w - 48, 62, 22, { anchor: 'end', fill: t.soft })] : []),
  ];
}
const editionNote = (d: RosterDoc) =>
  d.unit === 'raw' ? '' : `能力值換算成${d.unit === '7' ? '七' : '六'}版`;

/** 一覽表 */
export function tablePicture(d: RosterDoc, images: Images): Picture {
  const t = theme(d);
  const list = listOf(d);
  const [left, cell, row] = [360, 92, 66];
  const W = Math.max(900, left + d.cols.length * cell + 60);
  const top = 178;
  const items: Shape[] = [
    ...heading(
      d,
      t,
      d.title || '角色名冊',
      W,
      [`${list.length} 人`, editionNote(d)].filter(Boolean).join('・'),
    ),
    rect(24, top - 54, W - 48, 50, { fill: t.ink }),
    text('名字', 118, top - 29, 22, { weight: 700, fill: t.bg }),
  ];
  const at = (i: number) => left + i * cell + cell / 2;
  d.cols.forEach((k, i) => {
    items.push(
      text(`${SHORT[k]}${d.sort === k ? (d.down ? '▼' : '▲') : ''}`, at(i), top - 29, 21, {
        anchor: 'middle',
        weight: 700,
        fill: d.sort === k ? mix(d.accent, '#ffffff', d.dark ? 0 : 0.45) : t.bg,
      }),
    );
  });
  const stat = d.cols.map((k) => summary(list, k, d.unit));
  list.forEach((p, i) => {
    const y = top + i * row;
    if (i % 2) items.push(rect(24, y, W - 48, row, { fill: t.card, opacity: 0.75 }));
    items.push(...face(p, images.get(p.image?.id ?? ''), 40, y + 8, row - 16));
    const job = d.jobs ? p.job.trim() : '';
    items.push(
      text(nameOf(p), 108, y + (job ? row * 0.36 : row / 2), fitSize(nameOf(p), 25, 236), {
        weight: 700,
        fill: t.ink,
      }),
      ...(job ? [text(job, 108, y + row * 0.72, fitSize(job, 17, 236), { fill: t.soft })] : []),
    );
    d.cols.forEach((k, j) => {
      const v = statOf(p, k, d.unit);
      const s = stat[j];
      const many = !!s && s.count > 1 && s.max !== s.min;
      const top1 = many && v === s.max;
      const low1 = many && v === s.min;
      if (top1)
        items.push(
          rect(at(j) - cell / 2 + 8, y + 12, cell - 16, row - 24, { fill: d.accent, radius: 8 }),
        );
      items.push(
        text(v === null ? '—' : show(v), at(j), y + row / 2, 25, {
          anchor: 'middle',
          weight: top1 || low1 ? 900 : 500,
          fill:
            v === null
              ? t.soft
              : top1
                ? lightness(d.accent) > 0.62
                  ? '#26221d'
                  : '#ffffff'
                : low1
                  ? t.low
                  : t.ink,
        }),
      );
    });
  });
  const y = top + list.length * row;
  items.push(
    line(24, y, W - 24, y, { stroke: t.ink, width: 3 }),
    text('平均', 108, y + row / 2, 24, { weight: 700, fill: t.soft }),
    ...stat.map((s, j) =>
      text(s ? show(s.mean) : '—', at(j), y + row / 2, 22, {
        anchor: 'middle',
        fill: t.soft,
        weight: 700,
      }),
    ),
    rect(W - 322, y + row + 8, 26, 18, { fill: d.accent, radius: 4 }),
    text('最高', W - 288, y + row + 18, 18, { fill: t.soft }),
    text('00', W - 226, y + row + 18, 20, { fill: t.low, weight: 900 }),
    text('最低', W - 194, y + row + 18, 18, { fill: t.soft }),
  );
  return { width: W, height: y + row + 48, background: t.bg, items };
}

/** 小人，高度 1、腳底在 (0, 0) */
function figure(body: Body, color: string): Shape[] {
  const skin = mix(color, '#ffffff', 0.72);
  const dark = mix(color, '#1c1a20', 0.45);
  const P = (pts: readonly Pt[]) => smooth(pts, true);
  const legs = body === 'skirt' ? skin : dark;
  const out: Shape[] = [
    /* 腳 */
    path('M-.075-.5L-.07-.02H-.012L-.004-.46L.004-.46L.012-.02H.07L.075-.5Z', { fill: legs }),
    path(
      'M-.078-.028H-.01V0H-.092Q-.092-.022-.078-.028ZM.078-.028H.01V0H.092Q.092-.022.078-.028Z',
      { fill: mix(dark, '#000000', 0.35) },
    ),
    /* 手 */
    path(
      'M-.1-.8Q-.142-.78-.14-.7L-.128-.45H-.092L-.088-.72ZM.1-.8Q.142-.78.14-.7L.128-.45H.092L.088-.72Z',
      { fill: body === 'suit' ? mix(color, '#000000', 0.12) : mix(color, '#000000', 0.18) },
    ),
    circle(-0.11, -0.435, 0.021, { fill: skin }),
    circle(0.11, -0.435, 0.021, { fill: skin }),
  ];
  if (body === 'skirt')
    out.push(
      path('M-.062-.6H.062L.125-.35Q0-.32-.125-.35Z', { fill: dark }),
      path('M-.1-.81Q0-.84.1-.81L.066-.58H-.066Z', { fill: color }),
    );
  else if (body === 'suit')
    out.push(
      path('M-.104-.81Q0-.84.104-.81L.09-.46H-.09Z', { fill: color }),
      path('M-.03-.826L0-.68L.03-.826Z', { fill: '#ffffff' }),
      path('M-.008-.815L-.014-.72L0-.69L.014-.72L.008-.815Z', { fill: dark }),
    );
  else
    out.push(
      path(`M-.108-.81Q0-.84.108-.81L.122-${body === 'coat' ? '.3' : '.44'}H-.122Z`, {
        fill: color,
      }),
      path(`M0-.82V-${body === 'coat' ? '.3' : '.44'}`, { stroke: dark, width: 0.008 }),
    );
  out.push(
    rect(-0.024, -0.86, 0.048, 0.05, { fill: mix(skin, '#000000', 0.08) }),
    circle(0, -0.925, 0.062, { fill: skin }),
  );
  if (body === 'hood')
    out.push(
      path(
        P([
          [-0.075, -0.84],
          [-0.082, -0.93],
          [0, -1],
          [0.082, -0.93],
          [0.075, -0.84],
          [0.05, -0.9],
          [0, -0.955],
          [-0.05, -0.9],
        ]),
        { fill: mix(color, '#000000', 0.12) },
      ),
    );
  else if (body === 'skirt')
    out.push(
      path(
        'M-.07-.8Q-.085-.99 0-1Q.085-.99.07-.8L.045-.82L.05-.93Q0-.94-.03-.965Q-.045-.93-.05-.92L-.045-.82Z',
        { fill: dark },
      ),
    );
  else
    out.push(
      path('M-.066-.905Q-.078-1 0-1Q.078-1 .066-.905L.052-.94Q0-.945-.03-.97L-.052-.94Z', {
        fill: dark,
      }),
    );
  return out;
}
/** 身高站一排 */
export function heightPicture(d: RosterDoc, images: Images): Picture {
  const t = theme(d);
  const all = d.people.filter((p) => p.height !== null && p.height > 0);
  const list = sorted(all, 'height', false, 'raw');
  const step = 170;
  const W = Math.max(900, 150 + list.length * step);
  const [top, H] = [130, 1060];
  const tall = Math.max(180, ...list.map((p) => p.height!));
  const span = 700;
  const k = span / (tall * 1.04);
  const ground = top + 40 + span;
  const items: Shape[] = heading(d, t, `${d.title || '角色名冊'}：身高`, W, `${list.length} 人`);
  const gapCm = tall > 400 ? 100 : tall > 240 ? 50 : 10;
  for (let cm = 0; cm <= tall * 1.04; cm += gapCm) {
    const y = ground - cm * k;
    const major = cm % (gapCm * 5) === 0;
    if (cm < tall * 0.5 && !major && gapCm === 10) continue;
    items.push(
      line(110, y, W - 30, y, { stroke: t.rule, width: major ? 3 : 1.5 }),
      text(String(cm), 96, y, major ? 22 : 17, {
        anchor: 'end',
        fill: t.soft,
        weight: major ? 700 : 400,
      }),
    );
  }
  list.forEach((p, i) => {
    const x = 130 + i * step + step / 2;
    const h = p.height! * k;
    const img = images.get(p.image?.id ?? '');
    if (img) {
      const w = (h * img.width) / img.height;
      items.push({ type: 'image', source: img.source, x: x - w / 2, y: ground - h, w, h });
    } else items.push({ type: 'group', x, y: ground, scale: h, items: figure(p.body, p.color) });
    const label = `${show(p.height!)} cm`;
    items.push(
      rect(x - 58, ground - h - 42, 116, 32, { fill: d.accent, radius: 16 }),
      text(label, x, ground - h - 26, 20, {
        anchor: 'middle',
        weight: 700,
        fill: lightness(d.accent) > 0.62 ? '#26221d' : '#ffffff',
      }),
      text(nameOf(p), x, ground + 38, fitSize(nameOf(p), 25, step - 14), {
        anchor: 'middle',
        weight: 700,
        fill: t.ink,
      }),
    );
    if (i) {
      const more = p.height! - list[i - 1]!.height!;
      items.push(
        text(more ? `+${show(more)}` : '一樣高', x - step / 2, ground + 80, 18, {
          anchor: 'middle',
          fill: t.soft,
        }),
      );
    }
  });
  items.push(line(110, ground, W - 30, ground, { stroke: t.ink, width: 4 }));
  if (!list.length)
    items.push(text('還沒有人填身高', W / 2, top + 300, 34, { anchor: 'middle', fill: t.soft }));
  return { width: W, height: H - 60, background: t.bg, items };
}

/** 一項的排行 */
export function rankPicture(d: RosterDoc, images: Images): Picture {
  const t = theme(d);
  const list = sorted(d.people, d.rank, true, d.unit).filter(
    (p) => statOf(p, d.rank, d.unit) !== null,
  );
  const s = summary(list, d.rank, d.unit);
  const [W, row, x0] = [1300, 74, 390];
  const max = Math.max(1, s?.max ?? 1);
  const wide = W - x0 - 170;
  const top = 130;
  const items: Shape[] = heading(
    d,
    t,
    KEY_LABEL[d.rank],
    W,
    s ? `平均 ${show(s.mean)}${unitOf(d.rank)}` : '',
  );
  if (s) {
    const x = x0 + (s.mean / max) * wide;
    items.push(
      line(x, top - 6, x, top + list.length * row, { stroke: t.soft, width: 2, dash: [8, 8] }),
    );
  }
  let place = 0;
  list.forEach((p, i) => {
    const v = statOf(p, d.rank, d.unit)!;
    /* 同分同名次 */
    if (!i || v !== statOf(list[i - 1]!, d.rank, d.unit)) place = i + 1;
    const y = top + i * row;
    const w = Math.max(4, (v / max) * wide);
    items.push(
      text(String(place), 62, y + row / 2, place === 1 ? 40 : 28, {
        anchor: 'middle',
        weight: 900,
        fill: place === 1 ? strong(d) : t.soft,
      }),
      ...face(p, images.get(p.image?.id ?? ''), 100, y + 9, row - 18),
      text(nameOf(p), 172, y + row / 2, fitSize(nameOf(p), 26, 200), { weight: 700, fill: t.ink }),
      rect(x0, y + 18, w, row - 36, {
        fill: place === 1 ? d.accent : mix(d.accent, t.bg, 0.52),
        radius: 6,
      }),
      text(`${show(v)}${unitOf(d.rank)}`, x0 + w + 16, y + row / 2, 26, {
        weight: 700,
        fill: t.ink,
      }),
    );
  });
  if (!list.length)
    items.push(text('沒有人填這一項', W / 2, top + 90, 34, { anchor: 'middle', fill: t.soft }));
  return { width: W, height: top + Math.max(3, list.length) * row + 40, background: t.bg, items };
}

/** 每一項是誰最高、最低 */
export function bestPicture(d: RosterDoc, images: Images): Picture {
  const t = theme(d);
  const keys: SortKey[] = [...STATS, 'HP', 'MP', 'SAN', 'height', 'age', 'total'];
  const list = keys.flatMap((k) => {
    const s = summary(d.people, k, d.unit);
    return s ? [{ k, s }] : [];
  });
  const [W, cw, ch] = [1380, 430, 190];
  const items: Shape[] = heading(d, t, `${d.title || '角色名冊'}：各項第一名`, W, editionNote(d));
  list.forEach(({ k, s }, i) => {
    const [x, y] = [30 + (i % 3) * (cw + 15), 126 + Math.floor(i / 3) * (ch + 15)];
    const p = s.top[0] as Pc;
    const names = (all: readonly { name: string }[]) =>
      all
        .slice(0, 3)
        .map((q) => q.name.trim() || '沒有名字')
        .join('、') + (all.length > 3 ? `等 ${all.length} 人` : '');
    items.push(
      rect(x, y, cw, ch, { fill: t.card, radius: 14, stroke: t.rule, width: 2 }),
      text(KEY_LABEL[k], x + 22, y + 32, 22, { weight: 700, fill: t.soft }),
      ...face(p, images.get(p.image?.id ?? ''), x + 22, y + 58, 76),
      text(names(s.top as Pc[]), x + 114, y + 80, fitSize(names(s.top as Pc[]), 26, 300), {
        weight: 900,
        fill: t.ink,
      }),
      text(`${show(s.max)}${unitOf(k)}`, x + 114, y + 118, 32, { weight: 900, fill: strong(d) }),
      text(
        s.max === s.min ? '大家都一樣' : `最低：${names(s.low as Pc[])} ${show(s.min)}`,
        x + 22,
        y + 162,
        fitSize(`最低：${names(s.low as Pc[])} ${show(s.min)}`, 19, cw - 44),
        { fill: t.soft },
      ),
    );
  });
  return {
    width: W,
    height: 126 + Math.max(1, Math.ceil(list.length / 3)) * (ch + 15) + 20,
    background: t.bg,
    items,
  };
}

/** 最多四個人的雷達圖 */
export function radarPicture(d: RosterDoc, images: Images): Picture {
  const t = theme(d);
  const people = d.picked
    .map((id) => d.people.find((p) => p.id === id))
    .filter((p): p is Pc => !!p);
  const keys = STATS.filter((k) => people.some((p) => statOf(p, k, d.unit) !== null));
  const [W, H] = [1300, 940];
  const [cx, cy, R] = [450, 530, 330];
  const top = Math.max(
    d.unit === '6' ? 18 : d.unit === '7' ? 100 : 1,
    ...people.flatMap((p) => keys.map((k) => statOf(p, k, d.unit) ?? 0)),
  );
  const items: Shape[] = heading(d, t, `${d.title || '角色名冊'}：能力比較`, W, editionNote(d));
  const n = Math.max(3, keys.length);
  const at = (i: number, r: number): Pt => {
    const a = ((i * 360) / n - 90) * (Math.PI / 180);
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
  };
  for (let g = 1; g <= 4; g++)
    items.push(
      path(polygon(Array.from({ length: n }, (_, i) => at(i, (R * g) / 4))), {
        stroke: t.rule,
        width: g === 4 ? 3 : 1.5,
      }),
    );
  keys.forEach((k, i) => {
    const [x, y] = at(i, R + 42);
    items.push(
      line(cx, cy, ...at(i, R), { stroke: t.rule, width: 1.5 }),
      text(k, x, y, 26, { anchor: 'middle', weight: 900, fill: t.ink }),
    );
  });
  if (keys.length >= 3)
    people.forEach((p, j) => {
      const pts = keys.map((k, i) => at(i, (R * (statOf(p, k, d.unit) ?? 0)) / top));
      items.push(
        path(polygon(pts), { fill: p.color, opacity: 0.16 }),
        path(polygon(pts), {
          stroke: p.color,
          width: 5,
          join: 'round',
          ...(j % 2 ? { dash: [16, 7] } : {}),
        }),
        ...pts.map(([x, y]) => circle(x, y, 7, { fill: p.color, stroke: t.bg, width: 2 })),
      );
    });
  else
    items.push(
      text('在「比較」選兩個以上有填能力值的人', cx, cy, 28, { anchor: 'middle', fill: t.soft }),
    );
  people.forEach((p, j) => {
    const y = 170 + j * 180;
    items.push(
      rect(860, y, 400, 160, { fill: t.card, stroke: p.color, width: 4, radius: 14 }),
      ...face(p, images.get(p.image?.id ?? ''), 880, y + 20, 72),
      text(nameOf(p), 970, y + 42, fitSize(nameOf(p), 28, 270), { weight: 900, fill: t.ink }),
      text(
        [p.job.trim(), p.height ? `${show(p.height)} cm` : ''].filter(Boolean).join('・'),
        970,
        y + 78,
        19,
        { fill: t.soft },
      ),
      ...(['HP', 'MP', 'SAN'] as const).map((k, i) =>
        text(`${k} ${p.values[k] ?? '—'}`, 884 + i * 124, y + 128, 23, {
          weight: 700,
          fill: t.ink,
        }),
      ),
    );
  });
  return { width: W, height: H, background: t.bg, items };
}
