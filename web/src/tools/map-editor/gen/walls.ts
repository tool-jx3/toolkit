/**
 * 圍牆、城牆與柵欄：一條折線（格）、粗細、角上的塔，在道路穿過的地方開門。
 * 塔與門的大小、開門的規則參考 eugea-map-maker 的城牆（MIT）。
 */
import { gapToSegment, type Pt, ringSegments, xy } from './shapes';
import type { PlanProp, PlanRampart } from './types';

export interface Bastion {
  path: Pt[];
  /** 封閉（繞一圈） */
  loop: boolean;
  style: 'stone' | 'palisade';
  /** 牆的粗細（格） */
  width: number;
  /** 轉角有塔 */
  towers: boolean;
  /** 開放的牆頭尾要不要塔（開了門的那一端不要） */
  capped: readonly [boolean, boolean];
}

/** 塔的半徑：木柵欄 max(0.6, 粗細 × 1.3)、石牆 max(0.75, 粗細 × 0.95) */
export function towerRadius(b: Pick<Bastion, 'style' | 'width'>): number {
  return b.style === 'palisade' ? Math.max(0.6, b.width * 1.3) : Math.max(0.75, b.width * 0.95);
}

/** 門的種類與大小：木柵欄 3 × 0.8（開口半寬 1.1）、石牆 4 × max(1.6, 粗細＋0.6)（開口半寬 1.4） */
function gateOf(b: Bastion): {
  kind: 'stone-gate' | 'wood-gate';
  size: [number, number];
  half: number;
} {
  if (b.style === 'palisade') return { kind: 'wood-gate', size: [3, 0.8], half: 1.1 };
  return {
    kind: 'stone-gate',
    size: [4, Math.max(1.6, Math.round((b.width + 0.6) * 100) / 100)],
    half: 1.4,
  };
}

const tidy = (p: Pt): Pt => xy(Math.round(p.x * 1000) / 1000, Math.round(p.y * 1000) / 1000);

/** 這一點落在牆上（或塔上） */
export function onWall(b: Bastion, p: Pt): boolean {
  const reach = Math.max(0.3, b.width) / 2 + 0.1;
  if (ringSegments(b.path, b.loop).some(([a, c]) => gapToSegment(p, a, c) <= reach)) return true;
  const r = towerRadius(b);
  return b.towers && b.path.some((v) => Math.hypot(v.x - p.x, v.y - p.y) <= r);
}

/**
 * 在離 p 最近的那一段開門：封閉的牆切開成一條，開放的切成兩條；回傳切開後的牆與門。
 * 太遠（超過半個牆寬＋0.6 格）、或那一段放不下門時 null。
 */
export function openGateway(b: Bastion, p: Pt): { pieces: Bastion[]; gate: PlanProp } | null {
  const segs = ringSegments(b.path, b.loop);
  let pick = -1;
  let pickGap = Number.POSITIVE_INFINITY;
  segs.forEach(([a, c], k) => {
    const gap = gapToSegment(p, a, c);
    if (gap < pickGap) {
      pickGap = gap;
      pick = k;
    }
  });
  const g = gateOf(b);
  const seg = segs[pick];
  if (!seg || pickGap > b.width / 2 + 0.6) return null;
  const [a, c] = seg;
  const length = Math.hypot(c.x - a.x, c.y - a.y);
  if (length < 2 * g.half + 0.2) return null;
  const dir = xy((c.x - a.x) / length, (c.y - a.y) / length);
  const projected = (p.x - a.x) * dir.x + (p.y - a.y) * dir.y;
  const along = Math.min(length - g.half - 0.05, Math.max(g.half + 0.05, projected));
  const alongWall = (d: number) => xy(a.x + dir.x * d, a.y + dir.y * d);
  const before = alongWall(along - g.half);
  const after = alongWall(along + g.half);
  let pieces: Bastion[];
  if (b.loop) {
    const rotated = [...b.path.slice(pick + 1), ...b.path.slice(0, pick + 1)];
    pieces = [
      { ...b, loop: false, capped: [false, false], path: [after, ...rotated, before].map(tidy) },
    ];
  } else {
    pieces = [
      {
        ...b,
        capped: [b.capped[0], false],
        path: [...b.path.slice(0, pick + 1), before].map(tidy),
      },
      { ...b, capped: [false, b.capped[1]], path: [after, ...b.path.slice(pick + 1)].map(tidy) },
    ];
  }
  const heading = Math.round((Math.atan2(dir.y, dir.x) * 180) / Math.PI);
  const center = tidy(alongWall(along));
  return {
    pieces,
    gate: {
      kind: g.kind,
      x: center.x,
      y: center.y,
      w: g.size[0],
      h: g.size[1],
      rot: (heading + 360) % 360,
    },
  };
}

/** 完成：轉成地圖資料（塔的位置：封閉的每個角；開放的中間的角與要塔的兩端） */
export function settleWall(b: Bastion): PlanRampart {
  const last = b.path.length - 1;
  const towers = b.towers
    ? b.path.filter((_, k) => b.loop || (k === 0 ? b.capped[0] : k === last ? b.capped[1] : true))
    : [];
  return {
    pts: b.path.flatMap((v) => [v.x, v.y]),
    closed: b.loop,
    style: b.style,
    width: b.width,
    towers: towers.flatMap((v) => [v.x, v.y]),
    towerSize: towerRadius(b),
  };
}
