/** 示範：基本零件、擺放與場景 */

import type { MeshStandardMaterial } from 'three';
import { INK, WHITE } from '../kit';
import {
  add,
  badEdges,
  bevelBox,
  box,
  centerOf,
  clamp,
  cone,
  cylinder,
  edgeLines,
  join,
  lathe,
  lerp,
  map,
  mix,
  move,
  mul,
  normalOf,
  type Poly,
  plane,
  quadSphere,
  retag,
  rnd,
  rotY,
  slab,
  smooth,
  sphere,
  TAU,
  tagAll,
  torus,
  triCount,
  type V3,
} from '../poly';
import type { Demos } from './types';

const DEG = Math.PI / 180;
/** 西洋棋的兵：很多示範共用的主角 */
export const PAWN: readonly (readonly [number, number])[] = [
  [0, 0],
  [0.55, 0],
  [0.55, 0.14],
  [0.42, 0.26],
  [0.24, 0.42],
  [0.17, 0.9],
  [0.32, 1.0],
  [0.32, 1.08],
  [0.17, 1.14],
  [0.29, 1.3],
  [0.32, 1.48],
  [0.24, 1.66],
  [0, 1.74],
];
/** 上顏色、打光用的：頸子和頭都是圓滑的 */
const FINE: readonly (readonly [number, number])[] = [
  [0, 0],
  [0.55, 0],
  [0.55, 0.12],
  [0.5, 0.19],
  ...Array.from({ length: 9 }, (_, i): [number, number] => {
    const t = i / 8;
    return [0.17 + 0.28 * (1 - t) ** 3, 0.22 + 0.7 * t ** 1.15];
  }),
  [0.3, 0.98],
  [0.33, 1.03],
  [0.3, 1.08],
  [0.17, 1.12],
  ...Array.from({ length: 14 }, (_, i): [number, number] => {
    const a = (-58 + (i / 13) * 148) * DEG;
    return [i === 13 ? 0 : Math.cos(a) * 0.32, 1.42 + Math.sin(a) * 0.32];
  }),
];
export const pawn = (n = 24): Poly => lathe(n >= 24 ? FINE : PAWN, n);
/** 藥水瓶的輪廓 */
export const BOTTLE: readonly (readonly [number, number])[] = [
  [0, 0],
  [0.5, 0],
  [0.72, 0.18],
  [0.78, 0.5],
  [0.66, 0.86],
  [0.3, 1.14],
  [0.24, 1.5],
  [0.34, 1.58],
  [0.34, 1.7],
  [0, 1.7],
];

const some = <T>(list: readonly T[], k: number): T[] =>
  list.slice(0, Math.ceil(clamp(k) * list.length));
/** 一件一件冒出來 */
export const pop = (k: number, i: number, n: number): number =>
  clamp(k * (n + 1.5) - i, 0, 1.5) / 1.5;

export const BASICS: Demos = {
  'vertex-edge-face': {
    steps: ['點：頂點', '連起來：邊', '圍起來：面'],
    legend: [
      [1, '頂點'],
      [2, '邊'],
      [5, '面'],
    ],
    build(k) {
      k.floor();
      const m = box(1.7, 1.7, 1.7);
      const body = k.poly({ bare: true, opacity: 0.9, colors: { 0: INK[5] } });
      const lines = k.lines(INK[2], 4);
      const dots = k.dots(INK[1], 16);
      const say = k.label('', [0, 2.2, 0]);
      const all = edgeLines(m);
      return (s) => {
        dots.set(some(m.p, s.lin(0) * 1.3), true);
        const n = s.lin(1) * 12;
        lines.set(
          Array.from({ length: 12 }, (_, i) => i).flatMap((i) => {
            const [a, b] = [all[i * 2], all[i * 2 + 1]];
            return n > i ? [a, mix(a, b, clamp(n - i))] : [];
          }),
        );
        body.set({ p: m.p, f: some(m.f, s.lin(2) * 1.1) });
        body.visible = s(2) > 0;
        say.text(['8 個頂點', '12 條邊', '6 個面'][s.at]);
      };
    },
  },
  'edge-loop': {
    steps: ['選一條邊', '頭尾相接：邊迴圈', '並排像梯子：邊環'],
    legend: [
      [1, '邊迴圈'],
      [2, '邊環'],
    ],
    build(k) {
      k.floor();
      const n = 16;
      const prof = [0.62, 0.8, 0.9, 0.94, 0.9, 0.8, 0.62];
      const rows = prof.map((r, i): [number, number] => [r, (i / 6) * 1.9]);
      const m = lathe([[0, 0], ...rows, [0, 1.9]], n);
      k.still(m);
      const at = (i: number, j: number): V3 => {
        const a = (i / n) * TAU - TAU / 4 - 0.4;
        return [Math.cos(a) * prof[j] * 1.006, rows[j][1], -Math.sin(a) * prof[j] * 1.006];
      };
      const loop = k.lines(INK[1], 6);
      const ladder = k.lines(INK[2], 6);
      return (s) => {
        const c = 1 + s.lin(1) * (n - 1);
        loop.set(
          Array.from({ length: n }, (_, i) => i)
            .filter((i) => i < c)
            .flatMap((i) => [at(i, 4), at(i + 1, 4)]),
        );
        loop.opacity(1 - s(2) * 0.65);
        ladder.set(
          Array.from({ length: n }, (_, i) => i)
            .filter((i) => i < s.lin(2) * n)
            .flatMap((i) => [at(i, 1), at(i, 2)]),
        );
      };
    },
  },
  primitive: {
    steps: ['拿出基本形狀', '拼成一座塔'],
    secs: [2.6, 2.4],
    look: [24, 18, 7.4],
    build(k) {
      k.floor(8);
      const parts: [Poly, string, V3, V3][] = [
        [box(1, 1, 1), '方塊', [-2.2, 0, 0.9], [0, 0, 0]],
        [cylinder(0.46, 1.1, 20), '圓柱', [-0.75, 0, 0.9], [0, 1, 0]],
        [cone(0.66, 0.85, 20), '圓錐', [0.75, 0, 0.9], [0, 2.1, 0]],
        [move(sphere(0.42, 18, 10), [0, 0.42, 0]), '球', [2.2, 0, 0.9], [0.95, 0, 0.62]],
        [move(torus(0.4, 0.13, 20, 8), [0, 0.13, 0]), '圓環', [-0.75, 0, -1], [0, 1.95, 0]],
        [plane(1, 1), '平面', [0.75, 0.01, -1], [0, 0.01, 0]],
      ];
      const made = parts.map(([m, name], i) => ({
        g: k.still(m, { double: i === 5, colors: { 0: INK[([0, 5, 1, 2, 4, 6] as const)[i]] } }),
        l: k.label(name, [0, 0, 0]),
      }));
      return (s) => {
        parts.forEach(([m, , a, b], i) => {
          const g = made[i].g.obj;
          const t = clamp(s.lin(1) * 1.6 - i * 0.1);
          const e = t * t * (3 - 2 * t);
          const p = add(mix(a, b, e), [0, Math.sin(e * Math.PI) * 0.9, 0]);
          g.position.set(...p);
          const z = pop(s.lin(0), i, 6);
          g.scale.setScalar(Math.max(0.001, z));
          if (i === 5) g.scale.multiplyScalar(lerp(1, 2.6, e));
          const top = Math.max(...m.p.map((q) => q[1]));
          made[i].l.at([a[0], top + 0.28, a[2]]);
          made[i].l.opacity(Math.min(z, 1 - s(1) * 2));
        });
      };
    },
  },
  normal: {
    steps: ['每一面都有朝外的箭頭', '有幾面反了', '重新算，全部朝外'],
    legend: [
      [2, '朝外'],
      [3, '反過來的面'],
    ],
    build(k) {
      k.floor();
      const m = move(quadSphere(0.95, 4), [0, 1.1, 0]);
      const bad = new Set(m.f.map((_, i) => i).filter((i) => rnd(i + 3) < 0.24));
      const body = k.poly();
      const list = m.f.map((f, i) => ({
        i,
        c: centerOf(m, f),
        n: normalOf(m, f),
        a: k.arrow(bad.has(i) ? INK[3] : INK[2], 0.013),
        b: k.arrow(INK[2], 0.013),
      }));
      return (s) => {
        const wrong = clamp(s(1) - s(2));
        const red = wrong > 0.5;
        body.set(retag(m, (_, i) => (red && bad.has(i) ? 3 : 0)));
        const grow = s(0) * 0.42;
        for (const x of list) {
          const off = bad.has(x.i);
          const l = off ? grow * (1 - wrong * 2) : grow;
          const to = add(x.c, mul(x.n, l));
          const show = off && red ? x.a : x.b;
          x.a.obj.visible = x.b.obj.visible = false;
          show.set(off && red ? add(x.c, mul(x.n, 0.42)) : x.c, off && red ? x.c : to);
        }
      };
    },
  },
  'quad-topology': {
    steps: ['三角形、四邊形、多邊形', '細分一次', '再細分一次'],
    look: [0, 46, 7.4],
    aim: [0, 0.3, 0],
    legend: [
      [5, '四邊形：變圓最乾淨'],
      [3, '多邊形：中間擠成一團'],
    ],
    build(k) {
      const lift = (m: Poly) =>
        map(m, ([x, , z]) => [x, 0.55 * Math.max(0, 1 - (x * x + z * z) / 1.1), z]);
      const tri: Poly = { p: plane(1.7, 1.7, 2, 2).p, f: [] };
      for (const f of plane(1.7, 1.7, 2, 2).f)
        tri.f.push(
          { v: [f.v[0], f.v[1], f.v[2]], tag: 1 },
          { v: [f.v[0], f.v[2], f.v[3]], tag: 1 },
        );
      const pts = Array.from({ length: 9 }, (_, i): V3 => {
        const a = (i / 9) * TAU;
        return [Math.cos(a) * 0.95, 0, -Math.sin(a) * 0.95];
      });
      const gon: Poly = { p: pts, f: [{ v: pts.map((_, i) => i), tag: 3 }] };
      const list = [tri, tagAll(plane(1.7, 1.7, 2, 2), 5), gon];
      const x = [-2.25, 0, 2.25];
      const show = list.map((m, i) => {
        k.label(['三角形', '四邊形', '九邊形'][i], [x[i], 0.1, 1.45]);
        const p = k.poly({ double: true });
        p.obj.position.x = x[i];
        return { p, lv: [m, smooth(m, 1), smooth(m, 2)].map(lift) };
      });
      return (s) => {
        for (const q of show) q.p.set(q.lv[s.at === 0 ? 0 : s(2) > 0.3 ? 2 : s(1) > 0.3 ? 1 : 0]);
      };
    },
  },
  polycount: {
    steps: ['面數少', '面數變多'],
    secs: [2, 4],
    build(k) {
      k.floor();
      const top = Math.round(k.v.sides);
      const body = k.poly();
      const round = k.poly({ smooth: 40, bare: true });
      body.obj.position.x = -1;
      round.obj.position.x = 1;
      const say = k.label('', [0, 2.2, 0]);
      let old = 0;
      k.label('看面', [-1, -0.2, 1]);
      k.label('看成品', [1, -0.2, 1]);
      return (s) => {
        const n = Math.round(lerp(5, top, s(1)));
        if (n === old) return;
        old = n;
        const m = lathe(BOTTLE, n);
        body.set(m);
        round.set(m);
        say.text(`${n} 邊・${triCount(m).toLocaleString()} 個三角形`);
      };
    },
  },
  manifold: {
    steps: ['少一個面：裡面是空的', '把洞補起來', '封閉了，可以列印'],
    legend: [
      [3, '破洞的邊'],
      [2, '補上的面'],
    ],
    look: [34, 34, 6.2],
    build(k) {
      k.floor();
      const m = bevelBox(1.8, 1.3, 1.4, 0.18, 1, 0);
      const lid = m.f.findIndex((f) => f.v.length === 4 && centerOf(m, f)[1] > 1.29);
      const open: Poly = { p: m.p, f: m.f.filter((_, i) => i !== lid) };
      const body = k.poly({ double: true });
      const rim = k.lines(INK[3], 6);
      const say = k.label('', [0, 1.9, 0]);
      const f = m.f[lid];
      const rimLines = f.v.flatMap((v, i) => [m.p[v], m.p[f.v[(i + 1) % f.v.length]]]);
      const c = centerOf(m, f);
      return (s) => {
        const t = s(1);
        const part: Poly = { p: f.v.map((v) => mix(m.p[v], c, 1 - t)), f: [] };
        part.f.push({ v: f.v.map((_, i) => i), tag: s.at === 2 ? 0 : 2 });
        body.set(
          t > 0.02
            ? t > 0.99
              ? retag(m, (_, i) => (i === lid && s.at < 2 ? 2 : 0))
              : join(open, part)
            : open,
        );
        rim.set(t < 0.99 ? rimLines : []);
        say.text(t < 0.99 ? `有 ${badEdges(open)} 條邊沒有接好` : '每條邊都剛好接兩個面');
      };
    },
  },
  blockout: {
    steps: ['先用方塊擺比例', '看輪廓對不對', '再換成細節'],
    look: [28, 16, 7.6],
    aim: [0, 1.2, 0],
    legend: [
      [6, '粗模'],
      [0, '細節'],
    ],
    build(k) {
      k.floor(8);
      const rough: Poly[] = [
        move(box(0.9, 2.3, 0.9), [-1.5, 0, 0]),
        move(box(0.9, 2.3, 0.9), [1.5, 0, 0]),
        move(box(2.1, 1.5, 0.6), [0, 0, 0]),
        move(box(0.9, 0.7, 0.9), [-1.5, 2.3, 0]),
        move(box(0.9, 0.7, 0.9), [1.5, 2.3, 0]),
      ];
      const teeth = (y: number, w: number, d: number, n: number) =>
        join(
          ...Array.from({ length: n }, (_, i) =>
            move(box((w / n) * 0.55, 0.22, d), [-w / 2 + (w * (i + 0.5)) / n, y, 0]),
          ),
        );
      const arch = (): Poly => {
        const pts: [number, number][] = [
          [-1.05, 0],
          [-0.5, 0],
          ...Array.from({ length: 9 }, (_, i): [number, number] => {
            const a = Math.PI - (i / 8) * Math.PI;
            return [Math.cos(a) * 0.5, 0.62 + Math.sin(a) * 0.5];
          }),
          [0.5, 0],
          [1.05, 0],
          [1.05, 1.5],
        ];
        /* 拱門拆成左右兩柱和上面一片一片，每一面都是凸的 */
        const list: Poly[] = [
          slab([pts[0], pts[1], [-0.5, 0.62], [-1.05, 0.62]], 0.6),
          slab([pts[11], pts[12], [1.05, 0.62], [0.5, 0.62]], 0.6),
        ];
        for (let i = 2; i < 10; i++) {
          const [a, b] = [pts[i], pts[i + 1]];
          const up = (p: [number, number]): [number, number] => [p[0], 1.5];
          list.push(slab([a, b, up(b), up(a)], 0.6));
        }
        for (const d of [-1, 1]) list.push(move(box(0.55, 0.88, 0.6), [d * 0.775, 0.62, 0]));
        return join(...list);
      };
      const tower = (x: number) =>
        join(
          move(cylinder(0.52, 2.35, 20, 1, 0.44), [x, 0, 0]),
          move(cylinder(0.56, 0.16, 20), [x, 2.3, 0]),
          move(cone(0.6, 0.95, 20), [x, 2.46, 0]),
        );
      const fine = [tower(-1.5), tower(1.5), join(arch(), teeth(1.5, 2.1, 0.6, 6))];
      const a = rough.map((m) => k.still(tagAll(m, 6)));
      const b = fine.map((m) => k.still(m));
      return (s) => {
        const dark = clamp(Math.sin(clamp(s.lin(1)) * Math.PI) * 2.4);
        a.forEach((p, i) => {
          p.obj.scale.setScalar(Math.max(0.001, pop(s.lin(0), i, 5)));
          p.visible = s(2) < 0.5;
          (p.obj.material as MeshStandardMaterial).color.setScalar(1 - dark * 0.93);
          p.wire?.opacity(1 - dark);
        });
        b.forEach((p, i) => {
          p.visible = s(2) >= 0.5;
          p.obj.scale.y = lerp(0.85, 1, pop(clamp(s(2) * 2 - 1), i, 3));
        });
      };
    },
  },

  /* ---------- 擺放與場景 ---------- */
  'world-local': {
    steps: ['箱子斜斜地放著', '沿著世界的 X 移動', '沿著自己的 X 移動'],
    look: [20, 34, 7],
    aim: [0, 0.6, 0],
    legend: [
      [3, 'X 軸'],
      [5, 'Y 軸'],
      [2, 'Z 軸'],
    ],
    build(k) {
      k.floor(8);
      const axes = (long: number, r: number, to = k.root) =>
        (
          [
            [long, 0, 0],
            [0, long, 0],
            [0, 0, long],
          ] as V3[]
        ).map((d, i) => {
          const a = k.arrow([INK[3], INK[5], INK[2]][i], r, to);
          a.set([0, 0, 0], d);
          return a;
        });
      const world = k.group();
      world.position.set(-1.7, 0.02, 1.6);
      axes(1.2, 0.03, world);
      k.label('世界', [-1.7, 1.55, 1.6]);
      const g = k.group();
      k.still(box(1, 0.8, 0.8), {}, g);
      const own = k.group(g);
      own.position.y = 0.4;
      axes(1.15, 0.03, own);
      const tag = k.label('自己', [0, 1.7, 0], {}, g);
      const trail = k.lines(INK[1], 5);
      const turn = -35 * DEG;
      g.rotation.y = turn;
      const start: V3 = [-0.7, 0, 0.2];
      return (s) => {
        const a = add(start, [s(1) * 1.7 * (1 - s(2)), 0, 0]);
        const d = rotY([1, 0, 0], turn);
        const p = s(2) > 0 ? add(start, mul(d, s(2) * 1.7)) : a;
        const q = s.at === 2 && s(2) < 0.02 ? add(start, [1.7 * (1 - s(2) * 50), 0, 0]) : p;
        g.position.set(...q);
        trail.path([add(start, [0, 0.03, 0]), add(q, [0, 0.03, 0])]);
        tag.obj.visible = true;
      };
    },
  },
  pivot: {
    steps: ['原點在正中間', '轉起來像旋轉門', '把原點移到門軸', '這樣才像門'],
    secs: [1.4, 2.2, 1.4, 2.4],
    legend: [[1, '原點']],
    build(k) {
      k.floor();
      const turn = k.v.open * DEG;
      const post = tagAll(
        join(
          move(box(0.12, 2.1, 0.2), [-0.62, 0, 0]),
          move(box(0.12, 2.1, 0.2), [0.62, 0, 0]),
          move(box(1.36, 0.14, 0.2), [0, 2.1, 0]),
        ),
        6,
      );
      k.still(post);
      const hinge = k.group();
      const g = k.group(hinge);
      const door = join(
        box(1.1, 2.06, 0.08),
        move(box(0.8, 0.7, 0.1), [0, 0.2, 0]),
        move(box(0.8, 0.8, 0.1), [0, 1.1, 0]),
        move(box(0.08, 0.16, 0.2), [0.42, 0.95, 0]),
      );
      k.still(door, { colors: { 0: '#c99a62' } }, g);
      const dot = k.dots(INK[1], 20);
      const axis = k.lines(INK[1], 3, k.root, true);
      return (s) => {
        const first = s.at < 2;
        const x = lerp(0, -0.55, s(2));
        hinge.position.x = first ? 0 : -0.55;
        g.position.x = first ? 0 : 0.55;
        hinge.rotation.y = -(first ? turn * Math.sin(s.lin(1) * Math.PI) : turn * s(3));
        const at: V3 = [first ? 0 : x, 1.03, 0];
        dot.set([at], true);
        axis.set([
          [at[0], 0, 0],
          [at[0], 2.35, 0],
        ]);
      };
    },
  },
  'apply-transform': {
    steps: ['把方塊拉長', '直接倒角：寬度不一樣', '先套用縮放再倒角'],
    look: [22, 26, 7],
    legend: [
      [3, '寬窄不一'],
      [2, '每一邊都一樣寬'],
    ],
    build(k) {
      k.floor(8);
      const a = k.poly();
      const b = k.poly();
      a.obj.position.z = -0.8;
      b.obj.position.z = 0.95;
      const l1 = k.label('', [0, 1.35, -0.8]);
      const l2 = k.label('縮放 (1, 1, 1)', [0, 1.35, 0.95]);
      return (s) => {
        const w = lerp(1, 3, s(0));
        const r = s(1) * 0.16;
        a.set(map(bevelBox(1, 1, 1, r, 3, 3), ([x, y, z]) => [x * w, y, z]));
        a.obj.position.z = lerp(0, -0.9, s(2));
        l1.at([0, 1.35, a.obj.position.z]);
        l1.text(`縮放 (${w.toFixed(1)}, 1, 1)`);
        b.visible = s.at === 2;
        l2.opacity(s(2));
        b.set(bevelBox(3, 1, 1, s(2) * 0.16, 3, 2));
      };
    },
  },
  parenting: {
    steps: ['車身是父物件', '移動車身，輪子跟著走', '輪子自己轉，不影響車身'],
    look: [26, 20, 6.8],
    legend: [
      [1, '父物件'],
      [2, '子物件'],
    ],
    build(k) {
      k.floor(8);
      const cart = k.group();
      const O = { colors: { 0: INK[1] } };
      k.still(
        join(
          move(box(1.7, 0.16, 1), [0, 0.5, 0]),
          move(box(1.7, 0.5, 0.08), [0, 0.66, 0.46]),
          move(box(1.7, 0.5, 0.08), [0, 0.66, -0.46]),
          move(box(0.08, 0.5, 0.84), [-0.81, 0.66, 0]),
        ),
        O,
        cart,
      );
      const wheels = [
        [-0.55, 0.62],
        [0.55, 0.62],
        [-0.55, -0.62],
        [0.55, -0.62],
      ].map(([x, z]) => {
        const g = k.group(cart);
        g.position.set(x, 0.36, z);
        const w = map(move(cylinder(0.36, 0.12, 14), [0, -0.06, 0]), ([a, b, c]) => [a, -c, b]);
        const hub = map(move(box(0.6, 0.14, 0.08), [0, -0.07, 0]), ([a, b, c]) => [a, -c, b]);
        k.still(join(w, tagAll(hub, 6)), { colors: { 0: INK[2] } }, g);
        return g;
      });
      const link = k.lines(WHITE, 2, cart, true);
      link.set(wheels.flatMap((w): V3[] => [[0, 0.58, 0], w.position.toArray()]));
      const l = k.label('車身', [0, 1.45, 0], {}, cart);
      return (s) => {
        cart.position.x = lerp(-1.4, 1.2, s(1)) - (s.at === 0 ? 0 : 0);
        cart.position.y = Math.sin(s.lin(1) * Math.PI) * 0.35;
        for (const w of wheels) w.rotation.z = -s(2) * TAU;
        link.opacity(0.4 + 0.6 * (1 - s(1)));
        l.opacity(1);
      };
    },
  },
  'join-separate': {
    steps: ['三個分開的物件', '合併成一個', '再依零件分開'],
    look: [24, 14, 6.4],
    aim: [0, 1.2, 0],
    build(k) {
      const blade = slab(
        [
          [-0.17, 0.75],
          [0.17, 0.75],
          [0.15, 2.3],
          [0, 2.7],
          [-0.15, 2.3],
        ],
        0.1,
      );
      const guard = move(bevelBox(1.05, 0.16, 0.22, 0.05, 1, 0), [0, 0.6, 0]);
      const grip = join(cylinder(0.08, 0.5, 10), move(sphere(0.14, 12, 8), [0, -0.05, 0]));
      const parts = [blade, guard, move(grip, [0, 0.12, 0])];
      const off: V3[] = [
        [0.75, 0.15, 0],
        [0, 0, 0],
        [-0.75, -0.02, 0],
      ];
      const c = [INK[2], INK[1], INK[4]];
      const made = parts.map((m, i) => k.still(m, { colors: { 0: c[i] } }));
      const one = k.still(join(...parts));
      const say = k.label('', [0, 3.05, 0]);
      return (s) => {
        const t = clamp(s(1) - s(2));
        made.forEach((m, i) => {
          m.obj.position.set(...mul(off[i], 1 - t));
          m.visible = t < 0.98;
        });
        one.visible = t >= 0.98;
        say.text(t >= 0.98 ? '1 個物件・3 組相連的面' : '3 個物件');
      };
    },
  },
  reference: {
    steps: ['擺上正面和側面的圖', '照著輪廓放大方塊', '跟著圖修到貼合'],
    look: [36, 16, 7.4],
    aim: [0, 1.15, 0],
    legend: [
      [2, '參考圖'],
      [1, '跟著圖做的模型'],
    ],
    build(k) {
      k.floor(8);
      const draw = (side: boolean) =>
        k.canvas(256, 256, (c) => {
          c.fillStyle = '#1b3a56';
          c.fillRect(0, 0, 256, 256);
          c.strokeStyle = 'rgba(140,200,240,.25)';
          for (let i = 0; i <= 256; i += 16) {
            c.strokeRect(i, -1, 0.01, 300);
            c.strokeRect(-1, i, 300, 0.01);
          }
          c.strokeStyle = '#d6efff';
          c.lineWidth = 3;
          c.beginPath();
          for (const dir of [1, -1])
            BOTTLE.forEach(([r, y], i) => {
              const x = 128 + dir * r * (side ? 0.62 : 1) * 105;
              const yy = 236 - y * 118;
              if (i) c.lineTo(x, yy);
              else c.moveTo(x, yy);
            });
          c.stroke();
        });
      const card = (side: boolean) => {
        const g = k.group();
        const p = k.poly(
          { bare: true, material: k.mat('#ffffff', { map: draw(side), roughness: 1, side: 2 }) },
          g,
        );
        p.set(
          {
            p: [
              [-1.22, -0.17, 0],
              [1.22, -0.17, 0],
              [1.22, 2.0, 0],
              [-1.22, 2.0, 0],
            ],
            f: [{ v: [0, 1, 2, 3], tag: 0 }],
          },
          {
            uv: (_, i) =>
              [
                [0, 0],
                [1, 0],
                [1, 0.89],
                [0, 0.89],
              ][i] as [number, number],
          },
        );
        return g;
      };
      const [front, right] = [card(false), card(true)];
      front.position.z = -1.6;
      right.position.x = -1.6;
      right.rotation.y = Math.PI / 2;
      k.label('正面', [0, 2.3, -1.6]);
      k.label('側面', [-1.6, 2.3, 0]);
      const m = k.poly({ colors: { 0: INK[1] } });
      return (s) => {
        front.scale.setScalar(Math.max(0.01, s(0)));
        right.scale.setScalar(Math.max(0.01, s(0)));
        m.visible = s(1) > 0;
        const t = s(2);
        const h = s(1);
        m.set(
          map(
            lathe(
              BOTTLE.map(([r, y], i): [number, number] => [
                lerp(i === 0 || i === 9 ? 0 : 0.75, r, t),
                y,
              ]),
              16,
            ),
            ([x, y, z]) => [x, y * h, z * lerp(1, 0.62, t)],
          ),
        );
      };
    },
  },
  'up-axis': {
    steps: ['在 Z 朝上的軟體裡', '搬到 Y 朝上的軟體：躺平了', '轉 -90° 或匯出時換軸'],
    look: [30, 20, 6.4],
    legend: [
      [3, 'X'],
      [5, 'Y'],
      [2, 'Z'],
    ],
    build(k) {
      k.floor();
      const g = k.group();
      k.still(pawn(20), {}, g);
      const base = k.group();
      base.position.set(-1.7, 0.03, 1.2);
      const x = k.arrow(INK[3], 0.03, base);
      x.set([0, 0, 0], [0.9, 0, 0]);
      const up = k.arrow(INK[2], 0.03, base);
      const deep = k.arrow(INK[5], 0.03, base);
      const up2 = k.label('Z', [0, 0, 0], { color: INK[2] }, base);
      const say = k.label('', [0, 2.35, 0]);
      const zed = k.label('Y', [0, 0, 0], { color: INK[5] }, base);
      return (s) => {
        const other = s.at > 0;
        up.set([0, 0, 0], other ? [0, 0, 0.9] : [0, 0.9, 0]);
        deep.set([0, 0, 0], other ? [0, 0.9, 0] : [0, 0, -0.9]);
        up2.at(other ? [0, 0.1, 1.15] : [0, 1.15, 0]);
        zed.at(other ? [0, 1.15, 0] : [0, 0.1, -1.15]);
        const lie = s(1) * (1 - s(2));
        g.rotation.x = (lie * Math.PI) / 2;
        g.position.set(0, lie * 0.55, -lie * 0.8);
        say.text(other ? 'Y 朝上' : 'Z 朝上');
      };
    },
  },
  'unit-scale': {
    steps: ['公分被當成公尺：變成巨人', '換算單位', '和真人比對'],
    look: [16, 12, 8.4],
    aim: [0, 1.4, 0],
    fit: false,
    legend: [
      [1, '匯入的門'],
      [2, '身高 170 公分的人'],
    ],
    build(k) {
      k.floor(10);
      const man = join(
        move(box(0.2, 0.85, 0.22), [-0.13, 0, 0]),
        move(box(0.2, 0.85, 0.22), [0.13, 0, 0]),
        move(box(0.5, 0.62, 0.26), [0, 0.85, 0]),
        move(box(0.14, 0.6, 0.18), [-0.33, 0.85, 0]),
        move(box(0.14, 0.6, 0.18), [0.33, 0.85, 0]),
        move(sphere(0.14, 12, 8), [0, 1.6, 0]),
      );
      const p = k.still(man, { colors: { 0: INK[2] } });
      p.obj.position.x = -1.1;
      const door = join(
        move(box(0.12, 2.1, 0.2), [-0.5, 0, 0]),
        move(box(0.12, 2.1, 0.2), [0.5, 0, 0]),
        move(box(1.12, 0.14, 0.2), [0, 2.1, 0]),
        tagAll(box(0.86, 2.1, 0.06), 1),
      );
      const d = k.still(door);
      d.obj.position.x = 0.7;
      const rule = k.lines(WHITE, 2.5);
      const say = k.label('', [0, 0, 0]);
      return (s) => {
        const z = lerp(9, 1, s(1));
        d.obj.scale.setScalar(z);
        d.obj.position.set(lerp(3.2, 0.7, s(1)), 0, lerp(-7, 0, s(1)));
        const x = 1.65;
        rule.visible = s.at > 0 && s(1) > 0.9;
        rule.set([
          [x, 0, 0],
          [x, 2.24, 0],
          [x - 0.12, 0, 0],
          [x + 0.12, 0, 0],
          [x - 0.12, 2.24, 0],
          [x + 0.12, 2.24, 0],
        ]);
        say.text(s(1) > 0.9 ? '224 公分' : '224 公尺');
        say.at(s(1) > 0.9 ? [2.3, 1.15, 0] : [0, 3.3, 0]);
      };
    },
  },
};
export { DEG };
