/**
 * 把紙型縫成一件衣服（或一塊布）：每一片先給 3D 的位置，要縫起來的邊把點合在一起，
 * 布的原長永遠照紙型算，所以縫好以後垂下來會有真的皺褶。純計算。
 */
import type { Flat } from './plane';

export type P3 = readonly [number, number, number];

export interface PieceOptions {
  /** 紙型上的點 → 一開始放在哪裡 */
  place: (u: number, v: number) => P3;
  /** 布的哪一面朝外：紙型逆時針那一面朝外是 1，反過來 −1 */
  face?: 1 | -1;
  /** 這一片是什麼（線稿的分界、顏色）；0＝主色，1＝配色 */
  tone?: number | ((u: number, v: number) => number);
  part?: number;
  gather?: Gather;
  /** 熨出來的摺線（百褶）：u 是多少的直線 */
  creases?: readonly number[];
}
interface Piece {
  flat: Flat;
  from: number;
  face: 1 | -1;
  tone: (u: number, v: number) => number;
  part: number;
  gather: Gather | undefined;
  creases: readonly number[];
}

/** 縮緊或放鬆的地方（鬆緊帶、腰帶）：這條邊在紙型的哪裡、朝哪個方向（單位長）→ 原長要乘多少 */
export type Gather = (u: number, v: number, dx: number, dy: number) => number;

export interface Cloth {
  /** 一開始的位置（公分） */
  rest: Float32Array;
  tris: Uint32Array;
  /** 每個三角形三個角在紙型上的位置（公分） */
  uv: Float32Array;
  /** 每個三角形屬於哪一片、什麼顏色 */
  part: Uint8Array;
  tone: Uint8Array;
  /** 拉不長的邊：i、j、原長、斜的程度（0＝順著布紋、1＝斜 45 度） */
  edges: Uint32Array;
  length: Float32Array;
  bias: Float32Array;
  /** 彎曲：隔著一條邊的兩個點；長一點的隔四格（厚布） */
  bends: Uint32Array;
  bendLength: Float32Array;
  longs: Uint32Array;
  longLength: Float32Array;
  /** 熨出來的摺：兩個點要靠在一起 */
  folds: Uint32Array;
  foldLength: Float32Array;
  /** 每個點分到多少布（平方公分） */
  area: Float32Array;
  /** 哪些邊只有一個三角形（下襬、領口） */
  rim: Uint32Array;
  /** 每一片、每一條邊的點 */
  sides: Record<string, number[]>[];
}

export class Sewing {
  private readonly pieces: Piece[] = [];
  private readonly pos: number[] = [];
  private readonly link: number[] = [];

  add(flat: Flat, o: PieceOptions): number {
    const from = this.pos.length / 3;
    const n = flat.uv.length / 2;
    for (let i = 0; i < n; i++) {
      const p = o.place(flat.uv[i * 2]!, flat.uv[i * 2 + 1]!);
      this.pos.push(p[0], p[1], p[2]);
      this.link.push(from + i);
    }
    const tone = o.tone ?? 0;
    this.pieces.push({
      flat,
      from,
      face: o.face ?? 1,
      tone: typeof tone === 'function' ? tone : () => tone,
      part: o.part ?? this.pieces.length,
      gather: o.gather,
      creases: o.creases ?? [],
    });
    return this.pieces.length - 1;
  }
  private root(i: number): number {
    let k = i;
    while (this.link[k] !== k) k = this.link[k] = this.link[this.link[k]!]!;
    return k;
  }
  side(piece: number, name: string): number[] {
    const p = this.pieces[piece]!;
    const list = p.flat.sides[name];
    if (!list) throw new Error(`沒有這條邊：${name}`);
    return list.map((i) => i + p.from);
  }
  /** 這個點一開始放在哪裡 */
  at(i: number): P3 {
    return [this.pos[i * 3]!, this.pos[i * 3 + 1]!, this.pos[i * 3 + 2]!];
  }
  /** 兩條邊縫在一起（點數要一樣）；back＝其中一條倒過來 */
  sew(a: readonly number[], b: readonly number[], back = false): void {
    if (a.length !== b.length) throw new Error(`縫的兩邊點數不同：${a.length}、${b.length}`);
    a.forEach((i, k) => {
      const x = this.root(i);
      const y = this.root(b[back ? b.length - 1 - k : k]!);
      if (x !== y) this.link[Math.max(x, y)] = Math.min(x, y);
    });
  }
  finish(): Cloth {
    const total = this.link.length;
    const id = new Int32Array(total).fill(-1);
    const sum: number[] = [];
    const count: number[] = [];
    for (let i = 0; i < total; i++) {
      const r = this.root(i);
      if (id[r]! < 0) {
        id[r] = count.length;
        count.push(0);
        sum.push(0, 0, 0);
      }
      const k = id[r]!;
      id[i] = k;
      count[k]!++;
      for (let c = 0; c < 3; c++) sum[k * 3 + c]! += this.pos[i * 3 + c]!;
    }
    const n = count.length;
    const rest = new Float32Array(n * 3);
    for (let i = 0; i < n; i++)
      for (let c = 0; c < 3; c++) rest[i * 3 + c] = sum[i * 3 + c]! / count[i]!;

    const tris: number[] = [];
    const uv: number[] = [];
    const part: number[] = [];
    const tone: number[] = [];
    const area = new Float32Array(n);
    interface Edge {
      i: number;
      j: number;
      len: number;
      bias: number;
      n: number;
      opp: number[];
      /** 對面的點離這條邊的兩端各多遠 */
      far: [number, number][];
      /** 摺線從中間經過時，摺起來以後兩個點差多遠 */
      fold: number;
      across: [number, number][];
    }
    const edges = new Map<number, Edge>();
    const longs: [number, number, number][] = [];
    for (const p of this.pieces) {
      const f = p.flat;
      const at = (i: number): [number, number] => [f.uv[i * 2]!, f.uv[i * 2 + 1]!];
      const stretch = (a: [number, number], b: [number, number]) => {
        if (!p.gather) return 1;
        const dx = b[0] - a[0];
        const dy = b[1] - a[1];
        const l = Math.hypot(dx, dy) || 1;
        return p.gather((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, dx / l, dy / l);
      };
      for (let t = 0; t < f.tris.length; t += 3) {
        const local = [f.tris[t]!, f.tris[t + 1]!, f.tris[t + 2]!] as [number, number, number];
        if (p.face < 0) local.reverse();
        const v = local.map((i) => id[i + p.from]!) as [number, number, number];
        if (v[0] === v[1] || v[1] === v[2] || v[0] === v[2]) continue;
        const q = local.map(at) as [[number, number], [number, number], [number, number]];
        tris.push(...v);
        for (const c of q) uv.push(c[0], c[1]);
        part.push(p.part);
        tone.push(p.tone((q[0][0] + q[1][0] + q[2][0]) / 3, (q[0][1] + q[1][1] + q[2][1]) / 3));
        const s =
          Math.abs(
            (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[1][1] - q[0][1]) * (q[2][0] - q[0][0]),
          ) / 6;
        for (const i of v) area[i]! += s;
        const d = (a: number, b: number) =>
          Math.hypot(q[a]![0] - q[b]![0], q[a]![1] - q[b]![1]) * stretch(q[a]!, q[b]!);
        for (let e = 0; e < 3; e++) {
          const a = (e + 1) % 3;
          const b = (e + 2) % 3;
          const [i, j] = v[a]! < v[b]! ? [a, b] : [b, a];
          const key = v[i]! * n + v[j]!;
          let g = edges.get(key);
          if (!g) {
            g = {
              i: v[i]!,
              j: v[j]!,
              len: 0,
              bias: 0,
              n: 0,
              opp: [],
              far: [],
              fold: -1,
              across: [],
            };
            edges.set(key, g);
          }
          const dir = Math.atan2(q[j]![1] - q[i]![1], q[j]![0] - q[i]![0]);
          g.len += d(i, j);
          g.bias += Math.sin(2 * dir) ** 2;
          g.n++;
          g.opp.push(v[e]!);
          g.far.push([d(e, i), d(e, j)]);
          g.across.push(q[e]!);
          if (g.across.length === 2) {
            const [[u1, v1], [u2, v2]] = g.across as [[number, number], [number, number]];
            /* 差太遠的是縫起來的兩端，不是摺線 */
            for (const c of Math.abs(u1 - u2) < 4 * d(i, j) + 2 ? p.creases : [])
              if (Math.min(u1, u2) < c - 0.05 && Math.max(u1, u2) > c + 0.05)
                g.fold = Math.hypot(Math.abs(u1 - c) - Math.abs(u2 - c), v1 - v2);
          }
        }
      }
      /* 隔四格的長彈簧：布越厚，褶子越大 */
      const grid = new Map<string, number>();
      f.cell.forEach((c, i) => {
        if (c) grid.set(`${c[0]},${c[1]}`, i);
      });
      f.cell.forEach((c, i) => {
        if (!c) return;
        for (const [dx, dy] of [
          [4, 0],
          [0, 4],
        ] as const) {
          const j = grid.get(`${c[0] + dx},${c[1] + dy}`);
          if (j === undefined) continue;
          /* 中間缺了一格就不連（跨過領口） */
          let whole = true;
          let len = 0;
          let from = i;
          for (let k = 1; k <= 4; k++) {
            const m = grid.get(`${c[0] + (dx / 4) * k},${c[1] + (dy / 4) * k}`);
            if (m === undefined) {
              whole = false;
              break;
            }
            const [a, b] = [at(from), at(m)];
            len += Math.hypot(a[0] - b[0], a[1] - b[1]) * stretch(a, b);
            from = m;
          }
          const cut = p.creases.some((u) => (at(i)[0] - u) * (at(j)[0] - u) < 0);
          if (whole && !cut) longs.push([id[i + p.from]!, id[j + p.from]!, len]);
        }
      });
    }
    const list = [...edges.values()];
    const bends: number[] = [];
    const bendLength: number[] = [];
    const rim: number[] = [];
    const folds: number[] = [];
    const foldLength: number[] = [];
    for (const e of list) {
      e.len /= e.n;
      e.bias /= e.n;
      if (e.n === 1) rim.push(e.i, e.j);
      if (e.n !== 2 || e.opp[0] === e.opp[1]) continue;
      if (e.fold >= 0) {
        folds.push(e.opp[0]!, e.opp[1]!);
        foldLength.push(e.fold + 0.4);
        continue;
      }
      /* 攤平以後對面兩個點的距離 */
      const side = ([p, q]: [number, number]): [number, number] => {
        const x = (p * p - q * q + e.len * e.len) / (2 * e.len || 1);
        return [x, Math.sqrt(Math.max(0, p * p - x * x))];
      };
      const [ax, ay] = side(e.far[0]!);
      const [bx, by] = side(e.far[1]!);
      bends.push(e.opp[0]!, e.opp[1]!);
      bendLength.push(Math.hypot(ax - bx, ay + by));
    }
    return {
      rest,
      tris: new Uint32Array(tris),
      uv: new Float32Array(uv),
      part: new Uint8Array(part),
      tone: new Uint8Array(tone),
      edges: new Uint32Array(list.flatMap((e) => [e.i, e.j])),
      length: new Float32Array(list.map((e) => e.len)),
      bias: new Float32Array(list.map((e) => e.bias)),
      bends: new Uint32Array(bends),
      bendLength: new Float32Array(bendLength),
      folds: new Uint32Array(folds),
      foldLength: new Float32Array(foldLength),
      longs: new Uint32Array(longs.flatMap((v) => v.slice(0, 2))),
      longLength: new Float32Array(longs.map((v) => v[2])),
      area,
      rim: new Uint32Array(rim),
      sides: this.pieces.map((p) =>
        Object.fromEntries(
          Object.entries(p.flat.sides).map(([k, v]) => [k, v.map((i) => id[i + p.from]!)]),
        ),
      ),
    };
  }
}
