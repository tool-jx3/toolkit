import type { Picture, Shape } from '@/core/vector';
import { estimateTextWidth, wrapEstimated } from '@/core/vector';
import { circle, fitSize, line, mix, path, rect, text } from '@/core/vector/kit';
import { mistyPhoto } from '@/core/vector/paper';
import type { PageDoc } from './model';

interface Skin {
  page: string;
  bar: string;
  field: string;
  ink: string;
  soft: string;
  line: string;
  card: string;
  link: string;
}
const skin = (d: PageDoc): Skin =>
  d.dark
    ? {
        page: '#17191d',
        bar: '#26292f',
        field: '#17191d',
        ink: '#e9e9ec',
        soft: '#9a9ea8',
        line: '#363a42',
        card: '#202329',
        link: mix(d.accent, '#ffffff', 0.5),
      }
    : {
        page: '#ffffff',
        bar: '#e4e7ec',
        field: '#ffffff',
        ink: '#1f2328',
        soft: '#646b76',
        line: '#dcdfe5',
        card: '#f5f6f8',
        link: d.accent,
      };
/** 一行一個，太長的切掉 */
const clip1 = (t: string, size: number, w: number): string => {
  if (estimateTextWidth(t, size) <= w) return t;
  let out = '';
  for (const c of t) {
    if (estimateTextWidth(`${out}${c}…`, size) > w) break;
    out += c;
  }
  return `${out}…`;
};
const list = (t: string, max: number): string[] =>
  t
    .split('\n')
    .map((v) => v.trim())
    .filter(Boolean)
    .slice(0, max);
const cells = (t: string, max: number): string[][] =>
  list(t, max).map((l) => l.split(/[｜|]/).map((v) => v.trim()));

interface Ctx {
  d: PageDoc;
  k: Skin;
  /** 內容的左邊、寬 */
  x: number;
  w: number;
  phone: boolean;
  /** 字級的倍率 */
  z: number;
}
/** 由上往下排，y 會往下走 */
class Flow {
  items: Shape[] = [];
  constructor(public y: number) {}
  add(...s: Shape[]) {
    this.items.push(...s);
  }
  para(
    t: string,
    x: number,
    w: number,
    size: number,
    fill: string,
    o: { weight?: number; lead?: number; max?: number } = {},
  ) {
    const lead = o.lead ?? 1.65;
    const all = wrapEstimated(t, size, w);
    const lines = all.slice(0, o.max ?? 999);
    if (all.length > lines.length) lines[lines.length - 1] = `${lines.at(-1)!.slice(0, -1)}…`;
    for (const l of lines) {
      this.add(text(l, x, this.y + (size * lead) / 2, size, { fill, weight: o.weight }));
      this.y += size * lead;
    }
  }
}
const magnifier = (x: number, y: number, s: number, c: string): Shape[] => [
  circle(x, y, s * 0.36, { stroke: c, width: s * 0.13 }),
  line(x + s * 0.27, y + s * 0.27, x + s * 0.52, y + s * 0.52, {
    stroke: c,
    width: s * 0.13,
    cap: 'round',
  }),
];
function search({ d, k, x, w, z, phone }: Ctx, f: Flow) {
  const box = phone ? w : Math.min(w, 720);
  const lead = phone ? 0 : 150;
  const by = f.y;
  f.add(
    ...(phone
      ? [
          text(d.site.trim(), x + w / 2, by + 16 * z, 34 * z, {
            anchor: 'middle',
            weight: 700,
            fill: k.link,
          }),
        ]
      : [
          text(d.site.trim(), x, by + 27, fitSize(d.site.trim(), 34, 130), {
            weight: 700,
            fill: k.link,
          }),
        ]),
    rect(x + lead, by + (phone ? 46 * z : 0), box - lead, 54 * z, {
      fill: k.field,
      stroke: k.line,
      width: 2,
      radius: 27 * z,
    }),
    text(
      clip1(d.title, 21 * z, box - lead - 90 * z),
      x + lead + 26 * z,
      by + (phone ? 73 : 27) * z,
      21 * z,
      { fill: k.ink },
    ),
    ...magnifier(x + box - 34 * z, by + (phone ? 71 : 25) * z, 24 * z, k.link),
  );
  f.y += (phone ? 122 : 78) * z;
  const tabs = ['全部', '圖片', '影片', '地圖', '新聞'];
  tabs.forEach((t, i) => {
    const tx = x + (lead ? lead : 0) + 14 * z + i * 74 * z;
    f.add(
      text(t, tx, f.y, 18 * z, { fill: i ? k.soft : k.link, weight: i ? 400 : 700 }),
      ...(i
        ? []
        : [
            line(tx - 4, f.y + 19 * z, tx + 40 * z, f.y + 19 * z, { stroke: k.link, width: 3 * z }),
          ]),
    );
  });
  f.y += 22 * z;
  f.add(line(phone ? 0 : x, f.y, x + w + (phone ? x : 0), f.y, { stroke: k.line, width: 1.5 }));
  f.y += 14 * z;
  const rx = x + lead;
  const rw = phone ? w : 680;
  if (d.sub.trim()) f.para(d.sub.trim(), rx, rw, 16 * z, k.soft);
  f.y += 12 * z;
  for (const [t = '', u = '', s = ''] of cells(d.body, 8)) {
    f.add(
      circle(rx + 13 * z, f.y + 14 * z, 13 * z, { fill: mix(k.link, k.page, 0.72) }),
      text([...(u || t)][0] ?? '', rx + 13 * z, f.y + 15 * z, 15 * z, {
        anchor: 'middle',
        weight: 700,
        fill: k.link,
      }),
    );
    f.add(text(clip1(u, 16 * z, rw - 50 * z), rx + 36 * z, f.y + 14 * z, 16 * z, { fill: k.soft }));
    f.y += 32 * z;
    f.para(t, rx, rw, 24 * z, k.link, { lead: 1.45, max: 2 });
    f.para(s, rx, rw, 18 * z, k.ink, { max: 4 });
    f.y += 28 * z;
  }
  const more = list(d.side, 8);
  if (more.length) {
    f.para('相關搜尋', rx, rw, 22 * z, k.ink, { weight: 700 });
    f.y += 8 * z;
    const cols = phone ? 1 : 2;
    const cw = (rw - (cols - 1) * 14) / cols;
    more.forEach((t, i) => {
      const cx = rx + (i % cols) * (cw + 14);
      const cy = f.y + Math.floor(i / cols) * 56 * z;
      f.add(
        rect(cx, cy, cw, 46 * z, { fill: k.card, radius: 23 * z }),
        ...magnifier(cx + 26 * z, cy + 22 * z, 17 * z, k.soft),
        text(clip1(t, 18 * z, cw - 70 * z), cx + 50 * z, cy + 24 * z, 18 * z, { fill: k.ink }),
      );
    });
    f.y += Math.ceil(more.length / cols) * 56 * z;
  }
}
function history({ d, k, x, w, z, phone }: Ctx, f: Flow) {
  f.para(d.site.trim(), x, w, 32 * z, k.ink, { weight: 700 });
  f.y += 10 * z;
  f.add(
    rect(x, f.y, phone ? w : Math.min(w, 620), 48 * z, { fill: k.card, radius: 24 * z }),
    ...magnifier(x + 28 * z, f.y + 23 * z, 18 * z, k.soft),
    text('搜尋紀錄', x + 54 * z, f.y + 25 * z, 18 * z, { fill: k.soft }),
  );
  f.y += 72 * z;
  const rows = cells(d.body, 20);
  const row = 58 * z;
  const h = rows.length * row + 66 * z;
  f.add(
    rect(x, f.y, w, h, { fill: k.card, stroke: k.line, width: 1.5, radius: 14 * z }),
    text(clip1(d.title, 21 * z, w - 60 * z), x + 24 * z, f.y + 34 * z, 21 * z, {
      weight: 700,
      fill: k.ink,
    }),
  );
  if (d.sub.trim())
    f.add(
      text(clip1(d.sub.trim(), 16 * z, w * 0.4), x + w - 24 * z, f.y + 34 * z, 16 * z, {
        anchor: 'end',
        fill: k.soft,
      }),
    );
  rows.forEach(([t = '', name = '', site = ''], i) => {
    const y = f.y + 62 * z + (i + 0.5) * row;
    const nx = x + 134 * z;
    f.add(
      ...(i
        ? [line(x + 24 * z, y - row / 2, x + w - 24 * z, y - row / 2, { stroke: k.line, width: 1 })]
        : []),
      text(t, x + 24 * z, y, 17 * z, { fill: k.soft }),
      rect(nx - 36 * z, y - 11 * z, 22 * z, 22 * z, {
        fill: mix(k.link, k.page, 0.65),
        radius: 5 * z,
      }),
      text([...(site || name)][0] ?? '', nx - 25 * z, y + z, 14 * z, {
        anchor: 'middle',
        weight: 700,
        fill: k.link,
      }),
      text(
        clip1(name, 19 * z, w - 158 * z - (phone ? 0 : 220)),
        nx,
        phone ? y - 11 * z : y,
        19 * z,
        { fill: k.ink },
      ),
      phone
        ? text(clip1(site, 15 * z, w - 170 * z), nx, y + 13 * z, 15 * z, { fill: k.soft })
        : text(clip1(site, 16, 200), x + w - 24, y, 16, { anchor: 'end', fill: k.soft }),
    );
  });
  f.y += h + 20 * z;
}
function wiki({ d, k, x, w, z, phone }: Ctx, f: Flow) {
  const rows = cells(d.side, 10);
  f.para(d.title, x, w, 40 * z, k.ink, { lead: 1.3 });
  f.add(line(x, f.y + 6 * z, x + w, f.y + 6 * z, { stroke: k.line, width: 2 }));
  f.y += 16 * z;
  f.para(`出自 ${d.site.trim()}`, x, w, 16 * z, k.soft);
  f.y += 8 * z;
  const bw = phone ? w : 300;
  const ph = bw * 0.62;
  const rh = 40 * z;
  const bh = 52 * z + ph + rows.length * rh + 12 * z;
  const box = (bx: number, by: number) => {
    f.add(
      rect(bx, by, bw, bh, { fill: k.card, stroke: k.line, width: 1.5 }),
      text(clip1(d.title, 20 * z, bw - 24), bx + bw / 2, by + 27 * z, 20 * z, {
        anchor: 'middle',
        weight: 700,
        fill: k.ink,
      }),
      ...mistyPhoto(bx + 10, by + 50 * z, bw - 20, ph, d.seed, d.accent),
    );
    rows.forEach(([a = '', b = ''], i) => {
      const y = by + 58 * z + ph + (i + 0.5) * rh;
      f.add(
        text(a, bx + 14, y, 16 * z, { weight: 700, fill: k.ink }),
        text(clip1(b, 16 * z, bw * 0.58), bx + bw * 0.4, y, 16 * z, { fill: k.ink }),
      );
    });
  };
  const top = f.y;
  const hasBox = !!rows.length;
  if (d.sub.trim()) {
    const nw = phone || !hasBox ? w : w - bw - 30;
    f.add(
      rect(x, f.y, nw, 50 * z, { fill: k.card, stroke: k.line, width: 1 }),
      rect(x, f.y, 7 * z, 50 * z, { fill: '#e8a33d' }),
      text(clip1(d.sub.trim(), 17 * z, nw - 40 * z), x + 24 * z, f.y + 26 * z, 17 * z, {
        fill: k.ink,
      }),
    );
    f.y += 66 * z;
  }
  if (phone && hasBox) {
    box(x, f.y);
    f.y += bh + 18 * z;
  }
  const under = top + bh + 14;
  for (const raw of list(d.body, 40)) {
    const near = !phone && hasBox && f.y < under;
    const pw = near ? w - bw - 30 : w;
    const head = /^【(.+?)】$/.exec(raw);
    if (head) {
      f.y += 14 * z;
      f.para(head[1]!, x, pw, 27 * z, k.ink, { lead: 1.4 });
      f.add(line(x, f.y + 3, x + pw, f.y + 3, { stroke: k.line, width: 1.5 }));
      f.y += 12 * z;
    } else {
      f.para(raw, x, pw, 19 * z, k.ink, { lead: 1.75 });
      f.y += 8 * z;
    }
  }
  if (!phone && hasBox) {
    box(x + w - bw, top);
    f.y = Math.max(f.y, under);
  }
}
function news({ d, k, x, w, z, phone }: Ctx, f: Flow) {
  f.add(
    rect(phone ? 0 : x, f.y - 8 * z, phone ? w + x * 2 : w, 66 * z, { fill: d.accent }),
    text(d.site.trim(), x + (phone ? 0 : 24), f.y + 26 * z, 34 * z, {
      weight: 700,
      fill: '#ffffff',
    }),
  );
  if (!phone)
    for (const [i, t] of ['地方', '社會', '生活', '副刊'].entries())
      f.add(
        text(t, x + w - 290 + i * 72, f.y + 26, 19, {
          fill: '#ffffff',
          opacity: i ? 0.8 : 1,
          weight: i ? 400 : 700,
        }),
      );
  f.y += 84 * z;
  const side = list(d.side, 6);
  const mw = phone || !side.length ? w : w - 330;
  const top = f.y;
  f.para(d.title, x, mw, 36 * z, k.ink, { weight: 700, lead: 1.4 });
  f.y += 6 * z;
  if (d.sub.trim()) f.para(d.sub.trim(), x, mw, 17 * z, k.soft);
  f.y += 12 * z;
  const ph = mw * 0.5;
  f.add(...mistyPhoto(x, f.y, mw, ph, d.seed, d.accent));
  f.y += ph + 22 * z;
  for (const p of list(d.body, 30)) {
    f.para(p, x, mw, 20 * z, k.ink, { lead: 1.8 });
    f.y += 12 * z;
  }
  if (!side.length) return;
  const sx = phone ? x : x + mw + 36;
  const sw = phone ? w : w - mw - 36;
  const s = phone ? f : new Flow(top);
  s.add(
    rect(sx, s.y, 6 * z, 28 * z, { fill: d.accent }),
    text('相關新聞', sx + 18 * z, s.y + 15 * z, 22 * z, { weight: 700, fill: k.ink }),
  );
  s.y += 44 * z;
  for (const t of side) {
    s.para(t, sx, sw, 18 * z, k.ink, { lead: 1.5, max: 3 });
    s.add(line(sx, s.y + 9 * z, sx + sw, s.y + 9 * z, { stroke: k.line, width: 1 }));
    s.y += 20 * z;
  }
  if (!phone) {
    f.add(...s.items);
    f.y = Math.max(f.y, s.y);
  }
}
function gone({ d, k, x, w, z }: Ctx, f: Flow) {
  const cx = x + w / 2;
  f.y += 50 * z;
  /* 皺眉頭的紙 */
  f.add(
    path(`M${cx - 52 * z} ${f.y}h${74 * z}l${30 * z} ${30 * z}v${96 * z}h${-104 * z}z`, {
      fill: k.card,
      stroke: k.soft,
      width: 4 * z,
      join: 'round',
    }),
    path(`M${cx + 22 * z} ${f.y}v${30 * z}h${30 * z}`, {
      stroke: k.soft,
      width: 4 * z,
      join: 'round',
    }),
    circle(cx - 20 * z, f.y + 62 * z, 5 * z, { fill: k.soft }),
    circle(cx + 20 * z, f.y + 62 * z, 5 * z, { fill: k.soft }),
    path(`M${cx - 22 * z} ${f.y + 94 * z}q${22 * z} ${-18 * z} ${44 * z} 0`, {
      stroke: k.soft,
      width: 4 * z,
      cap: 'round',
    }),
  );
  f.y += 164 * z;
  const center = (t: string, size: number, fill: string, weight = 400) => {
    for (const l of wrapEstimated(t, size, w * 0.9)) {
      f.add(text(l, cx, f.y + size * 0.8, size, { anchor: 'middle', fill, weight }));
      f.y += size * 1.7;
    }
  };
  if (d.sub.trim()) center(d.sub.trim(), 64 * z, k.link, 700);
  center(d.title, 32 * z, k.ink, 700);
  f.y += 16 * z;
  for (const l of d.body.split('\n').slice(0, 20)) {
    if (l.trim()) center(l.trim(), 20 * z, k.soft);
    else f.y += 22 * z;
  }
  f.y += 26 * z;
  f.add(
    rect(cx - 90 * z, f.y, 180 * z, 52 * z, { fill: k.link, radius: 26 * z }),
    text('重新整理', cx, f.y + 27 * z, 20 * z, {
      anchor: 'middle',
      weight: 700,
      fill: d.dark ? '#17191d' : '#ffffff',
    }),
  );
  f.y += 90 * z;
}
const DRAW = { search, history, wiki, news, gone };
const [DW, DH] = [1280, 860];
const [MW, MH] = [720, 1440];
export function pagePicture(d: PageDoc): Picture {
  const k = skin(d);
  const phone = d.device === 'phone';
  const url = d.url.trim();
  if (!phone) {
    const f = new Flow(152);
    DRAW[d.kind]({ d, k, x: 60, w: DW - 120, phone, z: 1 }, f);
    const h = Math.max(DH, Math.ceil(f.y + 50));
    const tabs = list(d.tabs, 5);
    const tw = Math.min(270, (DW - 240) / Math.max(1, tabs.length));
    return {
      width: DW,
      height: h,
      background: k.page,
      items: [
        ...f.items,
        rect(0, 0, DW, 112, { fill: k.bar }),
        rect(0, 0, DW, 54, { fill: mix(k.bar, '#000000', d.dark ? 0.3 : 0.1) }),
        ...tabs.flatMap((t, i): Shape[] => {
          const x = 18 + i * (tw + 4);
          const on = i === 0;
          return [
            ...(on
              ? [
                  path(
                    `M${x} 54V22Q${x} 10 ${x + 12} 10H${x + tw - 12}Q${x + tw} 10 ${x + tw} 22V54Z`,
                    { fill: k.bar },
                  ),
                ]
              : []),
            circle(x + 22, 32, 8, { fill: on ? k.link : k.soft }),
            text(clip1(t, 15, tw - 72), x + 38, 33, 15, { fill: on ? k.ink : k.soft }),
            path(`M${x + tw - 24} 27l10 10m0 -10l-10 10`, {
              stroke: k.soft,
              width: 1.8,
              cap: 'round',
            }),
          ];
        }),
        path('M1170 32h14M1207 25h14v14h-14ZM1246 25l14 14m0 -14l-14 14', {
          stroke: k.ink,
          width: 1.8,
        }),
        path('M42 74l-12 10l12 10M30 84h24', {
          stroke: k.ink,
          width: 2.6,
          cap: 'round',
          join: 'round',
        }),
        path('M84 74l12 10l-12 10M96 84h-24', {
          stroke: k.soft,
          width: 2.6,
          cap: 'round',
          join: 'round',
          opacity: 0.6,
        }),
        path('M137 76A12 12 0 1 0 140 86M139 70v8h-8', {
          stroke: k.ink,
          width: 2.6,
          cap: 'round',
          join: 'round',
        }),
        rect(166, 64, DW - 270, 40, { fill: k.field, radius: 20 }),
        rect(186, 82, 13, 11, { fill: k.soft, radius: 2 }),
        path('M188.500 82v-4a4 4 0 0 1 8 0v4', { stroke: k.soft, width: 2 }),
        text(clip1(url, 17, DW - 350), 212, 85, 17, { fill: k.ink }),
        ...[0, 1, 2].map((i) => circle(DW - 44, 76 + i * 8, 2.4, { fill: k.ink })),
        circle(DW - 80, 84, 14, { fill: mix(k.link, k.bar, 0.4) }),
        line(0, 112, DW, 112, { stroke: k.line, width: 1.5 }),
      ],
    };
  }
  const f = new Flow(176);
  DRAW[d.kind]({ d, k, x: 36, w: MW - 72, phone, z: 1.42 }, f);
  const h = Math.max(MH, Math.ceil(f.y + 130));
  const b = Math.max(0.06, d.battery / 100);
  return {
    width: MW,
    height: h,
    background: k.page,
    items: [
      ...f.items,
      rect(0, 0, MW, 148, { fill: k.bar }),
      text(d.time.trim(), 48, 34, 25, { weight: 700, fill: k.ink }),
      ...[0, 1, 2, 3].map((i) =>
        rect(MW - 168 + i * 10, 40 - i * 5, 7, 6 + i * 5, {
          fill: k.ink,
          opacity: i > 1 ? 0.3 : 1,
          radius: 1.5,
        }),
      ),
      rect(MW - 104, 23, 48, 23, { stroke: k.ink, width: 2.4, radius: 6 }),
      rect(MW - 100, 27, 40 * b, 15, { fill: d.battery <= 20 ? '#e5484d' : k.ink, radius: 3 }),
      rect(MW - 54, 30, 4, 9, { fill: k.ink, radius: 2 }),
      rect(30, 68, MW - 60, 62, { fill: k.field, radius: 31 }),
      rect(58, 97, 17, 14, { fill: k.soft, radius: 2.5 }),
      path('M61.500 97v-5a5 5 0 0 1 10 0v5', { stroke: k.soft, width: 2.6 }),
      text(clip1(url, 24, MW - 190), 90, 100, 24, { fill: k.ink }),
      path(`M${MW - 60} 90A12 12 0 1 0 ${MW - 57} 102M${MW - 57} 84v9h-9`, {
        stroke: k.ink,
        width: 2.8,
        cap: 'round',
        join: 'round',
      }),
      rect(0, h - 104, MW, 104, { fill: k.bar }),
      path(`M96 ${h - 72}l-16 16l16 16M226 ${h - 72}l16 16l-16 16`, {
        stroke: k.ink,
        width: 3.4,
        cap: 'round',
        join: 'round',
      }),
      path(`M360 ${h - 78}v30m-10 -20l10 -10l10 10M346 ${h - 58}v22h28v-22`, {
        stroke: k.ink,
        width: 3.2,
        cap: 'round',
        join: 'round',
      }),
      path(`M476 ${h - 76}h28v38l-14 -10l-14 10z`, { stroke: k.ink, width: 3.2, join: 'round' }),
      rect(610, h - 74, 32, 32, { stroke: k.ink, width: 3.2, radius: 7 }),
      text(String(list(d.tabs, 99).length || 1), 626, h - 57, 18, {
        anchor: 'middle',
        weight: 700,
        fill: k.ink,
      }),
      rect(MW / 2 - 110, h - 16, 220, 7, { fill: k.ink, radius: 4 }),
    ],
  };
}
