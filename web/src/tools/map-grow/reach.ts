/** 走得通嗎：找出最大的一塊走得到的地方，其他的可以填起來 */
import { LOOK, type Terrain } from './terrain';

export interface Reach {
  /** 走得過去的格數、最大那一塊的格數 */
  open: number;
  main: number;
  /** 每一格屬於第幾塊；-1＝走不過去 */
  area: Int32Array;
  biggest: number;
}
export function reach(
  cells: ArrayLike<number>,
  width: number,
  height: number,
  palette: readonly Terrain[],
): Reach {
  const area = new Int32Array(width * height).fill(-1);
  const walk = palette.map((t) => LOOK[t.look].walk);
  const sizes: number[] = [];
  for (let i = 0; i < area.length; i++) {
    if (area[i]! >= 0 || cells[i]! < 0 || !walk[cells[i]!]) continue;
    const id = sizes.length;
    const todo = [i];
    area[i] = id;
    let n = 0;
    while (todo.length) {
      const j = todo.pop()!;
      n++;
      const x = j % width;
      for (const [k, ok] of [
        [j - 1, x > 0],
        [j + 1, x < width - 1],
        [j - width, j >= width],
        [j + width, j + width < area.length],
      ] as const)
        if (ok && area[k]! < 0 && cells[k]! >= 0 && walk[cells[k]!]) {
          area[k] = id;
          todo.push(k);
        }
    }
    sizes.push(n);
  }
  const main = Math.max(0, ...sizes);
  return { open: sizes.reduce((a, b) => a + b, 0), main, area, biggest: sizes.indexOf(main) };
}
/**
 * 走不到的地方填起來：用範例裡「最外面那一種」走不過去的地形（空的優先，再來是岩石、牆）；
 * 填完之後四面八方都沒有東西的牆也一起拿掉。
 */
export function fillLost(
  cells: Int32Array,
  width: number,
  height: number,
  palette: readonly Terrain[],
  pinned?: ArrayLike<number>,
): Int32Array {
  const with_ = (['void', 'rock', 'wall', 'deep', 'water'] as const)
    .map((l) => palette.findIndex((t) => t.look === l))
    .find((i) => i >= 0);
  if (with_ === undefined) return cells;
  const r = reach(cells, width, height, palette);
  const out = cells.slice();
  const free = (i: number) => !pinned || pinned[i]! < 0;
  for (let i = 0; i < out.length; i++)
    if (r.area[i]! >= 0 && r.area[i] !== r.biggest && free(i)) out[i] = with_;
  if (palette[with_]!.look !== 'void') return out;
  const wall = (i: number) => i >= 0 && ['wall', 'door'].includes(palette[i]!.look);
  const next = out.slice();
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const i = x + y * width;
      if (!wall(out[i]!) || !free(i)) continue;
      let useful = false;
      for (let dy = -1; dy <= 1 && !useful; dy++)
        for (let dx = -1; dx <= 1 && !useful; dx++) {
          const a = x + dx;
          const b = y + dy;
          if (a < 0 || b < 0 || a >= width || b >= height) continue;
          const c = out[a + b * width]!;
          useful = c !== with_ && !wall(c);
        }
      if (!useful) next[i] = with_;
    }
  return next;
}

/**
 * 走不到的地方接起來：每一塊找最近的路挖到最大的那一塊。穿過牆的地方開門（範例有門的話），
 * 挖過空的地方鋪地板、兩旁補牆。固定的格子不挖。
 */
export function joinLost(
  cells: Int32Array,
  width: number,
  height: number,
  palette: readonly Terrain[],
  pinned?: ArrayLike<number>,
): Int32Array {
  const find = (l: string) => palette.findIndex((t) => t.look === l);
  const wall = find('wall');
  const door = find('door');
  const empty = find('void');
  const out = cells.slice();
  const around = (i: number) => {
    const x = i % width;
    return [
      x > 0 ? i - 1 : -1,
      x < width - 1 ? i + 1 : -1,
      i - width,
      i + width < out.length ? i + width : -1,
    ].filter((j) => j >= 0);
  };
  const edge = (i: number) => {
    const x = i % width;
    const y = Math.floor(i / width);
    return !x || !y || x === width - 1 || y === height - 1;
  };
  /* 先不挖最外圈的牆；只剩貼著邊的走不通時才挖 */
  let rim = true;
  for (let round = 0; round < 400; round++) {
    const r = reach(out, width, height, palette);
    if (r.open === r.main) break;
    const from = new Int32Array(out.length).fill(-2);
    let todo: number[] = [];
    for (let i = 0; i < out.length; i++)
      if (r.area[i] === r.biggest) {
        from[i] = -1;
        todo.push(i);
      }
    let hit = -1;
    while (todo.length && hit < 0) {
      const later: number[] = [];
      for (const i of todo) {
        for (const j of around(i)) {
          if (from[j] !== -2 || out[j]! < 0 || (pinned && pinned[j]! >= 0 && r.area[j]! < 0))
            continue;
          if (rim && wall >= 0 && edge(j) && r.area[j]! < 0) continue;
          from[j] = i;
          if (r.area[j]! >= 0) {
            hit = j;
            break;
          }
          later.push(j);
        }
        if (hit >= 0) break;
      }
      todo = later;
    }
    if (hit < 0) {
      if (!rim) break;
      rim = false;
      continue;
    }
    /* 路上鋪的地：起點那一格的地形（門、橋不算） */
    const path: number[] = [];
    for (let i = from[hit]!; from[i] !== -1; i = from[i]!) path.push(i);
    const end = path.length ? from[path.at(-1)!]! : hit;
    const floor =
      [out[hit]!, out[end]!].find((c) => !['door', 'bridge'].includes(palette[c]!.look)) ??
      palette.findIndex((t) => LOOK[t.look].walk && t.look !== 'door');
    if (floor < 0) break;
    path.forEach((i, k) => {
      /* 連續穿過好幾格牆時只有最外面的是門 */
      const lone = out[i] === wall && (k === 0 || k === path.length - 1);
      const line = around(i).filter((j) => out[j] === wall).length >= 2;
      out[i] = lone && line && door >= 0 ? door : floor;
    });
    if (wall >= 0 && empty >= 0)
      for (const i of path) {
        const x = i % width;
        const y = Math.floor(i / width);
        for (let dy = -1; dy <= 1; dy++)
          for (let dx = -1; dx <= 1; dx++) {
            const a = x + dx;
            const b = y + dy;
            if (a < 0 || b < 0 || a >= width || b >= height) continue;
            const j = a + b * width;
            if (out[j] === empty && (!pinned || pinned[j]! < 0)) out[j] = wall;
          }
      }
  }
  return out;
}
