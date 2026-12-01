/**
 * 村鎮產生器（1 格＝1.5 m）：道路、中央廣場（井或噴泉）、沿路的建築（民宅、酒館、鐵匠鋪、商店、禮拜堂、穀倉、倉庫），
 * 室內的隔間與擺設、二樓、屋外的擺設、街燈、圍牆與城門、圍起來的田、河與橋、樹與草叢。
 * 規則與數值照 eugea-map-maker 的 generators/village.ts（MIT），改寫成本站的資料結構（gen/types.ts）。
 */
import { fbm2 } from '@/core/timeline/noise';
import { type Building, type BuiltBuilding, buildGround, buildUpper } from './buildings';
import { distField, segmentIntersection, wobblyLine } from './geom';
import { extractLevel, LevelGrid } from './level';
import { BUILDING_NAMES } from './names';
import type { VillageParams } from './params';
import { Placer } from './placer';
import { cutGate, finishRampart, hitRampart, type Rampart } from './ramparts';
import { Rng } from './rng';
import {
  type BuildingKind,
  type GenPlan,
  type PlanBuilding,
  type PlanLabel,
  type PlanProp,
  type PropKind,
  type RoofKind,
  type TerrainId,
  terrainCode,
} from './types';

/** 一格幾公尺 */
export const VILLAGE_CELL_METERS = 1.5;

function roofKind(kind: BuildingKind, town: boolean, rng: Rng): RoofKind {
  switch (kind) {
    case 'chapel':
    case 'smithy':
      return 'slate';
    case 'tavern':
    case 'shop':
      return town ? 'tiles' : rng.pick<RoofKind>(['tiles', 'shingle']);
    case 'barn':
      return town ? 'shingle' : 'thatch';
    case 'warehouse':
      return 'shingle';
    default:
      return town
        ? rng.pick<RoofKind>(['tiles', 'tiles', 'slate'])
        : rng.pick<RoofKind>(['thatch', 'thatch', 'shingle']);
  }
}

const OUT: readonly (readonly [number, number])[] = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
];

export function generateVillage(p: VillageParams): GenPlan {
  const rng = new Rng(p.seed || 'village');
  const noiseSeed = `${p.seed}:ground`;
  const { cols, rows } = p;
  const N = cols * rows;
  const G = new Uint8Array(N);
  const code = (t: TerrainId) => terrainCode(t);
  const roadT: TerrainId = p.town ? 'road' : 'path';
  const RW = Math.max(1, Math.min(4, p.roadWidth)) + (p.town ? 0.5 : 0);

  /* 地面：草地，村莊有幾塊泥地 */
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      const n = fbm2(noiseSeed, x * 0.08, y * 0.08, { octaves: 3 });
      G[y * cols + x] = !p.town && n > 0.66 ? code('dirt') : code('grass');
    }

  /* ---------- 道路 ---------- */
  const y0 = rng.float(0.4, 0.6) * rows;
  const x0 = rng.float(0.38, 0.62) * cols;
  const roads: { pts: number[]; w: number }[] = [];
  if (p.town) {
    roads.push({ pts: [-1, y0, cols + 1, y0], w: RW });
    roads.push({ pts: [x0, -1, x0, rows + 1], w: RW });
    const extra = rng.int(2, 4);
    for (let k = 0; k < extra; k++) {
      if (k % 2 === 0) {
        const yy = y0 + (rng.chance(0.5) ? -1 : 1) * rng.float(9, 12);
        if (yy > 4 && yy < rows - 4)
          roads.push({
            pts: [rng.chance(0.5) ? -1 : x0, yy, rng.chance(0.5) ? cols + 1 : x0, yy],
            w: RW - 0.5,
          });
      } else {
        const xx = x0 + (rng.chance(0.5) ? -1 : 1) * rng.float(11, 15);
        if (xx > 4 && xx < cols - 4)
          roads.push({
            pts: [xx, rng.chance(0.5) ? -1 : y0, xx, rng.chance(0.5) ? rows + 1 : y0],
            w: RW - 0.5,
          });
      }
    }
  } else {
    roads.push({ pts: wobblyLine(rng, -1, y0, cols + 1, y0 + rng.float(-3, 3), 3), w: RW });
    const up = rng.chance(0.5);
    roads.push({
      pts: wobblyLine(rng, x0, y0, x0 + rng.float(-6, 6), up ? -1 : rows + 1, 3),
      w: RW - 0.5,
    });
    if (rng.chance(0.5))
      roads.push({
        pts: wobblyLine(rng, x0, y0, x0 + rng.float(-6, 6), up ? rows + 1 : -1, 3),
        w: RW - 0.5,
      });
  }
  const roadDist = new Float32Array(N).fill(1e9);
  for (const r of roads) {
    const d = distField(cols, rows, r.pts, r.w / 2 + 6);
    for (let i = 0; i < N; i++) {
      const e = d[i] - r.w / 2;
      if (e < roadDist[i]) roadDist[i] = e;
    }
  }
  /* 中央廣場 */
  const SQ = p.town ? 4.5 : 3.5;
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      const i = y * cols + x;
      const ds = Math.hypot(x + 0.5 - x0, y + 0.5 - y0) - SQ;
      if (ds < roadDist[i]) roadDist[i] = ds;
      if (roadDist[i] <= 0) G[i] = code(roadT);
    }

  /* ---------- 河 ---------- */
  let riverDist: Float32Array | null = null;
  const RV = 3.2;
  if (p.river) {
    const rx = (rng.chance(0.5) ? rng.float(0.12, 0.25) : rng.float(0.75, 0.88)) * cols;
    riverDist = distField(
      cols,
      rows,
      wobblyLine(rng, rx, -1, rx + rng.float(-5, 5), rows + 1, 4),
      RV / 2 + 2,
    );
    for (let i = 0; i < N; i++) {
      const d = riverDist[i];
      if (d <= RV / 2 - 1) G[i] = code('deep');
      else if (d <= RV / 2) G[i] = code('water');
      else if (d <= RV / 2 + 0.8 && roadDist[i] > 0) G[i] = code('sand');
    }
  }
  const isWater = (i: number) => G[i] === code('water') || G[i] === code('deep');

  const P = new Placer(cols, rows);
  const outdoor: PlanProp[] = [];
  const trees: PlanProp[] = [];
  const gates: PlanProp[] = [];
  /** 道路、水、建築（含一格的間隔） */
  const blocked = new Uint8Array(N);
  for (let i = 0; i < N; i++)
    if (roadDist[i] <= 0.3 || isWater(i)) {
      blocked[i] = 1;
      P.occ[i] = 1;
    }

  /* ---------- 橋：道路與河交會的地方 ---------- */
  if (riverDist) {
    for (const r of roads) {
      const pts = r.pts;
      const dense: number[] = [];
      for (let k = 0; k + 3 < pts.length; k += 2) {
        const steps = Math.ceil(Math.hypot(pts[k + 2] - pts[k], pts[k + 3] - pts[k + 1]) * 2);
        for (let s = 0; s < steps; s++)
          dense.push(
            pts[k] + ((pts[k + 2] - pts[k]) * s) / steps,
            pts[k + 1] + ((pts[k + 3] - pts[k + 1]) * s) / steps,
          );
      }
      let sx = 0;
      let sy = 0;
      let n = 0;
      let dx = 0;
      let dy = 0;
      for (let k = 0; k < dense.length / 2 - 1; k++) {
        const x = Math.floor(dense[k * 2]);
        const y = Math.floor(dense[k * 2 + 1]);
        if (!P.inBounds(x, y) || riverDist[y * cols + x] > RV / 2 + 0.2) {
          if (n) break;
          continue;
        }
        sx += dense[k * 2];
        sy += dense[k * 2 + 1];
        dx = dense[k * 2 + 2] - dense[k * 2];
        dy = dense[k * 2 + 3] - dense[k * 2 + 1];
        n++;
      }
      if (!n) continue;
      const rot = Math.round((Math.atan2(-dx, dy) * 180) / Math.PI / 15) * 15;
      P.put(outdoor, 'bridge', sx / n, sy / n, ((rot % 360) + 360) % 360, {
        w: r.w + 1,
        h: RV + 2.4,
        force: true,
        mark: false,
      });
    }
  }

  /* ---------- 建築：沿著道路 ---------- */
  const kinds: [BuildingKind, number][] = p.town
    ? [
        ['house', 4],
        ['tavern', 1.5],
        ['shop', 3],
        ['smithy', 1],
        ['chapel', 0.6],
        ['warehouse', 1],
      ]
    : [
        ['house', 6],
        ['tavern', 1],
        ['smithy', 1],
        ['shop', 1],
        ['chapel', 0.5],
        ['barn', 1.5],
      ];
  /* 酒館、禮拜堂、鐵匠鋪：村莊最多 1 間、城鎮最多 2 間（超過時改成民宅） */
  const unique = new Set<BuildingKind>(['tavern', 'chapel', 'smithy']);
  const used = new Map<BuildingKind, number>();
  const buildings: Building[] = [];
  const candidates: { x: number; y: number; horiz: boolean }[] = [];
  for (const r of roads) {
    const pts = r.pts;
    for (let k = 0; k + 3 < pts.length; k += 2) {
      const len = Math.hypot(pts[k + 2] - pts[k], pts[k + 3] - pts[k + 1]);
      const steps = Math.max(1, Math.round(len));
      for (let s = 0; s < steps; s++) {
        const t = s / steps;
        candidates.push({
          x: pts[k] + (pts[k + 2] - pts[k]) * t,
          y: pts[k + 1] + (pts[k + 3] - pts[k + 1]) * t,
          horiz: Math.abs(pts[k + 2] - pts[k]) >= Math.abs(pts[k + 3] - pts[k + 1]),
        });
      }
    }
  }
  rng.shuffle(candidates);
  /* 建築與它四周一格都不能碰到道路、水、其他建築 */
  const fits = (bx: number, by: number, bw: number, bh: number) => {
    if (bx < 1 || by < 1 || bx + bw > cols - 1 || by + bh > rows - 1) return false;
    for (let y = by - 1; y <= by + bh; y++)
      for (let x = bx - 1; x <= bx + bw; x++)
        if (P.inBounds(x, y) && blocked[y * cols + x]) return false;
    return true;
  };
  for (const cand of candidates) {
    if (buildings.length >= p.buildings) break;
    let kind = rng.weighted(kinds);
    if (unique.has(kind) && (used.get(kind) ?? 0) >= (p.town ? 2 : 1)) kind = 'house';
    const big = kind === 'barn' || kind === 'warehouse';
    let w = rng.int(p.town ? 6 : 5, (p.town ? 9 : 8) + (big ? 2 : 0));
    let d = rng.int(5, (p.town ? 8 : 7) + (big ? 2 : 0));
    if (kind === 'tavern') {
      w = rng.int(10, 13);
      d = rng.int(8, 10);
    } else if (kind === 'chapel') {
      w = rng.int(7, 9);
      d = rng.int(10, 13);
    }
    const gap = p.town ? 1 : rng.int(1, 2);
    for (const side of rng.shuffle([-1, 1])) {
      /* 道路邊緣到建築的距離 */
      const edge = RW / 2 + gap;
      const floors: 1 | 2 =
        kind === 'tavern' || ((kind === 'house' || kind === 'shop') && rng.chance(p.floors))
          ? 2
          : 1;
      let b: Building;
      if (cand.horiz) {
        const bx = Math.round(cand.x - w / 2);
        b =
          side < 0
            ? { x: bx, y: Math.floor(cand.y - edge - d), w, d, front: 2, kind, floors }
            : { x: bx, y: Math.ceil(cand.y + edge), w, d, front: 0, kind, floors };
        if (!fits(b.x, b.y, w, d)) continue;
      } else {
        const by = Math.round(cand.y - w / 2);
        b =
          side < 0
            ? { x: Math.floor(cand.x - edge - d), y: by, w, d, front: 1, kind, floors }
            : { x: Math.ceil(cand.x + edge), y: by, w, d, front: 3, kind, floors };
        if (!fits(b.x, b.y, d, w)) continue;
      }
      buildings.push(b);
      used.set(kind, (used.get(kind) ?? 0) + 1);
      const bw = cand.horiz ? w : d;
      const bh = cand.horiz ? d : w;
      for (let y = b.y - 1; y <= b.y + bh; y++)
        for (let x = b.x - 1; x <= b.x + bw; x++) if (P.inBounds(x, y)) blocked[y * cols + x] = 1;
      /* 建築的範圍不放戶外的擺設 */
      for (let y = b.y; y < b.y + bh; y++) for (let x = b.x; x < b.x + bw; x++) P.block(x, y);
      break;
    }
  }

  /* ---------- 蓋房子：隔間、家具、門窗、屋外 ---------- */
  const ground = new LevelGrid(cols, rows);
  const built: {
    b: Building;
    res: BuiltBuilding;
    props: PlanProp[];
    yard: PlanProp[];
    name: string;
  }[] = [];
  const doors: { x: number; y: number; front: number }[] = [];
  for (const b of buildings) {
    const before = ground.props.length;
    const yard: PlanProp[] = [];
    const res = buildGround(
      ground,
      b,
      rng,
      p.interiors,
      (kind: PropKind, x, y, rot, size) => !!P.put(yard, kind, x, y, rot, size ?? {}),
    );
    const props = ground.props.slice(before);
    const { x: dx, y: dy } = res.door;
    doors.push({ x: dx, y: dy, front: b.front });
    /* 大門到道路的小路 */
    const out = OUT[b.front];
    for (let k = 1; k <= 4; k++) {
      const x = dx + out[0] * k;
      const y = dy + out[1] * k;
      if (!P.inBounds(x, y) || roadDist[y * cols + x] <= 0) break;
      const i = y * cols + x;
      if (G[i] === code('grass') || G[i] === code('dirt')) G[i] = code(roadT);
      P.occ[i] = 1;
    }
    /* 名稱一律抽（原作只在顯示名稱時抽；本站固定抽，切換名稱不會改變其餘的結果） */
    built.push({ b, res, props, yard, name: rng.pick(BUILDING_NAMES[b.kind]) });
  }

  /* ---------- 廣場：井或噴泉、攤位、路標 ---------- */
  P.put(
    outdoor,
    p.town ? 'fountain' : 'well',
    Math.floor(x0) + (p.town ? 1 : 0.5),
    Math.floor(y0) + (p.town ? 1 : 0.5),
    0,
    {
      force: true,
    },
  );
  if (p.town)
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
      P.put(
        outdoor,
        'stall',
        x0 + Math.cos(a) * (SQ - 1.3),
        y0 + Math.sin(a) * (SQ - 1.3),
        k % 2 ? 90 : 0,
        {
          force: true,
        },
      );
    }
  P.put(outdoor, 'signpost', x0 + SQ + 0.6, y0 + SQ * 0.5, 0, { force: true });

  /* ---------- 街燈：大門旁，城鎮另外沿著道路每 8 格一盞 ---------- */
  if (p.lights > 0) {
    for (const d of doors) {
      if (!rng.chance(p.lights)) continue;
      const out = OUT[d.front];
      const side = d.front % 2 === 0 ? [1, 0] : [0, 1];
      P.put(
        outdoor,
        'lantern',
        d.x + 0.5 + out[0] * 0.8 + side[0] * 0.9,
        d.y + 0.5 + out[1] * 0.8 + side[1] * 0.9,
        0,
        {
          force: true,
          mark: false,
        },
      );
    }
    if (p.town)
      for (const r of roads) {
        const pts = r.pts;
        for (let k = 0; k + 3 < pts.length; k += 2) {
          const len = Math.hypot(pts[k + 2] - pts[k], pts[k + 3] - pts[k + 1]);
          const ux = (pts[k + 2] - pts[k]) / (len || 1);
          const uy = (pts[k + 3] - pts[k + 1]) / (len || 1);
          for (let s = 4; s < len; s += 8) {
            const off = r.w / 2 + 0.5;
            const x = pts[k] + ux * s - uy * off;
            const y = pts[k + 1] + uy * s + ux * off;
            const cx = Math.floor(x);
            const cy = Math.floor(y);
            if (!P.inBounds(cx, cy) || ground.floorAt(cx, cy)) continue;
            if ((riverDist ? riverDist[cy * cols + cx] : 1e9) < RV / 2 + 0.5) continue;
            P.put(outdoor, 'lantern', x, y, 0, { force: true, mark: false });
          }
        }
      }
  }

  /* ---------- 圍牆：圍住所有建築，每條道路穿過的地方開門 ---------- */
  const ramparts: Rampart[] = [];
  if (p.wall !== 'none' && buildings.length) {
    let bx0 = Number.POSITIVE_INFINITY;
    let by0 = Number.POSITIVE_INFINITY;
    let bx1 = Number.NEGATIVE_INFINITY;
    let by1 = Number.NEGATIVE_INFINITY;
    for (const b of buildings) {
      const horiz = b.front === 0 || b.front === 2;
      bx0 = Math.min(bx0, b.x);
      by0 = Math.min(by0, b.y);
      bx1 = Math.max(bx1, b.x + (horiz ? b.w : b.d));
      by1 = Math.max(by1, b.y + (horiz ? b.d : b.w));
    }
    const m = 3;
    const rx0 = Math.max(1, Math.floor(bx0) - m) + 0.5;
    const ry0 = Math.max(1, Math.floor(by0) - m) + 0.5;
    const rx1 = Math.min(cols - 2, Math.ceil(bx1) + m - 1) + 0.5;
    const ry1 = Math.min(rows - 2, Math.ceil(by1) + m - 1) + 0.5;
    const stone = p.wall === 'stone';
    let parts: Rampart[] = [
      {
        pts: [rx0, ry0, rx1, ry0, rx1, ry1, rx0, ry1],
        closed: true,
        width: stone ? 1 : 0.6,
        style: stone ? 'stone' : 'palisade',
        towers: true,
        ends: [true, true],
      },
    ];
    const ring = [rx0, ry0, rx1, ry0, rx1, ry1, rx0, ry1];
    const hits: [number, number][] = [];
    for (const r of roads)
      for (let k = 0; k + 3 < r.pts.length; k += 2)
        for (let e = 0; e < 4; e++) {
          const hit = segmentIntersection(
            ring[e * 2],
            ring[e * 2 + 1],
            ring[((e + 1) % 4) * 2],
            ring[((e + 1) % 4) * 2 + 1],
            r.pts[k],
            r.pts[k + 1],
            r.pts[k + 2],
            r.pts[k + 3],
          );
          if (!hit) continue;
          const corner = Math.min(
            Math.hypot(hit.x - rx0, hit.y - ry0),
            Math.hypot(hit.x - rx1, hit.y - ry0),
            Math.hypot(hit.x - rx1, hit.y - ry1),
            Math.hypot(hit.x - rx0, hit.y - ry1),
          );
          if (corner > 3 && !hits.some(([x, y]) => Math.hypot(x - hit.x, y - hit.y) < 5))
            hits.push([hit.x, hit.y]);
        }
    for (const [hx, hy] of hits) {
      const r = parts.find((q) => hitRampart(q, hx, hy));
      const cut = r && cutGate(r, hx, hy);
      if (!r || !cut) continue;
      parts = parts.flatMap((q) => (q === r ? cut.parts : [q]));
      gates.push(cut.gate);
    }
    ramparts.push(...parts);
    /* 牆的路線上不放樹與田 */
    for (let x = Math.floor(rx0) - 1; x <= Math.ceil(rx1) + 1; x++)
      for (const yy of [ry0, ry1])
        for (let dy = -1; dy <= 1; dy++) {
          const cy = Math.floor(yy) + dy;
          if (P.inBounds(x, cy)) {
            blocked[cy * cols + x] = 1;
            P.occ[cy * cols + x] = 1;
          }
        }
    for (let y = Math.floor(ry0) - 1; y <= Math.ceil(ry1) + 1; y++)
      for (const xx of [rx0, rx1])
        for (let dx = -1; dx <= 1; dx++) {
          const cx = Math.floor(xx) + dx;
          if (P.inBounds(cx, y)) {
            blocked[y * cols + cx] = 1;
            P.occ[y * cols + cx] = 1;
          }
        }
  }

  /* ---------- 圍起來的田（村莊） ---------- */
  const nFields = p.town ? 0 : Math.round(p.fields * 6);
  for (let k = 0, tries = 0; k < nFields && tries < 200; tries++) {
    const fw = rng.int(5, 9);
    const fh = rng.int(4, 7);
    const fx = rng.int(1, cols - fw - 2);
    const fy = rng.int(1, rows - fh - 2);
    let ok = true;
    for (let y = fy - 2; y < fy + fh + 2 && ok; y++)
      for (let x = fx - 2; x < fx + fw + 2; x++) {
        if (!P.inBounds(x, y)) continue;
        const i = y * cols + x;
        if (blocked[i] || P.occ[i] || ground.floorAt(x, y) || roadDist[i] < 1.5) {
          ok = false;
          break;
        }
      }
    if (!ok) continue;
    k++;
    for (let y = fy; y < fy + fh; y++)
      for (let x = fx; x < fx + fw; x++) {
        G[y * cols + x] = code('field');
        blocked[y * cols + x] = 1;
        P.occ[y * cols + x] = 1;
      }
    /* 柵欄每段 2 格，留一個開口 */
    const gate = rng.int(0, 3);
    for (let x = fx; x + 2 <= fx + fw; x += 2) {
      if (gate !== 0 || x !== fx + 2)
        P.put(outdoor, 'fence', x + 1, fy - 0.2, 0, { force: true, mark: false });
      if (gate !== 2 || x !== fx + 2)
        P.put(outdoor, 'fence', x + 1, fy + fh + 0.2, 0, { force: true, mark: false });
    }
    for (let y = fy; y + 2 <= fy + fh; y += 2) {
      if (gate !== 3 || y !== fy)
        P.put(outdoor, 'fence', fx - 0.2, y + 1, 90, { force: true, mark: false });
      if (gate !== 1 || y !== fy)
        P.put(outdoor, 'fence', fx + fw + 0.2, y + 1, 90, { force: true, mark: false });
    }
    if (rng.chance(0.5)) P.put(outdoor, 'haystack', fx - 1.5, fy + 0.5, 0);
  }

  /* 屋頂的種類（一律先決定） */
  const roofs = new Map(buildings.map((b) => [b, roofKind(b.kind, p.town, rng)]));

  /* ---------- 樹與草叢：空的草地，越靠邊越密 ---------- */
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      const i = y * cols + x;
      if (P.occ[i] || blocked[i] || ground.floorAt(x, y) || roadDist[i] < 1.5) continue;
      const edge = Math.min(x, y, cols - 1 - x, rows - 1 - y);
      const pr = p.trees * (edge < 4 ? 0.12 : 0.03);
      const r = rng.next();
      if (r < pr) {
        const size = rng.float(1.6, 2.6);
        P.put(trees, rng.chance(0.25) ? 'pine' : 'tree', x + 0.5, y + 0.5, rng.int(0, 23) * 15, {
          w: size,
          h: size,
          force: true,
          mark: false,
        });
        P.block(x, y);
      } else if (r < pr + 0.015 * p.trees)
        P.put(trees, rng.chance(0.6) ? 'bush' : 'flowers', x + 0.5, y + 0.5, 0);
    }

  /* ---------- 二樓 ---------- */
  const upper = new LevelGrid(cols, rows);
  const upperProps = new Map<Building, PlanProp[]>();
  for (const { b, res } of built) {
    if (b.floors < 2) continue;
    const before = upper.props.length;
    buildUpper(upper, res, rng, p.interiors);
    upperProps.set(b, upper.props.slice(before));
  }

  /* ---------- 輸出 ---------- */
  const planBuildings: PlanBuilding[] = built.map(({ b, res, props, yard, name }) => {
    const horiz = b.front === 0 || b.front === 2;
    const bw = horiz ? b.w : b.d;
    const bh = horiz ? b.d : b.w;
    const up = upperProps.get(b);
    return {
      kind: b.kind,
      name,
      x: b.x,
      y: b.y,
      w: bw,
      h: bh,
      ground: extractLevel(ground, b.x, b.y, bw, bh, props),
      upper: up ? extractLevel(upper, b.x, b.y, bw, bh, up) : null,
      yard,
      roof: roofs.get(b) ?? 'shingle',
      label: { x: res.center[0], y: res.center[1] },
    };
  });
  const labels: PlanLabel[] = p.names
    ? planBuildings.map((b) => ({ x: b.label.x, y: b.label.y, text: b.name, size: 0.6 }))
    : [];
  /* 底色是草地：草地的格子記 0 */
  const grass = code('grass');
  for (let i = 0; i < N; i++) if (G[i] === grass) G[i] = 0;
  return {
    kind: 'village',
    name: `${p.town ? '城鎮' : '村莊'} ${p.seed}`.trim(),
    cols,
    rows,
    cellMeters: VILLAGE_CELL_METERS,
    showGrid: true,
    base: 'grass',
    terrain: G,
    buildings: planBuildings,
    lots: [],
    props: outdoor,
    trees,
    ramparts: ramparts.map(finishRampart),
    gates,
    labels,
    roofs: p.roofs,
  };
}
