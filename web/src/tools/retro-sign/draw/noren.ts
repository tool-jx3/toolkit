/**
 * 布簾：竹竿、布上面的環，幾片布上半部縫在一起、下半部開衩。
 * 先把字染在一整塊平的布上，再照每一片的擺動、皺摺把布「掛」起來——字跟著布走，開衩只是把布分開，不會少掉字的筆畫。
 */
import {
  drawText,
  emLength,
  fitText,
  type Letters,
  SMALL_SQUEEZE,
  shift,
  type TextBlock,
  typedRows,
  wrapSmall,
} from '../text';
import { drawPatches, type Patch, patchesIn } from './cloth';
import { drawIcon } from './face';
import type { Job, Piece } from './job';
import {
  BAND,
  type Box,
  clamp01,
  fillBox,
  hexRgb,
  linear,
  lumaOf,
  ramp,
  rgbCss,
  type Sheet,
  sheet,
  stamp,
} from './kit';
import { grain, rand } from './noise';
import { type Bay, baysOf, clearOf, layNotes, moveUnits, settle } from './slits';

const POLE = 27;
/** 竿子到布的上緣 */
const HANG = 30;
/** 竿子兩邊伸出布外多少 */
const OVER = 74;

/** 小字的高與行距 */
const NOTE_H = 42;
const NOTE_PITCH = 50;

export interface ClothPlan {
  cloths: number;
  w: number;
  h: number;
  /** 開衩從哪裡開始 */
  slit: number;
  name: TextBlock[];
  icon: Box | null;
  sub: TextBlock | null;
  notes: TextBlock[];
}

/** 店名的一小塊：一個中日韓的字佔一格；英文單字、數字連在一起佔好幾格，字母不分開 */
interface Chunk {
  text: string;
  /** 佔幾格 */
  span: number;
  /** 前面有空白 */
  spaced?: boolean;
}

const LETTER_H = 205;
const LINE_GAP = 22;
const CELL = 236;
/** 一行最多幾格（連圖案） */
const ROW_MOST = 10;

/** 店名切成一塊一塊；很長的英文字串（超過 most 格）才從中間切開 */
export function chunksOf(row: string, l: Letters, most: number): Chunk[] {
  const out: Chunk[] = [];
  for (const m of row.matchAll(/[!-~\u00c0-\u024f]+|\S/gu)) {
    const text = m[0];
    const spaced = m.index > 0 && /\s/.test(row[m.index - 1]);
    const chars = Array.from(text);
    const span = (t: string) =>
      Math.max(1, Math.ceil((emLength(t, l) * LETTER_H * 0.86 + 30) / CELL - 0.12));
    if (chars.length === 1) {
      out.push({ text, span: 1, spaced });
      continue;
    }
    const pieces = Math.ceil(span(text) / most);
    const each = Math.ceil(chars.length / pieces);
    for (let i = 0; i < chars.length; i += each) {
      const t = chars.slice(i, i + each).join('');
      out.push({ text: t, span: Math.min(most, span(t)), spaced: spaced && i === 0 });
    }
  }
  return out;
}

const NOT_FIRST = /^[ー、。，．・」』）！？ぁぃぅぇぉっゃゅょァィゥェォッャュョ]/;
const spanOf = (row: readonly Chunk[]): number => row.reduce((a, c) => a + c.span, 0);

/**
 * 分成 n 行：每一行差不多長，除不盡時前面的行短一點；優先在空白的地方換行，長音、小字、標點不放行首。
 */
export function wrapChunks(all: readonly Chunk[], n: number): Chunk[][] {
  const mean = spanOf(all) / n;
  /* best[r][i]：第 i 塊以後分成 r 行最少的代價 */
  const best: { cost: number; end: number }[][] = [];
  for (let r = 0; r <= n; r++) {
    best[r] = [];
    for (let i = 0; i <= all.length; i++) {
      if (r === 0) {
        best[r][i] = { cost: i === all.length ? 0 : Number.POSITIVE_INFINITY, end: i };
        continue;
      }
      let pick = { cost: Number.POSITIVE_INFINITY, end: all.length };
      for (let end = i + 1; end <= all.length; end++) {
        const span = spanOf(all.slice(i, end));
        let cost = (span - mean) ** 2 + span * r * 0.02 + best[r - 1][end].cost;
        if (i > 0 && NOT_FIRST.test(all[i].text)) cost += 400;
        if (i > 0 && all[i].spaced) cost -= 5;
        if (cost < pick.cost) pick = { cost, end };
      }
      best[r][i] = pick;
    }
  }
  const out: Chunk[][] = [];
  for (let r = n, i = 0; r > 0 && i < all.length; r--) {
    const { end } = best[r][i];
    out.push(all.slice(i, end));
    i = end;
  }
  return out;
}

/* ---------- 有英文單字、數字的店名 ---------- */

interface Word {
  text: string;
  /** 字高 205 時多寬、和前一個隔多遠 */
  wide: number;
  gap: number;
}

/** 排好的位置：每一行每個單字的左邊與寬 */
interface WordPlan {
  w: number;
  cloths: number;
  iconX: number;
  iconSize: number;
  rows: TextBlock[];
}

const isWord = (c: Chunk): boolean => Array.from(c.text).length > 1;

const wordsIn = (row: readonly Chunk[], l: Letters): Word[] =>
  row.map((c, i) => ({
    text: c.text,
    wide: /^[!-~\u00c0-\u024f]/.test(c.text) ? emLength(c.text, l) * LETTER_H : CELL * 0.9,
    gap: i === 0 ? 0 : c.spaced ? 54 : isWord(c) || isWord(row[i - 1]) ? 34 : 24,
  }));

/** 圖案和它佔掉的地方（單行時圖案當成第一個單字，和字一起排） */
const CREST = 190;

/**
 * 有單字的店名：每個單字完整落在一片布裡（單字可以壓窄到八成、布可以加寬到 1.25 倍），選做得到的最多片數，
 * 而且每一片都有東西；只有一個短的單字時放在三片的中間。單字太長、怎麼分都放不下時，讓開衩落在字母之間。
 * want 是使用者選的片數（0＝自動）：片數不能換，改成把字縮小。都做不到時回傳 null。
 */
function planWords(
  rows: readonly (readonly Chunk[])[],
  l: Letters,
  icon: boolean,
  size: { w: number; auto: number },
  want: number,
): WordPlan | null {
  const lines = rows.map((r) => wordsIn(r, l));
  const single = lines.length === 1;
  const most = Math.max(...lines.map((r) => r.length)) + (icon ? 1 : 0);

  /** 圖案的大小：跟著字縮小，放得進一片布 */
  const crestIn = (bay: Bay, s: number): number =>
    Math.min(CREST * Math.min(1, Math.max(0.55, s)), bay.to - bay.from - 8);

  /**
   * 每個單字當成一塊，放得進就擺好。full＝每一片都要有東西；
   * even＝只放單個字的那幾片，每一片的字數一樣（「ムー｜ンラ｜イト」，不要「ム｜ーン｜ライ｜ト」）。
   */
  const whole = (
    w: number,
    n: number,
    s: number,
    { full = false, even = false } = {},
  ): WordPlan | null => {
    const bays = baysOf(w, n, 12);
    const crest = crestIn(bays[0], s);
    /* 好幾行時圖案靠左，佔掉第一片的左邊 */
    const left = icon && !single ? bays[0].from + crest + 16 : 0;
    const free = left ? bays.map((b, i) => (i ? b : { ...b, from: left })) : bays;
    if (left && free[0].to - free[0].from < -crest) return null;
    const busy = new Set<number>(left ? [0] : []);
    let iconX = bays[0].from + 4;
    const out: TextBlock[] = [];
    for (const line of lines) {
      const list = single && icon ? [{ text: '', wide: crest / s, gap: 0 }, ...line] : line;
      if (single && icon) list[1] = { ...list[1], gap: 46 };
      const total = list.reduce((sum, q) => sum + (q.wide + q.gap) * s, 0);
      let x = left + (w - left - total) / 2;
      const units = list.map((q) => {
        x += q.gap * s;
        const u = { from: x, to: x + q.wide * s };
        x = u.to;
        return u;
      });
      const r = settle(units, free, 1);
      if (!r) return null;
      /* 同一片裡的幾個一起放在正中間 */
      const at = units.map((u, i) => ({ from: u.from + r.moves[i], to: u.to + r.moves[i] }));
      const home = at.map((u) =>
        free.findIndex((b) => u.from >= b.from - 0.5 && u.to <= b.to + 0.5),
      );
      const counts = new Set<number>();
      free.forEach((b, n2) => {
        const mine = at.filter((_, i) => home[i] === n2);
        if (!mine.length) return;
        busy.add(n2);
        const texts = list.filter((_, i) => home[i] === n2).map((q) => q.text);
        if (texts.every((t) => Array.from(t).length === 1)) counts.add(texts.length);
        const move = (b.from + b.to) / 2 - (mine[0].from + mine[mine.length - 1].to) / 2;
        for (const u of mine) {
          u.from += move;
          u.to += move;
        }
      });
      if (even && counts.size > 1) return null;
      const block: TextBlock = { letters: [], w, h: LETTER_H, lines: 1 };
      let index = 0;
      list.forEach((q, i) => {
        if (!q.text) {
          iconX = at[i].from;
          return;
        }
        for (const t of wordAt(q.text, l, at[i].from, at[i].to - at[i].from))
          block.letters.push({ ...t, index: index + t.index });
        index += Array.from(q.text).length;
      });
      out.push(block);
    }
    if (full && busy.size < n) return null;
    return { w, cloths: n, iconX, iconSize: crest, rows: out };
  };

  /** 開衩落在字母之間；回傳單字裡因為開衩多出來的最大空隙 */
  const between = (w: number, n: number, s: number): { plan: WordPlan; gap: number } | null => {
    const bays = baysOf(w, n, 10);
    const crest = crestIn(bays[0], s);
    const iconX = bays[0].from + 4;
    const left = icon ? iconX + crest + 16 : 0;
    const free = left ? bays.map((b, i) => (i ? b : { ...b, from: left })) : bays;
    const wide = Math.max(...free.map((b) => b.to - b.from));
    let worst = 0;
    const out: TextBlock[] = [];
    for (const line of lines) {
      const total = line.reduce((sum, q) => sum + (q.wide + q.gap) * s, 0);
      const spare = w - left - total;
      /* 整行往左右挪一點，找開衩剛好落在字母之間的位置 */
      let best: { block: TextBlock; gap: number; score: number } | null = null;
      const reach = Math.max(0, Math.min(90, spare / 2));
      for (let off = 0; off <= reach; off += 6)
        for (const dir of off ? [-1, 1] : [1]) {
          let x = left + spare / 2 + off * dir;
          const block: TextBlock = { letters: [], w, h: LETTER_H, lines: 1 };
          const groups: number[] = [];
          const owner: number[] = [];
          let index = 0;
          line.forEach((q, i) => {
            x += q.gap * s;
            const first = groups.length ? groups[groups.length - 1] + 1 : 0;
            const letters = wordAt(q.text, l, x, q.wide * s);
            letters.forEach((t, k) => {
              block.letters.push({ ...t, index: index + t.index });
              groups.push(q.wide * s <= wide ? first : first + k);
              owner.push(i);
            });
            index += Array.from(q.text).length;
            x += q.wide * s;
          });
          const moved = moveUnits(block, free, 1, groups);
          if (!moved) continue;
          let gap = 0;
          for (let i = 1; i < moved.letters.length; i++)
            if (owner[i] === owner[i - 1])
              gap = Math.max(
                gap,
                moved.letters[i].x -
                  moved.letters[i - 1].x -
                  (block.letters[i].x - block.letters[i - 1].x),
              );
          /* 空隙小、又不要離正中間太遠 */
          const score = Math.max(12, gap) + off * 0.3;
          if (!best || score < best.score) best = { block: moved, gap, score };
        }
      if (!best) return null;
      worst = Math.max(worst, best.gap);
      out.push(best.block);
    }
    return { plan: { w, cloths: n, iconX, iconSize: crest, rows: out }, gap: worst };
  };

  if (want) {
    /* 使用者選的片數：先縮窄到單字完整，不行再讓開衩落在字母之間（字小一點、空隙小一點的比較好） */
    for (let s = 1; s > 0.6; s -= 0.05) {
      const r = whole(size.w, want, s);
      if (r) return r;
    }
    let pick: { plan: WordPlan; score: number; s: number } | null = null;
    for (const grow of [1, 1.15, 1.3]) {
      for (let s = 0.95; s > 0.3; s -= 0.05) {
        const r = between(Math.round(size.w * grow), want, s);
        const score = r ? Math.max(12, r.gap) + (grow - s) * 70 : 0;
        if (r && (!pick || score < pick.score)) pick = { plan: r.plan, score, s };
      }
      /* 字會小到不到一半時，布也放寬一點 */
      if (pick && pick.s >= 0.5) break;
    }
    return pick?.plan ?? null;
  }

  if (most === 1) {
    /* 一個短的單字：三片，放在中間那一片 */
    for (const s of [0.94, 0.88, 0.8]) {
      const w = Math.round(Math.max(660, 3 * (lines[0][0].wide * s + 60)));
      if (w <= 1620) return whole(w, 3, s);
    }
  }
  for (const even of [true, false])
    for (let n = Math.min(size.auto, 8); n >= 2; n--)
      for (const grow of [1, 1.12, 1.25])
        for (const s of [1, 0.95, 0.9, 0.85, 0.8]) {
          const r = whole(Math.round(size.w * grow), n, s, { full: true, even });
          if (r) return r;
        }
  let pick: { plan: WordPlan; gap: number } | null = null;
  for (let n = 2; n <= Math.min(size.auto, 6); n++)
    for (const s of [0.96, 0.9, 0.84, 0.78]) {
      const r = between(size.w, n, s);
      if (r && r.gap <= 26) return r.plan;
      if (r && (!pick || r.gap < pick.gap - 4)) pick = r;
    }
  return pick?.plan ?? null;
}

/** 一個單字（或一個字）放進左邊 x、寬 wide 的地方 */
function wordAt(text: string, l: Letters, x: number, wide: number): TextBlock['letters'] {
  const b = fitText(text, l, wide, LETTER_H, { rows: 1, stretch: 1.06, squeeze: 0.62, air: 0 });
  return shift(b, x, 0).letters;
}

/** 一行字的正中間 */
const middleOf = (b: TextBlock): number => {
  const xs = b.letters.map((l) => l.x);
  return xs.length ? (Math.min(...xs) + Math.max(...xs)) / 2 : b.w / 2;
};

/* ---------- 整塊布 ---------- */

export function planCloth(job: Pick<Job, 'doc' | 'text' | 'name' | 'small'>): ClothPlan {
  const look = job.doc.looks.noren;
  const icon = job.text.icon !== 'none';
  const side = icon ? 1 : 0;
  const typed = typedRows(job.text.name);
  /* 自己換行的照自己的；太長的一行分成兩到四行，不要變成一條長帶 */
  const rows = typed.flatMap((t) => {
    const all = chunksOf(t, job.name, ROW_MOST - side);
    const long = spanOf(all) + side;
    if (long <= (typed.length > 1 ? ROW_MOST : ROW_MOST - 1)) return [all];
    return wrapChunks(all, long <= 18 ? 2 : long <= 30 ? 3 : 4);
  });
  const perRow = Math.max(0, ...rows.map(spanOf));
  const used = Math.max(1, perRow + side);
  /* 自動的片數：每一片放一個字，或（太多片時）兩個字，開衩才會剛好在字和字的中間 */
  const cells = !look.cloths && used > 8 && used % 2 ? used + 1 : used;
  const cell = cells <= 2 ? 300 : CELL;
  const base = Math.max(660, cells * cell);
  const auto = cells === 1 ? 3 : cells <= 7 ? cells : cells / 2;
  /* 有英文單字、數字：照單字排（中文的店名不走這裡） */
  const latin = rows.some((r) => r.some(isWord))
    ? planWords(rows, job.name, icon, { w: base, auto: Math.ceil(auto) }, look.cloths)
    : null;
  const w = latin ? latin.w : base;
  const cloths = latin ? latin.cloths : look.cloths || auto;
  const sub = job.text.sub.trim();
  const notes = typedRows(job.text.notes);
  /* 副標先在 60% 的寬度裡排，太長時放寬到 86%，再不夠才分行 */
  const tight = emLength(sub, job.small) * 48 * SMALL_SQUEEZE > w * 0.6;
  const subW = w * (tight ? 0.86 : 0.6);
  const head = sub ? wrapSmall(sub, job.small, subW, 48, { air: 1 }) : null;
  const top = head ? head.h + 70 : 74;
  /* 沒有店名：圖案放在正中間那一片；圖案也沒有時留短短的一截布 */
  const block = rows.length
    ? rows.length * LETTER_H + (rows.length - 1) * LINE_GAP
    : icon
      ? LETTER_H
      : head || notes.length
        ? 40
        : 150;
  const foot = 56 + (notes.length ? notes.length * NOTE_PITCH + 8 : 0) + (look.long ? 250 : 0);
  const h = top + block + foot;
  /* 每個字一格，圖案（像家紋）自己一格 */
  const step = w / cells;
  const bays = baysOf(w, cloths, 10);
  const iconSize = latin ? latin.iconSize : Math.min(step * 0.76, 196);
  let iconX = latin ? latin.iconX : (step - iconSize) / 2;
  if (icon && !latin) {
    const r = settle([{ from: iconX, to: iconX + iconSize }], bays, 1);
    if (r) iconX += r.moves[0];
  }
  /* 圖案佔掉的地方不放字 */
  const free = bays.map((b) =>
    icon && b.from < iconX + iconSize && b.to > iconX + iconSize
      ? { ...b, from: iconX + iconSize + 8 }
      : b,
  );
  const place = (row: readonly Chunk[], r: number, l: Letters): TextBlock => {
    const y = top + r * (LETTER_H + LINE_GAP);
    /* 比較短的那一行空出整格：上面的行靠左、最後一行靠右 */
    const spare = cells - side - spanOf(row);
    const lead = look.cloths
      ? spare / 2
      : r && r === rows.length - 1
        ? Math.ceil(spare / 2)
        : Math.floor(spare / 2);
    const out: TextBlock = { letters: [], w, h: LETTER_H, lines: 1 };
    let at = side + lead;
    let index = 0;
    /* 放得進一片布的單字整個一起搬，放不進的一個字母一個字母 */
    const wide = Math.max(...free.map((q) => q.to - q.from));
    const groups: number[] = [];
    for (const c of row) {
      const room = c.span * step;
      const edge = c.span > 1 ? 16 : step * 0.05;
      const b = fitText(c.text, l, room - edge * 2, LETTER_H, {
        rows: 1,
        stretch: 1.06,
        squeeze: 0.6,
        air: 0,
      });
      const whole = b.w <= wide;
      const first = groups.length ? groups[groups.length - 1] + 1 : 0;
      shift(b, at * step + edge, y).letters.forEach((q, n) => {
        out.letters.push({ ...q, index: index + q.index });
        groups.push(whole ? first : first + n);
      });
      index += Array.from(c.text).length;
      at += c.span;
    }
    return moveUnits(out, free, 0.8, groups) ?? clearOf(out, free, 0.74) ?? out;
  };
  return {
    cloths,
    w,
    h,
    slit: Math.min(top - 14, h * (head ? 0.5 : 0.3)),
    name: latin
      ? latin.rows.map((b, i) => shift(b, 0, top + i * (LETTER_H + LINE_GAP)))
      : rows.map((r, i) => place(r, i, job.name)),
    icon: icon ? { x: iconX, y: top + (block - iconSize) / 2, w: iconSize, h: iconSize } : null,
    sub: head && shift(head.block, (w - subW) / 2, 40),
    /* 布會往旁邊推幾單位，小字離開衩遠一點 */
    notes: layNotes(notes, job.small, {
      w,
      bays: baysOf(w, cloths, 18),
      centre: latin ? middleOf(latin.rows[0]) : icon && rows.length ? (w + step) / 2 : w / 2,
      y: top + block + 24 + (look.long ? 60 : 0),
      h: NOTE_H,
      pitch: NOTE_PITCH,
    }),
  };
}

/** 平的布：染的底色、反白的字、縫線、補丁 */
function drawFlat(job: Job, p: ClothPlan, patches: readonly Patch[]): Sheet {
  const { ground, ink } = job.doc.looks.noren.colors;
  const s = sheet({ x: 0, y: 0, w: p.w, h: p.h }, job.k);
  const { ctx } = s;
  ctx.fillStyle = ground;
  ctx.fillRect(-2, -2, p.w + 4, p.h + 4);
  drawPatches(s, patches, ground, job.seed);
  ctx.fillStyle = ink;
  for (const b of p.name) drawText(ctx, b);
  if (p.icon && job.text.icon !== 'none') drawIcon(ctx, job.text.icon, p.icon, ink, job.k);
  if (p.sub) drawText(ctx, p.sub);
  for (const n of p.notes) drawText(ctx, n);
  /* 上緣與下襬的縫線 */
  ctx.strokeStyle = 'rgba(255,248,230,.34)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([9, 6]);
  for (const y of [16, p.h - 13]) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(p.w, y);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  return s;
}

function drawPole(job: Job, w: number): Sheet {
  const b: Box = { x: -OVER, y: -HANG - POLE, w: w + OVER * 2, h: POLE + 20 };
  const s = sheet(b, job.k);
  const { ctx } = s;
  const y = b.y + 4;
  fillBox(
    ctx,
    { x: b.x, y, w: b.w, h: POLE },
    POLE * 0.4,
    linear(ctx, 0, y, 0, y + POLE, [
      [0, '#cdaa6b'],
      [0.24, '#e3c688'],
      [0.6, '#a57f42'],
      [1, '#5a4120'],
    ]),
  );
  /* 竹節 */
  let x = b.x + 60 + 50 * rand(job.seed, 241);
  for (let i = 0; x < b.x + b.w - 30; i++) {
    ctx.fillStyle = 'rgba(64,42,16,.62)';
    ctx.fillRect(x, y - 1, 2.4, POLE + 2);
    ctx.fillStyle = 'rgba(255,238,190,.42)';
    ctx.fillRect(x + 2.4, y - 1, 3, POLE + 1);
    x += 170 + 90 * rand(job.seed, 242, i);
  }
  /* 兩頭架在鐵鉤上 */
  for (const at of [b.x + 26, b.x + b.w - 26]) {
    ctx.strokeStyle = '#1e1d1d';
    ctx.lineCap = 'round';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(at, y + POLE / 2, POLE * 0.62, Math.PI * 0.05, Math.PI * 0.95);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(at + POLE * 0.62, y + POLE * 0.5);
    ctx.lineTo(at + POLE * 0.62, y - 2);
    ctx.stroke();
  }
  return s;
}

/** 布的環（乳）：包住竿子的一小段布 */
function drawLoops(job: Job, w: number, cloths: number): Sheet {
  const s = sheet({ x: 0, y: -HANG - POLE, w, h: HANG + POLE + 14 }, job.k);
  const { ctx } = s;
  const g = hexRgb(job.doc.looks.noren.colors.ground);
  const each = Math.max(2, Math.round(w / cloths / 105));
  const n = each * cloths;
  const tone = (f: number) => rgbCss(g.map((v) => Math.min(255, v * f + 8)));
  for (let i = 0; i < n; i++) {
    const cx = ((i + 0.5) * w) / n;
    const t = 25;
    const y = -HANG - POLE + 1;
    ctx.fillStyle = linear(ctx, 0, y, 0, y + HANG + POLE + 8, [
      [0, tone(0.9)],
      [0.16, tone(1.5)],
      [0.5, tone(0.86)],
      [0.66, tone(0.6)],
      [1, tone(1.02)],
    ]);
    ctx.beginPath();
    ctx.moveTo(cx - t / 2, y + 6);
    ctx.quadraticCurveTo(cx, y - 3, cx + t / 2, y + 6);
    ctx.lineTo(cx + t / 2 + 2, 8);
    ctx.lineTo(cx - t / 2 - 2, 8);
    ctx.closePath();
    ctx.fill();
  }
  return s;
}

export function noren(job: Job): Piece {
  const p = planCloth(job);
  const swing = 26;
  return {
    bounds: { x: -OVER, y: -HANG - POLE, w: p.w + OVER * 2, h: p.h + HANG + POLE + swing },
    reach: 0,
    stand: 26,
    *make() {
      const { k, seed } = job;
      const area: Box = { x: -34, y: 0, w: p.w + 68, h: p.h + swing };
      const patches = patchesIn({ x: 0, y: 0, w: p.w, h: p.h }, seed, job.wear('patch'), 5);
      const flat = drawFlat(job, p, patches);
      const from = flat.ctx.getImageData(0, 0, flat.w, flat.h).data;
      const s = sheet(area, k);
      const img = s.ctx.createImageData(s.w, s.h);
      const pw = p.w / p.cloths;
      const panels = Array.from({ length: p.cloths }, (_, i) => ({
        sway: (rand(seed, 251, i) - 0.5) * 26,
        gap: 3 + 9 * rand(seed, 252, i),
        hem: (rand(seed, 253, i) - 0.5) * 9,
        curl: (rand(seed, 254, i) - 0.5) * 12,
        a: rand(seed, 255, i) * 7,
        b: rand(seed, 256, i) * 7,
        waves: 1.6 + 1.1 * rand(seed, 257, i),
      }));
      const q0 = rand(seed, 258) * 7;
      const fade = job.wear('fade');
      const stain = job.wear('stain');
      const hole = job.wear('hole');
      const light = lumaOf(hexRgb(job.doc.looks.noren.colors.ground)) > 0.55;
      const fibre = grain(seed, 261, { size: 5, sy: 3 });
      const dye = grain(seed, 262, { size: 170, sy: 1.6 });
      const rip = grain(seed, 263, { size: 58, sy: 1.7 });
      const fray = grain(seed, 264, { size: 9, sy: 3 });
      const [n1, n2, n3, n4] = [0, 1, 2, 3].map(() => new Float32Array(s.w));
      const step = 1 / k;
      for (let row = 0; row < s.h; row++) {
        if (row % BAND === 0) yield;
        const y = (s.py + row + 0.5) * step;
        const x0 = (s.px + 0.5) * step;
        fibre(n1, s.w, x0, y, step);
        dye(n2, s.w, x0, y, step);
        rip(n3, s.w, x0, y, step);
        fray(n4, s.w, x0, y, step);
        const t = clamp01(y / p.h);
        const open = clamp01((y - p.slit) / (p.h - p.slit));
        const loose = t ** 1.5;
        for (let i = 0; i < s.w; i++) {
          const x = x0 + i * step;
          /* 找這一點落在哪一片：每一片往旁邊擺一點、下面收窄一點 */
          let hit = -1;
          let local = 0;
          let cover = 0;
          const guess = Math.min(p.cloths - 1, Math.max(0, Math.floor(x / pw)));
          for (let c = Math.max(0, guess - 1); c <= Math.min(p.cloths - 1, guess + 1); c++) {
            const q = panels[c];
            const mid = (c + 0.5) * pw + q.sway * loose * open;
            const half = pw / 2 - q.gap * open ** 0.8;
            const u = (x - mid) / half;
            const a = clamp01((1 - Math.abs(u)) * half * k + 0.5);
            /* 上半部是縫在一起的：片與片之間沒有縫 */
            const edge = open === 0 && c === guess ? (x >= 0 && x <= p.w ? 1 : 0) : a;
            if (edge > cover) {
              cover = edge;
              hit = c;
              local = open === 0 ? (x - (c + 0.5) * pw) / (pw / 2) : u;
            }
          }
          if (hit < 0 || cover <= 0) continue;
          const q = panels[hit];
          /* 皺摺：上面被環拉住比較平，往下越來越深 */
          const w1 = q.waves * Math.PI * local + q.a + t * 0.8;
          const w2 = q.waves * 2.3 * Math.PI * local + q.b - t * 1.1;
          const amp = 0.25 + 0.75 * loose;
          /* 還沒開衩的地方整塊布一起起伏，往下慢慢變成每一片自己的 */
          const own = ramp(open, 0, 0.3);
          const whole = Math.cos(x / 62 + q0) + 0.4 * Math.cos(x / 27 - q0 * 2);
          const slope =
            ((Math.cos(w1) + 0.45 * Math.cos(w2)) * own + whole * 0.8 * (1 - own)) * amp;
          const push = (Math.sin(w1) * 5 + Math.sin(w2) * 1.8) * amp * open;
          const hem = q.hem + q.curl * local + Math.sin(w1) * 3.4;
          const sy = y - hem * loose;
          if (sy >= p.h) continue;
          cover *= clamp01((p.h - sy) * k);
          const sx = (hit + 0.5) * pw + (clamp01((local + 1) / 2) - 0.5) * pw + push;
          let alpha = cover;
          if (hole > 0) {
            /* 破洞：下襬、開衩的邊最先磨破 */
            const rim = 1 - Math.min((p.h - sy) / 120, ((1 - Math.abs(local)) * pw) / 2 / 60, 1);
            const v = n3[i] * 0.72 + (n4[i] - 0.5) * 0.24 + 0.26 * rim * (0.4 + 0.6 * open);
            alpha *= 1 - ramp(v, 1.12 - 0.42 * hole, 1.14 - 0.42 * hole);
            /* 脫線的下襬 */
            const left = p.h - sy;
            if (left < 16 * hole) alpha *= n4[i] * 16 * hole < left ? 1 : 0;
          }
          if (alpha <= 0) continue;
          /* 雙線性取樣（平的布整塊不透明） */
          const fx = Math.min(flat.w - 1.001, Math.max(0, sx * k - 0.5));
          const fy = Math.min(flat.h - 1.001, Math.max(0, sy * k - 0.5));
          const ix = Math.floor(fx);
          const iy = Math.floor(fy);
          const ax = fx - ix;
          const ay = fy - iy;
          const o = (iy * flat.w + ix) * 4;
          const o2 = o + flat.w * 4;
          const w00 = (1 - ax) * (1 - ay);
          const w10 = ax * (1 - ay);
          const w01 = (1 - ax) * ay;
          const w11 = ax * ay;
          let R = from[o] * w00 + from[o + 4] * w10 + from[o2] * w01 + from[o2 + 4] * w11;
          let G = from[o + 1] * w00 + from[o + 5] * w10 + from[o2 + 1] * w01 + from[o2 + 5] * w11;
          let B = from[o + 2] * w00 + from[o + 6] * w10 + from[o2 + 2] * w01 + from[o2 + 6] * w11;
          /* 褪色：皺摺凸起來的地方和上半部曬得多 */
          if (fade > 0) {
            const m =
              fade *
              clamp01(0.2 + 0.34 * n2[i] + 0.2 * slope + 0.16 * (1 - t)) *
              (light ? 0.5 : 0.92);
            R += (188 - R) * m * 0.72;
            G += (182 - G) * m * 0.72;
            B += (166 - B) * m * 0.72;
          }
          if (stain > 0) {
            const hand = Math.exp(-(((t - 0.62) / 0.16) ** 2)) * ramp(Math.abs(local), 0.5, 1);
            const m = stain * (0.3 * ramp(t, 0.7, 1) + 0.34 * hand + 0.34 * ramp(n2[i], 0.7, 1));
            R += (72 - R) * m;
            G += (58 - G) * m;
            B += (38 - B) * m;
          }
          /* 布的光影與織紋 */
          const edgeDark = open > 0 ? 1 - 0.22 * ramp(Math.abs(local), 0.93, 1) : 1;
          const f =
            (0.9 + 0.25 * slope + 0.12 * (n1[i] - 0.5)) *
            (0.86 + 0.14 * ramp(y, 0, 26)) *
            edgeDark *
            (1.03 - 0.1 * t);
          const at = (row * s.w + i) * 4;
          img.data[at] = R * f;
          img.data[at + 1] = G * f;
          img.data[at + 2] = B * f;
          img.data[at + 3] = alpha * 255;
        }
      }
      s.ctx.putImageData(img, 0, 0);
      const cloth = s;
      const loops = drawLoops(job, p.w, p.cloths);
      const pole = drawPole(job, p.w);
      const all = sheet(
        { x: -OVER, y: -HANG - POLE, w: p.w + OVER * 2, h: p.h + HANG + POLE + swing },
        k,
      );
      stamp(all, pole);
      stamp(all, loops);
      stamp(all, cloth);
      return { parts: [{ art: all, lift: 26 }] };
    },
  };
}
