/**
 * 立體的表面（規格 3.6）。
 *
 * **`buildSurface`、`unpackCells` 是自給自足的函式**：同一份程式在 Worker 裡算預覽，也用 `toString()` 原樣放進玩家的 HTML，
 * 所以函式裡不可以用到外面的東西（import、模組層的常數與函式）。
 *
 * - 方塊：每個露在外面的面是一個四邊形，四個角各自有這一面的法線。
 * - 圓滑：相鄰的面共用頂點，把表面的格點往鄰居的平均位置移（移動不超過半格，細的地方不會斷），法線從移過的面加權平均。
 *   一致率照方塊算；圓滑之後輪廓的角變圓，差不到半格。
 */

export interface Surface {
  /** 頂點位置（x、y、z；單位是 1/unit 格，立體座標） */
  position: Int16Array<ArrayBuffer>;
  /** 法線（−127～127） */
  normal: Int8Array<ArrayBuffer>;
  /** 0＝立體、1＝底座 */
  plinth: Uint8Array<ArrayBuffer>;
  /** 三角形（逆時針是外面） */
  index: Uint32Array<ArrayBuffer>;
  unit: number;
}

export function buildSurface(
  cells: ArrayLike<number>,
  nx: number,
  ny: number,
  nz: number,
  smooth: boolean,
): Surface {
  const UNIT = 128;
  const slab = nx * ny;
  /* 每個方向：法線的軸與正負、四個角（逆時針）相對於方塊的位置 */
  const sides = [
    { axis: 0, sign: 1, corners: [1, 0, 0, 1, 1, 0, 1, 1, 1, 1, 0, 1] },
    { axis: 0, sign: -1, corners: [0, 1, 0, 0, 0, 0, 0, 0, 1, 0, 1, 1] },
    { axis: 1, sign: 1, corners: [1, 1, 0, 0, 1, 0, 0, 1, 1, 1, 1, 1] },
    { axis: 1, sign: -1, corners: [0, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1] },
    { axis: 2, sign: 1, corners: [0, 0, 1, 1, 0, 1, 1, 1, 1, 0, 1, 1] },
    { axis: 2, sign: -1, corners: [0, 1, 0, 1, 1, 0, 1, 0, 0, 0, 0, 0] },
  ];
  const step = [1, nx, slab];
  const span = [nx, ny, nz];
  const bare = (i: number, x: number, y: number, z: number, axis: number, sign: number) => {
    const at = (axis === 0 ? x : axis === 1 ? y : z) + sign;
    return at < 0 || at >= span[axis] || !cells[i + sign * step[axis]];
  };
  const eachFace = (fn: (x: number, y: number, z: number, side: number, kind: number) => void) => {
    for (let z = 0, i = 0; z < nz; z++)
      for (let y = 0; y < ny; y++)
        for (let x = 0; x < nx; x++, i++)
          if (cells[i])
            for (let s = 0; s < 6; s++)
              if (bare(i, x, y, z, sides[s].axis, sides[s].sign))
                fn(x, y, z, s, cells[i] === 2 ? 1 : 0);
  };
  let quads = 0;
  eachFace(() => {
    quads++;
  });
  const index = new Uint32Array(quads * 6);
  const link = (q: number, a: number, b: number, c: number, d: number) =>
    index.set([a, b, c, a, c, d], q * 6);

  if (!smooth) {
    const position = new Int16Array(quads * 12);
    const normal = new Int8Array(quads * 12);
    const plinth = new Uint8Array(quads * 4);
    let q = 0;
    eachFace((x, y, z, s, kind) => {
      const { axis, sign, corners } = sides[s];
      for (let c = 0; c < 4; c++) {
        const at = (q * 4 + c) * 3;
        position[at] = (x + corners[c * 3]) * UNIT;
        position[at + 1] = (y + corners[c * 3 + 1]) * UNIT;
        position[at + 2] = (z + corners[c * 3 + 2]) * UNIT;
        normal[at + axis] = sign * 127;
        plinth[q * 4 + c] = kind;
      }
      link(q, q * 4, q * 4 + 1, q * 4 + 2, q * 4 + 3);
      q++;
    });
    return { position, normal, plinth, index, unit: UNIT };
  }

  /*
   * 圓滑：先只看格點（立體和底座交界的格點是同一個，移動之後還是在一起，表面才是封閉的），移完再照顏色分成頂點。
   */
  const wide = nx + 1;
  const layer = wide * (ny + 1);
  const seen = new Int32Array(layer * (nz + 1)).fill(-1);
  /** 每個面的四個格點、是不是底座 */
  const ring = new Int32Array(quads * 4);
  const kinds = new Uint8Array(quads);
  const home: number[] = [];
  let q = 0;
  let floor = nz;
  eachFace((x, y, z, s, kind) => {
    const { corners } = sides[s];
    for (let c = 0; c < 4; c++) {
      const X = x + corners[c * 3];
      const Y = y + corners[c * 3 + 1];
      const Z = z + corners[c * 3 + 2];
      const key = X + wide * Y + layer * Z;
      if (seen[key] < 0) {
        seen[key] = home.length / 3;
        home.push(X, Y, Z);
        if (Z < floor) floor = Z;
      }
      ring[q * 4 + c] = seen[key];
    }
    kinds[q] = kind;
    q++;
  });
  const start = Float32Array.from(home);
  let now = Float32Array.from(home);
  const total = home.length / 3;
  const sum = new Float32Array(total * 3);
  const count = new Uint16Array(total);
  for (let pass = 0; pass < 24; pass++) {
    sum.fill(0);
    count.fill(0);
    for (let e = 0; e < ring.length; e++) {
      const a = ring[e];
      const b = ring[e % 4 === 3 ? e - 3 : e + 1];
      for (let k = 0; k < 3; k++) {
        sum[a * 3 + k] += now[b * 3 + k];
        sum[b * 3 + k] += now[a * 3 + k];
      }
      count[a]++;
      count[b]++;
    }
    const next = new Float32Array(total * 3);
    for (let v = 0; v < total; v++) {
      const move = [0, 0, 0];
      for (let k = 0; k < 3; k++) {
        const i = v * 3 + k;
        move[k] = now[i] + (sum[i] / count[v] - now[i]) * 0.55 - start[i];
      }
      /* 最底下的一面留在原本的高度：放得平、印得穩 */
      if (start[v * 3 + 2] === floor) move[2] = 0;
      const far = Math.hypot(move[0], move[1], move[2]);
      const keep = far > 0.46 ? 0.46 / far : 1;
      for (let k = 0; k < 3; k++) next[v * 3 + k] = start[v * 3 + k] + move[k] * keep;
    }
    now = next;
  }
  const tilt = new Float32Array(total * 3);
  for (let f = 0; f < quads; f++) {
    const [a, b, c, d] = [0, 1, 2, 3].map((k) => ring[f * 4 + k] * 3);
    const u = [0, 1, 2].map((k) => now[c + k] - now[a + k]);
    const w = [0, 1, 2].map((k) => now[d + k] - now[b + k]);
    const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    for (const p of [a, b, c, d]) for (let k = 0; k < 3; k++) tilt[p + k] += n[k];
  }
  /* 格點 → 頂點：立體和底座的顏色不同，交界的格點兩邊各一個頂點，位置與法線相同 */
  const vertex = new Int32Array(total * 2).fill(-1);
  const from: number[] = [];
  const plinth: number[] = [];
  for (let e = 0; e < ring.length; e++) {
    const kind = kinds[e >> 2];
    const key = ring[e] * 2 + kind;
    if (vertex[key] < 0) {
      vertex[key] = from.length;
      from.push(ring[e]);
      plinth.push(kind);
    }
    ring[e] = vertex[key];
  }
  for (let f = 0; f < quads; f++)
    link(f, ring[f * 4], ring[f * 4 + 1], ring[f * 4 + 2], ring[f * 4 + 3]);
  const position = new Int16Array(from.length * 3);
  const normal = new Int8Array(from.length * 3);
  for (let v = 0; v < from.length; v++) {
    const p = from[v] * 3;
    const len = Math.hypot(tilt[p], tilt[p + 1], tilt[p + 2]) || 1;
    for (let k = 0; k < 3; k++) {
      position[v * 3 + k] = Math.round(now[p + k] * UNIT);
      normal[v * 3 + k] = Math.round((tilt[p + k] / len) * 127);
    }
  }
  return { position, normal, plinth: Uint8Array.from(plinth), index, unit: UNIT };
}

/**
 * 格子壓成文字（放進玩家的 HTML）：每一層先和下面一層比（一樣的是 0），再記「內容、連續幾格」，最後轉 base64。
 * 內容放在低 2 位元；連續的格數每 7 位元一段（最高位元＝後面還有）。
 */
export function packCells(cells: Uint8Array, slab: number): string {
  const bytes: number[] = [];
  let i = 0;
  const at = (k: number) => cells[k] ^ (k >= slab ? cells[k - slab] : 0);
  while (i < cells.length) {
    const v = at(i);
    let run = 1;
    while (i + run < cells.length && at(i + run) === v) run++;
    i += run;
    /* 第一個位元組：內容 2 位元＋長度的低 5 位元＋「還有」 */
    let rest = run >>> 5;
    bytes.push(v | ((run & 31) << 2) | (rest ? 128 : 0));
    while (rest) {
      const low = rest & 127;
      rest >>>= 7;
      bytes.push(low | (rest ? 128 : 0));
    }
  }
  let text = '';
  for (let k = 0; k < bytes.length; k += 0x2000)
    text += String.fromCharCode(...bytes.slice(k, k + 0x2000));
  return btoa(text);
}

/** packCells 的反向（放進玩家的 HTML 的自給自足函式） */
export function unpackCells(packed: string, total: number, slab: number): Uint8Array {
  const text = atob(packed);
  const cells = new Uint8Array(total);
  let i = 0;
  let k = 0;
  while (k < text.length && i < total) {
    let byte = text.charCodeAt(k++);
    const v = byte & 3;
    let run = (byte >> 2) & 31;
    let shift = 5;
    while (byte & 128) {
      byte = text.charCodeAt(k++);
      run += (byte & 127) * 2 ** shift;
      shift += 7;
    }
    for (const end = Math.min(total, i + run); i < end; i++)
      cells[i] = v ^ (i >= slab ? cells[i - slab] : 0);
  }
  return cells;
}
