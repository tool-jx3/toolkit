/**
 * 城市平面圖產生器（1 格＝5 m）：城塞都市（分成幾個區）、城鎮，或沿著道路的市集村。
 * 主要道路、中央的市場廣場、區與區之間的街道、沿街的房子（只畫屋頂）、中庭與花園、大教堂、城堡、
 * 城牆與城門、河與橋、周圍的田、樹林與農家、城市名與區名。
 * 規則與數值照 eugea-map-maker 的 generators/city.ts（MIT），改寫成本站的資料結構（gen/types.ts）。
 */
import { fbm2 } from '@/core/timeline/noise';
import { distField, inPolygon, wobblyLine } from './geom';
import { CITY_NAMES, DISTRICT_NAMES, LANDMARK_NAMES } from './names';
import type { CityParams } from './params';
import { Placer } from './placer';
import { cutGate, finishRampart, hitRampart, type Rampart } from './ramparts';
import { Rng } from './rng';
import {
  type GenPlan,
  type PlanLabel,
  type PlanLot,
  type PlanProp,
  type RoofKind,
  type TerrainId,
  terrainCode,
} from './types';

/** 一格幾公尺 */
export const CITY_CELL_METERS = 5;

/** 一個區：中心與名字 */
export interface District {
  x: number;
  y: number;
  name: string;
}

function roofFor(rng: Rng, rich: boolean): RoofKind {
  return rich
    ? rng.pick<RoofKind>(['tiles', 'tiles', 'slate'])
    : rng.pick<RoofKind>(['tiles', 'shingle', 'thatch', 'tiles']);
}

/** 產生城市；`districts` 另外回傳每個區（測試與名字用） */
export function generateCity(
  p: CityParams,
): GenPlan & { districts: District[]; outline: number[] } {
  const rng = new Rng(p.seed || 'city');
  const noise = (k: string) => `${p.seed}:${k}`;
  const { cols, rows } = p;
  const N = cols * rows;
  const name = rng.pick(CITY_NAMES);
  const code = (t: TerrainId) => terrainCode(t);
  const G = new Uint8Array(N);
  const busy = new Uint8Array(N);
  const at = (x: number, y: number) => y * cols + x;
  const P = new Placer(cols, rows);
  const props: PlanProp[] = [];
  const trees: PlanProp[] = [];
  const lots: PlanLot[] = [];
  const labels: PlanLabel[] = [];
  const gates: PlanProp[] = [];
  const ramparts: Rampart[] = [];
  const market = p.size === 'market';

  /* 地面：草地與幾塊泥地 */
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++)
      G[at(x, y)] =
        fbm2(noise('ground'), x * 0.05, y * 0.05, { octaves: 3 }) > 0.68
          ? code('dirt')
          : code('grass');

  const cx = cols * rng.float(0.45, 0.55);
  const cy = rows * rng.float(0.45, 0.55);
  const big = p.size === 'city' ? 1 : p.size === 'town' ? 0.75 : 0.5;
  const R = Math.min(cols, rows) * 0.36 * big;

  /* ---------- 城市的輪廓（14 個頂點的不規則圓） ---------- */
  const poly: number[] = [];
  const nv = 14;
  const wobble = (fbm2(noise('outline'), 0.5, 0.5, { octaves: 1 }) - 0.5) * 6;
  for (let k = 0; k < nv; k++) {
    const a = (k / nv) * Math.PI * 2 + rng.float(-0.12, 0.12);
    const r = R * rng.float(0.82, 1.12) * (1 + 0.15 * Math.cos(a * 2 + wobble));
    poly.push(cx + Math.cos(a) * r * 1.15, cy + Math.sin(a) * r * 0.95);
  }
  const inside = new Uint8Array(N);
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) if (inPolygon(poly, x + 0.5, y + 0.5)) inside[at(x, y)] = 1;

  /* ---------- 河 ---------- */
  let river: Float32Array | null = null;
  if (p.river) {
    const vertical = rng.chance(0.5);
    const off = rng.float(-0.15, 0.15);
    const pts = vertical
      ? wobblyLine(rng, cx + off * cols, -2, cx + rng.float(-0.25, 0.25) * cols, rows + 2, 8, 4)
      : wobblyLine(rng, -2, cy + off * rows, cols + 2, cy + rng.float(-0.25, 0.25) * rows, 8, 4);
    river = distField(cols, rows, pts, 6);
    for (let i = 0; i < N; i++) {
      if (river[i] <= 1.6) {
        G[i] = river[i] <= 0.8 ? code('deep') : code('water');
        busy[i] = 1;
      } else if (river[i] <= 2.3 && !inside[i]) G[i] = code('sand');
    }
  }
  const isWater = (i: number) => G[i] === code('deep') || G[i] === code('water');

  /* ---------- 主要道路：從中心往外 ---------- */
  const roads: number[][] = [];
  const nRoads = market ? 3 : rng.int(3, 4);
  const a0 = rng.float(0, Math.PI * 2);
  for (let k = 0; k < nRoads; k++) {
    const a = a0 + (k / nRoads) * Math.PI * 2 + rng.float(-0.3, 0.3);
    const L = Math.max(cols, rows);
    roads.push(
      wobblyLine(rng, cx, cy, cx + Math.cos(a) * L, cy + Math.sin(a) * L, market ? 5 : 3, 3),
    );
  }
  const roadD = new Float32Array(N).fill(1e9);
  /* 原作只算到 4 格，沿路 16 格以內的田（下面）因此幾乎放不下；本站算到 16 格（4 格以內的值相同） */
  for (const r of roads) distField(cols, rows, r, 16, roadD);
  const paint = (i: number, t: TerrainId) => {
    if (isWater(i)) return;
    G[i] = code(t);
    busy[i] = 1;
  };
  for (let i = 0; i < N; i++)
    if (roadD[i] <= (inside[i] ? 1.3 : 0.9)) paint(i, inside[i] && !market ? 'road' : 'path');

  /* ---------- 市場廣場 ---------- */
  const SQ = market ? 3 : 5;
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++)
      if (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) < SQ) paint(at(x, y), market ? 'path' : 'road');
  P.put(props, market ? 'well' : 'fountain', cx, cy, 0, {
    w: market ? 1 : 2,
    h: market ? 1 : 2,
    force: true,
  });
  for (let k = 0; k < (market ? 2 : 5); k++) {
    const a = rng.float(0, Math.PI * 2);
    const d = rng.float(2, SQ - 1);
    P.put(props, 'stall', cx + Math.cos(a) * d, cy + Math.sin(a) * d, rng.int(0, 3) * 90, {
      w: 1.4,
      h: 1.1,
    });
  }

  /* ---------- 區（Voronoi）與區界的街道 ---------- */
  const districts: District[] = [];
  const ward = new Int16Array(N).fill(-1);
  if (!market) {
    const names = rng.shuffle([...DISTRICT_NAMES]);
    const nw = Math.max(4, Math.round(p.districts * big));
    for (let k = 0, tries = 0; k < nw && tries < 2000; tries++) {
      const a = rng.float(0, Math.PI * 2);
      const d = R * Math.sqrt(rng.next()) * 0.95;
      const x = cx + Math.cos(a) * d * 1.15;
      const y = cy + Math.sin(a) * d * 0.95;
      if (!inPolygon(poly, x, y) || districts.some((w) => Math.hypot(w.x - x, w.y - y) < R * 0.28))
        continue;
      districts.push({ x, y, name: names[k % names.length] });
      k++;
    }
    for (let y = 0; y < rows; y++)
      for (let x = 0; x < cols; x++) {
        const i = at(x, y);
        if (!inside[i]) continue;
        let best = -1;
        let bd = Number.POSITIVE_INFINITY;
        /* 距離加一點雜訊：區界的街道不會太直 */
        const jit = (fbm2(noise('wards'), x * 0.15, y * 0.15, { octaves: 2 }) - 0.5) * 3;
        districts.forEach((w, k) => {
          const d = Math.hypot(w.x - x, w.y - y) + jit * (k % 2 ? 1 : -1);
          if (d < bd) {
            bd = d;
            best = k;
          }
        });
        ward[i] = best;
      }
    for (let y = 1; y < rows - 1; y++)
      for (let x = 1; x < cols - 1; x++) {
        const i = at(x, y);
        if (ward[i] < 0) continue;
        if (ward[at(x + 1, y)] !== ward[i] || ward[at(x, y + 1)] !== ward[i]) paint(i, 'road');
      }
  }

  /* ---------- 到最近的街道的距離（格，四鄰） ---------- */
  const streetD = new Float32Array(N).fill(1e9);
  {
    const q: number[] = [];
    for (let i = 0; i < N; i++)
      if (busy[i] && (G[i] === code('road') || G[i] === code('path'))) {
        streetD[i] = 0;
        q.push(i);
      }
    for (let h = 0; h < q.length; h++) {
      const i = q[h];
      const x = i % cols;
      const y = (i / cols) | 0;
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
        const j = at(nx, ny);
        if (streetD[j] <= streetD[i] + 1) continue;
        streetD[j] = streetD[i] + 1;
        q.push(j);
      }
    }
  }
  const lotOk = (x0: number, y0: number, w: number, h: number, zone: (i: number) => boolean) => {
    for (let y = y0; y < y0 + h; y++)
      for (let x = x0; x < x0 + w; x++) {
        if (x < 1 || y < 1 || x >= cols - 1 || y >= rows - 1) return false;
        const i = at(x, y);
        if (busy[i] || !zone(i)) return false;
      }
    return true;
  };
  const build = (x0: number, y0: number, w: number, h: number, roof: RoofKind) => {
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) busy[at(x, y)] = 1;
    lots.push({ x: x0 + 0.05, y: y0 + 0.05, w: w - 0.1, h: h - 0.1, roof });
  };

  /* ---------- 地標：廣場旁的大教堂（市集村是禮拜堂） ---------- */
  const landmark = (w: number, h: number, near: [number, number], label: string): boolean => {
    for (let r = 0; r < 25; r++)
      for (let k = 0; k < 40; k++) {
        const x = Math.round(near[0] + rng.float(-r, r) - w / 2);
        const y = Math.round(near[1] + rng.float(-r, r) - h / 2);
        if (lotOk(x, y, w, h, (i) => inside[i] === 1 || market)) {
          build(x, y, w, h, 'slate');
          if (p.names) labels.push({ x: x + w / 2, y: y + h + 0.8, text: label, size: 1.1 });
          return true;
        }
      }
    return false;
  };
  if (!market) {
    const a = rng.float(0, Math.PI * 2);
    landmark(
      5,
      9,
      [cx + Math.cos(a) * (SQ + 5), cy + Math.sin(a) * (SQ + 5)],
      LANDMARK_NAMES.cathedral,
    );
  } else landmark(3, 5, [cx + SQ + 3, cy], LANDMARK_NAMES.chapel);

  /* ---------- 城堡：城市邊上 9 × 9 的岩地，四周石牆與塔，中間是主塔 ---------- */
  if (p.castle && !market) {
    const a = rng.float(0, Math.PI * 2);
    const kx = cx + Math.cos(a) * R * 0.75;
    const ky = cy + Math.sin(a) * R * 0.62;
    const S = 9;
    let x0 = Math.round(kx - S / 2);
    let y0 = Math.round(ky - S / 2);
    let found = lotOk(x0, y0, S, S, () => true);
    for (let r = 1; r < 14 && !found; r++)
      for (let k = 0; k < 16 && !found; k++) {
        const nx = x0 + rng.int(-r, r);
        const ny = y0 + rng.int(-r, r);
        if (lotOk(nx, ny, S, S, () => true)) {
          x0 = nx;
          y0 = ny;
          found = true;
        }
      }
    if (found) {
      for (let y = y0; y < y0 + S; y++)
        for (let x = x0; x < x0 + S; x++) {
          busy[at(x, y)] = 1;
          G[at(x, y)] = code('rocky');
        }
      ramparts.push({
        pts: [
          x0 + 0.5,
          y0 + 0.5,
          x0 + S - 0.5,
          y0 + 0.5,
          x0 + S - 0.5,
          y0 + S - 0.5,
          x0 + 0.5,
          y0 + S - 0.5,
        ],
        closed: true,
        width: 0.8,
        style: 'stone',
        towers: true,
        ends: [true, true],
      });
      lots.push({ x: x0 + S / 2 - 2, y: y0 + S / 2 - 2, w: 4, h: 4, roof: 'slate' });
      if (p.names)
        labels.push({ x: x0 + S / 2, y: y0 + S + 1, text: LANDMARK_NAMES.castle, size: 1.1 });
    }
  }

  /* ---------- 房子：沿街的地塊，往街區裡面延伸 ---------- */
  const zone = (i: number) =>
    market
      ? roadD[i] < 4.5 && Math.hypot((i % cols) - cx, ((i / cols) | 0) - cy) < R * 1.6
      : inside[i] === 1;
  const depth = market ? 2 : 3;
  const order: number[] = [];
  for (let i = 0; i < N; i++) if (streetD[i] === 1 && zone(i)) order.push(i);
  rng.shuffle(order);
  for (const i of order) {
    if (busy[i] || !rng.chance(0.5 + 0.5 * p.density)) continue;
    const x = i % cols;
    const y = (i / cols) | 0;
    let dx = 0;
    let dy = 0;
    if (streetD[at(x - 1, y)] === 0) dx = 1;
    else if (streetD[at(x + 1, y)] === 0) dx = -1;
    else if (streetD[at(x, y - 1)] === 0) dy = 1;
    else if (streetD[at(x, y + 1)] === 0) dy = -1;
    else continue;
    const fw = rng.int(2, market ? 2 : 3);
    const dd = rng.int(depth - (market ? 0 : 1), depth);
    const w = dx ? dd : fw;
    const h = dx ? fw : dd;
    const x0 = dx < 0 ? x - w + 1 : dx > 0 ? x : x - Math.floor(fw / 2);
    const y0 = dy < 0 ? y - h + 1 : dy > 0 ? y : y - Math.floor(fw / 2);
    if (lotOk(x0, y0, w, h, zone)) build(x0, y0, w, h, roofFor(rng, p.size === 'city'));
  }
  /* 第二輪：補滿沿街剩下的空地 */
  for (const i of order) {
    if (busy[i]) continue;
    const x = i % cols;
    const y = (i / cols) | 0;
    for (const [w, h] of [
      [2, 2],
      [2, 1],
      [1, 2],
    ])
      if (lotOk(x, y, w, h, zone)) {
        build(x, y, w, h, roofFor(rng, p.size === 'city'));
        break;
      }
  }
  /* 街區中間：中庭與花園（偶爾一棵樹），離街近的地方是第二排的小屋 */
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      const i = at(x, y);
      if (busy[i] || !inside[i] || market) continue;
      if (streetD[i] >= 3) {
        G[i] = code('grass');
        if (rng.chance(0.04))
          P.put(trees, 'tree', x + 0.5, y + 0.5, rng.int(0, 23) * 15, { w: 1.3, h: 1.3 });
      } else if (rng.chance(0.3 * p.density)) {
        if (lotOk(x, y, 2, 2, zone)) build(x, y, 2, 2, roofFor(rng, false));
      }
    }

  /* ---------- 城牆：沿著輪廓，每條道路出城的地方開城門 ---------- */
  if (p.walls && !market) {
    let parts: Rampart[] = [
      {
        pts: poly.map((v) => Math.round(v * 1000) / 1000),
        closed: true,
        width: 1,
        style: 'stone',
        towers: true,
        ends: [true, true],
      },
    ];
    for (const r of roads) {
      for (let k = 0; k + 3 < r.length; k += 2) {
        if (inPolygon(poly, r[k], r[k + 1]) && !inPolygon(poly, r[k + 2], r[k + 3])) {
          const hx = (r[k] + r[k + 2]) / 2;
          const hy = (r[k + 1] + r[k + 3]) / 2;
          const part = parts.find((q) => hitRampart(q, hx, hy));
          const cut = part && cutGate(part, hx, hy);
          if (part && cut) {
            parts = parts.flatMap((q) => (q === part ? cut.parts : [q]));
            gates.push(cut.gate);
          }
          break;
        }
      }
    }
    ramparts.push(...parts);
  }

  /* ---------- 橋 ---------- */
  if (river)
    for (const r of roads) {
      let sx = 0;
      let sy = 0;
      let n = 0;
      let ang = 0;
      for (let k = 0; k + 3 < r.length; k += 2) {
        const mx = Math.floor((r[k] + r[k + 2]) / 2);
        const my = Math.floor((r[k + 1] + r[k + 3]) / 2);
        if (mx < 0 || my < 0 || mx >= cols || my >= rows) continue;
        if (river[at(mx, my)] <= 1.8) {
          sx += (r[k] + r[k + 2]) / 2;
          sy += (r[k + 1] + r[k + 3]) / 2;
          n++;
          ang = Math.atan2(r[k + 3] - r[k + 1], r[k + 2] - r[k]);
        }
      }
      if (n)
        P.put(
          props,
          'bridge',
          sx / n,
          sy / n,
          Math.round(((ang * 180) / Math.PI - 90 + 360) % 360),
          {
            w: 2.2,
            h: 5,
            force: true,
          },
        );
    }

  /* ---------- 周圍：沿路的田、樹林、零星的農家 ---------- */
  const outside = (x: number, y: number) =>
    !inside[at(x, y)] && Math.hypot(x - cx, y - cy) > R * (market ? 1.3 : 1.15);
  if (p.countryside > 0) {
    for (let k = 0; k < Math.round(120 * p.countryside); k++) {
      const x0 = rng.int(1, cols - 10);
      const y0 = rng.int(1, rows - 8);
      const w = rng.int(5, 10);
      const h = rng.int(4, 8);
      let ok = true;
      for (let y = y0; y < y0 + h && ok; y++)
        for (let x = x0; x < x0 + w; x++)
          if (busy[at(x, y)] || !outside(x, y) || roadD[at(x, y)] > 16) ok = false;
      if (!ok) continue;
      for (let y = y0; y < y0 + h; y++)
        for (let x = x0; x < x0 + w; x++) {
          G[at(x, y)] = code('field');
          busy[at(x, y)] = 1;
        }
    }
    for (let y = 0; y < rows; y++)
      for (let x = 0; x < cols; x++) {
        const i = at(x, y);
        if (busy[i] || !outside(x, y)) continue;
        const f = fbm2(noise('forest'), x * 0.07, y * 0.07, { octaves: 3 });
        if (f > 0.66 - 0.1 * p.countryside) {
          G[i] = code('forest');
          if (rng.chance(0.22))
            P.put(trees, rng.chance(0.3) ? 'pine' : 'tree', x + 0.5, y + 0.5, rng.int(0, 23) * 15, {
              w: 1.4,
              h: 1.4,
              force: true,
              mark: false,
            });
        }
      }
    for (let k = 0; k < Math.round(8 * p.countryside); k++) {
      const x = rng.int(2, cols - 4);
      const y = rng.int(2, rows - 4);
      if (outside(x, y) && roadD[at(x, y)] < 6 && lotOk(x, y, 2, 3, () => true))
        build(x, y, 2, 3, 'thatch');
    }
  }

  /* ---------- 名字 ---------- */
  if (p.names) {
    labels.push({ x: cx, y: Math.max(2, cy - R - 3), text: name, size: 2.4 });
    for (const w of districts)
      if (rng.chance(0.5)) labels.push({ x: w.x, y: w.y, text: w.name, size: 0.9 });
  }

  const grass = code('grass');
  for (let i = 0; i < N; i++) if (G[i] === grass) G[i] = 0;
  return {
    kind: 'city',
    name,
    cols,
    rows,
    cellMeters: CITY_CELL_METERS,
    showGrid: false,
    base: 'grass',
    terrain: G,
    buildings: [],
    lots,
    props,
    trees,
    ramparts: ramparts.map(finishRampart),
    gates,
    labels,
    roofs: false,
    districts,
    outline: poly,
  };
}
