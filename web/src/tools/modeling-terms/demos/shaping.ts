/** 示範：變形與平滑、雕刻與重整 */
import { MeshBasicMaterial } from 'three';
import { INK } from '../kit';
import {
  add,
  ballF,
  blend,
  box,
  boxAt,
  boxF,
  centerOf,
  clamp,
  cuts,
  edgeLines,
  extrude,
  lerp,
  map,
  meshField,
  mix,
  move,
  mul,
  type Poly,
  plane,
  quadSphere,
  rnd,
  rotY,
  skin,
  smooth,
  sphere,
  sub,
  TAU,
  tagAll,
  triangulate,
  triCount,
  unit,
  type V3,
} from '../poly';
import { DEG, pawn } from './basics';
import { list } from './generating';
import type { Demos } from './types';

const ease = (t: number) => {
  const c = clamp(t);
  return c * c * (3 - 2 * c);
};
/** 三段的椅子似的控制網格，用在細分、摺痕 */
const lump = (): Poly => {
  const m = box(1.5, 0.8, 1.5, 2, 1, 2);
  const pick = m.f
    .map((_, i) => i)
    .filter((i) => {
      const c = centerOf(m, m.f[i]);
      return c[1] > 0.79 && c[2] < 0;
    });
  return tagAll(extrude(m, pick, 0.95), 0);
};
const key = (a: number, b: number) => (a < b ? `${a},${b}` : `${b},${a}`);

export const DEFORMING: Demos = {
  subdivision: {
    steps: ['粗略的控制網格', '細分一次', '再細分，越來越圓'],
    legend: [[2, '原本的控制網格']],
    build(k) {
      k.floor();
      const base = lump();
      const max = Math.round(k.v.level);
      const lv = list(max + 1).map((i) => smooth(base, i));
      const body = k.poly();
      const cage = k.lines(INK[2], 3);
      cage.set(edgeLines(base));
      const say = k.label('', [0, 2.25, 0]);
      return (s) => {
        const i =
          s.at === 0
            ? 0
            : s.at === 1
              ? s(1) > 0.3
                ? 1
                : 0
              : Math.min(max, 1 + Math.round(s(2) * (max - 1)));
        body.set(lv[i]);
        cage.visible = i > 0;
        say.text(`細分 ${i} 次・${triCount(lv[i]).toLocaleString()} 個三角形`);
      };
    },
  },
  'support-loop': {
    steps: ['直接細分：稜角融化了', '靠近邊緣加迴圈', '再細分：邊緣變緊實'],
    look: [30, 24, 7],
    aim: [0, 0.8, 0],
    legend: [[1, '支撐用的迴圈']],
    build(k) {
      k.floor(8);
      const t = k.v.gap / 20;
      const a = k.poly();
      const b = k.poly();
      a.obj.position.x = -1.3;
      b.obj.position.x = 1.3;
      const plain = box(1.6, 1.6, 1.6);
      const at = (h: number, o: number) => [o - h, o - h + t, o + h - t, o + h];
      const held = boxAt(at(0.8, 0), at(0.8, 0.8), at(0.8, 0));
      const soft = smooth(plain, 3);
      const firm = smooth(held, 3);
      const l = k.lines(INK[1], 3);
      l.obj.position.x = 1.3;
      l.set(edgeLines(held));
      k.label('沒有加', [-1.3, 2.05, 0]);
      k.label('有加', [1.3, 2.05, 0]);
      return (s) => {
        a.set(s(0) > 0.5 ? soft : plain);
        b.set(s.at === 2 && s(2) > 0.4 ? firm : s.at >= 1 ? held : s(0) > 0.5 ? soft : plain);
        l.visible = s.at === 1;
        l.opacity(s(1));
      };
    },
  },
  crease: {
    steps: ['細分後整個變圓', '指定哪幾條邊要硬', '摺痕越強，稜角越明顯'],
    legend: [[1, '設了摺痕的邊']],
    build(k) {
      k.floor();
      const base = box(1.8, 1.8, 1.8);
      const top = new Set<string>();
      const lines: V3[] = [];
      for (const f of base.f)
        f.v.forEach((v, i) => {
          const w = f.v[(i + 1) % f.v.length];
          if (base.p[v][1] === base.p[w][1] && !top.has(key(v, w))) {
            top.add(key(v, w));
            lines.push(base.p[v], base.p[w]);
          }
        });
      const body = k.poly();
      const cage = k.lines('#7c8aa0', 1.5);
      cage.set(edgeLines(base));
      const hot = k.lines(INK[1], 5);
      hot.set(lines);
      const say = k.label('', [0, 2.25, 0]);
      const goal = k.v.hard;
      return (s) => {
        const w = goal * s(2);
        body.set(
          s.at === 0 && s(0) < 0.4 ? base : smooth(base, 3, new Map([...top].map((e) => [e, w]))),
        );
        hot.opacity(s(1));
        say.text(`摺痕 ${w.toFixed(2)}`);
      };
    },
  },
  twist: {
    steps: ['一根方柱', '底部不動，頂端轉過去', '分段太少會破碎'],
    legend: [[3, '分段太少']],
    look: [24, 14, 6.8],
    aim: [0, 1.1, 0],
    build(k) {
      k.floor();
      const turn = k.v.angle * DEG;
      const make = (rows: number, tag: 0 | 3) => {
        const m = tagAll(box(0.75, 2.3, 0.75, 2, rows, 2), tag);
        return (a: number) => map(m, ([x, y, z]) => rotY([x, y, z], (y / 2.3) * a));
      };
      const [fine, rough] = [make(24, 0), make(3, 3)];
      const a = k.poly();
      const b = k.poly();
      return (s) => {
        a.set(fine(turn * s(1)));
        a.obj.position.x = -0.85 * s(2);
        b.visible = s.at === 2;
        b.obj.position.x = 0.85 * s(2);
        b.set(rough(turn));
      };
    },
  },
  bend: {
    steps: ['直的木板', '一端固定，整條彎過去'],
    secs: [1.5, 3],
    look: [16, 16, 6.8],
    build(k) {
      k.floor();
      const L = 2.6;
      const m = map(box(0.24, L, 1, 1, 20, 1), ([x, y, z]) => [x, y, z]);
      const body = k.poly();
      const arc = k.lines(INK[1], 4);
      const say = k.label('', [1.2, 0.2, 0.9]);
      const goal = k.v.angle * DEG;
      return (s) => {
        const a = goal * s(1);
        const at = (x: number, y: number, z: number): V3 => {
          if (a < 0.01) return [x - 0.6, y, z];
          const R = L / a;
          const t = (y / L) * a;
          return [R - Math.cos(t) * (R - x) - 0.6, Math.sin(t) * (R - x), z];
        };
        body.set(map(m, ([x, y, z]) => at(x, y, z)));
        arc.path(list(25).map((i) => at(-0.14, (i / 24) * L, 0.52)));
        say.text(`${Math.round((a / DEG) * 1)}°`);
      };
    },
  },
  taper: {
    steps: ['上下一樣粗的柱子', '往上慢慢縮小'],
    secs: [1.5, 3],
    legend: [
      [1, '縮小的那一端'],
      [2, '不變的那一端'],
    ],
    build(k) {
      k.floor();
      const goal = k.v.top / 100;
      const m = box(1.3, 2.1, 1.3, 2, 8, 2);
      const body = k.poly();
      const [a, b] = [k.lines(INK[1], 5), k.lines(INK[2], 5)];
      const sq = (r: number, y: number): V3[] => [
        [-r, y, r],
        [r, y, r],
        [r, y, -r],
        [-r, y, -r],
      ];
      b.path(sq(0.655, 0.01), true);
      return (s) => {
        const t = lerp(1, goal, s(1));
        body.set(map(m, ([x, y, z]) => [x * lerp(1, t, y / 2.1), y, z * lerp(1, t, y / 2.1)]));
        a.path(sq(0.655 * t, 2.11), true);
      };
    },
  },
  lattice: {
    steps: ['外面罩一個格子框', '拉動框的控制點', '裡面的模型跟著變'],
    legend: [
      [1, '控制點'],
      [0, '被影響的模型'],
    ],
    look: [28, 18, 6.8],
    aim: [0, 1, 0],
    build(k) {
      k.floor();
      const src = pawn(20);
      const body = k.poly();
      const cage = k.lines(INK[1], 2.5);
      const dots = k.dots(INK[1], 14);
      const rows = [0, 0.9, 1.8];
      const base = (i: number, j: number, q: number): V3 => [
        (i * 2 - 1) * 0.65,
        rows[j],
        (q * 2 - 1) * 0.65,
      ];
      return (s) => {
        const w = s(1);
        const sway = s.at === 2 ? Math.sin(s.lin(2) * TAU) * 0.35 : 0;
        const at = (i: number, j: number, q: number): V3 => {
          const [x, y, z] = base(i, j, q);
          if (j === 1) return [x * (1 + 0.55 * w), y, z * (1 + 0.55 * w)];
          if (j === 2) return [x * (1 - 0.1 * w) + (0.5 * w + sway), y + 0.25 * w, z];
          return [x, y, z];
        };
        const P = list(2).map((i) => list(3).map((j) => list(2).map((q) => at(i, j, q))));
        const edges: V3[] = [];
        for (const j of [0, 1, 2]) {
          edges.push(
            P[0][j][0],
            P[1][j][0],
            P[0][j][1],
            P[1][j][1],
            P[0][j][0],
            P[0][j][1],
            P[1][j][0],
            P[1][j][1],
          );
          if (j < 2)
            for (const i of [0, 1]) for (const q of [0, 1]) edges.push(P[i][j][q], P[i][j + 1][q]);
        }
        cage.set(edges);
        cage.opacity(s(0));
        dots.set(P.flat(2), true);
        dots.opacity(s(0));
        body.set(
          map(src, ([x, y, z]) => {
            const v = clamp(y / 1.8) * 2;
            /* 三排控制點：二次貝茲，中段才會平滑 */
            const t = v / 2;
            const B = [(1 - t) * (1 - t), 2 * t * (1 - t), t * t];
            const [a, b] = [clamp(x / 1.3 + 0.5), clamp(z / 1.3 + 0.5)];
            let o: V3 = [0, 0, 0];
            for (const j of [0, 1, 2])
              for (const i of [0, 1])
                for (const q of [0, 1])
                  o = add(o, mul(P[i][j][q], B[j] * (i ? a : 1 - a) * (q ? b : 1 - b)));
            return o;
          }),
        );
      };
    },
  },
  displacement: {
    steps: ['一張黑白高度圖', '切細平面', '亮的地方往上推'],
    look: [24, 34, 7.4],
    aim: [0, 0.2, 0],
    wire: true,
    build(k) {
      const h = (u: number, v: number) => {
        const [x, y] = [u * 2 - 1, v * 2 - 1];
        const d = Math.hypot(x, y);
        const cone = Math.exp(-((d * 2.4) ** 2)) * 1.1 - Math.exp(-((d * 8) ** 2)) * 0.55;
        return clamp(0.12 + cone + Math.sin(x * 9 + y * 4) * 0.035 + Math.cos(y * 11) * 0.03);
      };
      const tex = k.canvas(128, 128, (c) => {
        const img = c.createImageData(128, 128);
        for (let i = 0; i < 128 * 128; i++) {
          const v = h((i % 128) / 127, Math.floor(i / 128) / 127) * 255;
          img.data.set([v, v, v, 255], i * 4);
        }
        c.putImageData(img, 0, 0);
      });
      const pic = k.poly({ bare: true, material: new MeshBasicMaterial({ map: tex }) });
      const sq = plane(1.3, 1.3);
      pic.set(
        map(sq, ([x, , z]) => [x, 1.0 - z, 0]),
        {
          uv: (f, i) => {
            const p = sq.p[sq.f[f].v[i]];
            return [p[0] / 1.3 + 0.5, 0.5 - p[2] / 1.3];
          },
        },
      );
      pic.obj.position.set(-1.9, 0.2, -1.2);
      k.label('高度圖', [-1.9, 2.1, -1.2]);
      const body = k.poly({ double: true, smooth: false });
      return (s) => {
        const n = s.at === 0 ? 2 : s.at === 1 ? Math.max(2, Math.round(s(1) * 32)) : 32;
        const g = plane(2.8, 2.8, n, n);
        const z = (k.v.strong / 20) * s(2);
        const hot = [0.35, 0.62, 0.35];
        body.set(
          map(g, ([x, , y]) => [x + 0.5, h(x / 2.8 + 0.5, y / 2.8 + 0.5) * z, y]),
          {
            paint: (p) => {
              const q = g.p[p];
              const v = h(q[0] / 2.8 + 0.5, q[2] / 2.8 + 0.5);
              return [
                lerp(hot[0], 0.95, v),
                lerp(hot[1] * 0.7, 0.9, v),
                lerp(hot[2] * 0.6, 0.86, v),
              ];
            },
          },
        );
      };
    },
  },
  shrinkwrap: {
    steps: ['一條帶子和一顆球', '帶子往球面靠', '貼住表面，留一點間隔'],
    legend: [
      [2, '要貼上去的帶子'],
      [0, '目標'],
    ],
    look: [26, 24, 6],
    build(k) {
      k.floor();
      const c: V3 = [0, 1, 0];
      k.still(move(quadSphere(0.95, 5), c));
      const strip = map(plane(2.1, 0.55, 22, 5), ([x, , z]) => [x, 2.25, z]);
      const body = k.poly({ double: true, colors: { 0: INK[2] } });
      const rays = k.lines(INK[1], 1.6);
      const off = k.v.off / 40;
      return (s) => {
        const t = s(1) * 0.7 + s(2) * 0.3;
        const goal = strip.p.map((p) => {
          const a = (p[0] / 0.95) * 0.95;
          const b = p[2] / 0.95;
          const d = unit([Math.sin(a) * Math.cos(b), Math.cos(a) * Math.cos(b), Math.sin(b)]);
          return add(c, mul(d, 0.95 + 0.012 + off));
        });
        const now = strip.p.map((p, i) => mix(p, goal[i], t));
        body.set({ p: now, f: strip.f });
        rays.set(t > 0.98 ? [] : now.flatMap((p, i) => (i % 7 === 0 ? [p, goal[i]] : [])));
      };
    },
  },
};

export const SCULPTING: Demos = {
  sculpt: {
    steps: ['一團黏土', '拉出耳朵、壓出眼窩', '捏出嘴巴，抹順'],
    secs: [1.2, 3, 3],
    look: [22, 8, 5.4],
    aim: [0, 1, 0],
    legend: [[1, '筆刷']],
    wire: false,
    build(k) {
      const base = map(quadSphere(1, 28), ([x, y, z]) => [x * 1.05, y * 0.92 + 1.05, z * 0.92]);
      type Dab = [V3, number, number];
      const dabs: Dab[] = [
        [[-0.62, 1.78, 0.05], 0.34, 0.34],
        [[0.62, 1.78, 0.05], 0.34, 0.34],
        [[-0.72, 1.92, 0.05], 0.2, 0.3],
        [[0.72, 1.92, 0.05], 0.2, 0.3],
        [[-0.38, 1.2, 0.78], 0.22, -0.16],
        [[0.38, 1.2, 0.78], 0.22, -0.16],
        [[-0.17, 0.84, 0.88], 0.24, 0.13],
        [[0.17, 0.84, 0.88], 0.24, 0.13],
        [[0, 0.98, 0.93], 0.12, 0.14],
        [[0, 0.64, 0.84], 0.2, 0.08],
        [[-0.62, 0.8, 0.62], 0.34, 0.08],
        [[0.62, 0.8, 0.62], 0.34, 0.08],
        [[0, 1.55, 0.72], 0.3, -0.05],
      ];
      const nor = base.p.map((p) => unit(sub(p, [0, 1.05, 0])));
      const body = k.poly({ smooth: true, colors: { 0: '#c98f74' }, bare: false, wireWidth: 1 });
      const brush = k.lines(INK[1], 4, k.root, true);
      return (s) => {
        const go = (s.lin(1) * 6 + s.lin(2) * 7.001) / 1;
        body.set(
          map(base, (p, i) => {
            let h = 0;
            dabs.forEach(([c, r, a], j) => {
              const w = clamp(go - j);
              if (!w) return;
              const d = Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]);
              h += a * w * Math.exp(-((d / r) ** 2) * 1.6);
            });
            return add(p, mul(nor[i], h));
          }),
        );
        const now = dabs[Math.min(dabs.length - 1, Math.floor(go))];
        brush.visible = go > 0 && go < 12.99;
        const n = unit(sub(now[0], [0, 1.05, 0]));
        const u = unit([n[2], 0, -n[0]]);
        const v: V3 = [
          n[1] * u[2] - n[2] * u[1],
          n[2] * u[0] - n[0] * u[2],
          n[0] * u[1] - n[1] * u[0],
        ];
        brush.path(
          list(30).map((i) => {
            const a = (i / 30) * TAU;
            return add(
              add(now[0], mul(n, 0.2)),
              add(mul(u, Math.cos(a) * now[1]), mul(v, Math.sin(a) * now[1])),
            );
          }),
          true,
        );
      };
    },
  },
  metaball: {
    steps: ['兩顆球各自獨立', '靠近時長出橋', '融成一團'],
    legend: [[2, '融在一起的表面']],
    build(k) {
      k.floor();
      const soft = k.v.soft / 20;
      const body = k.poly({ colors: { 0: INK[5] }, smooth: true, wireWidth: 1 });
      return (s) => {
        const x = lerp(1.25, 0.42, s(1) * 0.55 + s(2) * 0.45);
        const y = 0.12 * Math.sin(s.t * 2);
        const a = ballF([-x, y, 0], 0.62);
        const b = ballF([x, -y, 0], 0.48);
        const c = ballF([0.1, 0.62 - s(2) * 0.1, 0.1], 0.3);
        body.set(
          move(
            meshField(
              (p, q, r) => blend(blend(a(p, q, r), b(p, q, r), soft), c(p, q, r), soft),
              [2, 1.05, 0.8],
              0.13,
            ),
            [0, 0.95, 0],
          ),
        );
      };
    },
  },
  'voxel-remesh': {
    steps: ['好幾個零件互相插著', '用小方格重新取樣', '變成一整張均勻的網格'],
    look: [30, 18, 6.4],
    legend: [
      [1, '零件'],
      [5, '重新做出來的網格'],
    ],
    build(k) {
      k.floor();
      const parts = k.group();
      const O = (c: string) => ({ colors: { 0: c } });
      k.still(move(sphere(0.62, 16, 10), [0, 0.62, 0]), O(INK[1]), parts);
      k.still(move(sphere(0.44, 16, 10), [0, 1.45, 0]), O(INK[4]), parts);
      k.still(move(box(0.36, 0.95, 0.36), [-0.7, 0.55, 0]), O(INK[2]), parts);
      k.still(move(box(0.36, 0.95, 0.36), [0.7, 0.55, 0]), O(INK[2]), parts);
      const cell = Math.max(0.06, k.v.cell / 25);
      const f = (x: number, y: number, z: number) =>
        Math.min(
          ballF([0, -0.38, 0], 0.62)(x, y, z),
          ballF([0, 0.45, 0], 0.44)(x, y, z),
          boxF([-0.7, 0.025, 0], [0.18, 0.475, 0.18])(x, y, z),
          boxF([0.7, 0.025, 0], [0.18, 0.475, 0.18])(x, y, z),
        );
      const done = move(meshField(f, [1.0, 1.05, 0.7], cell), [0, 1, 0]);
      const body = k.poly({ colors: { 0: INK[5] }, wireWidth: 1.2 });
      const grid = k.lines(INK[2], 1);
      const g: V3[] = [];
      for (const x of cuts(2.2, 11)) g.push([x, 0, 0], [x, 2.1, 0]);
      for (const y of cuts(2.1, 11, 0)) g.push([-1.1, y, 0], [1.1, y, 0]);
      grid.set(g);
      return (s) => {
        const line = s(1) * 2.2;
        parts.visible = s.at < 2 && line < 2.15;
        grid.visible = s.at === 1;
        grid.obj.position.z = lerp(0.9, -0.9, s.lin(1));
        body.visible = line > 0.02;
        body.set({ p: done.p, f: done.f.filter((x) => done.p[x.v[0]][1] < line) });
      };
    },
  },
  retopology: {
    steps: ['雕刻完的模型：面又多又亂', '沿著表面重新畫格子', '輕、整齊，可以做動作'],
    secs: [1.8, 3.4, 1.8],
    look: [24, 12, 5.8],
    aim: [0, 1, 0],
    legend: [
      [6, '雕刻的原稿'],
      [2, '新的網格'],
    ],
    build(k) {
      const swell = (d: V3): number =>
        1 +
        0.12 * Math.sin(d[0] * 3 + 1) * Math.cos(d[1] * 3) +
        0.1 * Math.exp(-(((d[0] - 0) ** 2 + (d[1] - 0.05) ** 2) * 9)) * (d[2] > 0 ? 2 : 0);
      const on = (d: V3, up = 0): V3 => {
        const n = unit(d);
        return add([0, 1.05, 0], mul(n, swell(n) + up));
      };
      const dense = triangulate(quadSphere(1, 16));
      const messy = map(dense, (p, i) =>
        on(
          add(p, [(rnd(i) - 0.5) * 0.06, (rnd(i + 0.5) - 0.5) * 0.06, (rnd(i * 2.1) - 0.5) * 0.06]),
        ),
      );
      const low = quadSphere(1, Math.round(k.v.cells));
      const neat = map(low, (p) => on(p, 0.025));
      const old = k.still(messy, { colors: { 0: INK[6] }, wireWidth: 1 });
      const body = k.poly({ colors: { 0: INK[2] }, wireWidth: 2.6 });
      const order = low.f
        .map((f, i) => ({ i, c: centerOf(low, f) }))
        .sort(
          (a, b) =>
            Math.atan2(a.c[0], a.c[2]) ** 2 -
            Math.atan2(b.c[0], b.c[2]) ** 2 +
            (b.c[1] - a.c[1]) * 0.6,
        );
      const say = k.label('', [0, 2.5, 0]);
      return (s) => {
        const n = Math.ceil(s.lin(1) * order.length);
        body.visible = n > 0;
        body.set({ p: neat.p, f: order.slice(0, n).map((o) => neat.f[o.i]) });
        old.visible = s(2) < 0.5;
        say.text(
          s.at < 2
            ? `原稿 ${triCount(messy).toLocaleString()} 個三角形`
            : `新的 ${triCount(neat).toLocaleString()} 個三角形`,
        );
      };
    },
  },
  'edge-flow': {
    steps: ['棋盤式的線：眨眼會破', '順著眼睛繞圈的線', '再眨一次，眼皮很順'],
    secs: [2.6, 1.8, 2.6],
    look: [0, 6, 6.4],
    aim: [0, 1, 0],
    legend: [
      [3, '不順著形狀'],
      [5, '順著形狀'],
    ],
    build(k) {
      const N = 24;
      const x = [-1.45, 1.45];
      const eye = (a: number, r: number, open: number): V3 => [
        Math.cos(a) * r * 0.62,
        1 + Math.sin(a) * r * 0.34 * open,
        0.22 * Math.max(0, 1.3 - r),
      ];
      const loops = (open: number): Poly =>
        skin(
          [2.0, 1.72, 1.44, 1.2, 1].map((r, i) => {
            const w = [0, 0.15, 0.5, 0.85, 1][i];
            return list(N).map((j) => eye((j / N) * TAU, r, lerp(1.55 - 0.1 * i, open, w)));
          }),
        );
      const grid = plane(2.5, 2.1, 9, 8);
      const chess = (open: number): Poly => {
        const p = grid.p.map(([a, , b]): V3 => {
          const r = Math.hypot(a / 0.62, b / 0.34);
          const w = clamp(1.8 - r) ** 0.5;
          return [a, 1 + b * lerp(1, open, r < 1.9 ? w : 0), 0.18 * Math.max(0, 1.2 - r / 1.6)];
        });
        return {
          p,
          f: grid.f
            .filter((f) => {
              const c = centerOf(grid, f);
              return Math.hypot(c[0] / 0.62, c[2] / 0.34) > 0.95;
            })
            .map((f) => ({ v: [...f.v].reverse(), tag: 0 as const })),
        };
      };
      const a = k.poly({ double: true, colors: { 0: '#e2b7a4' } });
      const b = k.poly({ double: true, colors: { 0: '#e2b7a4' } });
      a.obj.position.x = x[0];
      b.obj.position.x = x[1];
      for (const v of x) {
        const e = k.still(
          map(sphere(0.6, 20, 12), ([p, q, r]) => [p * 0.95, q * 0.62 + 1, r * 0.3 - 0.12]),
          { bare: true, colors: { 0: '#ffffff' } },
        );
        e.obj.position.x = v;
        const i = k.still(
          map(sphere(0.2, 16, 10), ([p, q, r]) => [p, q + 1, r * 0.4 + 0.02]),
          { bare: true, colors: { 0: '#35506b' } },
        );
        i.obj.position.x = v;
      }
      const la = k.lines(INK[3], 3);
      la.obj.position.x = x[0];
      const lb = k.lines(INK[5], 3);
      lb.obj.position.x = x[1];
      k.label('棋盤格', [x[0], 2.35, 0]);
      k.label('繞圈', [x[1], 2.35, 0]);
      return (s) => {
        const blink = (t: number) => 1 - 0.94 * Math.sin(clamp(t) * Math.PI) ** 2;
        const o1 = s.at === 0 ? blink(s.lin(0)) : 1;
        const o2 = s.at === 2 ? blink(s.lin(2)) : 1;
        a.set(chess(o1));
        const m = loops(o2);
        b.set(m);
        const c = chess(o1);
        la.set(edgeLines(c).map((p) => add(p, [0, 0, 0.01])));
        la.opacity(s.at === 0 ? 0.9 : 0.25);
        lb.set(
          s.at === 0
            ? []
            : list(5)
                .slice(0, Math.ceil(s.lin(1) * 5))
                .flatMap((j) =>
                  list(N).flatMap((i) => [
                    add(m.p[j * N + i], [0, 0, 0.012]),
                    add(m.p[j * N + ((i + 1) % N)], [0, 0, 0.012]),
                  ]),
                ),
        );
      };
    },
  },
};
export { ease };
