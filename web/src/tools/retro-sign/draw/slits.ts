/**
 * 布簾的開衩：小字與店名要放在哪裡，才不會有字壓在開衩上。
 * 一片布能放字的範圍叫一格（bay）；放不進一格的一行字，照字（或一個詞）往兩邊的格子讓開。
 */
import { emLength, fitText, type Letters, shift, type TextBlock } from '../text';

/** 一格的左右邊（已經扣掉離開衩的距離） */
export interface Bay {
  from: number;
  to: number;
}

/** 一個字或一個詞：左右邊 */
export interface Unit {
  from: number;
  to: number;
}

/** 每一片布一格；gap 是字離開衩（布的邊）至少多遠 */
export const baysOf = (w: number, cloths: number, gap: number): Bay[] =>
  Array.from({ length: cloths }, (_, i) => ({
    from: (i * w) / cloths + gap,
    to: ((i + 1) * w) / cloths - gap,
  }));

/**
 * 每個單位要往左右移多少，才會整個落在某一格裡：前後的順序不變，移動的總量最少（連著的幾個可以在同一格）。
 * 排不下時整行先縮窄，最多縮到 least；還是不行就回傳 null。
 */
export function settle(
  units: readonly Unit[],
  bays: readonly Bay[],
  least: number,
): { moves: number[]; scale: number } | null {
  if (!units.length || !bays.length) return null;
  const mid = (units[0].from + units[units.length - 1].to) / 2;
  for (let scale = 1; scale >= least - 1e-6; scale -= 0.04) {
    const moves = assign(
      units.map((u) => ({
        from: mid + (u.from - mid) * scale,
        to: mid + (u.to - mid) * scale,
      })),
      bays,
    );
    if (moves) return { moves, scale };
  }
  return null;
}

/** 從最後一格往前算：第 i 個以後的單位放進第 b 格以後，最少要移多少 */
function assign(units: readonly Unit[], bays: readonly Bay[]): number[] | null {
  const n = units.length;
  interface Best {
    cost: number;
    /** 這一格放到第幾個（不含）、移多少 */
    end: number;
    move: number;
  }
  const table: Best[][] = Array.from({ length: bays.length + 1 }, () => []);
  for (let i = 0; i <= n; i++)
    table[bays.length][i] = { cost: i === n ? 0 : Number.POSITIVE_INFINITY, end: i, move: 0 };
  for (let b = bays.length - 1; b >= 0; b--) {
    const { from, to } = bays[b];
    for (let i = 0; i <= n; i++) {
      let best: Best = { cost: table[b + 1][i].cost, end: i, move: 0 };
      for (let end = i + 1; end <= n; end++) {
        const a = units[i].from;
        const z = units[end - 1].to;
        if (z - a > to - from) break;
        const move = a < from ? from - a : z > to ? to - z : 0;
        const cost = move * move * (end - i) + table[b + 1][end].cost;
        if (cost < best.cost) best = { cost, end, move };
      }
      table[b][i] = best;
    }
  }
  if (!Number.isFinite(table[0][0].cost)) return null;
  const out: number[] = [];
  for (let b = 0, i = 0; b < bays.length; b++) {
    const { end, move } = table[b][i];
    for (; i < end; i++) out.push(move);
  }
  return out;
}

const half = (l: TextBlock['letters'][number]): number =>
  (Math.max(0.5, Math.min(1, l.adv)) * l.sx) / 2;

/** 把一行字的字照 settle 的結果搬開；groups 是每個字屬於第幾個單位。讓不開時 null */
export function moveUnits(
  b: TextBlock,
  bays: readonly Bay[],
  least: number,
  groups: readonly number[],
): TextBlock | null {
  if (!b.letters.length) return b;
  const units: Unit[] = [];
  b.letters.forEach((l, i) => {
    const g = groups[i];
    const u = units[g];
    if (u) u.to = l.x + half(l);
    else units[g] = { from: l.x - half(l), to: l.x + half(l) };
  });
  const r = settle(units, bays, least);
  if (!r) return null;
  const mid = (units[0].from + units[units.length - 1].to) / 2;
  return {
    ...b,
    letters: b.letters.map((l, i) => ({
      ...l,
      x: mid + (l.x - mid) * r.scale + r.moves[groups[i]],
      sx: l.sx * r.scale,
    })),
  };
}

/** 一行字分成幾個詞（空白、頓點的地方斷開）：每個看得見的字屬於第幾個詞 */
export function wordsOf(text: string): number[] {
  const out: number[] = [];
  let word = 0;
  let open = false;
  for (const c of Array.from(text)) {
    if (/\s/.test(c)) {
      if (open) word++;
      open = false;
      continue;
    }
    out.push(word);
    open = true;
    if (/[・，、,／/]/.test(c)) {
      word++;
      open = false;
    }
  }
  return out;
}

/** 一個字一個字讓開開衩；讓不開時 null */
export const clearOf = (b: TextBlock, bays: readonly Bay[], least: number): TextBlock | null =>
  b.letters.length
    ? moveUnits(
        b,
        bays,
        least,
        b.letters.map((_, i) => i),
      )
    : null;

/**
 * 小字，一行一行決定：放得進一片布的，放在離 centre 最近的那一片中間；放不進的橫跨整塊布，
 * 一個詞一個詞往兩邊讓開，不行再一個字一個字；都不行時（布太窄）照原樣。
 * 回傳的位置以布的左上角為原點，y 是第一行的上緣。
 */
export function layNotes(
  rows: readonly string[],
  small: Letters,
  o: { w: number; bays: readonly Bay[]; centre: number; y: number; h: number; pitch: number },
): TextBlock[] {
  /* 正中間是開衩時取右邊那一片 */
  const off = (b: Bay) => Math.abs((b.from + b.to) / 2 - o.centre);
  const home = o.bays.reduce((a, b) => (off(b) <= off(a) + 1 ? b : a));
  const wide = home.to - home.from;
  return rows.map((text, i) => {
    const y = o.y + i * o.pitch;
    const across = (w: number, air: number) =>
      fitText(text, small, w, o.h, { rows: 1, air, squeeze: 0.66 });
    if (emLength(text, small) * o.h * 0.68 <= wide) return shift(across(wide, 0.5), home.from, y);
    const words = wordsOf(text);
    const span = o.w * 0.84;
    for (const air of [0.4, 0.2, 0.05]) {
      const b = shift(across(span, air), o.w * 0.08, y);
      const mine = b.letters.map((l) => words[l.index] ?? 0);
      /* 空掉的詞（字型都沒有的字）不留號碼 */
      const seen = [...new Set(mine)];
      const r = moveUnits(
        b,
        o.bays,
        0.84,
        mine.map((w) => seen.indexOf(w)),
      );
      if (r) return r;
    }
    /* 布太窄：字擠緊一點，再不行就小一號 */
    for (const size of [1, 0.85, 0.7, 0.56]) {
      const b = fitText(text, small, span, o.h * size, { rows: 1, air: 0.05, squeeze: 0.66 });
      const r = clearOf(shift(b, o.w * 0.08, y + (o.h * (1 - size)) / 2), o.bays, 0.76);
      if (r) return r;
    }
    return shift(across(span, 0.3), o.w * 0.08, y);
  });
}
