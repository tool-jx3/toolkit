/** 示範：編輯多邊形 */
import { INK } from '../kit';
import {
  add,
  bevelBox,
  box,
  boxAt,
  centerOf,
  clamp,
  cornersOf,
  cuts,
  edgeLines,
  extrude,
  FRONT,
  inset,
  join,
  lerp,
  map,
  mix,
  mul,
  type Poly,
  plane,
  retag,
  ring,
  skin,
  TAU,
  TOP,
  tagAll,
  type V3,
} from '../poly';
import type { Demos } from './types';

const outline = (m: Poly, at: number): V3[] => {
  const p = cornersOf(m, m.f[at]);
  return p.flatMap((q, i) => [q, p[(i + 1) % p.length]]);
};

export const EDITING: Demos = {
  extrude: {
    steps: ['選一個面', '往外拉出來', '再選旁邊的面拉一次'],
    legend: [
      [1, '選到的面'],
      [2, '長出來的部分'],
    ],
    look: [34, 26, 6.6],
    build(k) {
      k.floor();
      const base = box(2.1, 0.7, 1.4, 3, 1, 2);
      const up = k.v.high / 20;
      const body = k.poly();
      const a = k.arrow(INK[1], 0.03);
      const pick = base.f
        .map((_, i) => i)
        .filter((i) => {
          const c = centerOf(base, base.f[i]);
          return c[1] > 0.69 && c[0] < -0.3;
        });
      return (s) => {
        let m = retag(base, (_, i) => (pick.includes(i) && s(0) > 0.4 ? 1 : 0));
        if (s(1) > 0) m = extrude(m, pick, Math.max(0.001, up * s(1)));
        const side = m.f
          .map((_, i) => i)
          .filter((i) => {
            const c = centerOf(m, m.f[i]);
            return i >= base.f.length && c[0] > -0.4 && c[1] > 0.7;
          });
        if (s.at === 2) {
          m = retag(m, (f, i) => (side.includes(i) ? 1 : pick.includes(i) ? 0 : f.tag));
          m = extrude(m, side, Math.max(0.001, 0.95 * s(2)));
        }
        body.set(m);
        if (s.at < 2) a.set([-0.7, 0.75 + up * s(1), 0], [-0.7, 1.4 + up * s(1), 0]);
        else a.set([-0.3 + 0.95 * s(2), 0.7 + up / 2, 0], [0.35 + 0.95 * s(2), 0.7 + up / 2, 0]);
        a.obj.visible = s(0) > 0.4 && !(s.at === 2 && s(2) > 0.98);
      };
    },
  },
  inset: {
    steps: ['選上面那一面', '往內縮一圈', '中間往下壓，變成盒子'],
    legend: [
      [1, '選到的面'],
      [2, '縮出來的框'],
    ],
    look: [30, 38, 6],
    build(k) {
      k.floor();
      const base = box(2.2, 1, 1.5);
      const rim = k.v.rim / 20;
      const body = k.poly();
      return (s) => {
        let m = retag(base, (_, i) => (i === TOP && s(0) > 0.4 ? 1 : 0));
        if (s(1) > 0) m = inset(m, TOP, Math.max(0.001, rim * s(1)));
        if (s(2) > 0) {
          m = extrude(m, [TOP], -Math.max(0.001, 0.82 * s(2)), 4);
        }
        body.set(m);
      };
    },
  },
  bevel: {
    steps: ['稜角太銳利的方塊', '把邊削成斜面', '增加段數，變成圓角'],
    legend: [[2, '新的面']],
    build(k) {
      k.floor();
      const r = k.v.width / 10;
      const seg = Math.round(k.v.seg);
      const body = k.poly();
      const hot = k.lines(INK[1], 5);
      const say = k.label('', [0, 2.3, 0]);
      hot.set(edgeLines(box(1.8, 1.8, 1.8)));
      return (s) => {
        hot.visible = s.at === 0 && s(0) > 0.4;
        const n = s.at < 2 ? 1 : Math.max(1, Math.round(lerp(1, seg, s(2))));
        body.set(bevelBox(1.8, 1.8, 1.8, r * s(1), n));
        say.text(s.at === 0 ? '12 條邊' : `寬 ${k.v.width} 公分・${n} 段`);
      };
    },
  },
  'loop-cut': {
    steps: ['找到環繞一圈的路徑', '切出新的迴圈', '推動新的邊改形狀'],
    legend: [
      [1, '切線'],
      [2, '新的點可以自由移動'],
    ],
    look: [32, 22, 6.4],
    build(k) {
      k.floor();
      const n = Math.round(k.v.cuts);
      const h = 2;
      const body = k.poly();
      const line = k.lines(INK[1], 6);
      const ys = Array.from({ length: n }, (_, i) => (h * (i + 1)) / (n + 1));
      return (s) => {
        const m = s(1) > 0.5 ? boxAt(cuts(1.3, 1), [0, ...ys, h], cuts(1.3, 1)) : box(1.3, h, 1.3);
        const swell = (y: number) =>
          y > 0.01 && y < h - 0.01 ? 1 + 0.42 * s(2) * Math.sin((y / h) * Math.PI) : 1;
        body.set(map(m, ([x, y, z]) => [x * swell(y), y, z * swell(y)]));
        const go = s.at === 0 ? s.lin(0) : 1;
        line.set(
          ys.flatMap((y) => {
            const r = 0.655 * swell(y);
            const c: V3[] = [
              [-r, y, r],
              [r, y, r],
              [r, y, -r],
              [-r, y, -r],
            ];
            return c.flatMap((a, i) => {
              const t = clamp(go * 4 - i);
              return t > 0 ? [a, mix(a, c[(i + 1) % 4], t)] : [];
            });
          }),
        );
      };
    },
  },
  knife: {
    steps: ['在面上點出切線', '面被切成好幾塊', '把切出來的那塊拉出來'],
    legend: [
      [1, '刀子的路徑'],
      [2, '切出來的面'],
    ],
    look: [18, 14, 5.6],
    build(k) {
      k.floor();
      const base = box(2, 1.9, 0.7);
      const z = 0.35;
      const P: V3[] = [
        [-1, 0, z],
        [1, 0, z],
        [1, 1.9, z],
        [-1, 1.9, z],
        [-0.45, 0, z],
        [-0.45, 0.95, z],
        [0, 1.5, z],
        [0.45, 0.95, z],
        [0.45, 0, z],
      ];
      const pieces: Poly = {
        p: P,
        f: [
          { v: [4, 8, 7, 6, 5], tag: 0 },
          { v: [0, 4, 5, 3], tag: 0 },
          { v: [5, 6, 3], tag: 0 },
          { v: [6, 2, 3], tag: 0 },
          { v: [6, 7, 2], tag: 0 },
          { v: [8, 1, 2, 7], tag: 0 },
        ],
      };
      const rest: Poly = { p: base.p, f: base.f.filter((_, i) => i !== FRONT) };
      const body = k.poly();
      const route: V3[] = [P[4], P[5], P[6], P[7], P[8]].map((p) => add(p, [0, 0, 0.012]));
      const spare: V3[] = [P[5], P[3], P[6], P[3], P[6], P[2], P[7], P[2]].map((p) =>
        add(p, [0, 0, 0.01]),
      );
      const cut = k.lines(INK[1], 5);
      const extra = k.lines('#7c8aa0', 2);
      const dots = k.dots(INK[1], 14);
      return (s) => {
        const go = s.lin(0) * 4.2;
        cut.set(
          route
            .slice(0, 4)
            .flatMap((a, i) => (go > i ? [a, mix(a, route[i + 1], clamp(go - i))] : [])),
        );
        dots.set(route.filter((_, i) => go >= i));
        dots.opacity(1 - s(2));
        cut.opacity(1 - s(2));
        extra.set(s.at >= 1 ? spare : []);
        if (s.at === 0) body.set(base);
        else {
          let m = retag(pieces, (_, i) => (i === 0 && s(1) > 0.3 ? 2 : 0));
          if (s(2) > 0) m = extrude(m, [0], [0, 0, 0.45 * s(2) + 0.001]);
          body.set(join(rest, m));
        }
      };
    },
  },
  bridge: {
    steps: ['選兩圈開口的邊', '用面接起來', '加段數，調整中段粗細'],
    legend: [
      [1, '選到的兩圈邊'],
      [2, '接出來的面'],
    ],
    look: [24, 18, 6.8],
    aim: [0, 0.95, 0],
    build(k) {
      k.floor(8);
      const N = 16;
      const seg = Math.round(k.v.seg);
      const at = (x: number, r: number): V3[] =>
        Array.from({ length: N }, (_, i) => {
          const a = (i / N) * TAU;
          return [x, 1 + Math.cos(a) * r, Math.sin(a) * r];
        });
      const left = skin([at(-1.9, 0.85), at(-0.95, 0.75)], { bottom: true });
      const right = skin([at(0.95, 0.5), at(1.9, 0.6)], { top: true });
      const fix = (m: Poly): Poly => m;
      k.still(fix(left), { double: true });
      k.still(fix(right), { double: true });
      const mid = k.poly({ double: true });
      const rims = k.lines(INK[1], 6);
      const loop = (p: V3[]) => p.flatMap((q, i) => [q, p[(i + 1) % N]]);
      rims.set([...loop(at(-0.95, 0.755)), ...loop(at(0.95, 0.505))]);
      return (s) => {
        rims.opacity(s.at === 0 ? s(0) : 1);
        const n = s.at < 2 ? 1 : seg;
        const reach = s(1);
        mid.visible = reach > 0;
        mid.set(
          tagAll(
            skin(
              Array.from({ length: n + 1 }, (_, j) => {
                const t = (j / n) * reach;
                const r = lerp(0.75, 0.5, t) + Math.sin(t * Math.PI) * 0.28 * s(2);
                return at(lerp(-0.95, 0.95, t), r);
              }),
            ),
            2,
          ),
        );
      };
    },
  },
  fill: {
    steps: ['開口的管子', '用一個大面封住', '改用格子填滿'],
    legend: [
      [1, '開口的邊'],
      [3, '一個大多邊形'],
      [2, '整齊的四邊形'],
    ],
    look: [24, 48, 5.6],
    build(k) {
      k.floor();
      const N = 16;
      const y = 1.3;
      const wall = skin([ring(1, 0, N, TAU / 32), ring(1, y, N, TAU / 32)]);
      k.still(wall, { double: true });
      const rim = k.lines(INK[1], 6);
      const r = ring(1, y + 0.005, N, TAU / 32);
      rim.set(r.flatMap((p, i) => [p, r[(i + 1) % N]]));
      const gon: Poly = { p: r, f: [{ v: r.map((_, i) => i), tag: 3 }] };
      /* 方格對到圓：外圈剛好落在 16 個點上 */
      const g = map(plane(2, 2, 4, 4), ([x, , z]) => {
        const d = Math.max(Math.abs(x), Math.abs(z));
        if (d < 1e-6) return [0, y, 0];
        const u =
          Math.abs(x) >= Math.abs(z)
            ? [Math.sign(x), z / Math.abs(x)]
            : [x / Math.abs(z), Math.sign(z)];
        /* 正方形的一邊對到四分之一圈 */
        const a =
          Math.abs(x) >= Math.abs(z)
            ? (x > 0 ? 0 : Math.PI) + (u[1] * Math.sign(x) * Math.PI) / 4
            : (Math.sign(z) * Math.PI) / 2 - (u[0] * Math.sign(z) * Math.PI) / 4;
        return [Math.cos(a) * d, y, Math.sin(a) * d];
      });
      const lid = k.poly({ double: true });
      const turn = TAU / 32;
      const grid = map(g, ([x, h, z]) => {
        const [c, q] = [Math.cos(turn), Math.sin(turn)];
        return [x * c + z * q, h, -x * q + z * c];
      });
      return (s) => {
        lid.visible = s.at > 0;
        const src = s.at < 2 ? gon : tagAll(grid, 2);
        const t = s.at < 2 ? s(1) : s(2) * 0.5 + 0.5;
        lid.set(
          map(src, ([x, h, z]) =>
            s.at < 2 ? [x * t, h, z * t] : [x, h + 0.35 * (1 - x * x - z * z) * (t * 2 - 1), z],
          ),
        );
      };
    },
  },
  merge: {
    steps: ['看起來相連，其實有縫', '設定合併距離', '太近的點合成一個'],
    legend: [
      [3, '重複的點'],
      [2, '合併距離'],
      [5, '合併好的點'],
    ],
    look: [18, 40, 5.8],
    aim: [0, 0.4, 0],
    build(k) {
      k.floor();
      const gap = 0.2;
      const bump = (x: number, z: number) =>
        0.4 + Math.cos(x * 1.1) * 0.22 + Math.sin(z * 2) * 0.06;
      const half = (side: number) =>
        map(plane(1.35, 1.8, 3, 4), ([x, , z]) => [x + side * 0.675, 0, z]);
      const [a, b] = [k.poly({ double: true }), k.poly({ double: true })];
      const dots = k.dots(INK[3], 15);
      const good = k.dots(INK[5], 17);
      const rings = Array.from({ length: 5 }, () => k.lines(INK[2], 3, k.root, true));
      const say = k.label('', [0, 1.5, 0]);
      const zs = cuts(1.8, 4);
      /* 合併距離比縫還小：什麼都不會發生 */
      const ok = k.v.dist / 10 >= gap ? 1 : 0;
      return (s) => {
        const g = (gap / 2) * (1 - s(2) * ok);
        const shape = (side: number) =>
          map(half(side), ([x, , z]) => {
            const edge = Math.abs(x) < 0.01;
            const px = edge ? side * g : x;
            return [px, bump(px, z) + (edge ? side * 0.03 * (1 - s(2) * ok) : 0), z];
          });
        const [m, n] = [shape(-1), shape(1)];
        a.set(m);
        b.set(n);
        const on = (q: Poly) => q.p.filter((p) => Math.abs(p[0]) <= g + 0.001);
        const done = ok > 0 && s(2) > 0.98;
        dots.set([...on(m), ...on(n)], true);
        dots.opacity(done ? 0 : 1);
        good.set(on(m), true);
        good.opacity(done ? 1 : 0);
        rings.forEach((l, i) => {
          const r = (k.v.dist / 10) * s(1);
          l.path(
            Array.from({ length: 28 }, (_, j): V3 => {
              const t = (j / 28) * TAU;
              return [Math.cos(t) * r, bump(0, zs[i]) + 0.02, zs[i] + Math.sin(t) * r];
            }),
            true,
          );
          l.opacity(1 - s(2) * ok);
        });
        say.text(
          done ? '5 個點' : s.at === 2 && !ok ? '距離比縫還小，合不起來' : '同一個位置有 10 個點',
        );
      };
    },
  },
  dissolve: {
    steps: ['多出來的邊', '刪除：面跟著不見', '溶解：只拿掉邊，面還在'],
    look: [0, 48, 6.6],
    aim: [0, 0.2, 0],
    legend: [
      [1, '要拿掉的邊'],
      [3, '刪除之後是破洞'],
      [5, '溶解之後接成一面'],
    ],
    build(k) {
      const patch = plane(2.2, 2.2, 4, 4);
      const mids = [5, 6, 9, 10];
      const x = [-1.45, 1.45];
      const p = x.map((v) => {
        const q = k.poly({ double: true });
        q.obj.position.x = v;
        return q;
      });
      const l = x.map((v) => {
        const q = k.lines(INK[1], 6);
        q.obj.position.set(v, 0.01, 0);
        return q;
      });
      const cross: V3[] = [
        [-0.55, 0, 0],
        [0.55, 0, 0],
        [0, 0, -0.55],
        [0, 0, 0.55],
      ];
      k.label('刪除', [x[0], 0.1, 1.5]);
      k.label('溶解', [x[1], 0.1, 1.5]);
      const hole = k.lines(INK[3], 5);
      hole.obj.position.set(x[0], 0.01, 0);
      const big: Poly = {
        p: patch.p,
        f: [
          ...patch.f.filter((_, i) => !mids.includes(i)),
          { v: [6, 11, 16, 17, 18, 13, 8, 7], tag: 5 },
        ],
      };
      const sq: V3[] = [
        [-0.55, 0, -0.55],
        [-0.55, 0, 0.55],
        [0.55, 0, 0.55],
        [0.55, 0, -0.55],
      ];
      return (s) => {
        const [d, e] = [s(1) > 0.4, s(2) > 0.4];
        p[0].set(d ? { p: patch.p, f: patch.f.filter((_, i) => !mids.includes(i)) } : patch);
        hole.set(d ? sq.flatMap((a, i) => [a, sq[(i + 1) % 4]]) : []);
        p[1].set(e ? big : patch);
        l[0].set(d ? [] : cross);
        l[1].set(e ? [] : cross);
      };
    },
  },
  proportional: {
    steps: ['只拉一個點：變成尖刺', '開啟柔性選取', '周圍跟著動，變成山丘'],
    legend: [
      [1, '拉動的點'],
      [2, '影響範圍'],
    ],
    look: [28, 26, 7],
    aim: [0, 0.5, 0],
    build(k) {
      const grid = plane(4.4, 4.4, 20, 20);
      const R = k.v.reach / 20;
      const body = k.poly({ double: true });
      const dot = k.dots(INK[1], 18);
      const circ = k.lines(INK[2], 4);
      return (s) => {
        const hi = s.at === 0 ? s(0) : s.at === 1 ? 1 - s(1) : s(2);
        const soft = s.at === 2;
        const m = map(grid, ([x, , z]) => {
          const d = Math.hypot(x, z);
          const w = soft ? (d < R ? 0.5 + 0.5 * Math.cos((d / R) * Math.PI) : 0) : d < 0.01 ? 1 : 0;
          return [x, w * hi * 1.4, z];
        });
        body.set(
          retag(m, (f) => {
            const c = mul(
              f.v.reduce<V3>((q, i) => add(q, grid.p[i]), [0, 0, 0]),
              1 / f.v.length,
            );
            return s.at > 0 && Math.hypot(c[0], c[2]) < R * (s.at === 1 ? s(1) : 1) ? 2 : 0;
          }),
        );
        dot.set([[0, hi * 1.4 + 0.02, 0]], true);
        const r = R * (s.at === 1 ? s(1) : 1);
        circ.visible = s.at > 0;
        circ.path(ring(r, 0.03, 48), true);
      };
    },
  },
};
export { outline };
