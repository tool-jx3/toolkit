/**
 * 軟體的計算：把身體切成一格一格的方塊，每一格都想回到原來的形狀與體積，推一個地方，旁邊就會鼓起來、晃回來。
 * 一格一格的位置再交給顯示卡把細的表面帶著走。
 *
 * `jellyKit` 是自給自足的函式，匯出時用 `toString()` 放進玩家的 HTML；裡面不可以用到函式外面的東西（型別除外）。
 */
export type V3 = [number, number, number];
export type Sdf = (x: number, y: number, z: number) => number;

/** 手勢：戳、拉、捏 */
export type GripMode = 'poke' | 'pull' | 'pinch';
export interface Feel {
  /** 0～100 */
  firm: number;
  /** 晃多久就停：0 晃很久，100 馬上停 */
  damp: number;
  /** 軟塌塌：自己的重量把自己壓扁多少 */
  sag: number;
  /** 底部黏在地上 */
  sticky: boolean;
}
export interface Grip {
  mode: GripMode;
  /** 抓著的地方，站好不動時的座標 */
  at: V3;
  /** 要拉到哪裡（現在的座標） */
  to: V3;
  /** 捏的時候：往外的方向 */
  out: V3;
  power: number;
  radius: number;
}
/** 動作給身體的力；每一格重設 */
export interface Push {
  /** 整個身體的加速度 */
  all: V3;
  /** 越高的地方越大的加速度 */
  top: V3;
  /** 體積變大多少 */
  swell: number;
  /** 從上面壓下來的板子的高度；沒有是 0 */
  plate: number;
  /** 變軟的倍數（融化） */
  soft: number;
  /** 站在哪裡 */
  home: [number, number];
  /** 這個動作要踩牢，不要離開地面 */
  stuck: boolean;
}
/** 給顯示卡的格點：一點四個數字（x、y、z、0） */
export interface Lattice {
  size: V3;
  origin: V3;
  step: number;
  data: Float32Array;
}
export interface Jelly {
  lattice: Lattice;
  height: number;
  grips: Map<number, Grip>;
  push: Push;
  setFeel(f: Feel): void;
  /** 走一格（1/60 秒） */
  tick(): void;
  /** 一下子推一把；radius 0 是整個身體 */
  hit(at: V3, dir: V3, radius: number): void;
  /** 回到站好不動的樣子 */
  rest(): void;
  /** 整個搬到別的地方 */
  shift(d: V3): void;
  /** 把現在的樣子寫進 lattice.data */
  write(): void;
  /** 站好時的座標 → 現在的座標（要先 write） */
  where(p: V3): V3;
  /** 這個地方轉了多少、拉長多少（3 × 3，一欄一欄） */
  frame(p: V3): number[];
  /** 動得多厲害（平均速度） */
  speed(): number;
  onFloor(): boolean;
}
export interface JellyKit {
  create(sdf: Sdf, lo: V3, hi: V3): Jelly;
}

export function jellyKit(): JellyKit {
  const TICK = 1 / 60;
  const G = 15;
  const create = (sdf: Sdf, lo: V3, hi: V3): Jelly => {
    /* ---------- 切格子 ---------- */
    const volume = (hi[0] - lo[0]) * hi[1] * (hi[2] - lo[2]);
    const h = Math.max(0.14, Math.min(0.24, Math.cbrt(volume / 760)));
    const PAD = 3;
    const nx = Math.ceil((hi[0] - lo[0]) / h) + 1 + PAD * 2;
    const nz = Math.ceil((hi[2] - lo[2]) / h) + 1 + PAD * 2;
    const ny = Math.ceil(hi[1] / h) + 1 + PAD * 2;
    const ox = (lo[0] + hi[0]) / 2 - ((nx - 1) * h) / 2;
    const oz = (lo[2] + hi[2]) / 2 - ((nz - 1) * h) / 2;
    /* 地面剛好在格線上 */
    const oy = -PAD * h;
    const dense = nx * ny * nz;
    const id = (i: number, j: number, k: number) => i + nx * (j + ny * k);
    const order = new Int32Array(dense).fill(-1);
    const nodes: number[] = [];
    const cellsRaw: number[] = [];
    const fills: number[] = [];
    const nodeOf = (i: number, j: number, k: number) => {
      const d = id(i, j, k);
      if (order[d] < 0) {
        order[d] = nodes.length;
        nodes.push(d);
      }
      return order[d];
    };
    for (let k = 1; k < nz - 2; k++)
      for (let j = PAD; j < ny - 2; j++)
        for (let i = 1; i < nx - 2; i++) {
          const cx = ox + (i + 0.5) * h;
          const cy = oy + (j + 0.5) * h;
          const cz = oz + (k + 0.5) * h;
          if (sdf(cx, cy, cz) > h * 1.1) continue;
          let inside = 0;
          for (let a = -1; a < 2; a++)
            for (let b = -1; b < 2; b++)
              for (let c = -1; c < 2; c++)
                if (sdf(cx + a * h * 0.33, cy + b * h * 0.33, cz + c * h * 0.33) < 0) inside++;
          if (!inside) continue;
          fills.push(Math.max(0.3, inside / 27));
          for (let c = 0; c < 8; c++)
            cellsRaw.push(nodeOf(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2)));
        }
    const n = nodes.length;
    const cells = Int32Array.from(cellsRaw);
    const fill = Float64Array.from(fills);
    const m = fill.length;
    const X = new Float64Array(n * 3);
    for (let a = 0; a < n; a++) {
      const d = nodes[a];
      X[a * 3] = ox + (d % nx) * h;
      X[a * 3 + 1] = oy + (Math.floor(d / nx) % ny) * h;
      X[a * 3 + 2] = oz + Math.floor(d / (nx * ny)) * h;
    }
    const mass = new Float64Array(n);
    for (let c = 0; c < m; c++) for (let a = 0; a < 8; a++) mass[cells[c * 8 + a]] += fill[c] / 8;
    let total = 0;
    for (let a = 0; a < n; a++) total += mass[a];
    const x = X.slice();
    const v = new Float64Array(n * 3);
    const f = new Float64Array(n * 3);
    const height = hi[1];

    /* 外圈的點：沒有肉，照旁邊的樣子延伸出去，表面才帶得順 */
    const ghosts: { d: number; from: Int32Array; off: Float64Array }[] = [];
    {
      const ring = new Int8Array(dense).fill(-1);
      for (const d of nodes) ring[d] = 0;
      for (let r = 1; r <= 2; r++)
        for (let k = 0; k < nz; k++)
          for (let j = 0; j < ny; j++)
            for (let i = 0; i < nx; i++) {
              const d = id(i, j, k);
              if (ring[d] >= 0) continue;
              const from: number[] = [];
              const off: number[] = [];
              for (let c = -1; c < 2; c++)
                for (let b = -1; b < 2; b++)
                  for (let a = -1; a < 2; a++) {
                    const q = [i + a, j + b, k + c];
                    if (q[0] < 0 || q[1] < 0 || q[2] < 0 || q[0] >= nx || q[1] >= ny || q[2] >= nz)
                      continue;
                    const e = id(q[0], q[1], q[2]);
                    if (ring[e] !== r - 1) continue;
                    from.push(e);
                    off.push(-a * h, -b * h, -c * h);
                  }
              if (!from.length) continue;
              ring[d] = r;
              ghosts.push({ d, from: Int32Array.from(from), off: Float64Array.from(off) });
            }
    }
    const data = new Float32Array(dense * 4);
    const grad = new Float32Array(dense * 9);

    /* ---------- 材料 ---------- */
    let mu = 200;
    let visc = 0;
    let drag = 1;
    let sag = 1;
    let sticky = false;
    const setFeel = (q: Feel) => {
      const speed = 6 * 1.75 ** (q.firm / 50);
      mu = speed * speed;
      const s = q.damp / 100;
      visc = 0.02 + 0.6 * s * s;
      drag = 0.35 + 9 * s * s;
      sag = (q.sag / 100) * 16;
      sticky = q.sticky;
    };
    setFeel({ firm: 40, damp: 30, sag: 20, sticky: false });
    const grips = new Map<number, Grip>();
    const push: Push = {
      all: [0, 0, 0],
      top: [0, 0, 0],
      swell: 0,
      plate: 0,
      soft: 1,
      home: [0, 0],
      stuck: false,
    };

    let touching = 1;
    let turn = [1, 0, 0, 0, 1, 0, 0, 0, 1];
    const D = new Float64Array(9);

    /** 身體裡面的力，順便算出整個身體轉了多少 */
    const inner = (now: number, eta: number) => {
      const lam = now * 6;
      const alpha = 1 + (0.75 * now) / lam;
      const s = 1 / (4 * h);
      const hour = (0.9 * now) / (h * h);
      const want = 1 + push.swell;
      const mean = [0, 0, 0, 0, 0, 0, 0, 0, 0];
      const spin = [0, 0, 0, 0, 0, 0, 0, 0, 0];
      f.fill(0);
      const hh = h / 2;
      for (let c = 0; c < m; c++) {
        const o = c * 8;
        let mx = 0;
        let my = 0;
        let mz = 0;
        let d0 = 0;
        let d1 = 0;
        let d2 = 0;
        let d3 = 0;
        let d4 = 0;
        let d5 = 0;
        let d6 = 0;
        let d7 = 0;
        let d8 = 0;
        let e0 = 0;
        let e1 = 0;
        let e2 = 0;
        let e3 = 0;
        let e4 = 0;
        let e5 = 0;
        let e6 = 0;
        let e7 = 0;
        let e8 = 0;
        for (let a = 0; a < 8; a++) {
          const p = cells[o + a] * 3;
          const sx = a & 1 ? s : -s;
          const sy = a & 2 ? s : -s;
          const sz = a & 4 ? s : -s;
          const px = x[p];
          const vx = v[p];
          mx += px;
          const py = x[p + 1];
          const vy = v[p + 1];
          my += py;
          const pz = x[p + 2];
          const vz = v[p + 2];
          mz += pz;
          d0 += px * sx;
          e0 += vx * sx;
          d1 += py * sx;
          e1 += vy * sx;
          d2 += pz * sx;
          e2 += vz * sx;
          d3 += px * sy;
          e3 += vx * sy;
          d4 += py * sy;
          e4 += vy * sy;
          d5 += pz * sy;
          e5 += vz * sy;
          d6 += px * sz;
          e6 += vx * sz;
          d7 += py * sz;
          e7 += vy * sz;
          d8 += pz * sz;
          e8 += vz * sz;
        }
        mx /= 8;
        my /= 8;
        mz /= 8;
        const w = fill[c];
        mean[0] += d0 * w;
        spin[0] += e0 * w;
        mean[1] += d1 * w;
        spin[1] += e1 * w;
        mean[2] += d2 * w;
        spin[2] += e2 * w;
        mean[3] += d3 * w;
        spin[3] += e3 * w;
        mean[4] += d4 * w;
        spin[4] += e4 * w;
        mean[5] += d5 * w;
        spin[5] += e5 * w;
        mean[6] += d6 * w;
        spin[6] += e6 * w;
        mean[7] += d7 * w;
        spin[7] += e7 * w;
        mean[8] += d8 * w;
        spin[8] += e8 * w;
        /* 體積：三個邊的外積 */
        const c0 = d4 * d8 - d5 * d7;
        const c1 = d5 * d6 - d3 * d8;
        const c2 = d3 * d7 - d4 * d6;
        const J = d0 * c0 + d1 * c1 + d2 * c2;
        const press = lam * Math.max(-0.9, Math.min(0.9, J / want - alpha));
        const I =
          d0 * d0 + d1 * d1 + d2 * d2 + d3 * d3 + d4 * d4 + d5 * d5 + d6 * d6 + d7 * d7 + d8 * d8;
        const el = now * (1 - 1 / (I + 1));
        const ws = -w * s;
        const q = (hour * w) / 8;
        const qh = q * hh;
        const t0 = ws * (el * d0 + press * c0 + eta * e0) + qh * d0;
        const t1 = ws * (el * d1 + press * c1 + eta * e1) + qh * d1;
        const t2 = ws * (el * d2 + press * c2 + eta * e2) + qh * d2;
        const t3 = ws * (el * d3 + press * (d7 * d2 - d8 * d1) + eta * e3) + qh * d3;
        const t4 = ws * (el * d4 + press * (d8 * d0 - d6 * d2) + eta * e4) + qh * d4;
        const t5 = ws * (el * d5 + press * (d6 * d1 - d7 * d0) + eta * e5) + qh * d5;
        const t6 = ws * (el * d6 + press * (d1 * d5 - d2 * d4) + eta * e6) + qh * d6;
        const t7 = ws * (el * d7 + press * (d2 * d3 - d0 * d5) + eta * e7) + qh * d7;
        const t8 = ws * (el * d8 + press * (d0 * d4 - d1 * d3) + eta * e8) + qh * d8;
        for (let a = 0; a < 8; a++) {
          const p = cells[o + a] * 3;
          const sx = a & 1 ? 1 : -1;
          const sy = a & 2 ? 1 : -1;
          const sz = a & 4 ? 1 : -1;
          f[p] += t0 * sx + t3 * sy + t6 * sz - q * (x[p] - mx);
          f[p + 1] += t1 * sx + t4 * sy + t7 * sz - q * (x[p + 1] - my);
          f[p + 2] += t2 * sx + t5 * sy + t8 * sz - q * (x[p + 2] - mz);
        }
      }
      for (let a = 0; a < 9; a++) {
        mean[a] /= total;
        spin[a] /= total;
      }
      turn = mean;
      return spin;
    };

    const hold = (g: Grip) => {
      const r2 = 1 / (2 * g.radius * g.radius);
      const list: number[] = [];
      const w: number[] = [];
      let sum = 0;
      for (let a = 0; a < n; a++) {
        const dx = X[a * 3] - g.at[0];
        const dy = X[a * 3 + 1] - g.at[1];
        const dz = X[a * 3 + 2] - g.at[2];
        const k = Math.exp(-(dx * dx + dy * dy + dz * dz) * r2);
        if (k < 0.03) continue;
        list.push(a);
        w.push(k);
        sum += k * mass[a];
      }
      return { key: g.at.join() + g.radius, list, w, sum };
    };
    const held = new Map<number, ReturnType<typeof hold>>();
    const squeeze = () => {
      for (const k of held.keys()) if (!grips.has(k)) held.delete(k);
      for (const [k, g] of grips) {
        let t = held.get(k);
        if (!t || t.key !== g.at.join() + g.radius) {
          t = hold(g);
          held.set(k, t);
        }
        if (!t.sum) continue;
        let px = 0;
        let py = 0;
        let pz = 0;
        let vx = 0;
        let vy = 0;
        let vz = 0;
        t.list.forEach((a, i) => {
          const w = (t.w[i] * mass[a]) / t.sum;
          px += x[a * 3] * w;
          py += x[a * 3 + 1] * w;
          pz += x[a * 3 + 2] * w;
          vx += v[a * 3] * w;
          vy += v[a * 3 + 1] * w;
          vz += v[a * 3 + 2] * w;
        });
        let dx = g.to[0] - px;
        let dy = g.to[1] - py;
        let dz = g.to[2] - pz;
        const far = Math.hypot(dx, dy, dz);
        const cut = far > 1.5 ? 1.5 / far : 1;
        dx *= cut;
        dy *= cut;
        dz *= cut;
        const K = 300 + g.power * 5200;
        const C = 1.5 * Math.sqrt(K);
        const ax = K * dx - C * vx;
        const ay = K * dy - C * vy;
        const az = K * dz - C * vz;
        const nip = g.mode === 'pinch' ? g.power * 900 : 0;
        t.list.forEach((a, i) => {
          const w = t.w[i] * mass[a];
          const p = a * 3;
          f[p] += w * ax;
          f[p + 1] += w * ay;
          f[p + 2] += w * az;
          if (nip) {
            /* 往中間夾，往外擠出去 */
            const rx = x[p] - px;
            const ry = x[p + 1] - py;
            const rz = x[p + 2] - pz;
            const along = rx * g.out[0] + ry * g.out[1] + rz * g.out[2];
            f[p] -= w * nip * (rx - along * g.out[0]);
            f[p + 1] -= w * nip * (ry - along * g.out[1]);
            f[p + 2] -= w * nip * (rz - along * g.out[2]);
          }
        });
      }
    };

    const sub = (dt: number, now: number, eta: number) => {
      const spin = inner(now, eta);
      squeeze();
      let cx = 0;
      let cy = 0;
      let cz = 0;
      let ux = 0;
      let uy = 0;
      let uz = 0;
      for (let a = 0; a < n; a++) {
        const w = mass[a];
        cx += x[a * 3] * w;
        cy += x[a * 3 + 1] * w;
        cz += x[a * 3 + 2] * w;
        ux += v[a * 3] * w;
        uy += v[a * 3 + 1] * w;
        uz += v[a * 3 + 2] * w;
      }
      cx /= total;
      cy /= total;
      cz /= total;
      ux /= total;
      uy /= total;
      uz /= total;
      const down = touching > 0;
      const g = down ? sag : G;
      /* 沒有人抓著時慢慢回到原來的位置；歪了就轉正 */
      const free = grips.size ? 0.25 : 1;
      const hx = free * (down ? 26 : 3) * (push.home[0] - cx) - (down ? 5 : 0.3) * ux;
      const hz = free * (down ? 26 : 3) * (push.home[1] - cz) - (down ? 5 : 0.3) * uz;
      const T = turn;
      const wx = 0.5 * (T[5] - T[7]);
      const wy = 0.5 * (T[6] - T[2]);
      const wz = 0.5 * (T[1] - T[3]);
      const sx = 0.5 * (spin[5] - spin[7]);
      const sy = 0.5 * (spin[6] - spin[2]);
      const sz = 0.5 * (spin[1] - spin[3]);
      const rx = -70 * free * wx - 5 * sx;
      const ry = -70 * free * wy - 5 * sy;
      const rz = -70 * free * wz - 5 * sz;
      const keep = Math.exp(-drag * dt);
      const top = push.plate;
      let low = 0;
      for (let a = 0; a < n; a++) {
        const p = a * 3;
        const im = 1 / mass[a];
        const dx = x[p] - cx;
        const dy = x[p + 1] - cy;
        const dz = x[p + 2] - cz;
        const up = X[p + 1] / height;
        let vx = v[p] + dt * (f[p] * im + hx + push.all[0] + push.top[0] * up + ry * dz - rz * dy);
        let vy =
          v[p + 1] + dt * (f[p + 1] * im - g + push.all[1] + push.top[1] * up + rz * dx - rx * dz);
        let vz =
          v[p + 2] + dt * (f[p + 2] * im + hz + push.all[2] + push.top[2] * up + rx * dy - ry * dx);
        vx = ux + (vx - ux) * keep;
        vy = uy + (vy - uy) * keep;
        vz = uz + (vz - uz) * keep;
        const fast = Math.hypot(vx, vy, vz);
        if (fast > 26) {
          vx *= 26 / fast;
          vy *= 26 / fast;
          vz *= 26 / fast;
        }
        if (top && x[p + 1] > top) vy = Math.min(vy, (top - x[p + 1]) * 26);
        x[p] += vx * dt;
        x[p + 1] += vy * dt;
        x[p + 2] += vz * dt;
        if (x[p + 1] < 0) {
          x[p + 1] = 0;
          if (vy < 0) vy = 0;
          vx *= 0.9;
          vz *= 0.9;
          low++;
        }
        if ((sticky || push.stuck) && X[p + 1] < 1e-6) {
          const k = Math.min(1, dt * 60);
          x[p] += (X[p] + push.home[0] - x[p]) * k;
          x[p + 1] += (0 - x[p + 1]) * k;
          x[p + 2] += (X[p + 2] + push.home[1] - x[p + 2]) * k;
          vx = 0;
          vy = 0;
          vz = 0;
          low++;
        }
        v[p] = vx;
        v[p + 1] = vy;
        v[p + 2] = vz;
      }
      touching = low;
    };

    const rest = () => {
      grips.clear();
      x.set(X);
      v.fill(0);
      touching = 1;
      Object.assign(push, { swell: 0, plate: 0, soft: 1, stuck: false });
      push.all = [0, 0, 0];
      push.top = [0, 0, 0];
      push.home = [0, 0];
      /* 先讓它自己塌下來，停住了才開始 */
      const was = drag;
      drag = 14;
      for (let i = 0; i < 36; i++) tick();
      drag = was;
      v.fill(0);
    };
    const tick = () => {
      const now = mu * push.soft;
      const wave = Math.sqrt(now * 8);
      const eta = visc * Math.sqrt(now) * h * 2;
      const step = Math.min((0.8 * h) / wave, (0.09 * h * h) / Math.max(1e-6, eta), 1 / 240);
      const times = Math.min(24, Math.ceil(TICK / step));
      for (let i = 0; i < times; i++) sub(TICK / times, now, eta);
      if (!Number.isFinite(x[0] + x[n * 3 - 1] + v[1])) {
        x.set(X);
        v.fill(0);
      }
    };

    const write = () => {
      grad.fill(0);
      const s = 1 / (4 * h);
      for (let a = 0; a < n; a++) {
        const d = nodes[a] * 4;
        data[d] = x[a * 3];
        data[d + 1] = x[a * 3 + 1];
        data[d + 2] = x[a * 3 + 2];
      }
      const seen = new Float32Array(n);
      for (let c = 0; c < m; c++) {
        D.fill(0);
        for (let a = 0; a < 8; a++) {
          const p = cells[c * 8 + a] * 3;
          const sg = [a & 1 ? s : -s, a & 2 ? s : -s, a & 4 ? s : -s];
          for (let i = 0; i < 9; i++) D[i] += x[p + (i % 3)] * sg[(i / 3) | 0];
        }
        for (let a = 0; a < 8; a++) {
          const e = cells[c * 8 + a];
          seen[e]++;
          const g = nodes[e] * 9;
          for (let i = 0; i < 9; i++) grad[g + i] += D[i];
        }
      }
      for (let a = 0; a < n; a++)
        for (let i = 0; i < 9; i++) grad[nodes[a] * 9 + i] /= Math.max(1, seen[a]);
      for (const { d, from, off } of ghosts) {
        const k = 1 / from.length;
        let px = 0;
        let py = 0;
        let pz = 0;
        for (let i = 0; i < from.length; i++) {
          const e = from[i];
          const q = e * 9;
          const a = off[i * 3];
          const b = off[i * 3 + 1];
          const c = off[i * 3 + 2];
          px += data[e * 4] + grad[q] * a + grad[q + 3] * b + grad[q + 6] * c;
          py += data[e * 4 + 1] + grad[q + 1] * a + grad[q + 4] * b + grad[q + 7] * c;
          pz += data[e * 4 + 2] + grad[q + 2] * a + grad[q + 5] * b + grad[q + 8] * c;
          for (let j = 0; j < 9; j++) grad[d * 9 + j] += grad[q + j] * k;
        }
        data[d * 4] = px * k;
        data[d * 4 + 1] = py * k;
        data[d * 4 + 2] = pz * k;
      }
    };
    const blend = (p: V3, each: (d: number, w: number, g: V3) => void) => {
      const q = [(p[0] - ox) / h, (p[1] - oy) / h, (p[2] - oz) / h];
      const size = [nx, ny, nz];
      const base = q.map((c, i) => Math.max(0, Math.min(size[i] - 3, Math.floor(c - 0.5))));
      const w = q.map((c, i) => {
        const t = c - base[i];
        return [0.5 * (1.5 - t) ** 2, 0.75 - (t - 1) ** 2, 0.5 * (t - 0.5) ** 2];
      });
      const g = q.map((c, i) => {
        const t = c - base[i];
        return [(t - 1.5) / h, (-2 * (t - 1)) / h, (t - 0.5) / h];
      });
      for (let k = 0; k < 3; k++)
        for (let j = 0; j < 3; j++)
          for (let i = 0; i < 3; i++)
            each(id(base[0] + i, base[1] + j, base[2] + k) * 4, w[0][i] * w[1][j] * w[2][k], [
              g[0][i] * w[1][j] * w[2][k],
              w[0][i] * g[1][j] * w[2][k],
              w[0][i] * w[1][j] * g[2][k],
            ]);
    };
    const where = (p: V3): V3 => {
      const r: V3 = [0, 0, 0];
      blend(p, (d, w) => {
        r[0] += data[d] * w;
        r[1] += data[d + 1] * w;
        r[2] += data[d + 2] * w;
      });
      return r;
    };
    const frame = (p: V3) => {
      const r = [0, 0, 0, 0, 0, 0, 0, 0, 0];
      blend(p, (d, _, g) => {
        for (let c = 0; c < 3; c++) for (let a = 0; a < 3; a++) r[c * 3 + a] += data[d + a] * g[c];
      });
      return r;
    };

    rest();
    write();
    return {
      lattice: { size: [nx, ny, nz], origin: [ox, oy, oz], step: h, data },
      height,
      grips,
      push,
      setFeel,
      tick,
      hit(at, dir, radius) {
        const r2 = radius ? 1 / (2 * radius * radius) : 0;
        for (let a = 0; a < n; a++) {
          const p = a * 3;
          const w = radius
            ? Math.exp(
                -((X[p] - at[0]) ** 2 + (X[p + 1] - at[1]) ** 2 + (X[p + 2] - at[2]) ** 2) * r2,
              )
            : 1;
          v[p] += dir[0] * w;
          v[p + 1] += dir[1] * w;
          v[p + 2] += dir[2] * w;
        }
      },
      rest,
      shift(d) {
        for (let a = 0; a < n * 3; a++) x[a] += d[a % 3];
        if (d[1] > 0) touching = 0;
      },
      write,
      where,
      frame,
      speed() {
        let s = 0;
        for (let a = 0; a < n; a++) s += mass[a] * Math.hypot(v[a * 3], v[a * 3 + 1], v[a * 3 + 2]);
        return s / total;
      },
      onFloor: () => touching > 0,
    };
  };
  return { create };
}
