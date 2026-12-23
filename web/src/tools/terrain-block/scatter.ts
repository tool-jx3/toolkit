/** 樹、石頭、房子放在哪裡（規格 3.6）：照地形、水邊、坡度決定，同一個編號一定一樣。純函式。 */
import { createRandom } from '@/core/timeline';
import { CELLS, insideMask, type Land, sampleGrid } from './land';
import { type Plant, seaHeight, type TerrainDoc, type Town } from './model';
import { gradientNoise, layered, smooth } from './noise';

export type TreeShape = Exclude<Plant, 'mixed'>;
export interface Spot {
  x: number;
  z: number;
  /** 站在第幾層上面 */
  level: number;
  size: number;
  /** 弧度 */
  turn: number;
  /** 顏色的深淺、偏色（−1～1） */
  tone: number;
}
export interface TreeSpot extends Spot {
  shape: TreeShape;
}
export interface HouseSpot extends Spot {
  town: Exclude<Town, 'none'>;
  /** 同一種風格裡的第幾款 */
  model: number;
}
export interface Scattered {
  trees: TreeSpot[];
  rocks: Spot[];
  houses: HouseSpot[];
}

type Input = Pick<
  TerrainDoc,
  | 'seed'
  | 'layers'
  | 'liquid'
  | 'sea'
  | 'plant'
  | 'plants'
  | 'plantSize'
  | 'rocks'
  | 'town'
  | 'people'
  | 'townSize'
  | 'snow'
  | 'cover'
>;

/** 腳下（半徑 r）最高與最低的高度 */
function footing(land: Land, x: number, z: number, r: number): { min: number; max: number } {
  let min = Infinity;
  let max = -Infinity;
  for (const [a, b] of [
    [0, 0],
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
    [0.7, 0.7],
    [-0.7, 0.7],
    [0.7, -0.7],
    [-0.7, -0.7],
  ]) {
    const h = sampleGrid(land.height, x + a * r, z + b * r);
    min = Math.min(min, h);
    max = Math.max(max, h);
  }
  return { min, max };
}

type Taken = readonly { x: number; z: number; r: number }[];

function placeHouses(land: Land, mask: Float32Array | null, d: Input, taken: Taken): HouseSpot[] {
  if (d.town === 'none' || d.people <= 0) return [];
  const random = createRandom(d.seed + 7001);
  const sea = seaHeight(d);
  const size = d.townSize / 100;
  const foot = 0.0135 * size;
  /* 先找村子的中心：平、離水近、不在邊上 */
  const spots: { x: number; z: number; score: number }[] = [];
  for (let i = 0; i < 260; i++) {
    const x = random.range(0.1, 0.9);
    const z = random.range(0.1, 0.9);
    if (insideMask(mask, x, z) < 0.14) continue;
    const { min, max } = footing(land, x, z, 0.055);
    if (min <= sea + 0.004) continue;
    if (sampleGrid(land.grove, x, z) < -0.5 && sampleGrid(land.road, x, z) < 0.2) continue;
    const near = sea < 0 ? 0.3 : 1 - smooth(0.02, 0.3, min - sea);
    spots.push({ x, z, score: near * 0.6 - (max - min) * 7 + random.next() * 0.25 });
  }
  spots.sort((a, b) => b.score - a.score);
  const centers: { x: number; z: number }[] = [];
  const wanted = 1 + Math.floor(d.people / 34);
  for (const s of spots) {
    if (centers.length >= wanted) break;
    if (centers.every((c) => Math.hypot(c.x - s.x, c.z - s.z) > 0.24)) centers.push(s);
  }
  const out: HouseSpot[] = [];
  const goal = Math.round((4 + d.people * 0.85) / Math.max(0.7, size));
  const gap = foot * 2.75;
  const town = d.town;
  for (let n = 0; n < goal * 26 && out.length < goal && centers.length; n++) {
    const c = centers[n % centers.length];
    const far = 0.02 + Math.sqrt(random.next()) * (0.055 + d.people * 0.0012) * Math.sqrt(size);
    const a = random.next() * Math.PI * 2;
    const x = c.x + Math.cos(a) * far;
    const z = c.z + Math.sin(a) * far;
    const roll = random.next();
    const tone = random.signed();
    const jitter = random.signed();
    if (insideMask(mask, x, z) < 0.07) continue;
    if (out.some((h) => Math.hypot(h.x - x, h.z - z) < gap)) continue;
    if (taken.some((t) => Math.hypot(t.x - x, t.z - z) < t.r + foot)) continue;
    const road = sampleGrid(land.road, x, z);
    if (road > 0.3 || (road < 0.02 && sampleGrid(land.grove, x, z) < -0.5)) continue;
    const { min, max } = footing(land, x, z, foot);
    if (min <= sea + 0.003 || (max - min) * d.layers > 2.2) continue;
    const e = 0.02;
    const gx = sampleGrid(land.height, x + e, z) - sampleGrid(land.height, x - e, z);
    const gz = sampleGrid(land.height, x, z + e) - sampleGrid(land.height, x, z - e);
    /* 門朝下坡；平的地方朝村子中間 */
    const face = Math.hypot(gx, gz) > 0.012 ? Math.atan2(-gx, -gz) : Math.atan2(c.x - x, c.z - z);
    out.push({
      x,
      z,
      level: Math.floor(max * d.layers),
      size: size * (0.88 + roll * 0.26),
      turn: face + jitter * 0.22,
      tone,
      town,
      /* 每個村子中間附近有一間特別的 */
      model: out.length < centers.length ? 2 : roll < 0.66 ? 0 : 1,
    });
  }
  return out;
}

export function scatter(
  land: Land,
  mask: Float32Array | null,
  d: Input,
  /** 手動放的東西：旁邊不長樹、不蓋房子 */
  taken: Taken = [],
): Scattered {
  const houses = placeHouses(land, mask, d, taken);
  const random = createRandom(d.seed + 8123);
  const noise = gradientNoise(d.seed + 47);
  const sea = seaHeight(d);
  const amount = d.plants / 100;
  const grow = d.plantSize / 100;
  const keep = [...taken, ...houses.map((h) => ({ x: h.x, z: h.z, r: 0.017 * h.size }))];
  const trees: TreeSpot[] = [];
  const rocks: Spot[] = [];
  const side = Math.round(74 / Math.max(0.75, Math.sqrt(grow)));
  for (let j = 0; j < side; j++)
    for (let i = 0; i < side; i++) {
      /* 每一格固定用掉同樣多個亂數：調多少時，已經有的樹不會換位置 */
      const x = (i + 0.5 + random.signed() * 0.46) / side;
      const z = (j + 0.5 + random.signed() * 0.46) / side;
      const luck = random.next();
      const vary = random.next();
      const turn = random.next() * Math.PI * 2;
      const tone = random.signed();
      const stone = random.next();
      if (insideMask(mask, x, z) < 0.03) continue;
      const h = sampleGrid(land.height, x, z);
      if (h <= sea + 0.004) continue;
      const e = 1 / CELLS;
      const steep =
        Math.hypot(
          sampleGrid(land.height, x + e, z) - sampleGrid(land.height, x - e, z),
          sampleGrid(land.height, x, z + e) - sampleGrid(land.height, x, z - e),
        ) *
        CELLS *
        0.5;
      if (keep.some((k) => Math.hypot(k.x - x, k.z - z) < k.r)) continue;
      const level = Math.floor(h * d.layers);
      const grove = sampleGrid(land.grove, x, z);
      if (stone < (d.rocks / 100) * 0.09 * (0.4 + smooth(0.8, 3, steep)) && grove > -0.5) {
        rocks.push({ x, z, level, size: 0.6 + vary * vary * 1.6, turn, tone });
        continue;
      }
      if (sampleGrid(land.road, x, z) > 0.2 || grove < -0.4) continue;
      const wood = layered(noise, x * 4.2, z * 4.2, 3) * 0.5 + 0.5;
      const shore = sea < 0 ? 1 : smooth(0.01, 0.05, h - sea);
      const high = 1 - smooth(0.72, 0.98, h) * 0.85;
      let chance = smooth(1.02 - amount * 1.05, 1.32 - amount * 0.85, wood + 0.32) * amount * 1.25;
      chance *= (1 - smooth(1.6, 3.8, steep)) * high * (d.plant === 'palm' ? 1 : shore);
      if (grove > 0) chance = Math.max(chance, grove * 1.1 * (1 - smooth(3, 6, steep)));
      if (luck > chance) continue;
      const shape: TreeShape =
        d.plant === 'mixed'
          ? tone * 0.35 + h * 1.4 + noise(x * 5 + 30, z * 5) * 0.5 > 0.55
            ? 'conifer'
            : 'broad'
          : d.plant;
      trees.push({ x, z, level, size: grow * (0.68 + vary * 0.62), turn, tone, shape });
    }
  return { trees, rocks, houses };
}
