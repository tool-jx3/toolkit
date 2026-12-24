/** 匯出的東西：清單的文字、表格、字幕檔，和 A4 的報告（向量圖，一頁一張） */
import { type Picture, type Shape, wrapEstimated } from '@/core/vector';
import {
  type Bitmap,
  circle,
  coverImage,
  line,
  path,
  rect,
  text as words,
} from '@/core/vector/kit';
import { type CheckItem, GROUPS } from './checks';
import type { CheckDoc, Note, Video } from './model';
import {
  byGroup,
  type ItemState,
  itemStatus,
  nameProblems,
  openNotes,
  shotAt,
  specProblems,
  verdictOf,
} from './status';
import {
  clockText,
  codecText,
  nameText,
  STATE_LABEL,
  secondsText,
  sizeText,
  specText,
} from './strings';

export const itemText = (items: readonly CheckItem[], id: string): string =>
  items.find((i) => i.id === id)?.text || '其他';
const shotName = (v: Video, t: number): string => `第 ${shotAt(v, t) + 1} 個鏡頭`;
const heading = (d: CheckDoc, v: Video): string =>
  `${v.name}${v.version > 1 ? `（第 ${v.version} 版）` : ''}${d.title ? `｜${d.title}` : ''}`;

/** 貼給做的人看的清單 */
export function notesText(d: CheckDoc, videos: readonly Video[], done: boolean): string {
  const out: string[] = [];
  for (const v of videos) {
    const notes = done ? v.notes : openNotes(v);
    if (!notes.length) continue;
    out.push(`【${heading(d, v)}】要改 ${notes.length} 個地方`);
    for (const [i, n] of notes.entries()) {
      out.push(
        `${i + 1}. ${clockText(n.time)}（${shotName(v, n.time)}）${n.must ? '' : '〔可以的話〕'}${n.done ? '〔改好了〕' : ''}${itemText(d.items, n.item)}`,
      );
      for (const l of n.text.trim().split('\n').filter(Boolean)) out.push(`   ${l}`);
    }
    out.push('');
  }
  return out.join('\n').trimEnd();
}
/** 開頭是 = + - @ 的格子，試算表會當成算式 */
const cell = (v: string | number): string => {
  const s = String(v);
  return `"${(/^[=+\-@]/.test(s) ? `'${s}` : s).replaceAll('"', '""')}"`;
};
export function notesCsv(d: CheckDoc, videos: readonly Video[]): string {
  const rows: (string | number)[][] = [
    ['檔案', '版本', '時間', '鏡頭', '項目', '要怎麼改', '一定要改', '改好了'],
  ];
  for (const v of videos)
    for (const n of v.notes)
      rows.push([
        v.name,
        v.version,
        clockText(n.time),
        shotAt(v, n.time) + 1,
        itemText(d.items, n.item),
        n.text,
        n.must ? '是' : '否',
        n.done ? '是' : '否',
      ]);
  return `\ufeff${rows.map((r) => r.map(cell).join(',')).join('\r\n')}\r\n`;
}
const srtTime = (t: number): string => {
  const ms = Math.round(t * 1000);
  const p = (n: number, k = 2) => String(n).padStart(k, '0');
  return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`;
};
/** 字幕檔：和影片一起放進剪輯軟體，要改的地方會出現字 */
export function notesSrt(d: CheckDoc, v: Video): string {
  const notes = openNotes(v);
  return notes
    .map((n, i) => {
      const next = notes[i + 1]?.time ?? Number.POSITIVE_INFINITY;
      const end = Math.max(n.time + 0.4, Math.min(n.time + 2.5, next));
      const body = [itemText(d.items, n.item), ...n.text.split('\n').filter((l) => l.trim())];
      return `${i + 1}\n${srtTime(n.time)} --> ${srtTime(end)}\n${body.join('\n')}\n`;
    })
    .join('\n');
}

/* ---------- A4 報告 ---------- */

export const PAGE_W = 794;
export const PAGE_H = 1123;
export const A4 = { width: 210, height: 297 } as const;
const M = 48;
const INNER = PAGE_W - M * 2;
const INK = '#1d2430';
const SOFT = '#5d6675';
const LINE = '#cfd6e0';
const COLOR: Record<ItemState, string> = {
  todo: '#7a8494',
  ok: '#1f7a4d',
  auto: '#1f7a4d',
  skip: '#7a8494',
  look: '#96600a',
  bad: '#b3261e',
};

/** 靠左的字；align 給 end 時靠右 */
const text = (
  x: number,
  y: number,
  t: string,
  size: number,
  fill: string,
  { weight = 400, align = 'start' }: { weight?: number; align?: 'start' | 'end' } = {},
): Shape => words(t, x, y, size, { fill, weight, anchor: align });

class Pages {
  readonly pages: Picture[] = [];
  private items: Shape[] = [];
  private y = M;
  constructor(private readonly foot: string) {}
  /** 剩下的地方不夠就換頁；回傳這一塊的上緣 */
  take(height: number): number {
    if (this.y + height > PAGE_H - M - 16 && this.y > M) this.flush();
    const y = this.y;
    this.y += height;
    return y;
  }
  add(...shapes: Shape[]): void {
    this.items.push(...shapes);
  }
  title(label: string, note = ''): void {
    /* 標題不要單獨留在頁尾 */
    if (this.y + 110 > PAGE_H - M) this.flush();
    const y = this.take(38);
    this.add(text(M, y + 20, label, 17, INK, { weight: 700 }));
    if (note) this.add(text(PAGE_W - M, y + 20, note, 12, SOFT, { align: 'end' }));
    this.add(line(M, y + 34, PAGE_W - M, y + 34, { stroke: INK, width: 1.2 }));
  }
  private flush(): void {
    this.pages.push({ width: PAGE_W, height: PAGE_H, background: '#ffffff', items: this.items });
    this.items = [];
    this.y = M;
  }
  finish(): Picture[] {
    if (this.items.length) this.flush();
    const n = this.pages.length;
    return this.pages.map((p, i) => ({
      ...p,
      items: [
        ...p.items,
        text(M, PAGE_H - 28, this.foot, 11, SOFT),
        text(PAGE_W - M, PAGE_H - 28, `${i + 1} / ${n}`, 11, SOFT, { align: 'end' }),
      ],
    }));
  }
}
const lines = (
  t: string,
  x: number,
  y: number,
  size: number,
  width: number,
  fill: string,
  weight = 400,
) => {
  const list = wrapEstimated(t, size, width);
  return {
    count: list.length,
    shapes: list.map((l, i) => text(x, y + i * size * 1.5, l, size, fill, { weight })),
  };
};
/** 檢查表前面的記號：勾、叉、橫線、空格 */
function mark(state: ItemState | 'blank', x: number, y: number): Shape[] {
  const color = state === 'blank' ? INK : COLOR[state];
  const out: Shape[] = [rect(x - 7, y - 7, 14, 14, { stroke: color, width: 1.3, radius: 2 })];
  const p = { stroke: color, width: 2, cap: 'round', join: 'round' } as const;
  if (state === 'ok' || state === 'auto')
    out.push(path(`M${x - 4} ${y}L${x - 1} ${y + 3.5}L${x + 4.5} ${y - 4}`, p));
  if (state === 'bad')
    out.push(path(`M${x - 4} ${y - 4}L${x + 4} ${y + 4}M${x + 4} ${y - 4}L${x - 4} ${y + 4}`, p));
  if (state === 'skip') out.push(line(x - 4, y, x + 4, y, p));
  if (state === 'look')
    out.push(line(x, y - 4, x, y + 1, p), circle(x, y + 4.2, 1.1, { fill: color }));
  return out;
}

export type Frames = ReadonlyMap<string, ImageBitmap>;
const third = (b: ImageBitmap, k: number, x: number, y: number, w: number, h: number): Shape => ({
  type: 'image',
  source: b,
  x,
  y,
  w,
  h,
  crop: { x: (b.width / 3) * k, y: 0, w: b.width / 3, h: b.height },
});

function noteBlock(p: Pages, d: CheckDoc, v: Video, n: Note, no: number, frames: Frames): void {
  const ratio = v.info ? v.info.width / v.info.height : 16 / 9;
  const bitmap = n.frame ? frames.get(n.frame) : undefined;
  const w = bitmap ? Math.min(230, 170 * ratio) : 0;
  const h = w / ratio;
  const left = M + (w ? w + 18 : 0);
  const width = PAGE_W - M - left;
  const item = lines(itemText(d.items, n.item), left, 0, 14, width, INK, 700);
  const body = lines(n.text.trim(), left, 0, 13, width, INK);
  const need = 24 + item.count * 21 + (n.text.trim() ? body.count * 19.5 + 4 : 0);
  /* 寫很長的時候一頁放不下：照行數切開，後面的行自己找位置 */
  const y = p.take(Math.min(PAGE_H - M * 2 - 60, Math.max(h, need) + 18));
  if (bitmap) {
    const img: Bitmap = { source: bitmap, width: bitmap.width, height: bitmap.height };
    p.add(coverImage(img, M, y, w, h), rect(M, y, w, h, { stroke: LINE }));
    if (n.box) {
      const [bx, by, bw, bh] = n.box;
      p.add(
        rect(M + bx * w, y + by * h, bw * w, bh * h, { stroke: '#ffffff', width: 4, radius: 3 }),
      );
      p.add(
        rect(M + bx * w, y + by * h, bw * w, bh * h, { stroke: '#d32f2f', width: 2, radius: 3 }),
      );
    }
  }
  const tail = [n.must ? '一定要改' : '可以的話', n.done ? '改好了' : '']
    .filter(Boolean)
    .join('・');
  p.add(
    text(left, y + 9, `${no}.　${clockText(n.time)}　${shotName(v, n.time)}`, 12.5, SOFT, {
      weight: 700,
    }),
    text(PAGE_W - M, y + 9, tail, 12, n.done ? COLOR.ok : n.must ? COLOR.bad : COLOR.look, {
      weight: 700,
      align: 'end',
    }),
  );
  const limit = Math.floor((PAGE_H - M * 2 - 120) / 19.5);
  let top = y + 32;
  p.add(...lines(itemText(d.items, n.item), left, top, 14, width, INK, 700).shapes);
  top += item.count * 21;
  if (n.text.trim())
    p.add(...lines(n.text.trim(), left, top, 13, width, INK).shapes.slice(0, limit));
}

export interface ReportOptions {
  /** 附上所有鏡頭的縮圖 */
  shots: boolean;
  done: boolean;
}
export function reportPages(d: CheckDoc, v: Video, frames: Frames, o: ReportOptions): Picture[] {
  const p = new Pages(v.name);
  const verdict = verdictOf(d, v);
  const name = lines(d.title || v.name, M, 0, 24, INNER, INK, 700);
  let y = p.take(name.count * 36 + 10);
  p.add(...lines(d.title || v.name, M, y + 18, 24, INNER, INK, 700).shapes);
  const today = new Date();
  const facts = [
    d.title ? v.name : '',
    v.version > 1 ? `第 ${v.version} 版` : '',
    d.by ? `檢查：${d.by}` : '',
    `${today.getFullYear()}/${today.getMonth() + 1}/${today.getDate()}`,
  ];
  const i = v.info;
  const media = i
    ? [
        `${i.width} × ${i.height}`,
        i.fps ? `每秒 ${Math.round(i.fps * 100) / 100} 格` : '',
        secondsText(i.seconds),
        v.size ? sizeText(v.size) : '',
        [codecText(i.codec), i.sound && codecText(i.sound)].filter(Boolean).join('＋'),
        v.loud && v.loud.lufs > -90 ? `${v.loud.lufs.toFixed(1)} LUFS` : '',
        `${v.shots.length} 個鏡頭`,
      ]
    : ['還沒看過影片'];
  for (const row of [facts, media]) {
    const t = row.filter(Boolean).join('　');
    const l = lines(t, M, 0, 12.5, INNER, SOFT);
    y = p.take(l.count * 19 + 3);
    p.add(...lines(t, M, y + 9, 12.5, INNER, SOFT).shapes);
  }

  y = p.take(66);
  const color = verdict.ready ? COLOR.ok : verdict.must ? COLOR.bad : COLOR.look;
  const say = verdict.ready
    ? '可以交件'
    : verdict.must
      ? `還不能交：有 ${verdict.must} 個地方一定要改`
      : `還沒檢查完：還有 ${verdict.left + verdict.look} 項`;
  p.add(
    rect(M, y + 10, INNER, 42, { fill: '#f4f6f9', stroke: color, width: 1.5, radius: 6 }),
    text(M + 16, y + 31, say, 16, color, { weight: 700 }),
  );
  if (verdict.maybe)
    p.add(
      text(PAGE_W - M - 16, y + 31, `可以的話再改 ${verdict.maybe} 個`, 12.5, SOFT, {
        align: 'end',
      }),
    );

  const notes = o.done ? v.notes : openNotes(v);
  if (notes.length) {
    p.title('要改的地方', `${notes.length} 個`);
    p.take(10);
    for (const [k, n] of notes.entries()) noteBlock(p, d, v, n, k + 1, frames);
  }

  const wrong = [
    ...specProblems(v, d.spec).map(specText),
    ...nameProblems(d)
      .filter((x) => !('file' in x) || x.file === v.name)
      .map(nameText),
  ];
  if (wrong.length) {
    p.title('規格和檔名');
    p.take(6);
    for (const w of wrong) {
      const l = lines(w, M + 16, 0, 13, INNER - 16, INK);
      y = p.take(l.count * 19.5 + 4);
      p.add(circle(M + 5, y + 10, 2.4, { fill: COLOR.look }));
      p.add(...lines(w, M + 16, y + 10, 13, INNER - 16, INK).shapes);
    }
    p.take(10);
  }

  checkTable(p, d, v);
  if (o.shots && v.shots.length) shotSheet(p, v, frames);
  return p.finish();
}
function checkTable(p: Pages, d: CheckDoc, v: Video): void {
  const all = itemStatus(d, v);
  const done = all.filter((s) => s.state !== 'todo' && s.state !== 'look').length;
  p.title('檢查表', `看過 ${done} / ${all.length} 項`);
  for (const [group, list] of byGroup(all)) {
    let y = p.take(30);
    p.add(text(M, y + 19, group, 13, SOFT, { weight: 700 }));
    for (const s of list) {
      const l = lines(s.item.text, M + 28, 0, 13, INNER - 130, INK);
      y = p.take(l.count * 19.5 + 6);
      p.add(...mark(s.state, M + 9, y + 10));
      p.add(...lines(s.item.text, M + 28, y + 10, 13, INNER - 130, INK).shapes);
      p.add(
        text(
          PAGE_W - M,
          y + 10,
          s.count ? `${STATE_LABEL[s.state]} ${s.count}` : STATE_LABEL[s.state],
          12,
          COLOR[s.state],
          { weight: s.state === 'bad' || s.state === 'look' ? 700 : 400, align: 'end' },
        ),
      );
    }
  }
  p.take(14);
}
function shotSheet(p: Pages, v: Video, frames: Frames): void {
  p.title('所有鏡頭', `${v.shots.length} 個`);
  p.take(8);
  const ratio = v.info ? v.info.width / v.info.height : 16 / 9;
  const columns = ratio < 1 ? 7 : 4;
  const gap = 10;
  const w = (INNER - gap * (columns - 1)) / columns;
  const h = w / ratio;
  for (let i = 0; i < v.shots.length; i += columns) {
    const y = p.take(h + 28);
    for (const [k, s] of v.shots.slice(i, i + columns).entries()) {
      const x = M + k * (w + gap);
      const b = s.strip ? frames.get(s.strip) : undefined;
      p.add(b ? third(b, 1, x, y, w, h) : rect(x, y, w, h, { fill: '#e8ecf2' }));
      const bad = openNotes(v).filter((n) => shotAt(v, n.time) === i + k).length;
      p.add(rect(x, y, w, h, bad ? { stroke: COLOR.bad, width: 2 } : { stroke: LINE }));
      p.add(text(x, y + h + 11, `${i + k + 1}　${clockText(s.start)}`, 11, bad ? COLOR.bad : SOFT));
    }
  }
}

/** 印出來用筆勾的空白檢查表 */
export function blankPages(d: CheckDoc): Picture[] {
  /* 差一點就放得進一頁時排緊一點，不要只為了幾行多印一張 */
  for (const gap of [7, 4, 2, 0]) {
    const pages = blankSheet(d, gap);
    if (pages.length === 1) return pages;
  }
  return blankSheet(d, 7);
}
function blankSheet(d: CheckDoc, gap: number): Picture[] {
  const p = new Pages(d.title || '影片交件檢查表');
  let y = p.take(44);
  p.add(text(M, y + 18, d.title || '影片交件檢查表', 24, INK, { weight: 700 }));
  y = p.take(34);
  for (const [i, label] of ['檔名', '版本', '檢查的人', '日期'].entries()) {
    const x = M + [0, 300, 400, 560][i]!;
    const end = M + [285, 385, 545, INNER][i]!;
    p.add(text(x, y + 14, label, 12, SOFT));
    p.add(line(x + label.length * 12 + 6, y + 21, end, y + 21, { stroke: LINE }));
  }
  p.take(8);
  const list = d.items.filter((i) => i.on);
  for (const g of GROUPS) {
    const items = list.filter((i) => i.group === g);
    if (!items.length) continue;
    p.title(g);
    p.take(4);
    for (const item of items) {
      const l = lines(item.text, M + 28, 0, 13.5, INNER - 210, INK);
      y = p.take(l.count * 20 + gap);
      p.add(...mark('blank', M + 9, y + 11));
      p.add(...lines(item.text, M + 28, y + 11, 13.5, INNER - 210, INK).shapes);
      p.add(line(PAGE_W - M - 170, y + 19, PAGE_W - M, y + 19, { stroke: LINE }));
    }
    p.take(gap);
  }
  return p.finish();
}
