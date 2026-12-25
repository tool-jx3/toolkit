/**
 * 印出來：實際大小的紙型分頁 PDF、一整張的 PDF 與 SVG。線是向量，文字是 300 dpi 的小圖（PDF 不用帶中文字型）。
 * 一頁一頁剪開再拼起來：每頁四邊留 1 公分，裡面的框對齊框。
 */
import { type Picture, pictureBlob } from '@/core/vector';
import { INKS, pathOf, placer, WORD_COLORS } from './drawing';
import { boundsOf, type Line, type P2 } from './geom';
import type { Paper } from './model';
import { type Lay, nest } from './nest';
import type { Sheet, Word } from './sheet';

/** 公釐 */
export const PAPER_SIZE: Record<Paper, { w: number; h: number }> = {
  A4: { w: 210, h: 297 },
  A3: { w: 297, h: 420 },
  Letter: { w: 215.9, h: 279.4 },
};
export const MARGIN = 10;
export const PT = 72 / 25.4;
/** 紙型離整張的邊至少這麼遠（公分），剪的線才不會疊在頁框上 */
const EDGE = 0.15;

export interface Tiles {
  lays: Lay[];
  /** 整張多大（公分） */
  width: number;
  height: number;
  cols: number;
  rows: number;
  /** 有東西的頁：第幾欄、第幾列（從左上數） */
  pages: { col: number; row: number; name: string }[];
  /** 一頁裡面的範圍（公分） */
  tw: number;
  th: number;
}
/** 頁名：A1、A2、B1…（列是字母，欄是數字） */
export const pageName = (row: number, col: number): string =>
  `${row >= 26 ? String.fromCharCode(64 + Math.floor(row / 26)) : ''}${String.fromCharCode(65 + (row % 26))}${col + 1}`;

export function tilesOf(sheets: readonly Sheet[], paper: Paper): Tiles {
  const { w, h } = PAPER_SIZE[paper];
  const tw = (w - MARGIN * 2) / 10;
  const th = (h - MARGIN * 2) / 10;
  const boxes = sheets.map((s) => boundsOf([s.outline]));
  const widest = Math.max(...boxes.map((b) => b.x1 - b.x0));
  const least = Math.max(1, Math.ceil((widest + EDGE * 2) / tw - 1e-6));
  const scale = Math.max(...boxes.map((b) => b.y1 - b.y0)) > 25 ? 1 : 0.4;
  let best: Tiles | null = null;
  for (let cols = least; cols <= Math.max(least + 3, 5); cols++) {
    const { lays: raw, length: used } = nest(
      sheets.map((s) => ({ id: s.id, line: s.outline })),
      cols * tw - EDGE * 2,
      { cell: 0.5 * scale + 0.1, gap: 0.6 * scale, turn: false },
    );
    const lays = raw.map((l) => ({ ...l, x: l.x + EDGE, y: l.y + EDGE }));
    const length = used + EDGE * 2;
    const rows = Math.max(1, Math.ceil(length / th - 1e-6));
    const height = rows * th;
    const hit = new Set<number>();
    for (const l of lays) {
      /* 沿著外框走，加上裡面的格子，看碰到哪幾頁 */
      for (const [x, y] of touch(l.line, Math.min(tw, th) / 6)) {
        const [u, v] = [x + l.x, height - (y + l.y)];
        for (const [du, dv] of [
          [-0.1, -0.1],
          [0.1, 0.1],
        ] as const) {
          const c = Math.floor((u + du) / tw);
          const r = Math.floor((v + dv) / th);
          if (c >= 0 && c < cols && r >= 0 && r < rows) hit.add(r * cols + c);
        }
      }
    }
    const pages = [...hit]
      .sort((p, q) => p - q)
      .map((i) => ({
        row: Math.floor(i / cols),
        col: i % cols,
        name: pageName(Math.floor(i / cols), i % cols),
      }));
    if (!best || pages.length < best.pages.length)
      best = { lays, width: cols * tw, height, cols, rows, pages, tw, th };
  }
  return best!;
}
function* touch(line: Line, step: number): Generator<P2> {
  const b = boundsOf([line]);
  for (let i = 0; i < line.length; i++) {
    const [p, q] = [line[i]!, line[(i + 1) % line.length]!];
    const n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / step));
    for (let k = 0; k < n; k++)
      yield [p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n];
  }
  for (let y = b.y0 + step / 2; y < b.y1; y += step)
    for (let x = b.x0 + step / 2; x < b.x1; x += step) {
      let odd = false;
      for (let i = 0, j = line.length - 1; i < line.length; j = i++) {
        const [p, q] = [line[i]!, line[j]!];
        if (p[1] > y !== q[1] > y && x < ((q[0] - p[0]) * (y - p[1])) / (q[1] - p[1]) + p[0])
          odd = !odd;
      }
      if (odd) yield [x, y];
    }
}

/** 一段字 → PNG 與它的大小（公釐）；測試裡沒有畫布時給 null */
export type WordImage = (t: {
  text: string;
  mm: number;
  color: string;
  bold: boolean;
}) => Promise<{ bytes: ArrayBuffer; w: number; h: number } | null>;
export const drawWord: WordImage = async ({ text, mm, color, bold }) => {
  const size = Math.max(12, (mm / 25.4) * 300);
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const font = `${bold ? 700 : 400} ${size}px "Noto Sans TC","Noto Sans CJK TC","PingFang TC","Microsoft JhengHei",sans-serif`;
  ctx.font = font;
  canvas.width = Math.max(1, Math.ceil(ctx.measureText(text).width + size * 0.2));
  canvas.height = Math.ceil(size * 1.4);
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, canvas.width / 2, canvas.height / 2);
  const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, 'image/png'));
  const k = mm / size;
  return blob
    ? { bytes: await blob.arrayBuffer(), w: canvas.width * k, h: canvas.height * k }
    : null;
};

export interface PrintJob {
  title: string;
  about: string;
  sheets: readonly Sheet[];
  /** 不給＝一整張 */
  paper: Paper | null;
  /** 附在後面的頁（縫製順序）：照紙張大小 */
  guide?: readonly Picture[];
  word?: WordImage;
  check?: () => void;
  progress?: (k: number) => void;
}
/** 整張印的寬度（公分）：影印店大圖輸出常見的 91 公分捲紙，扣掉邊 */
const ROLL = 88;

export async function patternPdf(o: PrintJob): Promise<Blob> {
  const lib = await import('pdf-lib');
  const { PDFDocument, rgb, degrees, LineCapStyle } = lib;
  const doc = await PDFDocument.create();
  doc.setTitle(o.title);
  doc.setProducer('TRPG Toolkit（pdf-lib）');
  const draw = o.word ?? drawWord;
  const hex = (c: string) =>
    rgb(
      ...([1, 3, 5].map((i) => Number.parseInt(c.slice(i, i + 2), 16) / 255) as [
        number,
        number,
        number,
      ]),
    );
  type Page = ReturnType<typeof doc.addPage>;
  const made = new Map<
    string,
    Promise<{ img: Awaited<ReturnType<typeof doc.embedPng>>; w: number; h: number } | null>
  >();
  /** 字的中心在 (x, y)（公釐，y 往下） */
  const put = async (
    page: Page,
    H: number,
    text: string,
    x: number,
    y: number,
    mm: number,
    p: { deg?: number; bold?: boolean; color?: string; left?: boolean } = {},
  ) => {
    const spec = {
      text,
      mm: Math.round(mm * 20) / 20,
      color: p.color ?? '#1c1c22',
      bold: !!p.bold,
    };
    if (spec.mm < 0.4) return;
    const key = JSON.stringify(spec);
    let job = made.get(key);
    if (!job) {
      job = draw(spec).then(async (r) =>
        r ? { img: await doc.embedPng(r.bytes), w: r.w, h: r.h } : null,
      );
      made.set(key, job);
    }
    const r = await job;
    if (!r) return;
    const a = ((p.deg ?? 0) * Math.PI) / 180;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const cx = p.left ? x + r.w / 2 : x;
    /* 圖的左下角：從中心往回退 */
    const bx = cx * PT - ((r.w / 2) * c - (r.h / 2) * s) * PT;
    const by = (H - y) * PT - ((r.w / 2) * s + (r.h / 2) * c) * PT;
    page.drawImage(r.img, {
      x: bx,
      y: by,
      width: r.w * PT,
      height: r.h * PT,
      rotate: degrees(p.deg ?? 0),
    });
  };
  const stroke = (
    page: Page,
    H: number,
    d: string,
    color: string,
    mm: number,
    dash?: readonly number[],
    p: { fill?: string; round?: boolean; opacity?: number } = {},
  ) =>
    page.drawSvgPath(d, {
      x: 0,
      y: H * PT,
      scale: 1,
      borderColor: hex(color),
      borderWidth: mm * PT,
      borderDashArray: dash?.map((v) => v * PT),
      borderLineCap: p.round ? LineCapStyle.Round : LineCapStyle.Butt,
      borderOpacity: p.opacity,
      color: p.fill ? hex(p.fill) : undefined,
    });
  /** 一頁上畫這塊範圍：origin＝整張上的哪裡是這頁框框的左上角（公分） */
  const patterns = async (
    page: Page,
    H: number,
    lays: readonly Lay[],
    height: number,
    origin: P2,
    box: { w: number; h: number },
  ) => {
    page.pushOperators(
      lib.pushGraphicsState(),
      lib.rectangle(MARGIN * PT, (H - MARGIN - box.h) * PT, box.w * PT, box.h * PT),
      lib.clip(),
      lib.endPath(),
    );
    const words: { w: Word; at: P2 }[] = [];
    for (const l of lays) {
      const s = o.sheets.find((q) => q.id === l.id)!;
      const [x0, y0] = [l.x - origin[0], height - l.y - l.h - origin[1]];
      if (x0 * 10 > box.w || y0 * 10 > box.h || (x0 + l.w) * 10 < 0 || (y0 + l.h) * 10 < 0)
        continue;
      const to = placer(s, l, height);
      const mm = (p: P2): P2 => {
        const [x, y] = to(p);
        return [(x - origin[0]) * 10 + MARGIN, (y - origin[1]) * 10 + MARGIN];
      };
      const at = (p: P2): P2 => {
        const [x, y] = mm(p);
        return [x * PT, y * PT];
      };
      for (const i of s.inks) {
        const v = INKS[i.kind];
        stroke(page, H, pathOf(i.pts, i.closed, at), v.color, v.mm, v.dash, {
          fill: i.fill ? v.color : undefined,
          round: i.kind === 'gather',
          opacity: i.kind === 'gather' ? 0.6 : undefined,
        });
      }
      for (const w of s.words) words.push({ w, at: mm(w.at) });
    }
    for (const { w, at } of words) {
      const far = Math.max(w.size * 10 * w.text.length, 10);
      if (
        at[0] < -far ||
        at[1] < -far ||
        at[0] > box.w + MARGIN + far ||
        at[1] > box.h + MARGIN + far
      )
        continue;
      await put(page, H, w.text, at[0], at[1], w.size * 10, {
        deg: w.deg,
        bold: w.bold,
        color: WORD_COLORS[w.tone ?? 'main'],
      });
    }
    page.pushOperators(lib.popGraphicsState());
  };
  const square = async (page: Page, H: number, x: number, y: number) => {
    stroke(page, H, box(x, y, 50, 50), '#1c1c22', 0.3);
    await put(page, H, '這一格要剛好 5 × 5 公分', x + 25, y + 23, 3.4);
    await put(page, H, '不對的話，列印改成「實際大小」', x + 25, y + 29, 2.7, { color: '#5c5c66' });
  };
  const box = (x: number, y: number, w: number, h: number) =>
    `M${x * PT} ${y * PT}h${w * PT}v${h * PT}h${-w * PT}Z`;

  if (!o.paper) {
    const { lays, length } = nest(
      o.sheets.map((s) => ({ id: s.id, line: s.outline })),
      Math.max(ROLL, ...o.sheets.map((s) => boundsOf([s.outline]).x1 - boundsOf([s.outline]).x0)),
      { cell: 0.7, gap: 0.8, turn: false },
    );
    const used = Math.max(8, ...lays.map((l) => l.x + l.w));
    const [w, h] = [used * 10, length * 10];
    const top = 66;
    const [W, H] = [Math.max(w, 150) + MARGIN * 2, h + top + MARGIN * 2];
    const page = doc.addPage([W * PT, H * PT]);
    await put(page, H, o.title, MARGIN + 58, MARGIN + 10, 7, { bold: true, left: true });
    await put(page, H, o.about, MARGIN + 58, MARGIN + 21, 4, { left: true });
    await square(page, H, MARGIN, MARGIN);
    await patterns(page, H, lays, length, [0, -top / 10], { w: Math.max(w, 130), h: h + top });
    o.progress?.(1);
    return save(doc);
  }

  const t = tilesOf(o.sheets, o.paper);
  const { w: W, h: H } = PAPER_SIZE[o.paper];
  const total = t.pages.length + 1 + (o.guide?.length ?? 0);
  let done = 0;
  const next = () => {
    done++;
    o.progress?.(done / total);
    o.check?.();
  };
  /* 第一頁：怎麼拼、校正方塊 */
  const first = doc.addPage([W * PT, H * PT]);
  await put(first, H, o.title, 15, 22, 8, { bold: true, left: true });
  await put(first, H, o.about, 15, 33, 4.2, { left: true });
  const tips = [
    '1. 列印選「實際大小」或 100%，不要選「符合頁面」。先印這一頁，量右邊的方塊。',
    `2. 其他 ${t.pages.length} 頁沿著細框剪掉右邊和下邊，照下圖的編號，框對齊框貼起來。`,
    '3. 粗的黑線是剪的線，虛線是縫的線。藍色粗線要抽皺，紅色虛線是摺線。',
    '4. 這份紙型是照尺寸算出來的，沒有實際縫過。先用便宜的布或胚布試做一件，合身再剪正式的布。',
  ];
  let y = 47;
  for (const line of tips) {
    for (const part of split(line, 26)) {
      await put(first, H, part, 15, y, 4, { left: true });
      y += 7;
    }
    y += 1.5;
  }
  await square(first, H, W - 65, 42);
  const room = { x: 15, y: Math.max(y + 6, 104), w: W - 30, h: 0 };
  room.h = H - 16 - room.y;
  const k = Math.min(room.w / (t.width * 10), room.h / (t.height * 10));
  const small = (p: P2): P2 => [(room.x + p[0] * 10 * k) * PT, (room.y + p[1] * 10 * k) * PT];
  for (const l of t.lays) {
    const s = o.sheets.find((q) => q.id === l.id)!;
    const to = placer(s, l, t.height);
    stroke(
      first,
      H,
      pathOf(s.outline, true, (p) => small(to(p))),
      '#1c1c22',
      0.25,
      undefined,
      { fill: '#f1ece1' },
    );
  }
  for (const p of t.pages) {
    const [x, q] = [room.x + p.col * t.tw * 10 * k, room.y + p.row * t.th * 10 * k];
    stroke(first, H, box(x, q, t.tw * 10 * k, t.th * 10 * k), '#2f7fd6', 0.2);
    await put(
      first,
      H,
      p.name,
      x + (t.tw * 10 * k) / 2,
      q + (t.th * 10 * k) / 2,
      Math.min(5, t.tw * 10 * k * 0.22),
      { color: '#1f5fa8' },
    );
  }
  next();

  for (const p of t.pages) {
    const page = doc.addPage([W * PT, H * PT]);
    const inner = { w: t.tw * 10, h: t.th * 10 };
    await patterns(page, H, t.lays, t.height, [p.col * t.tw, p.row * t.th], inner);
    stroke(page, H, box(MARGIN, MARGIN, inner.w, inner.h), '#9a9aa4', 0.15);
    /* 四邊中間的對齊記號：隔壁那一頁的同一條邊上也有 */
    for (const [x, q, name] of [
      [MARGIN + inner.w / 2, MARGIN, p.row ? `${pageName(p.row - 1, p.col)}` : ''],
      [
        MARGIN + inner.w / 2,
        MARGIN + inner.h,
        p.row < t.rows - 1 ? pageName(p.row + 1, p.col) : '',
      ],
      [MARGIN, MARGIN + inner.h / 2, p.col ? pageName(p.row, p.col - 1) : ''],
      [
        MARGIN + inner.w,
        MARGIN + inner.h / 2,
        p.col < t.cols - 1 ? pageName(p.row, p.col + 1) : '',
      ],
    ] as const) {
      if (!name) continue;
      stroke(
        page,
        H,
        `M${(x - 3) * PT} ${q * PT}L${x * PT} ${(q - 3) * PT}L${(x + 3) * PT} ${q * PT}L${x * PT} ${(q + 3) * PT}Z`,
        '#9a9aa4',
        0.2,
      );
      if (t.pages.some((v) => v.name === name)) {
        const side =
          q === MARGIN
            ? [0, -5.5]
            : q === MARGIN + inner.h
              ? [0, 5.5]
              : x === MARGIN
                ? [-5, 6]
                : [5, 6];
        await put(page, H, `接 ${name}`, x + side[0]!, q + side[1]!, 2.6, { color: '#77777f' });
      }
    }
    await put(page, H, p.name, MARGIN + 3, MARGIN - 4.6, 5, { bold: true, left: true });
    await put(page, H, o.title, MARGIN + 16, MARGIN - 4.6, 3, { left: true, color: '#5c5c66' });
    next();
  }
  for (const pic of o.guide ?? []) {
    const { blob } = await pictureBlob(pic, 'jpeg', 2);
    const img = await doc.embedJpg(await blob.arrayBuffer());
    doc.addPage([W * PT, H * PT]).drawImage(img, { x: 0, y: 0, width: W * PT, height: H * PT });
    next();
  }
  return save(doc);
}
const save = async (doc: { save(): Promise<Uint8Array> }) =>
  new Blob([(await doc.save()) as Uint8Array<ArrayBuffer>], { type: 'application/pdf' });
/** 照字數斷行（說明用）；標點不放在行首 */
const split = (t: string, n: number): string[] => {
  const out: string[] = [];
  let line = '';
  for (const c of t) {
    if (line.length >= n && !'，。、」；：'.includes(c)) {
      out.push(line);
      line = '';
    }
    line += c;
  }
  if (line) out.push(line);
  return out;
};

/* ---------- SVG ---------- */

const esc = (t: string) =>
  t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
/** 一整張，單位就是公釐：放進向量軟體、雷切軟體都是實際大小 */
export function patternSvg(sheets: readonly Sheet[], title: string): string {
  const { lays, length } = nest(
    sheets.map((s) => ({ id: s.id, line: s.outline })),
    Math.max(ROLL, ...sheets.map((s) => boundsOf([s.outline]).x1 - boundsOf([s.outline]).x0)),
    { cell: 0.7, gap: 0.8, turn: false },
  );
  const used = Math.max(...lays.map((l) => l.x + l.w));
  const [W, H] = [used * 10 + MARGIN * 2, length * 10 + MARGIN * 2];
  const parts = lays.map((l) => {
    const s = sheets.find((q) => q.id === l.id)!;
    const to = placer(s, l, length);
    const at = (p: P2): P2 => {
      const [x, y] = to(p);
      return [x * 10 + MARGIN, y * 10 + MARGIN];
    };
    const inks = s.inks.map((i) => {
      const v = INKS[i.kind];
      return `<path class="${i.kind}" d="${pathOf(i.pts, i.closed, at)}" fill="${i.fill ? v.color : 'none'}" stroke="${v.color}" stroke-width="${v.mm}"${v.dash ? ` stroke-dasharray="${v.dash.join(' ')}"` : ''}/>`;
    });
    const words = s.words.map((w) => {
      const [x, y] = at(w.at).map((n) => Math.round(n * 100) / 100) as [number, number];
      return `<text x="${x}" y="${y}" font-size="${(w.size * 10).toFixed(2)}" fill="${WORD_COLORS[w.tone ?? 'main']}" text-anchor="middle" dominant-baseline="central"${w.bold ? ' font-weight="700"' : ''}${w.deg ? ` transform="rotate(${(-w.deg).toFixed(1)} ${x} ${y})"` : ''}>${esc(w.text)}</text>`;
    });
    return `<g id="${s.id}"><title>${esc(s.name)}</title>${inks.join('')}${words.join('')}</g>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W.toFixed(2)}mm" height="${H.toFixed(2)}mm" viewBox="0 0 ${W.toFixed(2)} ${H.toFixed(2)}" font-family="'Noto Sans TC','PingFang TC','Microsoft JhengHei',sans-serif"><title>${esc(title)}</title>${parts.join('')}</svg>`;
}
