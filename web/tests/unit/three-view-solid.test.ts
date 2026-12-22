/** 三視錯視立體（three-view）的核心：三個剪影 → 立體 → 三個方向的投影（規格 3.1～3.6）。 */
import { describe, expect, it } from 'vitest';
import {
  buildSolid,
  labelPieces,
  type SolidOptions,
  type Volume,
} from '../../src/tools/three-view/solid';
import { solidStl } from '../../src/tools/three-view/stl';
import { buildSurface, packCells, unpackCells } from '../../src/tools/three-view/surface';
import {
  cellAlongRay,
  cellOnFace,
  FACE_IDS,
  FACE_POSE,
  type FaceId,
  type Masks,
  screenAxes,
} from '../../src/tools/three-view/views';
import { asText, letterMask } from '../helpers/threeViewLetters';

const options = (part: Partial<SolidOptions> = {}): SolidOptions => ({
  size: 32,
  repair: true,
  join: true,
  favour: 'even',
  base: 'none',
  ...part,
});

const letters = (front: string, side: string | null, top: string | null, n = 32): Masks => ({
  front: letterMask(front, n),
  side: side ? letterMask(side, n) : null,
  top: top ? letterMask(top, n) : null,
});

/**
 * 不用工具自己的對照表，另外從幾何算「站在那一面看到什麼」：每一顆方塊的中心照畫面的右、上兩個方向投影。
 * 鏡像、上下顛倒、轉錯 90° 都會和剪影對不起來。
 */
function seenFrom(v: Volume, face: FaceId): Uint8Array {
  const n = v.nx;
  const { right, up } = screenAxes(FACE_POSE[face]);
  const out = new Uint8Array(n * n);
  for (let z = 0; z < n; z++)
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        if (!v.cells[x + n * (y + n * z)]) continue;
        const p = [x + 0.5 - n / 2, y + 0.5 - n / 2, z + 0.5 - n / 2];
        const u = p[0] * right[0] + p[1] * right[1] + p[2] * right[2];
        const w = p[0] * up[0] + p[1] * up[1] + p[2] * up[2];
        out[Math.round(n / 2 - w - 0.5) * n + Math.round(u + n / 2 - 0.5)] = 1;
      }
  return out;
}

describe('座標：哪一格對到哪一顆方塊', () => {
  it('正面、側面、上面的左上角', () => {
    const n = 8;
    /* 正面：左上＝x 小、z 大；側面（從右邊看）：左上＝靠正面（y 小）、z 大；上面：左上＝x 小、y 大 */
    expect(cellOnFace('front', n, 0, 3, n - 1)).toBe(0);
    expect(cellOnFace('side', n, 3, 0, n - 1)).toBe(0);
    expect(cellOnFace('top', n, 0, n - 1, 3)).toBe(0);
  });

  it('沿著視線走，剪影的格子不變', () => {
    const n = 7;
    for (const f of FACE_IDS)
      for (let p = 0; p < n * n; p++)
        for (let d = 0; d < n; d++) expect(cellOnFace(f, n, ...cellAlongRay(f, n, p, d))).toBe(p);
  });
});

describe('兩面、三面做成立體', () => {
  /** 圖案裡只有角碰到角的地方：不補一格的話，立體會有一條稜線接了四個面，印不出來 */
  const corners = (m: Uint8Array, n: number) => {
    let found = 0;
    for (let y = 0; y < n - 1; y++)
      for (let x = 0; x < n - 1; x++) {
        const [a, b, c, d] = [
          m[y * n + x],
          m[y * n + x + 1],
          m[(y + 1) * n + x],
          m[(y + 1) * n + x + 1],
        ];
        if (a === d && b === c && a !== b) found++;
      }
    return found;
  };

  it('只用兩面：剪影和圖案一樣（只有角碰到角的地方多補一格），而且沒有左右相反', () => {
    for (const [a, b] of [
      ['F', 'R'],
      ['G', '4'],
      ['7', 'F'],
    ] as const) {
      const masks = letters(a, b, null);
      const { volume, stats } = buildSolid(masks, options({ join: false }));
      for (const f of ['front', 'side'] as const) {
        const mask = masks[f] as Uint8Array;
        const seen = seenFrom(volume, f);
        const wrong = seen.filter((v, i) => v !== mask[i]).length;
        expect(wrong).toBeLessThanOrEqual(corners(mask, 32));
        if (!wrong) expect(stats.scores[f]).toBe(1);
        expect(seen.every((v, i) => v === 1 || mask[i] === 0)).toBe(true);
      }
      expect(stats.scores.top).toBeNull();
    }
  });

  it('只用正面與上面：上面的字也是正的', () => {
    const masks = letters('F', null, 'R');
    const { volume, stats } = buildSolid(masks, options());
    expect(asText(seenFrom(volume, 'top'), 32)).toBe(asText(masks.top as Uint8Array, 32));
    expect(stats.scores.top).toBe(1);
    expect(stats.scores.side).toBeNull();
  });

  it('三面都用：交集的投影不會超出圖案，三個方向都是正的', () => {
    const masks = letters('F', 'R', 'G');
    const raw = buildSolid(masks, options({ repair: false, join: false }));
    for (const f of FACE_IDS) {
      const seen = seenFrom(raw.volume, f);
      const mask = masks[f] as Uint8Array;
      expect(seen.every((v, i) => !v || mask[i] === 1)).toBe(true);
      expect(asText(seen, 32)).toBe(asText(raw.shadows[f], 32));
    }
    const full = buildSolid(masks, options());
    for (const f of FACE_IDS) {
      expect(full.stats.scores[f]).toBeGreaterThan(0.95);
      expect(asText(seenFrom(full.volume, f), 32)).toBe(asText(full.shadows[f], 32));
    }
  });

  it('一致率＝重疊 ÷ 聯集', () => {
    const masks = letters('4', '7', '2');
    const { shadows, stats } = buildSolid(masks, options());
    for (const f of FACE_IDS) {
      const mask = masks[f] as Uint8Array;
      let both = 0;
      let any = 0;
      for (let i = 0; i < mask.length; i++) {
        both += mask[i] & shadows[f][i];
        any += mask[i] | shadows[f][i];
      }
      expect(stats.scores[f]).toBeCloseTo(both / any, 12);
    }
  });
});

describe('補正與接起來', () => {
  it('補正之後最差的一面比較好', () => {
    for (const [a, b, c] of [
      ['4', '7', '2'],
      ['F', 'G', 'R'],
      ['7', 'R', '4'],
    ]) {
      const masks = letters(a, b, c);
      const off = buildSolid(masks, options({ repair: false, join: false })).stats.scores;
      const on = buildSolid(masks, options({ join: false })).stats.scores;
      const least = (s: Record<FaceId, number | null>) =>
        Math.min(...FACE_IDS.map((f) => s[f] ?? 1));
      expect(least(on)).toBeGreaterThanOrEqual(least(off));
      expect(least(on)).toBeGreaterThan(0.94);
    }
  });

  it('離開的零件接成一塊，而且沒有只靠稜線相連的地方', () => {
    /* 四個角各一塊：每一面都是四個方塊 */
    const n = 24;
    const four = new Uint8Array(n * n);
    for (const [cx, cy] of [
      [2, 2],
      [17, 2],
      [2, 17],
      [17, 17],
    ])
      for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) four[(cy + y) * n + cx + x] = 1;
    const masks = { front: four, side: four, top: four };
    const apart = buildSolid(masks, options({ size: n, join: false }));
    expect(apart.stats.pieces).toBe(8);
    const joined = buildSolid(masks, options({ size: n }));
    expect(joined.stats.piecesBefore).toBe(8);
    expect(joined.stats.pieces).toBe(1);
    expect(labelPieces(joined.volume).sizes).toHaveLength(1);
    expect(joined.stats.bridged).toBeGreaterThan(0);
    const { cells, nx, ny, nz } = joined.volume;
    const at = (x: number, y: number, z: number) => cells[x + nx * (y + ny * z)];
    let edgeOnly = 0;
    for (let z = 0; z < nz - 1; z++)
      for (let y = 0; y < ny - 1; y++)
        for (let x = 0; x < nx - 1; x++)
          for (const [a, b, c, d] of [
            [at(x, y, z), at(x + 1, y, z), at(x, y + 1, z), at(x + 1, y + 1, z)],
            [at(x, y, z), at(x + 1, y, z), at(x, y, z + 1), at(x + 1, y, z + 1)],
            [at(x, y, z), at(x, y + 1, z), at(x, y, z + 1), at(x, y + 1, z + 1)],
          ])
            if (a === d && b === c && a !== b) edgeOnly++;
    expect(edgeOnly).toBe(0);
  });

  it('沒有貢獻的碎塊丟掉，剪影不變', () => {
    const n = 20;
    /* 正面、側面都是一個大方塊加一個小點；小點和大方塊交錯的那兩塊拿掉也看不出來 */
    const spot = new Uint8Array(n * n);
    for (let y = 8; y < 20; y++) for (let x = 0; x < 12; x++) spot[y * n + x] = 1;
    for (let y = 10; y < 13; y++) for (let x = 16; x < 19; x++) spot[y * n + x] = 1;
    const masks = { front: spot, side: spot, top: null };
    const off = buildSolid(masks, options({ size: n, repair: false, join: false }));
    const on = buildSolid(masks, options({ size: n, repair: false }));
    expect(off.stats.pieces).toBe(4);
    expect(on.stats.dropped).toBeGreaterThan(0);
    expect(on.stats.pieces).toBe(1);
  });

  it('立體裁到有方塊的範圍，剪影還是原本的格子', () => {
    const n = 32;
    const small = new Uint8Array(n * n);
    for (let y = 6; y < 16; y++) small.fill(1, y * n + 9, y * n + (y < 10 ? 25 : 14));
    const r = buildSolid({ front: small, side: small, top: small }, options({ size: n }));
    expect(Math.max(r.volume.nx, r.volume.ny, r.volume.nz)).toBeLessThan(n);
    for (const f of FACE_IDS) {
      const { nx, ny, nz, cells } = r.volume;
      /* 剪影裁到圖案的範圍，和裁過的立體投影比 */
      const rows = Array.from({ length: n }, (_, y) => r.shadows[f].subarray(y * n, y * n + n));
      const used = rows.filter((row) => row.includes(1));
      const left = Math.min(...used.map((row) => row.indexOf(1)));
      const wide = Math.max(...used.map((row) => row.lastIndexOf(1))) - left + 1;
      const seen = Array.from({ length: f === 'top' ? ny : nz }, () => new Uint8Array(wide));
      for (let z = 0; z < nz; z++)
        for (let y = 0; y < ny; y++)
          for (let x = 0; x < nx; x++)
            if (cells[x + nx * (y + ny * z)])
              seen[f === 'top' ? ny - 1 - y : nz - 1 - z][f === 'side' ? y : x] = 1;
      expect(seen.map(String)).toEqual(used.map((row) => String(row.subarray(left, left + wide))));
    }
  });

  it('角碰角的地方補了幾格說得出來：看得到的那一面記格數，沒有補時是 0', () => {
    const n = 16;
    /* 兩個方塊只有角碰到角 */
    const steps = new Uint8Array(n * n);
    for (let y = 0; y < n; y++) steps.fill(1, y * n + (y < 8 ? 0 : 8), y * n + (y < 8 ? 8 : 16));
    const full = new Uint8Array(n * n).fill(1);
    for (const join of [false, true]) {
      const r = buildSolid({ front: steps, side: full, top: full }, options({ size: n, join }));
      const extra = r.shadows.front.filter((v, i) => v && !steps[i]).length;
      expect(extra).toBeGreaterThan(0);
      if (!join) expect(r.stats.corners).toEqual({ front: extra, side: 0, top: 0 });
      const plain = buildSolid({ front: full, side: full, top: full }, options({ size: n, join }));
      expect(plain.stats.corners).toEqual({ front: 0, side: 0, top: 0 });
    }
  });

  it('優先照顧的那一面比較像', () => {
    const masks = letters('4', '7', '2');
    const even = buildSolid(masks, options({ join: false })).stats.scores;
    const first = buildSolid(masks, options({ join: false, favour: 'side' })).stats.scores;
    expect(first.side).toBeGreaterThanOrEqual(even.side ?? 0);
  });

  it('底座在最低的方塊下面，不影響一致率', () => {
    const masks = letters('F', 'R', 'G');
    const plain = buildSolid(masks, options());
    for (const base of ['square', 'round'] as const) {
      const r = buildSolid(masks, options({ base }));
      expect(r.stats).toEqual(plain.stats);
      expect(r.volume.nx).toBeGreaterThan(32);
      const slab = r.volume.nx * r.volume.ny;
      const bottom = r.volume.cells.subarray(0, slab);
      expect(bottom.every((v) => v === 0 || v === 2)).toBe(true);
      expect(bottom.includes(2)).toBe(true);
      expect(r.volume.cells.reduce((s, v) => s + (v === 1 ? 1 : 0), 0)).toBe(plain.stats.blocks);
      expect(labelPieces(r.volume).sizes).toHaveLength(1);
    }
  });

  it('三面完全湊不起來時是空的（不丟錯）', () => {
    const n = 16;
    const upper = new Uint8Array(n * n).map((_, i) => (i < (n * n) / 4 ? 1 : 0));
    const lower = upper.map((v) => 1 - v);
    const r = buildSolid(
      { front: upper, side: lower, top: null },
      options({ size: n, repair: false }),
    );
    expect(r.stats.blocks).toBe(0);
    expect(r.stats.pieces).toBe(0);
  });
});

/**
 * 和原作（voxmitsu 4.0 的 voxels.js，在瀏覽器裡以 file:// 執行）比對：同樣的剪影（這裡的 5 × 7 點陣字）與解析度，
 * 取交集後的方塊數、分成幾塊要完全相同；補正與接起來的做法不同（規格 D 項），比最差的一面與平均。
 */
const UPSTREAM = [
  { n: 24, front: 'F', side: 'R', top: 'G', blocks: 5366, pieces: 2, scores: [100, 100, 98.7] },
  { n: 24, front: '4', side: '7', top: '2', blocks: 3135, pieces: 1, scores: [99.7, 97.1, 90.1] },
  { n: 24, front: 'G', side: '4', top: 'F', blocks: 4842, pieces: 2, scores: [99, 100, 99.3] },
  { n: 24, front: '7', side: 'R', top: '4', blocks: 4199, pieces: 1, scores: [100, 100, 100] },
  { n: 32, front: 'F', side: 'R', top: 'G', blocks: 12374, pieces: 1, scores: [100, 100, 100] },
  { n: 32, front: '4', side: '7', top: '2', blocks: 7005, pieces: 3, scores: [95.6, 96.9, 90.6] },
  { n: 32, front: 'G', side: '4', top: 'F', blocks: 10937, pieces: 2, scores: [99.1, 99.8, 99.3] },
  { n: 32, front: '7', side: 'R', top: '4', blocks: 9547, pieces: 2, scores: [98.5, 100, 99.4] },
  { n: 48, front: 'F', side: 'R', top: 'G', blocks: 39583, pieces: 1, scores: [100, 100, 100] },
  { n: 48, front: '4', side: '7', top: '2', blocks: 24486, pieces: 2, scores: [97.1, 97.9, 91.5] },
  { n: 48, front: 'G', side: '4', top: 'F', blocks: 35869, pieces: 2, scores: [98.9, 99.9, 100] },
  { n: 48, front: '7', side: 'R', top: '4', blocks: 31080, pieces: 2, scores: [99, 100, 99.7] },
  { n: 64, front: 'F', side: 'R', top: 'G', blocks: 93798, pieces: 2, scores: [100, 100, 99.5] },
  { n: 64, front: '4', side: '7', top: '2', blocks: 56414, pieces: 1, scores: [100, 99, 91.4] },
  { n: 64, front: 'G', side: '4', top: 'F', blocks: 85610, pieces: 2, scores: [99.5, 100, 99.7] },
  { n: 64, front: '7', side: 'R', top: '4', blocks: 75550, pieces: 1, scores: [100, 100, 100] },
] as const;

describe('和原作對照', () => {
  it.each(UPSTREAM)('$n：$front/$side/$top', (row) => {
    const masks = letters(row.front, row.side, row.top, row.n);
    const raw = buildSolid(masks, options({ size: row.n, repair: false, join: false }));
    expect([raw.stats.blocks - raw.stats.sealed, raw.stats.piecesBefore]).toEqual([
      row.blocks,
      row.pieces,
    ]);
    const { scores } = buildSolid(masks, options({ size: row.n })).stats;
    const mine = FACE_IDS.map((f) => (scores[f] ?? 1) * 100);
    expect(Math.min(...mine)).toBeGreaterThanOrEqual(Math.min(...row.scores) - 1.5);
    const mean = (v: readonly number[]) => v.reduce((s, x) => s + x, 0) / v.length;
    expect(mean(mine)).toBeGreaterThanOrEqual(mean(row.scores) - 0.75);
  });
});

/* ---------- 表面 ---------- */

type P = [number, number, number];

/** 每條邊兩個方向各出現幾次：封閉的表面一定相等 */
function openEdges(index: Uint32Array, position: Int16Array): number {
  const key = (v: number) => `${position[v * 3]},${position[v * 3 + 1]},${position[v * 3 + 2]}`;
  const count = new Map<string, number>();
  for (let t = 0; t < index.length; t += 3)
    for (let k = 0; k < 3; k++) {
      const a = key(index[t + k]);
      const b = key(index[t + ((k + 1) % 3)]);
      count.set(`${a}|${b}`, (count.get(`${a}|${b}`) ?? 0) + 1);
      count.set(`${b}|${a}`, (count.get(`${b}|${a}`) ?? 0) - 1);
    }
  return [...count.values()].filter((v) => v !== 0).length;
}

/** 有向體積（外面朝外時是正的） */
function signedVolume(index: Uint32Array, position: ArrayLike<number>, unit: number): number {
  const at = (v: number): P => [
    position[v * 3] / unit,
    position[v * 3 + 1] / unit,
    position[v * 3 + 2] / unit,
  ];
  let sum = 0;
  for (let t = 0; t < index.length; t += 3) {
    const [a, b, c] = [at(index[t]), at(index[t + 1]), at(index[t + 2])];
    sum +=
      a[0] * (b[1] * c[2] - b[2] * c[1]) -
      a[1] * (b[0] * c[2] - b[2] * c[0]) +
      a[2] * (b[0] * c[1] - b[1] * c[0]);
  }
  return sum / 6;
}

describe('表面', () => {
  const { volume, stats } = buildSolid(letters('F', 'R', 'G', 24), options({ size: 24 }));
  const { cells, nx, ny, nz } = volume;

  it('方塊：封閉、朝外，體積等於方塊數', () => {
    const s = buildSurface(cells, nx, ny, nz, false);
    expect(openEdges(s.index, s.position)).toBe(0);
    expect(signedVolume(s.index, s.position, s.unit)).toBeCloseTo(stats.blocks, 3);
    /* 每個角的法線只有一個軸，而且和三角形的方向一致 */
    for (let v = 0; v < s.plinth.length; v += 7) {
      const n = [0, 1, 2].map((k) => Math.abs(s.normal[v * 3 + k]));
      expect(n.filter((x) => x === 127)).toHaveLength(1);
      expect(n.filter((x) => x === 0)).toHaveLength(2);
    }
  });

  it('圓滑：一樣封閉，每個頂點移動不到半格，體積差不多', () => {
    const s = buildSurface(cells, nx, ny, nz, true);
    expect(openEdges(s.index, s.position)).toBe(0);
    let far = 0;
    for (let v = 0; v < s.plinth.length; v++) {
      const p = [0, 1, 2].map((k) => s.position[v * 3 + k] / s.unit);
      far = Math.max(far, Math.hypot(...p.map((x) => x - Math.round(x))));
    }
    expect(far).toBeLessThan(0.5);
    const solid = signedVolume(s.index, s.position, s.unit);
    expect(solid).toBeGreaterThan(stats.blocks * 0.85);
    expect(solid).toBeLessThan(stats.blocks * 1.1);
  });

  it('放進 HTML 的格子：壓縮再解開完全相同', () => {
    const withBase = buildSolid(letters('4', '7', '2', 40), options({ size: 40, base: 'round' }));
    const v = withBase.volume;
    const packed = packCells(v.cells, v.nx * v.ny);
    expect(packed.length).toBeLessThan(v.cells.length / 4);
    expect(unpackCells(packed, v.cells.length, v.nx * v.ny)).toEqual(v.cells);
    for (const edge of [new Uint8Array(70000).fill(1), new Uint8Array(33), Uint8Array.of(2)])
      expect(unpackCells(packCells(edge, 7), edge.length, 7)).toEqual(edge);
  });

  it('STL：三角形數、最長邊、底部在 0', () => {
    const s = buildSurface(cells, nx, ny, nz, false);
    const bytes = solidStl(s, 60);
    const view = new DataView(bytes.buffer);
    expect(view.getUint32(80, true)).toBe(s.index.length / 3);
    expect(bytes.byteLength).toBe(84 + (s.index.length / 3) * 50);
    const lo = [1e9, 1e9, 1e9];
    const hi = [-1e9, -1e9, -1e9];
    for (let t = 0; t < s.index.length / 3; t++)
      for (let k = 3; k < 12; k++) {
        const v = view.getFloat32(84 + t * 50 + k * 4, true);
        lo[k % 3] = Math.min(lo[k % 3], v);
        hi[k % 3] = Math.max(hi[k % 3], v);
      }
    expect(lo[2]).toBeCloseTo(0, 4);
    expect(hi[0] - lo[0]).toBeCloseTo(60, 3);
    expect(hi[0]).toBeCloseTo(30, 3);
  });
});
