/** 示範：產生形狀 */
import { INK, WHITE } from '../kit';
import {
  add,
  bevelBox,
  bezier,
  box,
  clamp,
  cone,
  cylinder,
  join,
  lathe,
  lerp,
  map,
  mix,
  move,
  mul,
  type Poly,
  plane,
  retag,
  ring,
  rnd,
  rotY,
  skin,
  slab,
  sphere,
  sweep,
  TAU,
  tagAll,
  tube,
  type V3,
} from '../poly';
import { pop } from './basics';
import type { Demos } from './types';

const hills = (x: number, z: number) =>
  Math.sin(x * 1.3 + 0.6) * 0.22 + Math.cos(z * 1.7) * 0.18 + Math.sin(x * 0.7 - z) * 0.16;
const list = (n: number) => Array.from({ length: n }, (_, i) => i);
/** 斧頭右半邊的輪廓 */
const BLADE: [number, number][] = [
  [0, 0.05],
  [0.3, 0.05],
  [0.95, -0.55],
  [1.2, 0],
  [1.24, 0.35],
  [1.2, 0.7],
  [0.95, 1.25],
  [0.3, 0.65],
  [0, 0.65],
];
/** 凹的輪廓拆成凸的長條再拉厚 */
function blade(k: number): Poly {
  const top = BLADE.slice(4).reverse();
  const low = BLADE.slice(0, 5);
  const m: Poly = { p: [], f: [] };
  const out: Poly[] = [m];
  for (let i = 0; i < 4; i++) {
    const q = [low[i], low[i + 1], top[i + 1], top[i]].map(([x, y]): [number, number] => [
      x * k,
      y,
    ]);
    const uniq = q.filter((p, j) => {
      const r = q[(j + 1) % 4];
      return Math.hypot(p[0] - r[0], p[1] - r[1]) > 1e-6;
    });
    const thick = (x: number) => lerp(0.26, 0.03, clamp(x / 1.2));
    out.push(map(slab(uniq, 1), ([x, y, z]) => [x, y, z * thick(x)]));
  }
  return join(...out);
}

export const GENERATING: Demos = {
  'modifier-stack': {
    steps: ['原本只有一塊', '疊上「陣列」', '疊上「彎曲」', '回頭改最初那一塊，全部更新'],
    look: [30, 24, 7.6],
    aim: [0, 0.8, 0],
    legend: [
      [1, '真正編輯的那一塊'],
      [0, '算出來的'],
    ],
    build(k) {
      k.floor(8);
      const n = Math.round(k.v.count);
      const body = k.poly();
      const say = list(3).map((i) =>
        k.label(['① 原形', '② 陣列', '③ 彎曲'][i], [-1.9, 3 - i * 0.5, 0]),
      );
      return (s) => {
        const w = 0.56;
        const tall = lerp(0.5, 1.15, s(3));
        const unitBox = bevelBox(w - 0.05, tall, 0.62, 0.07, 2, 0);
        const c = Math.max(1, Math.round(1 + s.lin(1) * (n - 1)));
        const all = join(
          ...list(c).map((i) => move(tagAll(unitBox, i ? 0 : 1), [(i - (n - 1) / 2) * w, 0, 0])),
        );
        const a = s(2) * 1.9;
        const R = a > 0.01 ? (n * w) / a : 0;
        body.set(
          R
            ? map(all, ([x, y, z]) => {
                const t = (x / (n * w)) * a;
                return [Math.sin(t) * (R + z), y, Math.cos(t) * (R + z) - R + 0.4 * s(2)];
              })
            : all,
        );
        say.forEach((l, i) => {
          l.opacity(i === 0 ? 1 : s(i) > 0.05 ? 1 : 0.25);
        });
      };
    },
  },
  mirror: {
    steps: ['只做右半邊', '鏡射出左半邊', '改一邊，另一邊跟著變'],
    look: [12, 10, 6.4],
    aim: [0, 1.1, 0],
    legend: [
      [1, '自己做的一半'],
      [2, '鏡射出來的'],
    ],
    build(k) {
      k.still(move(cylinder(0.075, 2.5, 12), [0, -0.3, 0]), { colors: { 0: '#a9794b' } });
      const axis = k.poly({ bare: true, opacity: 0.22, colors: { 0: INK[2] } });
      axis.set({
        p: [
          [0, -0.4, -0.8],
          [0, -0.4, 0.8],
          [0, 2.7, 0.8],
          [0, 2.7, -0.8],
        ],
        f: [{ v: [0, 1, 2, 3], tag: 0 }],
      });
      const a = k.poly({ colors: { 0: INK[1] } });
      const b = k.poly({ colors: { 0: INK[2] } });
      a.obj.position.y = b.obj.position.y = 1.2;
      return (s) => {
        const m = blade(1 + 0.28 * Math.sin(s.lin(2) * TAU));
        a.set(m);
        b.visible = s(1) > 0;
        b.set({
          p: m.p.map(([x, y, z]) => [-x * s(1), y, z]),
          f: m.f.map((f) => ({ v: [...f.v].reverse(), tag: f.tag })),
        });
      };
    },
  },
  array: {
    steps: ['做好一級台階', '設定每次移多少', '複製成一整座樓梯'],
    look: [-32, 22, 7.4],
    aim: [0, 0.9, 0],
    legend: [
      [1, '原本的一級'],
      [2, '複製出來的'],
    ],
    build(k) {
      k.floor(8);
      const n = Math.round(k.v.count);
      const [dx, dy] = [0.36, 1.9 / 8];
      const x0 = (-(n - 1) * dx) / 2;
      const one = box(dx, dy, 1.5);
      const made = list(n).map((i) => k.still(tagAll(one, i ? 2 : 1)));
      const a = k.arrow(WHITE, 0.025);
      return (s) => {
        const from: V3 = [x0, dy / 2, 0.85];
        a.set(from, mix(from, add(from, [dx * 1.6, dy * 1.6, 0]), s(1)));
        a.obj.visible = s(1) > 0.05 && s(2) < 0.3;
        made.forEach((m, i) => {
          const t = clamp(s.lin(2) * n - i + 1);
          m.visible = i === 0 || t > 0;
          const e = i === 0 ? 0 : i - 1 + t;
          m.obj.position.set(x0 + e * dx, e * dy, 0);
        });
      };
    },
  },
  'radial-array': {
    steps: ['一根石柱和中心點', '繞著中心複製一圈'],
    secs: [1.8, 3],
    look: [20, 34, 7.6],
    aim: [0, 0.5, 0],
    legend: [
      [1, '原本的'],
      [2, '複製出來的'],
    ],
    build(k) {
      k.floor(8);
      const n = Math.round(k.v.count);
      const R = 1.75;
      const stone = join(bevelBox(0.42, 1.25, 0.34, 0.05, 1, 0));
      k.dots(INK[1], 14).set([[0, 0.02, 0]], true);
      const circ = k.lines('#6d7c93', 2);
      circ.path(ring(R, 0.02, 64), true);
      const made = list(n).map((i) => k.still(tagAll(stone, i ? 2 : 1)));
      const say = k.label('', [0, 1, 0]);
      return (s) => {
        const c = 1 + s.lin(1) * (n - 1);
        made.forEach((m, i) => {
          m.visible = i < c;
          const a = (Math.min(i, c - 1) / n) * TAU;
          m.obj.position.set(Math.sin(a) * R, 0, Math.cos(a) * R);
          m.obj.rotation.y = a;
        });
        say.text(`每隔 ${Math.round((360 / n) * 10) / 10}°`);
        say.opacity(s(1));
      };
    },
  },
  curve: {
    steps: ['兩個端點和兩支控制桿', '拉控制桿，線就跟著彎', '給它粗細，變成觸手'],
    legend: [
      [1, '控制桿'],
      [2, '曲線'],
    ],
    build(k) {
      k.floor();
      const line = k.lines(INK[2], 5);
      const arms = k.lines(INK[1], 3);
      const dots = k.dots(INK[1], 14);
      const ends = k.dots(WHITE, 15);
      const body = k.poly({ colors: { 0: INK[4] }, smooth: true });
      return (s) => {
        const w = s(1);
        const a: V3 = [-1.4, 0.1, 0];
        const d: V3 = [1.3, 1.7, 0];
        const b = mix(add(a, [0.6, 0.35, 0]), [-1.1, 2.3 + 0.2 * Math.sin(s.t * 1.4), 0.7], w);
        const c = mix(add(d, [-0.6, -0.35, 0]), [1.6 + 0.2 * Math.sin(s.t * 1.1), 0.1, -0.8], w);
        const path = list(29).map((i) => bezier(a, b, c, d, i / 28));
        line.path(path);
        arms.set([a, b, d, c]);
        dots.set([b, c], true);
        ends.set([a, d], true);
        body.visible = s(2) > 0.01;
        body.set(tube(path, (k.v.thick / 20) * s(2) + 0.001, 12, (t) => 1.15 - t * 0.95));
        arms.opacity(1 - 0.6 * s(2));
      };
    },
  },
  lathe: {
    steps: ['畫出一半的輪廓', '繞著中心軸轉一圈', '變成高腳杯'],
    secs: [2, 3, 1.5],
    shot: 4.9,
    legend: [
      [1, '輪廓線'],
      [2, '轉出來的面'],
    ],
    build(k) {
      k.floor();
      const n = Math.round(k.v.seg);
      const prof: [number, number][] = [
        [0, 0],
        [0.62, 0],
        [0.6, 0.07],
        [0.14, 0.16],
        [0.09, 0.4],
        [0.16, 0.56],
        [0.09, 0.72],
        [0.22, 0.94],
        [0.6, 1.16],
        [0.72, 1.5],
        [0.68, 1.95],
        [0.63, 1.95],
        [0.66, 1.5],
        [0.54, 1.22],
        [0, 1.06],
      ];
      const body = k.poly({ double: true, colors: { 0: INK[2] } });
      const line = k.lines(INK[1], 6);
      const axis = k.lines('#7c8aa0', 2);
      axis.set([
        [0, -0.05, 0],
        [0, 2.3, 0],
      ]);
      const fin = k.poly({
        smooth: 50,
        bare: true,
        colors: { 0: '#d9b45b' },
        metal: 0.55,
        rough: 0.35,
      });
      fin.set(lathe(prof, Math.max(n, 12)));
      return (s) => {
        const turn = s.lin(1);
        const c = s.lin(0) * (prof.length - 1);
        const pts = prof.filter((_, i) => i <= c).map(([r, y]): V3 => [r, y, 0]);
        const f = Math.floor(c);
        if (f < prof.length - 1) {
          const t = c - f;
          pts.push([lerp(prof[f][0], prof[f + 1][0], t), lerp(prof[f][1], prof[f + 1][1], t), 0]);
        }
        line.path(pts.map((p) => rotY(p, turn * TAU)));
        body.visible = turn > 0 && s(2) < 0.5;
        const steps = Math.max(1, Math.ceil(n * turn));
        if (turn > 0) body.set(lathe(prof, steps, turn));
        fin.visible = s(2) >= 0.5;
        line.visible = s(2) < 0.5;
        axis.visible = s(2) < 0.5;
      };
    },
  },
  sweep: {
    steps: ['一個斷面', '一條路徑', '斷面沿著路徑走過去'],
    look: [30, 26, 7],
    aim: [0, 0.9, 0],
    legend: [
      [1, '斷面'],
      [5, '路徑'],
      [2, '走出來的形狀'],
    ],
    build(k) {
      k.floor();
      const sec: [number, number][] = [
        [-0.2, -0.13],
        [0.2, -0.13],
        [0.2, 0.02],
        [0.1, 0.02],
        [0.1, 0.13],
        [-0.1, 0.13],
        [-0.1, 0.02],
        [-0.2, 0.02],
      ];
      const path = list(61).map((i): V3 => {
        const t = i / 60;
        const a = t * TAU * 1.35;
        return [Math.cos(a) * 1.35, 0.18 + t * 1.75, Math.sin(a) * 1.35];
      });
      /* 斷面是凹的：頭尾不封，免得三角形畫錯 */
      const body = k.poly({ double: true, colors: { 0: INK[2] }, wireWidth: 1 });
      const p = k.lines(INK[5], 4);
      const s0 = k.lines(INK[1], 5);
      return (s) => {
        p.path(path.slice(0, Math.max(1, Math.round(s.lin(1) * 60) + 1)));
        p.visible = s(1) > 0;
        const n = Math.max(2, Math.round(s.lin(2) * 60) + 1);
        const m = sweep(path.slice(0, n), sec, { cap: false });
        body.visible = s(2) > 0.01;
        body.set(m);
        const last = s(2) > 0.01 ? m.p.slice(-8) : m.p.slice(0, 8);
        s0.path(last, true);
      };
    },
  },
  loft: {
    steps: ['幾個不同的斷面', '照順序排好', '蒙上一層皮'],
    look: [30, 18, 6.8],
    legend: [
      [1, '斷面'],
      [2, '連起來的面'],
    ],
    build(k) {
      k.floor();
      const N = 24;
      const shape = [
        (a: number) => 0.85 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))) / 1.1,
        () => 0.55,
        (a: number) => 0.42 + 0.2 * Math.cos(a * 5),
        () => 0.3,
        (a: number) => 0.62 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))) / 1.1,
      ];
      const ys = [0.02, 0.6, 1.1, 1.55, 2];
      const at = (i: number, y: number, dx = 0): V3[] =>
        list(N).map((j) => {
          const a = (j / N) * TAU + TAU / 8;
          const r = shape[i](a);
          return [Math.cos(a) * r + dx, y, -Math.sin(a) * r];
        });
      const l = shape.map(() => k.lines(INK[1], 5));
      const body = k.poly({ colors: { 0: INK[2] }, double: true });
      return (s) => {
        l.forEach((x, i) => {
          x.path(at(i, lerp(0.02, ys[i], s(1)), (i - 2) * 1.05 * (1 - s(1))), true);
          x.opacity(pop(s.lin(0), i, 5));
        });
        const rows: V3[][] = [];
        const c = s.lin(2) * 16;
        for (let j = 0; j <= c; j++) {
          const t = j / 4;
          const i = Math.min(3, Math.floor(t));
          const f = t - i;
          const e = f * f * (3 - 2 * f);
          const [a, b] = [at(i, ys[i]), at(i + 1, ys[i + 1])];
          rows.push(
            a.map((p, q) => [
              lerp(p[0], b[q][0], e),
              lerp(p[1], b[q][1], f),
              lerp(p[2], b[q][2], e),
            ]),
          );
        }
        body.visible = rows.length > 1;
        if (rows.length > 1) body.set(skin(rows));
      };
    },
  },
  boolean: {
    steps: ['兩個重疊的形體', '算出三種結果', '聯集、差集、交集'],
    look: [16, 34, 8.2],
    aim: [0, 0.6, 0],
    legend: [
      [0, '方塊'],
      [1, '圓柱'],
    ],
    build(k) {
      k.floor(8);
      const N = 32;
      const [w, h, r] = [1.35, 1, 0.46];
      const square = (y: number): V3[] =>
        list(N).map((i) => {
          const a = (i / N) * TAU + TAU / 8;
          const d = w / 2 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)));
          return [Math.cos(a) * d, y, -Math.sin(a) * d];
        });
      const holed = (() => {
        const [o0, o1, i0, i1] = [
          square(0),
          square(h),
          ring(r, 0, N, TAU / 8),
          ring(r, h, N, TAU / 8),
        ];
        const outer = skin([i0, o0, o1, i1]);
        return join(
          retag(outer, () => 0),
          tagAll(skin([i1, i0]), 1),
        );
      })();
      const rod = cylinder(r, 1.7, N);
      const rodAt = move(rod, [0, -0.0, 0]);
      const xs = [-2.3, 0, 2.3];
      const names = ['聯集', '差集', '交集'];
      const cube = box(w, h, w);
      const groups = xs.map((x, i) => {
        const g = k.group();
        g.position.x = x;
        k.label(names[i], [0, 0.1, 1.25], {}, g);
        return {
          a: k.still(cube, { opacity: 0.45 }, g),
          b: k.still(tagAll(rodAt, 1), { opacity: 0.55 }, g),
          done: k.still(
            [
              join(cube, tagAll(move(cylinder(r, 0.7, N), [0, h, 0]), 1)),
              holed,
              retag(cylinder(r, h, N), (_, j) => (j >= N ? 0 : 1)),
            ][i],
            {},
            g,
          ),
        };
      });
      return (s) => {
        for (const [i, g] of groups.entries()) {
          const ready = s(1) > 0.45;
          g.a.visible = !ready;
          g.b.obj.position.y = lerp(1.6, 0, s(0));
          g.b.visible = !ready || (i === 1 && s(2) < 0.98);
          if (ready) g.b.obj.position.y = s(2) * 1.9;
          g.b.opacity(ready ? 0.55 * (1 - s(2)) : 0.55);
          g.done.visible = ready;
        }
      };
    },
  },
  solidify: {
    steps: ['只有一層皮，沒有厚度', '往內長出厚度', '從剖面看得到有實體'],
    look: [30, 36, 6],
    legend: [
      [0, '原本的面'],
      [2, '長出來的厚度'],
    ],
    build(k) {
      k.floor();
      const t = k.v.thick / 10;
      const prof: [number, number][] = [
        [0.45, 0.04],
        [0.85, 0.3],
        [1.08, 0.75],
        [1.15, 1.3],
      ];
      const cut = 0.72;
      const body = k.poly({ double: true });
      return (s) => {
        const th = t * s(1);
        const share = lerp(1, cut, s(2));
        const n = 28;
        if (th < 0.005) {
          body.set(lathe([[0, 0.04], ...prof], n));
          return;
        }
        const inner = prof.map(([r, y], i): [number, number] => [
          Math.max(0.02, r - th),
          y + (i === 0 ? th : i === 3 ? 0 : th * 0.35),
        ]);
        const full = [[0, 0.04], ...prof, ...[...inner].reverse(), [0, 0.04 + th]] as [
          number,
          number,
        ][];
        const m = lathe(full, n, share);
        const cols = share > 0.999 ? n : n;
        const shell = retag(m, (_, i) => (Math.floor(i / cols) < 4 ? 0 : 2));
        if (share < 0.999) {
          /* 剖面：一段一段的四邊形 */
          const rows: [number, number][][] = [
            [[0, 0.04], ...prof],
            [[0, 0.04 + th], ...inner],
          ];
          for (const a of [0, share * TAU]) {
            const o = shell.p.length;
            for (const row of rows)
              for (const [r, y] of row) shell.p.push([Math.cos(a) * r, y, -Math.sin(a) * r]);
            for (let i = 0; i < 4; i++)
              shell.f.push({ v: [o + i, o + i + 1, o + 6 + i, o + 5 + i], tag: 1 });
          }
        }
        body.set(shell);
      };
    },
  },
  scatter: {
    steps: ['一塊地形', '隨機撒上樹和石頭', '大小、方向都不一樣'],
    look: [30, 30, 7.4],
    aim: [0, 0.4, 0],
    wire: false,
    build(k) {
      const land = map(plane(4.6, 4.6, 18, 18), ([x, , z]) => [x, hills(x, z), z]);
      k.still(land, { colors: { 0: '#7fa35f' }, double: true });
      const n = Math.round(k.v.count);
      const tree = join(
        tagAll(cylinder(0.05, 0.2, 6), 1),
        move(cone(0.24, 0.4, 7), [0, 0.16, 0]),
        move(cone(0.17, 0.34, 7), [0, 0.4, 0]),
      );
      const rock = map(sphere(0.16, 7, 5), (p, i) => mul(p, 0.8 + rnd(i) * 0.5));
      const made = list(n).map((i) => {
        const isTree = rnd(i * 3.7) < 0.68;
        const p = k.still(isTree ? tree : rock, {
          colors: isTree ? { 0: '#3f7d4d', 1: '#8a6240' } : { 0: '#9aa3b2' },
        });
        const x = (rnd(i + 0.31) - 0.5) * 4.3;
        const z = (rnd(i * 1.7 + 9.2) - 0.5) * 4.3;
        p.obj.position.set(x, hills(x, z), z);
        return p;
      });
      return (s) => {
        made.forEach((m, i) => {
          const t = pop(s.lin(1), i, n);
          m.visible = t > 0;
          const vary = lerp(1, 0.55 + rnd(i * 5.1) * 1.15, s(2));
          m.obj.scale.setScalar(Math.max(0.001, t * vary));
          m.obj.rotation.y = rnd(i * 8.3) * TAU * s(2);
        });
      };
    },
  },
  greeble: {
    steps: ['光滑的大牆面', '切成大大小小的格子', '每一格隨機長高'],
    look: [30, 24, 6.6],
    legend: [[2, '加上去的小零件']],
    build(k) {
      const dense = Math.round(k.v.dense);
      type R = [number, number, number, number];
      const cells: R[] = [];
      const split = (r: R, d: number, id: number): void => {
        const [x, y, w, h] = r;
        if (d === 0 || (d < dense - 1 && rnd(id) < 0.16)) {
          cells.push(r);
          return;
        }
        const t = 0.35 + rnd(id * 3.3) * 0.3;
        if (w > h) {
          split([x, y, w * t, h], d - 1, id * 2);
          split([x + w * t, y, w * (1 - t), h], d - 1, id * 2 + 1);
        } else {
          split([x, y, w, h * t], d - 1, id * 2);
          split([x, y + h * t, w, h * (1 - t)], d - 1, id * 2 + 1);
        }
      };
      split([-1.7, 0, 3.4, 2.2], dense, 1);
      k.still(move(box(3.4, 2.2, 0.5), [0, 0, -0.25]));
      const grid = k.lines(INK[2], 3);
      grid.set(
        cells.flatMap(([x, y, w, h]): V3[] => [
          [x, y, 0.005],
          [x + w, y, 0.005],
          [x, y, 0.005],
          [x, y + h, 0.005],
        ]),
      );
      const body = k.poly({ colors: { 2: '#9fb0c8' } });
      return (s) => {
        grid.visible = s.at === 1;
        body.visible = s(2) > 0;
        body.set(
          tagAll(
            join(
              ...cells.map(([x, y, w, h], i) => {
                const g = 0.025;
                const d = 0.03 + rnd(i * 2.7) * 0.34 * s(2);
                return map(box(w - g * 2, h - g * 2, 1), ([a, b, c]) => [
                  a + x + w / 2,
                  b + y + g,
                  (c + 0.5) * d,
                ]);
              }),
            ),
            2,
          ),
        );
      };
    },
  },
  'voxel-art': {
    steps: ['照著像素圖擺方塊', '加上厚度'],
    secs: [3, 2],
    look: [28, 16, 6.6],
    aim: [0, 1.1, 0],
    build(k) {
      const art = [
        '...rrrr...',
        '..rrwwrr..',
        '.rwrrrrrr.',
        'rrrrrrwwrr',
        'rwwrrrwwrr',
        'rrrrrrrrrr',
        '..ccdcdc..',
        '..ccccccc.'.slice(0, 10),
        '...cccc...',
        '...cccc...',
      ];
      const col: Record<string, string> = {
        r: '#d8453f',
        w: '#fff3e2',
        c: '#f0d9b5',
        d: '#3b2d2a',
      };
      const size = 2.2 / art.length;
      const cells = art.flatMap((row, y) =>
        [...row].flatMap((c, x) =>
          c === '.' ? [] : [{ c, x: (x - 4.5) * size, y: (art.length - 1 - y) * size }],
        ),
      );
      const keys = ['r', 'w', 'c', 'd'];
      const body = k.poly({ colors: { 0: col.r, 1: col.w, 2: col.c, 4: col.d } });
      const tag = [0, 1, 2, 4] as const;
      const order = [...cells].sort((a, b) => a.y - b.y || a.x - b.x);
      return (s) => {
        const n = Math.ceil(s.lin(0) * order.length);
        body.visible = n > 0;
        const depth = (q: { x: number; y: number }) => {
          const w = q.y > 0.8 ? Math.sqrt(Math.max(0, 1.2 - q.x * q.x)) * 0.9 : 0.45;
          return lerp(size, Math.max(size, Math.round((w * 2) / size) * size), s(1));
        };
        body.set(
          join(
            ...order
              .slice(0, n)
              .map((q) =>
                tagAll(
                  move(box(size * 0.97, size * 0.97, depth(q)), [q.x, q.y, 0]),
                  tag[keys.indexOf(q.c)],
                ),
              ),
          ),
        );
      };
    },
  },
};
export { hills, list };
