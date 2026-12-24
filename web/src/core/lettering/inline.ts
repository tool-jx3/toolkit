/**
 * 「平頭粗線」的復古招牌字：把任何字型的字削成中心線，再用一樣粗、兩頭切平、轉角方的筆重新寫一次，
 * 筆畫正中間可以挖一條細線（遇到別的筆畫就斷開，不穿過去）。昭和喫茶店的招牌、菜單常見的寫法。
 * 純計算：輸入中心線，輸出折線；要畫在 Canvas 還是寫成 SVG 由使用的人決定。
 */
import { type Pt, type Stroke, thinOut } from './skeleton';

/** 單位都是字身的倍數（字身高 1） */
export interface InlineGlyph {
  /** 每一筆的折線（兩頭切平） */
  strokes: Stroke[];
  /** 筆畫多粗 */
  weight: number;
  /** 挖空的細線 */
  cuts: Stroke[];
  /** 細線多粗 */
  cut: number;
}

const dist = (a: Pt, b: Pt): number => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** 簡化折線時可以偏多少 */
const FLAT = 0.0045;

const lengthOf = ({ points: p, closed }: Stroke): number => {
  let sum = closed && p.length > 1 ? dist(p[p.length - 1], p[0]) : 0;
  for (let i = 1; i < p.length; i++) sum += dist(p[i - 1], p[i]);
  return sum;
};

/** 差不多水平、垂直的線段拉直（偏 5 度以內、夠長的）；相鄰的線段共用的點跟著移 */
function square(points: readonly Pt[], closed: boolean): Pt[] {
  const p = points.map(([x, y]): Pt => [x, y]);
  const n = p.length;
  for (const axis of [0, 1] as const) {
    const other = axis ? 0 : 1;
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const a = p[i];
      const b = p[(i + 1) % n];
      const run = Math.abs(a[other] - b[other]);
      if (run < 0.12 || Math.abs(a[axis] - b[axis]) > run * 0.09) continue;
      const mid = (a[axis] + b[axis]) / 2;
      a[axis] = mid;
      b[axis] = mid;
    }
  }
  return p;
}

/** 兩條直線的交點；快要平行時 null */
function meet(a: Pt, b: Pt, c: Pt, d: Pt): Pt | null {
  const [ux, uy, vx, vy] = [b[0] - a[0], b[1] - a[1], d[0] - c[0], d[1] - c[1]];
  const det = ux * vy - uy * vx;
  if (Math.abs(det) < 0.35 * Math.hypot(ux, uy) * Math.hypot(vx, vy)) return null;
  const t = ((c[0] - a[0]) * vy - (c[1] - a[1]) * vx) / det;
  return [a[0] + ux * t, a[1] + uy * t];
}

/** 細線化會把方的轉角削成一小段斜邊：兩邊都是長的直線時，還原成一個角 */
function sharpen(points: readonly Pt[], closed: boolean): Pt[] {
  let p = [...points];
  const least = 0.1;
  for (let i = 0; i < p.length; i++) {
    const n = p.length;
    if (n < 4) break;
    for (const span of [3, 2, 1]) {
      if (span + 3 > n || (!closed && (i < 1 || i + span + 1 >= n))) continue;
      const at = (j: number) => p[(j + n * 2) % n];
      const [a, b, c, d] = [at(i - 1), at(i), at(i + span), at(i + span + 1)];
      if (dist(b, c) > 0.075 || dist(a, b) < least || dist(c, d) < least) continue;
      const q = meet(a, b, c, d);
      if (!q || dist(q, b) > 0.09 || dist(q, c) > 0.09) continue;
      const drop = new Set(Array.from({ length: span }, (_, j) => (i + 1 + j) % n));
      p[i] = q;
      p = p.filter((_, j) => !drop.has(j));
      break;
    }
  }
  return p;
}

/** 彎的地方磨圓（轉角小於 42 度的點切掉一點角），方的轉角留著 */
function soften(points: readonly Pt[], closed: boolean): Pt[] {
  let p = [...points];
  for (let round = 0; round < 3; round++) {
    const n = p.length;
    const out: Pt[] = [];
    p.forEach((b, i) => {
      if (!closed && (i === 0 || i === n - 1)) {
        out.push(b);
        return;
      }
      const a = p[(i + n - 1) % n];
      const c = p[(i + 1) % n];
      const [la, lc] = [dist(a, b), dist(b, c)];
      const cos =
        la && lc ? ((b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1])) / (la * lc) : 1;
      if (cos < 0.74 || cos > 0.9998) {
        out.push(b);
        return;
      }
      const r = Math.min(la, lc) * 0.27;
      out.push(
        [b[0] + ((a[0] - b[0]) * r) / la, b[1] + ((a[1] - b[1]) * r) / la],
        [b[0] + ((c[0] - b[0]) * r) / lc, b[1] + ((c[1] - b[1]) * r) / lc],
      );
    });
    p = out;
  }
  /* 幾乎疊在一起的點會讓粗線的邊緣出現細小的缺口 */
  const kept = p.filter((q, i) => i === 0 || dist(q, p[i - 1]) > 0.002);
  if (closed && kept.length > 3 && dist(kept[0], kept[kept.length - 1]) < 0.002) kept.pop();
  return kept;
}

/** 轉角多出來的一小截（口、日的「腳」）最長幾個字身 */
const FOOT = 0.1;

/**
 * 口、日、目的左右兩直會比最下面的一橫長一點點，粗線寫出來像多了兩隻腳：
 * 切齊，並和那一橫接成同一筆（兩邊都接上就成了一圈）。
 */
function trimFeet(lines: readonly Stroke[]): Stroke[] {
  const list = lines.map((s) => ({ ...s, points: [...s.points], free: s.free ?? [true, true] }));
  const oriented = (s: (typeof list)[number], tail: boolean) =>
    tail ? s.points : [...s.points].reverse();
  for (let again = true; again; ) {
    again = false;
    search: for (const a of list) {
      if (a.closed) continue;
      for (const tail of [true, false]) {
        if (!a.free[tail ? 1 : 0]) continue;
        const p = oriented(a, tail);
        for (const b of list) {
          if (b.closed) continue;
          for (const end of [true, false]) {
            if (b.free[end ? 1 : 0]) continue;
            const q = oriented(b, !end);
            const hit = q[0];
            /* 接在 a 最後一段的哪裡 */
            const [u, v] = [p[p.length - 2], p[p.length - 1]];
            const l = dist(u, v);
            if (!l) continue;
            const t = ((hit[0] - u[0]) * (v[0] - u[0]) + (hit[1] - u[1]) * (v[1] - u[1])) / l;
            const off =
              Math.abs((hit[0] - u[0]) * (v[1] - u[1]) - (hit[1] - u[1]) * (v[0] - u[0])) / l;
            if (off > 0.02 || l - t > FOOT || l - t < -0.02 || t < FOOT) continue;
            const corner: Pt = [u[0] + ((v[0] - u[0]) * t) / l, u[1] + ((v[1] - u[1]) * t) / l];
            again = true;
            if (a === b) {
              a.points = [...p.slice(0, -1), corner];
              /* 頭尾都是自己：接成一圈 */
              a.points[0] = corner;
              a.points.pop();
              a.closed = true;
              a.free = [false, false];
            } else {
              const other = b.free[end ? 0 : 1];
              a.points = [...p.slice(0, -1), corner, ...q.slice(1)];
              a.free = [a.free[tail ? 0 : 1], other];
              list.splice(list.indexOf(b), 1);
            }
            break search;
          }
        }
      }
    }
  }
  return list;
}

/** 中心線整理成乾淨的折線：直的拉直、方的轉角還原、彎的磨圓 */
export function tidy(lines: readonly Stroke[]): Stroke[] {
  const flat = lines.map((s): Stroke => {
    if (!s.closed) {
      const p = sharpen(thinOut(s.points, FLAT), false);
      return { ...s, points: square(p, false) };
    }
    /* 圈：從最左上角切開再簡化 */
    const p = s.points;
    let from = 0;
    p.forEach((q, i) => {
      if (q[0] + q[1] < p[from][0] + p[from][1]) from = i;
    });
    const ring = thinOut([...p.slice(from), ...p.slice(0, from), p[from]], FLAT).slice(0, -1);
    return { ...s, points: square(sharpen(ring, true), true) };
  });
  return trimFeet(flat).map((s) => ({ ...s, points: soften(s.points, s.closed) }));
}

/** 這個字的筆畫最粗能多粗：線越長（筆畫越密）越細 */
export const heaviest = (lines: readonly Stroke[], fill: number): number => {
  const total = lines.reduce((n, s) => n + lengthOf(s), 0);
  return fill / Math.max(total, 1);
};

/** 點到折線的距離，和最近的那一點離「頂在別的筆畫上的那一頭」多遠（自己的盡頭、圈都不算） */
function away([x, y]: Pt, s: Stroke): { d: number; end: number } {
  const p = s.closed ? [...s.points, s.points[0]] : s.points;
  let best = Number.POSITIVE_INFINITY;
  let at: Pt = p[0];
  for (let i = 1; i < p.length; i++) {
    const [ax, ay] = p[i - 1];
    const dx = p[i][0] - ax;
    const dy = p[i][1] - ay;
    const l = dx * dx + dy * dy;
    const t = l > 0 ? Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / l)) : 0;
    const d = Math.hypot(ax + dx * t - x, ay + dy * t - y);
    if (d < best) {
      best = d;
      at = [ax + dx * t, ay + dy * t];
    }
  }
  const free = s.closed ? [true, true] : (s.free ?? [true, true]);
  const end = Math.min(
    free[0] ? Number.POSITIVE_INFINITY : dist(at, p[0]),
    free[1] ? Number.POSITIVE_INFINITY : dist(at, p[p.length - 1]),
  );
  return { d: best, end };
}

/** 沿線切成小段（保留原本的轉角） */
function dense(s: Stroke, step: number): Pt[] {
  const p = s.closed ? [...s.points, s.points[0]] : s.points;
  const out: Pt[] = p.length ? [p[0]] : [];
  for (let i = 1; i < p.length; i++) {
    const n = Math.max(1, Math.ceil(dist(p[i - 1], p[i]) / step));
    for (let j = 1; j <= n; j++)
      out.push([
        p[i - 1][0] + ((p[i][0] - p[i - 1][0]) * j) / n,
        p[i - 1][1] + ((p[i][1] - p[i - 1][1]) * j) / n,
      ]);
  }
  return out;
}

/**
 * 挖空的細線：沿著每一筆的正中間，離兩頭留 0.42 個筆畫寬；碰到別的筆畫的地方斷開。
 * 太短的一截不挖（會變成一個小點）。
 */
export function cutsOf(lines: readonly Stroke[], weight: number, cut: number): Stroke[] {
  const out: Stroke[] = [];
  const clear = weight / 2 + cut * 0.25;
  const inset = weight * 0.32;
  /* 別的筆畫只是頂在這一筆上（T 字）時，這一筆的細線照走；真的交叉才斷開 */
  const blocks = (q: Pt, o: Stroke): boolean => {
    const { d, end } = away(q, o);
    return d < clear && end > weight * 0.3;
  };
  for (const s of lines) {
    const others = lines.filter((o) => o !== s);
    const p = dense(s, weight * 0.06);
    const total = lengthOf(s);
    let walked = 0;
    let piece: Pt[] = [];
    const pieces: Pt[][] = [];
    let broken = false;
    p.forEach((q, i) => {
      if (i) walked += dist(p[i - 1], q);
      const end = !s.closed && Math.min(walked, total - walked) < inset;
      if (end || others.some((o) => blocks(q, o))) {
        broken = true;
        if (piece.length) pieces.push(piece);
        piece = [];
      } else piece.push(q);
    });
    if (piece.length) pieces.push(piece);
    if (s.closed && !broken) {
      out.push({ points: s.points, closed: true });
      continue;
    }
    /* 圈被切開時，頭尾本來是同一截 */
    if (s.closed && pieces.length > 1 && pieces[0][0] === p[0]) {
      const last = pieces[pieces.length - 1];
      if (last[last.length - 1] === p[p.length - 1]) {
        pieces.pop();
        pieces[0] = [...last, ...pieces[0].slice(1)];
      }
    }
    for (const points of pieces) {
      const line: Stroke = { points: thinOut(points, 0.0005), closed: false };
      if (lengthOf(line) > weight * 0.3) out.push(line);
    }
  }
  return out;
}

/** 很短的一筆（丶）寫粗之後會變成歪的方塊：往兩頭拉長一點 */
function stretchDots(lines: readonly Stroke[], weight: number): Stroke[] {
  const least = weight * 1.45;
  return lines.map((s) => {
    const l = lengthOf(s);
    if (s.closed || l >= least || l === 0 || !s.free?.[0] || !s.free[1]) return s;
    const [a, b] = [s.points[0], s.points[s.points.length - 1]];
    const d = dist(a, b);
    if (d < l * 0.8) return s;
    const more = (least - d) / 2 / d;
    const [dx, dy] = [(b[0] - a[0]) * more, (b[1] - a[1]) * more];
    return {
      ...s,
      points: [
        [a[0] - dx, a[1] - dy],
        [b[0] + dx, b[1] + dy],
      ],
    };
  });
}

/** 平頭粗線的轉角：超過這個比例就切平（很尖的角不會伸出長長的刺） */
export const MITER = 2.2;

/** 差不多平行、沒有碰在一起的兩筆最近離多遠；都離得比 reach 遠時是 reach */
function nearest(lines: readonly Stroke[], reach: number): number {
  let best = reach;
  for (const a of lines)
    for (const b of lines) {
      if (a === b) continue;
      const gaps = dense(a, 0.03).map((q) => away(q, b).d);
      /* 碰到的（接著、交叉的）本來就會連在一起 */
      if (Math.min(...gaps) < 0.02) continue;
      const near = gaps.filter((d) => d < reach);
      if (near.length >= 4) best = Math.min(best, ...near);
    }
  return best;
}

/** 筆畫最粗幾個字身：細、預設、粗 */
export const BOLD = { min: 0.09, normal: 0.145, max: 0.19 } as const;

/** 這個字自己寫的時候最粗能多粗：筆畫密的字、兩筆靠得很近的字（喫的口和契）要細一點 */
export function roomFor(lines: readonly Stroke[], bold: number): number {
  const weight = Math.min(Math.max(bold, 0.02), heaviest(lines, 0.3 + bold * 1.5));
  return Math.max(weight * 0.8, Math.min(weight, nearest(lines, weight)));
}

/** 最密的字比自己寫的時候粗一點也還讀得出來 */
const TIGHT = 1.12;
/** 有一個字特別密（龘）時，別的字最多跟著細到幾成 */
const LEAST = 0.45;
/** 比 LEAST 還擠的字：墨最多佔字身的幾成 */
const FULL = 0.72;

/** 放在一起的字用同一種粗細：照最密的那個字 */
export function evenWeight(glyphs: readonly (readonly Stroke[])[], bold: number): number {
  let weight = Math.max(bold, 0.02);
  for (const lines of glyphs) weight = Math.min(weight, roomFor(lines, bold) * TIGHT);
  return Math.max(weight, bold * LEAST);
}

/** 中心線（tidy 整理過）→ 平頭粗線與挖空的細線；bold 是筆畫幾個字身，放在一起的字先用 evenWeight 算 */
export function inlineGlyph(lines: readonly Stroke[], bold: number): InlineGlyph {
  const weight = Math.min(Math.max(bold, 0.02), heaviest(lines, FULL));
  /* 線寫粗之後會超出原本的字身：先往中間收半個筆畫 */
  const k = 1 - weight * 0.55;
  const inner = lines.map((s) => ({ ...s, points: s.points.map(([x, y]): Pt => [x * k, y * k]) }));
  const strokes = stretchDots(inner, weight);
  /* 筆畫細的字，細線的比例大一點才看得見 */
  const cut = Math.max(weight * 0.17, Math.min(0.0165, weight * 0.26));
  return { strokes, weight, cuts: cutsOf(strokes, weight, cut), cut };
}
