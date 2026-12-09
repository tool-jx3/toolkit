/**
 * 牆的網路：端點焊在一起、去掉重複、找最近的一段、切開、開門、切換種類、找縫（可能漏光的地方）、
 * 接成折線（`.dd2vtt` 的 line_of_sight）。
 */
import { distToSegment } from './simplify';
import { type Barrier, type BarrierKind, segLength, toCenti, type Vec } from './types';

/* ---------- 焊接、清理 ---------- */

export interface WeldOptions {
  /** 這個距離以內的端點焊成同一點（第一個出現的位置） */
  radius: number;
  /** 比這個短的段拿掉 */
  minLength: number;
}

/**
 * 端點焊接（空間雜湊，O(n)）：距離 ≤ radius 的端點換成先出現的那一點；座標取到小數 2 位；
 * 太短的段、重複的段（方向相反也算）拿掉。種類與門的開關照舊。
 */
export function weldBarriers(list: readonly Barrier[], opts: WeldOptions): Barrier[] {
  const r = Math.max(0, opts.radius);
  const cell = Math.max(r, 1e-6);
  const buckets = new Map<string, Vec[]>();
  const bucketOf = (x: number, y: number) => `${Math.floor(x / cell)},${Math.floor(y / cell)}`;
  const anchor = (x: number, y: number): Vec => {
    const gx = Math.floor(x / cell);
    const gy = Math.floor(y / cell);
    let best: Vec | null = null;
    let bd = r;
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        for (const p of buckets.get(`${gx + dx},${gy + dy}`) ?? []) {
          const d = Math.hypot(p.x - x, p.y - y);
          if (d <= bd) {
            bd = d;
            best = p;
          }
        }
      }
    if (best) return best;
    const p = { x: toCenti(x), y: toCenti(y) };
    const k = bucketOf(p.x, p.y);
    const list2 = buckets.get(k);
    if (list2) list2.push(p);
    else buckets.set(k, [p]);
    return p;
  };
  const seen = new Set<string>();
  const out: Barrier[] = [];
  for (const b of list) {
    const p = anchor(b.x1, b.y1);
    const q = anchor(b.x2, b.y2);
    if (Math.hypot(q.x - p.x, q.y - p.y) < opts.minLength) continue;
    const k1 = `${p.x},${p.y},${q.x},${q.y}`;
    const k2 = `${q.x},${q.y},${p.x},${p.y}`;
    if (seen.has(k1) || seen.has(k2)) continue;
    seen.add(k1);
    out.push(withEnds(b, p, q));
  }
  return out;
}

function withEnds(b: Barrier, p: Vec, q: Vec): Barrier {
  const out: Barrier = { x1: p.x, y1: p.y, x2: q.x, y2: q.y, kind: b.kind };
  if (b.kind === 'door' && b.open) out.open = true;
  return out;
}

/** 折線（或環）→ 一段一段的牆；比 minLength 短的段跳過 */
export function polylineBarriers(
  pts: readonly Vec[],
  closed: boolean,
  minLength: number,
  kind: BarrierKind = 'wall',
): Barrier[] {
  const out: Barrier[] = [];
  const n = pts.length;
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    if (Math.hypot(b.x - a.x, b.y - a.y) < minLength) continue;
    out.push({ x1: toCenti(a.x), y1: toCenti(a.y), x2: toCenti(b.x), y2: toCenti(b.y), kind });
  }
  return out;
}

/* ---------- 找、切、開門、切換 ---------- */

export interface BarrierHit {
  index: number;
  /** 到那一段的距離 */
  dist: number;
  /** 投影在線段上的位置（0～1） */
  t: number;
  x: number;
  y: number;
}

/** 離 p 最近、距離 ≤ maxDist 的一段；沒有時 null */
export function nearestBarrier(
  list: readonly Barrier[],
  p: Vec,
  maxDist: number,
  skip?: (b: Barrier, i: number) => boolean,
): BarrierHit | null {
  let best: BarrierHit | null = null;
  for (let i = 0; i < list.length; i++) {
    const b = list[i];
    if (skip?.(b, i)) continue;
    const vx = b.x2 - b.x1;
    const vy = b.y2 - b.y1;
    const len2 = vx * vx + vy * vy;
    let t = len2 > 0 ? ((p.x - b.x1) * vx + (p.y - b.y1) * vy) / len2 : 0;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const x = b.x1 + t * vx;
    const y = b.y1 + t * vy;
    const d = Math.hypot(p.x - x, p.y - y);
    if (d <= maxDist && (!best || d < best.dist)) best = { index: i, dist: d, t, x, y };
  }
  return best;
}

/** 在 t（0～1）切成兩段；切點離兩端太近（< minLength）時回傳 null */
export function splitBarrier(b: Barrier, t: number, minLength = 1): [Barrier, Barrier] | null {
  const len = segLength(b);
  if (t * len < minLength || (1 - t) * len < minLength) return null;
  const x = toCenti(b.x1 + (b.x2 - b.x1) * t);
  const y = toCenti(b.y1 + (b.y2 - b.y1) * t);
  return [withEnds(b, { x: b.x1, y: b.y1 }, { x, y }), withEnds(b, { x, y }, { x: b.x2, y: b.y2 })];
}

/**
 * 在第 index 段的 t0～t1 開一個開口（門或窗）：原來的段變成「前一段＋開口＋後一段」（太短的拿掉）。
 * 開口比 minLength 短時不改，回傳 null。
 */
export function carveOpening(
  list: readonly Barrier[],
  index: number,
  t0: number,
  t1: number,
  kind: BarrierKind,
  minLength = 4,
): Barrier[] | null {
  const b = list[index];
  if (!b) return null;
  const lo = Math.max(0, Math.min(t0, t1));
  const hi = Math.min(1, Math.max(t0, t1));
  const len = segLength(b);
  if ((hi - lo) * len < minLength) return null;
  const pointAt = (t: number) => ({
    x: toCenti(b.x1 + (b.x2 - b.x1) * t),
    y: toCenti(b.y1 + (b.y2 - b.y1) * t),
  });
  const p = pointAt(lo);
  const q = pointAt(hi);
  const parts: Barrier[] = [];
  if (lo * len >= 1) parts.push(withEnds(b, { x: b.x1, y: b.y1 }, p));
  parts.push({ x1: p.x, y1: p.y, x2: q.x, y2: q.y, kind });
  if ((1 - hi) * len >= 1) parts.push(withEnds(b, q, { x: b.x2, y: b.y2 }));
  return [...list.slice(0, index), ...parts, ...list.slice(index + 1)];
}

/** 一鍵切換：牆 → 門（關）→ 門（開）→ 窗 → 牆 */
export function cycleBarrier(b: Barrier): Barrier {
  const base = { x1: b.x1, y1: b.y1, x2: b.x2, y2: b.y2 };
  if (b.kind === 'wall') return { ...base, kind: 'door' };
  if (b.kind === 'door' && !b.open) return { ...base, kind: 'door', open: true };
  if (b.kind === 'door') return { ...base, kind: 'window' };
  return { ...base, kind: 'wall' };
}

/* ---------- 縫（可能漏光的地方） ---------- */

export interface Gap {
  /** 沒接上的端點 */
  x: number;
  y: number;
  /** 最近的牆上的點（補起來時端點移到這裡） */
  tx: number;
  ty: number;
  /** 沒接上的端點屬於哪一段、哪一端 */
  index: number;
  end: 1 | 2;
  /** 縫的寬度 */
  width: number;
}

const ptKey = (x: number, y: number) => `${toCenti(x)},${toCenti(y)}`;

/**
 * 找縫：只有一段牆用到的端點（「懸空的端點」）旁邊 tolerance 以內有別的牆（或門窗）、但沒有接上。
 * 光會從這種縫漏過去。完全接上（距離 < 0.01）的不算；附近什麼都沒有的端點（獨立的一道牆）也不算。
 */
export function findGaps(list: readonly Barrier[], tolerance: number): Gap[] {
  const degree = new Map<string, number>();
  for (const b of list) {
    for (const k of [ptKey(b.x1, b.y1), ptKey(b.x2, b.y2)]) degree.set(k, (degree.get(k) ?? 0) + 1);
  }
  const gaps: Gap[] = [];
  /* 兩個懸空的端點互相靠近時只算一個縫 */
  const pairs = new Set<string>();
  list.forEach((b, i) => {
    for (const end of [1, 2] as const) {
      const x = end === 1 ? b.x1 : b.x2;
      const y = end === 1 ? b.y1 : b.y2;
      if ((degree.get(ptKey(x, y)) ?? 0) !== 1) continue;
      const hit = nearestBarrier(list, { x, y }, tolerance, (_o, j) => j === i);
      if (!hit || hit.dist < 0.01) continue;
      /* 最近的點靠近那一段的端點時，接到端點上（不必切開） */
      const o = list[hit.index];
      let tx = hit.x;
      let ty = hit.y;
      const d1 = Math.hypot(o.x1 - x, o.y1 - y);
      const d2 = Math.hypot(o.x2 - x, o.y2 - y);
      if (d1 <= tolerance && d1 <= d2) {
        tx = o.x1;
        ty = o.y1;
      } else if (d2 <= tolerance) {
        tx = o.x2;
        ty = o.y2;
      }
      const a = ptKey(x, y);
      const z = ptKey(tx, ty);
      const pair = a < z ? `${a}|${z}` : `${z}|${a}`;
      if (pairs.has(pair)) continue;
      pairs.add(pair);
      gaps.push({
        x,
        y,
        tx: toCenti(tx),
        ty: toCenti(ty),
        index: i,
        end,
        width: Math.hypot(tx - x, ty - y),
      });
    }
  });
  return gaps;
}

/**
 * 把縫補起來：懸空的端點移到最近的牆上；落在那一段的中間時把那一段切開（端點才會接上）。
 * 補完之後同樣的位置不會再被當成縫。
 */
export function sealGaps(list: readonly Barrier[], gaps: readonly Gap[]): Barrier[] {
  let out = list.map((b) => ({ ...b }));
  /* 先移端點（索引不變），最後再切開被接上的段 */
  const cuts: Vec[] = [];
  for (const g of gaps) {
    const b = out[g.index];
    if (!b) continue;
    if (g.end === 1) {
      b.x1 = g.tx;
      b.y1 = g.ty;
    } else {
      b.x2 = g.tx;
      b.y2 = g.ty;
    }
    cuts.push({ x: g.tx, y: g.ty });
  }
  for (const c of cuts) {
    const next: Barrier[] = [];
    for (const b of out) {
      const len = segLength(b);
      const onEnd =
        (Math.abs(b.x1 - c.x) < 0.01 && Math.abs(b.y1 - c.y) < 0.01) ||
        (Math.abs(b.x2 - c.x) < 0.01 && Math.abs(b.y2 - c.y) < 0.01);
      if (
        !onEnd &&
        len > 0 &&
        distToSegment(c, { x: b.x1, y: b.y1 }, { x: b.x2, y: b.y2 }) < 0.02
      ) {
        const t = ((c.x - b.x1) * (b.x2 - b.x1) + (c.y - b.y1) * (b.y2 - b.y1)) / (len * len);
        const parts = splitBarrier(b, t, 0.01);
        if (parts) {
          parts[0].x2 = c.x;
          parts[0].y2 = c.y;
          parts[1].x1 = c.x;
          parts[1].y1 = c.y;
          next.push(...parts);
          continue;
        }
      }
      next.push(b);
    }
    out = next;
  }
  return out.filter((b) => segLength(b) >= 0.01);
}

/* ---------- 接成折線 ---------- */

/**
 * 一段一段的線接成盡量少的折線：先從「奇數條線用到的端點」（真正的頭尾）開始走，剩下的是環（頭尾相同）。
 * 每段只用一次；每條折線至少 2 點。
 */
export function chainSegments(
  segs: readonly { x1: number; y1: number; x2: number; y2: number }[],
): Vec[][] {
  const at = new Map<string, number[]>();
  const add = (k: string, i: number) => {
    const l = at.get(k);
    if (l) l.push(i);
    else at.set(k, [i]);
  };
  segs.forEach((s, i) => {
    add(ptKey(s.x1, s.y1), i);
    add(ptKey(s.x2, s.y2), i);
  });
  const used = new Uint8Array(segs.length);
  const walk = (startKey: string, start: Vec): Vec[] | null => {
    const line: Vec[] = [start];
    let key = startKey;
    for (;;) {
      const next = (at.get(key) ?? []).find((i) => !used[i]);
      if (next === undefined) break;
      used[next] = 1;
      const s = segs[next];
      const fromStart = ptKey(s.x1, s.y1) === key;
      const p = fromStart ? { x: s.x2, y: s.y2 } : { x: s.x1, y: s.y1 };
      line.push(p);
      key = ptKey(p.x, p.y);
    }
    return line.length >= 2 ? line : null;
  };
  const lines: Vec[][] = [];
  /* 奇數度的端點先（照出現的順序，結果固定） */
  for (const [k, list] of at) {
    if (list.length % 2 === 0) continue;
    const s = segs[list[0]];
    const p = ptKey(s.x1, s.y1) === k ? { x: s.x1, y: s.y1 } : { x: s.x2, y: s.y2 };
    while ((at.get(k) ?? []).some((i) => !used[i])) {
      const line = walk(k, p);
      if (!line) break;
      lines.push(line);
    }
  }
  segs.forEach((s, i) => {
    if (used[i]) return;
    const line = walk(ptKey(s.x1, s.y1), { x: s.x1, y: s.y1 });
    if (line) lines.push(line);
  });
  return lines;
}
