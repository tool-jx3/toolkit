/**
 * 城牆與柵欄：折線（格）、角上的塔、在道路穿過的地方開城門。
 * 塔與城門的大小、開門的規則照 eugea-map-maker 的 ramparts.ts（MIT）。
 */
import { distToSegment, segmentsOf } from './geom';
import type { PlanProp, PlanRampart } from './types';

export interface Rampart {
  pts: number[];
  closed: boolean;
  style: 'stone' | 'palisade';
  width: number;
  towers: boolean;
  /** 開放的折線兩端要不要塔（開了城門的那一端不要） */
  ends: [boolean, boolean];
}

/** 塔的半徑（格） */
export function towerSize(r: Pick<Rampart, 'style' | 'width'>): number {
  return r.style === 'palisade' ? Math.max(0.6, r.width * 1.3) : Math.max(0.75, r.width * 0.95);
}

function gateSize(r: Rampart): {
  kind: 'cityGate' | 'palisadeGate';
  w: number;
  h: number;
  half: number;
} {
  return r.style === 'palisade'
    ? { kind: 'palisadeGate', w: 3, h: 0.8, half: 1.1 }
    : {
        kind: 'cityGate',
        w: 4,
        h: Math.max(1.6, Math.round((r.width + 0.6) * 100) / 100),
        half: 1.4,
      };
}

/** 點 (x, y) 在城牆（或塔）上 */
export function hitRampart(r: Rampart, x: number, y: number): boolean {
  const W = Math.max(0.3, r.width);
  for (const [x1, y1, x2, y2] of segmentsOf(r.pts, r.closed))
    if (distToSegment(x, y, x1, y1, x2, y2) <= W / 2 + 0.1) return true;
  if (r.towers) {
    const R = towerSize(r);
    for (let i = 0; i < r.pts.length; i += 2)
      if (Math.hypot(x - r.pts[i], y - r.pts[i + 1]) <= R) return true;
  }
  return false;
}

/**
 * 在最靠近 (x, y) 的那一段開城門：城牆切開（封閉的變成一條開放的折線、開放的變成兩條），回傳切開後的城牆與城門。
 * 離城牆太遠、那一段太短放不下城門時 null。
 */
export function cutGate(
  r: Rampart,
  x: number,
  y: number,
): { parts: Rampart[]; gate: PlanProp } | null {
  const segs = segmentsOf(r.pts, r.closed);
  let best = -1;
  let bt = 0;
  let bd = Number.POSITIVE_INFINITY;
  segs.forEach(([x1, y1, x2, y2], k) => {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const L2 = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / L2));
    const d = Math.hypot(x - (x1 + t * dx), y - (y1 + t * dy));
    if (d < bd) {
      bd = d;
      best = k;
      bt = t;
    }
  });
  if (best < 0 || bd > r.width / 2 + 0.6) return null;
  const g = gateSize(r);
  const [x1, y1, x2, y2] = segs[best];
  const L = Math.hypot(x2 - x1, y2 - y1);
  if (L < 2 * g.half + 0.2) return null;
  const ux = (x2 - x1) / L;
  const uy = (y2 - y1) / L;
  const t = Math.max(g.half + 0.05, Math.min(L - g.half - 0.05, bt * L));
  const cx = x1 + ux * t;
  const cy = y1 + uy * t;
  const s1 = [x1 + ux * (t - g.half), y1 + uy * (t - g.half)];
  const s2 = [x1 + ux * (t + g.half), y1 + uy * (t + g.half)];
  const n = r.pts.length / 2;
  let parts: Rampart[];
  if (r.closed) {
    const seq: number[] = [...s2];
    for (let i = 1; i <= n; i++) {
      const k = (best + i) % n;
      seq.push(r.pts[k * 2], r.pts[k * 2 + 1]);
    }
    seq.push(...s1);
    parts = [{ ...r, pts: seq.map(r3), closed: false, ends: [false, false] }];
  } else {
    const [ea, eb] = r.ends;
    parts = [
      {
        ...r,
        pts: [...r.pts.slice(0, (best + 1) * 2), ...s1].map(r3),
        closed: false,
        ends: [ea, false],
      },
      {
        ...r,
        pts: [...s2, ...r.pts.slice((best + 1) * 2)].map(r3),
        closed: false,
        ends: [false, eb],
      },
    ];
  }
  const rot = (Math.round((Math.atan2(uy, ux) * 180) / Math.PI) + 360) % 360;
  return { parts, gate: { kind: g.kind, x: r3(cx), y: r3(cy), w: g.w, h: g.h, rot } };
}

const r3 = (v: number) => Math.round(v * 1000) / 1000;

/** 完成：算出塔的位置（封閉的每個頂點；開放的中間頂點與要塔的端點） */
export function finishRampart(r: Rampart): PlanRampart {
  const towers: number[] = [];
  if (r.towers) {
    const n = r.pts.length / 2;
    for (let i = 0; i < n; i++) {
      if (!r.closed && ((i === 0 && !r.ends[0]) || (i === n - 1 && !r.ends[1]))) continue;
      towers.push(r.pts[i * 2], r.pts[i * 2 + 1]);
    }
  }
  return {
    pts: r.pts,
    closed: r.closed,
    style: r.style,
    width: r.width,
    towers,
    towerSize: towerSize(r),
  };
}
