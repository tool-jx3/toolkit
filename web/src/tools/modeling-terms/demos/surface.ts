/** 示範：材質與 UV、燈光與鏡頭 */
import {
  DirectionalLight,
  DoubleSide,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PointLight,
  SphereGeometry,
  SpotLight,
  Vector2,
} from 'three';
import { brick, checker, INK, WHITE } from '../kit';
import {
  add,
  bevelBox,
  box,
  centerOf,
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
  normalOf,
  type Poly,
  plane,
  quadSphere,
  rnd,
  slab,
  sphere,
  TAU,
  type Tag,
  tagAll,
  type V3,
} from '../poly';
import { DEG, pawn } from './basics';
import { list } from './generating';
import type { Demos } from './types';

const flatUv =
  (m: Poly, w: number, h: number) =>
  (f: number, i: number): readonly [number, number] => {
    const p = m.p[m.f[f].v[i]];
    return [p[0] / w + 0.5, p[1] / h + 0.5];
  };
/** 直立的長方形 */
const card = (w: number, h: number, y = 0): Poly => ({
  p: [
    [-w / 2, y, 0],
    [w / 2, y, 0],
    [w / 2, y + h, 0],
    [-w / 2, y + h, 0],
  ],
  f: [{ v: [0, 1, 2, 3], tag: 0 }],
});
const CORNER = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
] as const;

export const SURFACES: Demos = {
  'smooth-shading': {
    steps: ['平直：看得到每一面', '全部平滑：平的地方出現髒影', '依角度平滑：該利的利'],
    look: [22, 26, 6.6],
    aim: [0, 0.9, 0],
    build(k) {
      k.floor();
      const m = lathe(
        [
          [0, 0],
          [1, 0],
          [1, 0.55],
          [0.62, 0.72],
          [0.62, 1.6],
          [0.5, 1.72],
          [0, 1.72],
        ],
        18,
      );
      const O = { colors: { 0: '#b9c6da' }, rough: 0.35, metal: 0.25 };
      const a = [
        k.still(m, O),
        k.still(m, { ...O, smooth: true }),
        k.still(m, { ...O, smooth: k.v.angle }),
      ];
      const say = k.label('', [0, 2.1, 0]);
      return (s) => {
        const i = [s(0), s(1), s(2)][s.at] > 0.25 ? s.at : Math.max(0, s.at - 1);
        a.forEach((p, j) => {
          p.visible = i === j;
        });
        say.text(['平直', '全部平滑', `夾角小於 ${k.v.angle}° 才平滑`][i]);
      };
    },
  },
  'uv-unwrap': {
    steps: ['沿著接縫剪開', '攤平成紙箱展開圖', '在展開圖上畫畫', '折回去，圖就在模型上'],
    secs: [1.6, 2.6, 1.8, 2.4],
    look: [22, 40, 7.4],
    aim: [0, 0.6, 0],
    legend: [[1, '接縫']],
    build(k) {
      k.floor();
      const c = 1.1;
      const tex = k.canvas(512, 384, (g) => {
        g.fillStyle = '#efe2c4';
        g.fillRect(0, 0, 512, 384);
        const q = 128;
        const at: [number, number, string][] = [
          [1, 0, '#d8604a'],
          [0, 1, '#4f8f86'],
          [1, 1, '#e8b04b'],
          [2, 1, '#4f8f86'],
          [3, 1, '#7566a8'],
          [1, 2, '#c8b38a'],
        ];
        at.forEach(([x, y, col], i) => {
          g.fillStyle = col;
          g.fillRect(x * q, y * q, q, q);
          g.fillStyle = '#fff8e8';
          for (const [dx, dy] of (
            [
              [[0.5, 0.5]],
              [
                [0.28, 0.28],
                [0.72, 0.72],
              ],
              [
                [0.25, 0.25],
                [0.5, 0.5],
                [0.75, 0.75],
              ],
              [
                [0.28, 0.28],
                [0.72, 0.28],
                [0.28, 0.72],
                [0.72, 0.72],
              ],
              [
                [0.25, 0.25],
                [0.75, 0.25],
                [0.5, 0.5],
                [0.25, 0.75],
                [0.75, 0.75],
              ],
              [
                [0.28, 0.2],
                [0.72, 0.2],
                [0.28, 0.5],
                [0.72, 0.5],
                [0.28, 0.8],
                [0.72, 0.8],
              ],
            ] as [number, number][][]
          )[i]) {
            g.beginPath();
            g.arc((x + dx) * q, (y + dy) * q, 11, 0, TAU);
            g.fill();
          }
        });
      });
      const plain = k.mat('#cbd3df', { side: DoubleSide });
      const painted = k.mat('#ffffff', { map: tex, side: DoubleSide });
      const cell =
        (x: number, y: number) =>
        (_: number, i: number): readonly [number, number] => {
          const [a, b] = CORNER[i];
          return [(x + a) / 4, 1 - (y + 1 - b) / 3];
        };
      const sheet = (g: ReturnType<typeof k.group>, x: number, y: number) => {
        const m: Poly = {
          p: [
            [-c / 2, 0, 0],
            [c / 2, 0, 0],
            [c / 2, 0, -c],
            [-c / 2, 0, -c],
          ],
          f: [{ v: [0, 1, 2, 3], tag: 0 }],
        };
        const p = k.poly({ material: plain }, g);
        p.set(m, { uv: cell(x, y) });
        return p;
      };
      const all = k.group();
      /* 底（中間那一格）不動，其他四面從四個邊往上折，蓋子接在後面 */
      const base = k.group(all);
      base.position.set(0, 0.02, c / 2);
      const parts = [sheet(base, 1, 1)];
      const back = k.group(all);
      back.position.set(0, 0.02, -c / 2);
      parts.push(sheet(back, 1, 0));
      const front = k.group(all);
      front.position.set(0, 0.02, c / 2);
      const f1 = k.group(front);
      f1.rotation.y = Math.PI;
      const fp = k.poly({ material: plain }, f1);
      fp.set(
        {
          p: [
            [-c / 2, 0, 0],
            [c / 2, 0, 0],
            [c / 2, 0, -c],
            [-c / 2, 0, -c],
          ],
          f: [{ v: [0, 1, 2, 3], tag: 0 }],
        },
        {
          uv: (_, i) => {
            const [a, b] = CORNER[i];
            return [(1 + 1 - a) / 4, 1 - (2 + b) / 3];
          },
        },
      );
      parts.push(fp);
      const side = (dir: 1 | -1) => {
        const h = k.group(all);
        h.position.set((dir * c) / 2, 0.02, 0);
        const p = k.poly({ material: plain }, h);
        const x0 = dir > 0 ? 0 : -c;
        p.set(
          {
            p: [
              [x0, 0, c / 2],
              [x0 + c, 0, c / 2],
              [x0 + c, 0, -c / 2],
              [x0, 0, -c / 2],
            ],
            f: [{ v: [0, 1, 2, 3], tag: 0 }],
          },
          { uv: cell(dir > 0 ? 2 : 0, 1) },
        );
        parts.push(p);
        return h;
      };
      const [right, left] = [side(1), side(-1)];
      const far = k.group(right);
      far.position.x = c;
      const top = k.poly({ material: plain }, far);
      top.set(
        {
          p: [
            [0, 0, c / 2],
            [c, 0, c / 2],
            [c, 0, -c / 2],
            [0, 0, -c / 2],
          ],
          f: [{ v: [0, 1, 2, 3], tag: 0 }],
        },
        { uv: cell(3, 1) },
      );
      parts.push(top);
      const seam = k.lines(INK[1], 6);
      const [h, o] = [c / 2, 0.02];
      seam.set([
        [-h, o, h],
        [-h, o + c, h],
        [h, o, h],
        [h, o + c, h],
        [h, o, -h],
        [h, o + c, -h],
        [-h, o, -h],
        [-h, o + c, -h],
        [-h, o + c, h],
        [h, o + c, h],
        [-h, o + c, -h],
        [h, o + c, -h],
        [-h, o + c, h],
        [-h, o + c, -h],
      ]);
      return (s) => {
        const fold = 1 - s(1) + s(3);
        const a = fold * (Math.PI / 2);
        back.rotation.x = a;
        front.rotation.x = -a;
        right.rotation.z = a;
        left.rotation.z = -a;
        far.rotation.z = a;
        seam.visible = s.at === 0;
        seam.opacity(s(0));
        const m = s.at > 2 || s(2) > 0.4 ? painted : plain;
        for (const p of parts) p.obj.material = m;
      };
    },
  },
  'uv-packing': {
    steps: ['散開的展開圖，浪費空間', '轉一轉、排緊', '留一點間距，免得滲色'],
    look: [0, 0, 5.6],
    aim: [0, 1, 0],
    legend: [[2, '一塊一塊的展開圖']],
    build(k) {
      const S = 2.3;
      const frame = k.lines(WHITE, 3);
      const o: V3 = [-S / 2, 1 - S / 2, 0];
      frame.path([o, add(o, [S, 0, 0]), add(o, [S, S, 0]), add(o, [0, S, 0])], true);
      const back = k.still(card(S, S, 1 - S / 2), { bare: true, colors: { 0: '#141a24' } });
      back.obj.position.z = -0.02;
      /* 排好的位置：左下角與大小（佔整張幾成）、散開時的中心、縮放、轉幾度 */
      const t: [number, number, number, number, number, number, number, number][] = [
        [0, 0, 0.5, 0.62, 0.24, 0.7, 0.55, 20],
        [0.5, 0, 0.5, 0.34, 0.72, 0.84, 0.55, -14],
        [0.5, 0.34, 0.28, 0.28, 0.82, 0.5, 0.55, 40],
        [0.78, 0.34, 0.22, 0.28, 0.14, 0.18, 0.55, 8],
        [0, 0.62, 0.36, 0.38, 0.5, 0.42, 0.55, -30],
        [0.36, 0.62, 0.34, 0.38, 0.45, 0.12, 0.55, 12],
        [0.7, 0.62, 0.3, 0.38, 0.8, 0.16, 0.55, -22],
      ];
      const col = [INK[2], INK[1], INK[5], INK[4], '#e88aa8', '#7fd1c6', '#c9b37e'];
      const made = t.map((_, i) =>
        k.poly({ colors: { 0: col[i] }, wire: '#141a24', wireWidth: 2 }),
      );
      const say = k.label('', [0, 2.42, 0]);
      const gap = k.v.gap / 512;
      return (s) => {
        let used = 0;
        t.forEach(([x, y, w, h, cx, cy, z, a], i) => {
          const e = clamp(s.lin(1) * 1.5 - i * 0.07);
          const q = e * e * (3 - 2 * e);
          const g = gap * s(2) + 0.002;
          const kk = lerp(z, 1, q);
          const [ww, hh] = [Math.max(0.02, w * kk - g * 2), Math.max(0.02, h * kk - g * 2)];
          used += ww * hh;
          const c: V3 = [
            lerp(cx, x + w / 2, q) * S + o[0],
            lerp(cy, y + h / 2, q) * S + o[1],
            0.01,
          ];
          const r = lerp(a, 0, q) * DEG;
          made[i].set({
            p: CORNER.map(([u, v]) => {
              const [px, py] = [(u - 0.5) * ww * S, (v - 0.5) * hh * S];
              return add(c, [
                px * Math.cos(r) - py * Math.sin(r),
                px * Math.sin(r) + py * Math.cos(r),
                0,
              ]);
            }),
            f: [{ v: [0, 1, 2, 3], tag: 0 }],
          });
        });
        say.text(`用掉 ${Math.round(used * 100)}% 的貼圖`);
      };
    },
  },
  'texel-density': {
    steps: ['同樣一張圖，大牆糊、小箱細', '統一成一樣的密度'],
    secs: [2.2, 3],
    look: [18, 14, 6.6],
    aim: [0, 0.95, 0],
    build(k) {
      k.floor();
      const tex = k.canvas(256, 256, (c) => checker(c, 4, '#f1ead9', '#5b7fa6', false));
      const mat = k.mat('#ffffff', { map: tex });
      const wall = k.poly({ material: mat });
      const crate = k.poly({ material: mat });
      const W = box(3.2, 2, 0.14);
      const C = box(0.7, 0.7, 0.7);
      wall.obj.position.z = -0.8;
      crate.obj.position.set(0.7, 0, 0.6);
      const say = k.label('', [0, 2.3, -0.8]);
      const say2 = k.label('', [0.7, 1, 0.6]);
      const uv =
        (m: Poly, d: number) =>
        (f: number, i: number): readonly [number, number] => {
          const n = normalOf(m, m.f[f]);
          const p = m.p[m.f[f].v[i]];
          const [a, b] =
            Math.abs(n[0]) > 0.5
              ? [p[2], p[1]]
              : Math.abs(n[1]) > 0.5
                ? [p[0], p[2]]
                : [p[0], p[1]];
          return [a * d, b * d];
        };
      const goal = k.v.px;
      return (s) => {
        const a = lerp(80, goal, s(1));
        const b = lerp(366, goal, s(1));
        wall.set(W, { uv: uv(W, a / 256) });
        crate.set(C, { uv: uv(C, b / 256) });
        say.text(`每公尺 ${Math.round(a)} px`);
        say2.text(`每公尺 ${Math.round(b)} px`);
      };
    },
  },
  'material-slot': {
    steps: ['整把劍只有一種材質', '選好哪些面歸哪一格', '同一個模型，三種材質'],
    look: [16, 6, 6],
    aim: [0, 1.2, 0],
    legend: [
      [2, '1 號：刀身'],
      [1, '2 號：護手'],
      [4, '3 號：握把'],
    ],
    build(k) {
      const env = k.env('#dfe8f5', '#30353f', [
        { at: [-6, 7, 5], r: 2.4, color: '#ffffff', power: 9 },
        { at: [7, 3, 4], r: 1.6, color: '#ffe2b8', power: 6 },
      ]);
      const blade = join(
        slab(
          [
            [-0.2, 0.75],
            [0, 0.75],
            [0, 2.7],
            [-0.18, 2.3],
          ],
          0.001,
        ),
        slab(
          [
            [0, 0.75],
            [0.2, 0.75],
            [0.18, 2.3],
            [0, 2.7],
          ],
          0.001,
        ),
      );
      const fat = map(blade, ([x, y, z]) => [x, y, z * lerp(140, 10, clamp(Math.abs(x) / 0.2))]);
      const guard = move(bevelBox(1.1, 0.16, 0.24, 0.05, 2, 0), [0, 0.6, 0]);
      const grip = move(cylinder(0.085, 0.52, 14, 6), [0, 0.1, 0]);
      const knob = move(sphere(0.15, 14, 10), [0, 0.02, 0]);
      const parts: [Poly, Tag, string, number, number][] = [
        [fat, 2, '#dfe6ee', 1, 0.18],
        [join(guard, knob), 1, '#e0b04c', 1, 0.3],
        [grip, 4, '#6b3f2a', 0, 0.8],
      ];
      const made = parts.map(([m, tag, c, metal, rough]) => {
        const f =
          tag === 4
            ? map(m, ([x, y, z]) => [
                x * (1 + 0.1 * Math.sin(y * 60)),
                y,
                z * (1 + 0.1 * Math.sin(y * 60)),
              ])
            : m;
        return {
          a: k.still(m),
          b: k.still(tagAll(m, tag)),
          c: k.still(f, {
            bare: true,
            smooth: 40,
            material: k.mat(c, {
              metalness: metal,
              roughness: rough,
              envMap: env,
              envMapIntensity: 1.1,
            }),
          }),
        };
      });
      return (s) => {
        made.forEach((p, i) => {
          const picked = s.lin(1) * 3.2 > i;
          p.a.visible = s.at < 2 && !picked;
          p.b.visible = s.at < 2 && picked;
          p.c.visible = s.at === 2;
        });
      };
    },
  },
  pbr: {
    steps: ['粗糙度：從鏡面到霧面', '金屬度：塑膠變金屬', '你設定的這一顆'],
    look: [0, 6, 7],
    aim: [0, 1, 0],
    wire: false,
    build(k) {
      const env = k.env('#cfe0f5', '#3a332e', [
        { at: [-7, 6, 6], r: 2.2, color: '#ffffff', power: 14 },
        { at: [8, 2, 3], r: 1.4, color: '#ffc98a', power: 8 },
        { at: [0, 9, -6], r: 3, color: '#9ec5ff', power: 4 },
      ]);
      const ball = new SphereGeometry(0.36, 40, 28);
      const row = (metal: number, y: number) =>
        list(5).map((i) => {
          const m = k.mesh(
            ball,
            k.mat(metal ? '#e3b45c' : '#c8413a', {
              metalness: metal,
              roughness: 0.04 + i * 0.235,
              envMap: env,
            }),
          );
          m.position.set((i - 2) * 0.86, y, 0);
          return m;
        });
      const [a, b] = [row(0, 1.5), row(1, 0.5)];
      const l = [
        k.label('光滑', [-1.72, 2.12, 0]),
        k.label('粗糙', [1.72, 2.12, 0]),
        k.label('非金屬', [-2.75, 1.5, 0]),
        k.label('金屬', [-2.68, 0.5, 0]),
      ];
      const mine = k.mesh(
        new SphereGeometry(1, 56, 40),
        k.mat('#6f9fc4', { metalness: k.v.metal / 100, roughness: k.v.rough / 100, envMap: env }),
      );
      mine.position.y = 1;
      return (s) => {
        const show = 1 - s(2);
        a.forEach((m, i) => {
          m.scale.setScalar(Math.max(0.001, clamp(s.lin(0) * 6 - i) * show));
        });
        b.forEach((m, i) => {
          m.scale.setScalar(Math.max(0.001, clamp(s.lin(1) * 6 - i) * show));
        });
        l.forEach((x, i) => {
          x.opacity((i < 3 ? s(0) : s(1)) * show);
        });
        mine.scale.setScalar(Math.max(0.001, s(2)));
      };
    },
  },
  tiling: {
    steps: ['一塊貼圖', '直接重複：看得到接縫', '四邊接得起來的版本'],
    look: [0, 38, 6.8],
    aim: [0, 0.2, 0],
    legend: [[3, '接縫']],
    build(k) {
      const draw = (seamless: boolean) =>
        k.canvas(256, 256, (c) => {
          c.fillStyle = '#6d7b5c';
          c.fillRect(0, 0, 256, 256);
          if (!seamless) {
            const g = c.createLinearGradient(0, 0, 256, 256);
            g.addColorStop(0, 'rgba(255,255,220,.35)');
            g.addColorStop(1, 'rgba(10,20,10,.4)');
            c.fillStyle = g;
            c.fillRect(0, 0, 256, 256);
          }
          for (let i = 0; i < 46; i++) {
            const [x, y, r] = [rnd(i) * 256, rnd(i + 0.4) * 256, 12 + rnd(i * 2.3) * 17];
            const v = 120 + rnd(i * 7.7) * 80;
            const off = seamless ? [-256, 0, 256] : [0];
            for (const dx of off)
              for (const dy of off) {
                c.fillStyle = `rgb(${v},${v * 0.98},${v * 0.9})`;
                c.strokeStyle = 'rgba(30,36,28,.6)';
                c.lineWidth = 3;
                c.beginPath();
                c.ellipse(x + dx, y + dy, r, r * 0.74, i, 0, TAU);
                c.fill();
                c.stroke();
              }
          }
        });
      const [bad, good] = [draw(false), draw(true)].map((map) =>
        k.mat('#ffffff', { map, side: DoubleSide }),
      );
      const n = Math.round(k.v.repeat);
      const m = plane(3.4, 3.4, n, n);
      const p = k.poly({ material: bad, wire: INK[3], wireWidth: 2.4 });
      return (s) => {
        const one = lerp(1, n, s(1));
        const shown: Poly = {
          p: m.p,
          f: m.f.filter((_, i) => {
            const [x, y] = [i % n, Math.floor(i / n)];
            const mid = Math.floor((n - 1) / 2);
            return Math.max(Math.abs(x - mid), Math.abs(y - mid)) <= one - 1 + 0.01;
          }),
        };
        p.set(shown, {
          uv: (_, i) =>
            [
              [0, 1],
              [0, 0],
              [1, 0],
              [1, 1],
            ][i] as [number, number],
        });
        const fixed = s.at === 2 && s(2) > 0.35;
        p.obj.material = fixed ? good : bad;
        if (p.wire) p.wire.opacity(fixed ? 0 : 0.9);
      };
    },
  },
  'normal-map': {
    steps: ['完全平的牆', '貼上法線貼圖', '光一動，凹凸就出來'],
    secs: [1.6, 1.8, 3.4],
    look: [26, 6, 5.8],
    aim: [0, 1, 0],
    wire: false,
    build(k) {
      k.dark(0.35);
      const H = brick(8);
      const nm = k.normals(256, H, 5);
      const mat = new MeshStandardMaterial({
        color: '#b5694a',
        roughness: 0.7,
        normalMap: nm,
        normalScale: new Vector2(0, 0),
      });
      const m = card(2.7, 2.1);
      k.poly({ material: mat, wireWidth: 3, wire: WHITE }).set(m, {
        uv: flatUv(move(m, [0, -1.05, 0]), 2.7, 2.1),
      });
      const lamp = new PointLight('#fff1da', 14, 0, 2);
      k.add(lamp);
      const bulb = k.mesh(
        new SphereGeometry(0.06, 16, 12),
        new MeshBasicMaterial({ color: '#ffe9b8' }),
      );
      return (s) => {
        const v = (k.v.strong / 100) * s(1);
        mat.normalScale.set(v, v);
        const a = s.t * 1.3;
        lamp.position.set(Math.cos(a) * 1.35, 1.05 + Math.sin(a) * 0.8, 0.8);
        bulb.position.copy(lamp.position);
      };
    },
  },
  baking: {
    steps: ['左邊細緻、右邊簡單', '把細節投影過去', '簡單的模型看起來一樣細'],
    secs: [1.8, 3, 1.8],
    look: [0, 14, 6.8],
    aim: [0, 1, 0],
    legend: [[1, '投影的光線']],
    build(k) {
      const n = 64;
      const bump = (u: number, v: number) => {
        const [x, y] = [u * 2 - 1, v * 2 - 1];
        const d = Math.hypot(x, y);
        const rim = Math.exp(-(((d - 0.72) / 0.07) ** 2)) * 0.8;
        const star = clamp((0.42 + 0.14 * Math.cos(Math.atan2(x, y) * 5) - d) * 9);
        const bolt = [0, 1, 2, 3].reduce((s, i) => {
          const a = (i / 4) * TAU + TAU / 8;
          return (
            s + clamp((0.09 - Math.hypot(x - Math.cos(a) * 1.18, y - Math.sin(a) * 1.18)) * 16)
          );
        }, 0);
        return clamp(rim + star * 0.75 + bolt * 0.7);
      };
      const g = plane(1.9, 1.9, n, n);
      const hi = map(g, ([x, , z]) => [x, 1 - z, bump(x / 1.9 + 0.5, 0.5 - z / 1.9) * 0.14]);
      const a = k.still(hi, {
        colors: { 0: '#aebccd' },
        metal: 0.4,
        rough: 0.45,
        smooth: true,
        wireWidth: 0.7,
      });
      a.obj.position.x = -1.3;
      const mat = new MeshStandardMaterial({
        color: '#aebccd',
        metalness: 0.4,
        roughness: 0.45,
        normalMap: k.normals(256, bump, 9),
        normalScale: new Vector2(0, 0),
      });
      const low = card(1.9, 1.9, 0.05);
      const b = k.poly({ material: mat, wire: INK[2], wireWidth: 3 });
      b.obj.position.x = 1.3;
      b.set(low, { uv: flatUv(move(low, [0, -1, 0]), 1.9, 1.9) });
      const rays = k.lines(INK[1], 2);
      k.label('8,192 個三角形', [-1.3, 2.25, 0]);
      k.label('2 個三角形', [1.3, 2.25, 0]);
      const scan = k.lines(INK[1], 5);
      return (s) => {
        const y = lerp(1.95, 0.05, s.lin(1));
        rays.set(
          s.at === 1
            ? list(9).flatMap((i): V3[] => {
                const x = -0.85 + i * 0.2125;
                return [
                  [x - 1.3, y, 0.1],
                  [x + 1.3, y, 0.02],
                ];
              })
            : [],
        );
        rays.opacity(0.6);
        scan.set(
          s.at === 1
            ? [
                [0.35, y, 0.02],
                [2.25, y, 0.02],
              ]
            : [],
        );
        mat.normalScale.setScalar(s(1) * 1);
        for (const l of [a, b]) if (l.wire) l.wire.opacity(1 - s(2));
      };
    },
  },
  'alpha-cutout': {
    steps: ['貼圖貼在整張卡片上', '透明的地方剪掉', '多擺幾張就是一叢'],
    look: [24, 14, 6.4],
    aim: [0, 0.95, 0],
    wire: false,
    build(k) {
      k.floor();
      const tex = k.canvas(
        256,
        256,
        (c) => {
          c.clearRect(0, 0, 256, 256);
          for (let i = 0; i < 11; i++) {
            const a = lerp(-1.05, 1.05, i / 10);
            const long = 150 + rnd(i) * 85;
            c.strokeStyle = `hsl(${92 + rnd(i * 3) * 30} 45% ${28 + rnd(i * 5) * 20}%)`;
            c.lineWidth = 9;
            c.lineCap = 'round';
            c.beginPath();
            c.moveTo(128, 256);
            c.quadraticCurveTo(
              128 + Math.sin(a) * 40,
              256 - long * 0.6,
              128 + Math.sin(a) * long * 0.75,
              256 - Math.cos(a) * long,
            );
            c.stroke();
            for (let j = 2; j < 7; j++) {
              const t = j / 7;
              const u = 1 - t;
              const x =
                u * u * 128 +
                2 * u * t * (128 + Math.sin(a) * 40) +
                t * t * (128 + Math.sin(a) * long * 0.75);
              const y =
                u * u * 256 + 2 * u * t * (256 - long * 0.6) + t * t * (256 - Math.cos(a) * long);
              c.fillStyle = c.strokeStyle;
              c.beginPath();
              c.ellipse(
                x,
                y,
                17 * (1.1 - t * 0.6),
                6,
                a + (j % 2 ? 0.8 : -0.8) + Math.PI / 2,
                0,
                TAU,
              );
              c.fill();
            }
          }
        },
        { repeat: false },
      );
      const uni = { map: { value: tex }, cut: { value: 0 } };
      const mat = k.shader(
        uni,
        'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
        `uniform sampler2D map; uniform float cut; varying vec2 u;
         void main(){ vec4 c = texture2D(map,u); if(c.a < cut) discard;
         vec3 paper = vec3(.86,.84,.78); gl_FragColor = vec4(mix(paper, c.rgb, smoothstep(.2,.6,c.a)) , 1.);
         #include <colorspace_fragment>
         }`,
        { side: DoubleSide },
      );
      const m = card(1.7, 1.7);
      const all = list(5).map((i) => {
        const p = k.poly({ material: mat, wire: WHITE, wireWidth: 2 });
        p.set(m, { uv: (_, j) => CORNER[j] });
        p.obj.rotation.y = i < 3 ? (i * Math.PI) / 3 : 0.5 + i;
        return p;
      });
      return (s) => {
        uni.cut.value = s(1) > 0.35 ? 0.5 : 0;
        all.forEach((p, i) => {
          p.visible = i === 0 || s.lin(2) * 5 > i;
          if (i > 2) p.obj.position.set(i === 3 ? 0.95 : -0.9, 0, i === 3 ? 0.4 : 0.5);
          if (i > 2) p.obj.scale.setScalar(0.72);
        });
      };
    },
  },
};

/** 燈光示範共用：一張地板、一面牆、一個主角 */
export const LIGHTING: Demos = {
  'light-types': {
    steps: [
      '點光：燈泡，往四面八方',
      '聚光：手電筒，一個圓錐',
      '平行光：太陽，方向都一樣',
      '面光：窗戶，柔和一大片',
    ],
    look: [24, 20, 7.2],
    aim: [0, 0.9, 0],
    wire: false,
    build(k) {
      k.dark(0.18);
      const floor = plane(5.4, 4.6, 1, 1);
      k.still(floor, { bare: true, prop: true, colors: { 0: '#a9b2c0' }, rough: 0.85 });
      k.still(
        map(card(5.4, 3), ([x, y]) => [x, y, -2.3]),
        { bare: true, prop: true, colors: { 0: '#a9b2c0' }, rough: 0.85 },
      );
      k.still(pawn(32), { bare: true, smooth: 40, colors: { 0: '#e6e2da' }, rough: 0.5 });
      const at: V3 = [-1.3, 2.3, 1.1];
      const point = new PointLight('#ffdca8', 26);
      const spot = new SpotLight('#ffffff', 90, 0, 0.36, 0.25);
      const sun = new DirectionalLight('#fff4dd', 2.6);
      for (const l of [point, spot, sun]) {
        l.position.set(...at);
        k.add(l);
      }
      /* 面光用四盞散開的小燈湊出來：影子的邊緣一樣柔 */
      const area = [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].map(([a, b]) => {
        const l = new PointLight('#cfe4ff', 8);
        l.position.set(at[0] + 0.39 * a - 0.25 * b, at[1] + 0.5 * b, at[2] + 0.46 * a + 0.22 * b);
        return k.add(l);
      });
      spot.target.position.set(0, 0.7, 0);
      k.add(spot.target);
      sun.target.position.set(0, 0.7, 0);
      k.add(sun.target);
      const bulb = k.mesh(
        new SphereGeometry(0.09, 16, 12),
        new MeshBasicMaterial({ color: '#ffe2ae' }),
      );
      bulb.position.set(...at);
      const beam = k.lines('#ffd68a', 2.5);
      const say = k.label('', [0, 2.75, 0]);
      const goal: V3 = [0, 0.7, 0];
      const d = mul(add(goal, mul(at, -1)), 0.55);
      return (s) => {
        [point, spot, sun].forEach((l, i) => {
          l.visible = s.at === i;
        });
        const g = 0.6 + 0.4 * s(s.at);
        point.intensity = 26 * g;
        spot.intensity = 90 * g;
        sun.intensity = 2.6 * g;
        for (const l of area) l.intensity = s.at === 3 ? 8 * g : 0;
        bulb.visible = s.at < 2;
        const cone8 = list(8).map((i): V3 => {
          const a = (i / 8) * TAU;
          const u: V3 = [0.65, 0, 0.76];
          const v: V3 = [-0.42, 0.83, 0.36];
          return add(add(at, d), add(mul(u, Math.cos(a) * 0.42), mul(v, Math.sin(a) * 0.42)));
        });
        const sq = [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ].map(
          ([a, b]): V3 =>
            add(at, add(mul([0.65, 0, 0.76], a * 0.6), mul([-0.42, 0.83, 0.36], b * 0.6))),
        );
        beam.set(
          s.at === 0
            ? list(12).flatMap((i): V3[] => {
                const a = (i / 12) * TAU;
                const u: V3 = [Math.cos(a), Math.sin(a), 0.2];
                return [add(at, mul(u, 0.16)), add(at, mul(u, 0.4))];
              })
            : s.at === 1
              ? cone8.flatMap((p, i) =>
                  i % 2 ? [p, cone8[(i + 1) % 8]] : [at, p, p, cone8[i + 1]],
                )
              : s.at === 2
                ? list(5).flatMap((i): V3[] => {
                    const o = add(at, [(i - 2) * 0.42, (i % 2) * 0.2, 0]);
                    return [o, add(o, d)];
                  })
                : sq.flatMap((p, i) => [p, sq[(i + 1) % 4], p, add(p, mul(d, 0.4))]),
        );
        say.text(['點光', '聚光', '平行光', '面光'][s.at]);
      };
    },
  },
  'three-point': {
    steps: ['主光：決定明暗', '補光：讓暗部看得到', '輪廓光：和背景分開'],
    look: [0, 10, 6.6],
    aim: [0, 1, 0],
    wire: false,
    legend: [
      [1, '主光'],
      [2, '補光'],
      [4, '輪廓光'],
    ],
    build(k) {
      k.dark(0.05);
      k.still(plane(5, 5), { bare: true, prop: true, colors: { 0: '#59627a' }, rough: 0.9 });
      const bust = join(
        lathe(
          [
            [0, 0],
            [0.55, 0],
            [0.55, 0.12],
            [0.3, 0.22],
            [0.3, 0.4],
            [0.8, 0.62],
            [0.72, 0.86],
            [0.26, 1.02],
            [0.24, 1.2],
            [0, 1.2],
          ],
          32,
        ),
        map(quadSphere(1, 10), ([x, y, z]) => [x * 0.38, y * 0.5 + 1.62, z * 0.44 + 0.03]),
        map(cone(0.09, 0.24, 10), ([x, y, z]) => [x, z * 0.9 + 1.56 - y * 0.1, y * 0.5 + 0.42]),
      );
      k.still(bust, { bare: true, smooth: 50, colors: { 0: '#dcd6cb' }, rough: 0.55 });
      const spec: [string, V3, number, string][] = [
        ['主光', [-1.9, 2.4, 1.4], 60, INK[1]],
        ['補光', [2, 1.5, 1.3], 60 * (k.v.fill / 100), INK[2]],
        ['輪廓光', [1.4, 2.7, -2.1], 70, INK[4]],
      ];
      const lamps = spec.map(([name, at, power, c], i) => {
        const l = new SpotLight(['#ffe6c4', '#c4dcff', '#e2d4ff'][i], 0, 0, 0.6, 0.6);
        l.position.set(...at);
        l.target.position.set(0, 1.2, 0);
        k.add(l);
        k.add(l.target);
        const b = k.mesh(new SphereGeometry(0.09, 14, 10), new MeshBasicMaterial({ color: c }));
        b.position.set(...at);
        const line = k.lines(c, 2);
        line.set([at, mix(at, [0, 1.3, 0], 0.55)]);
        const t = k.label(name, add(at, [0, 0.28, 0]), { color: c });
        return { l, b, line, t, power };
      });
      return (s) => {
        lamps.forEach((x, i) => {
          x.l.intensity = x.power * s(i);
          x.line.opacity(s(i) * 0.8);
          x.t.opacity(s(i));
          x.b.scale.setScalar(Math.max(0.001, s(i)));
        });
      };
    },
  },
  hdri: {
    steps: ['沒有環境：金屬一片黑', '放進一張全景圖', '換一張，光和倒影都變'],
    secs: [1.8, 2.6, 2.6],
    look: [0, 8, 6.2],
    aim: [0, 0.95, 0],
    wire: false,
    build(k) {
      k.dark(0.12);
      const day = {
        sky: '#9cc7f0',
        ground: '#6d7f58',
        lamps: [{ at: [-7, 8, 6] as V3, r: 1.6, color: '#fff6e0', power: 40 }],
      };
      const night = {
        sky: '#2a1d4d',
        ground: '#1a0f14',
        lamps: [
          { at: [-8, 1.5, 5] as V3, r: 1.4, color: '#ff8b3d', power: 26 },
          { at: [8, 2, 4] as V3, r: 1.7, color: '#4f7dff', power: 22 },
          { at: [0, 6, -8] as V3, r: 1.8, color: '#ff4f9a', power: 12 },
        ],
      };
      const [a, b] = [day, night].map((e) => k.env(e.sky, e.ground, e.lamps));
      const mats = [
        k.mat('#ffffff', { metalness: 1, roughness: 0.03 }),
        k.mat('#d8d2c8', { metalness: 0, roughness: 0.75 }),
      ];
      const g = new SphereGeometry(0.72, 48, 32);
      [-0.85, 0.85].forEach((x, i) => {
        k.mesh(g, mats[i]).position.set(x, 0.95, 0);
      });
      k.label('金屬', [-0.85, -0.05, 0]);
      k.label('石膏', [0.85, -0.05, 0]);
      const say = k.label('', [0, 2.15, 0]);
      const back = k.scene;
      return (s) => {
        const env = s.at === 0 ? null : s.at === 1 ? a : b;
        for (const m of mats) {
          if (m.envMap !== env) {
            m.envMap = env;
            m.needsUpdate = true;
          }
          m.envMapIntensity = s.at === 0 ? 0 : 0.2 + 0.8 * s(s.at);
          m.envMapRotation.y = s.t * 0.5;
        }
        back.background = env;
        back.backgroundBlurriness = 0.35;
        back.backgroundRotation.y = s.t * 0.5;
        say.text(['沒有環境', '白天的草地', '夜晚的霓虹'][s.at]);
      };
    },
  },
  'ambient-occlusion': {
    steps: ['沒有遮蔽：東西像飄著', '角落和縫隙變暗', '只看遮蔽的那一層'],
    shot: 3.9,
    look: [32, 28, 6.8],
    aim: [0, 0.6, 0],
    wire: false,
    build(k) {
      const boxes: [V3, V3][] = [
        [
          [-0.5, 0.45, -0.3],
          [0.5, 0.45, 0.5],
        ],
        [
          [0.62, 0.3, 0.15],
          [0.4, 0.3, 0.4],
        ],
        [
          [-0.42, 1.12, -0.28],
          [0.3, 0.22, 0.3],
        ],
        [
          [-0.1, 0.15, 0.75],
          [0.35, 0.15, 0.2],
        ],
        [
          [0, 1.5, -1.85],
          [2.4, 1.5, 0.1],
        ],
      ];
      const field = (p: V3) => {
        let d = p[1];
        for (const [c, h] of boxes) {
          const q = [0, 1, 2].map((i) => Math.abs(p[i] - c[i]) - h[i]);
          d = Math.min(
            d,
            Math.hypot(Math.max(q[0], 0), Math.max(q[1], 0), Math.max(q[2], 0)) +
              Math.min(Math.max(...q), 0),
          );
        }
        return d;
      };
      const fine = 0.1;
      const cube = ([c, h]: [V3, V3]) =>
        map(
          box(
            h[0] * 2,
            h[1] * 2,
            h[2] * 2,
            ...(h.map((v) => Math.max(1, Math.round((v * 2) / fine))) as [number, number, number]),
          ),
          ([x, y, z]) => [x + c[0], y + c[1] - h[1], z + c[2]],
        );
      const m = join(plane(4.8, 3.6, 48, 36), ...boxes.map(cube));
      /* 每一面的四角各算一次，稜邊兩側才不會互相糊到 */
      const cache = new Map<string, number>();
      const occ = (v: number, f: number) => {
        const n = normalOf(m, m.f[f]);
        const key = `${v}:${n.map((x) => Math.round(x))}`;
        const old = cache.get(key);
        if (old !== undefined) return old;
        const p = add(mix(m.p[v], centerOf(m, m.f[f]), 0.04), mul(n, 0.002));
        let o = 0;
        for (let i = 1; i <= 6; i++) {
          const d = i * 0.085;
          o += Math.max(0, d - field(add(p, mul(n, d)))) / 1.45 ** i;
        }
        const val = clamp(1 - o * 5.2, 0.12, 1);
        cache.set(key, val);
        return val;
      };
      const body = k.poly({ bare: false, wireWidth: 0.8 });
      const only = k.poly({ bare: true, material: new MeshBasicMaterial({ vertexColors: true }) });
      only.set(m, {
        paint: (v, f) => {
          const o = occ(v, f);
          return [o, o, o];
        },
      });
      let old = -1;
      return (s) => {
        const w = s(1) * (k.v.strong / 100);
        if (Math.abs(w - old) > 0.02 || (w !== old && (s(1) === 1 || s(1) === 0))) {
          old = w;
          body.set(m, {
            paint: (v, f) => {
              const o = lerp(1, occ(v, f), w) * 0.62;
              return [o, o * 0.98, o * 0.94];
            },
          });
        }
        only.visible = s.at === 2 && s(2) > 0.3;
        body.visible = !only.visible;
      };
    },
  },
  'focal-length': {
    steps: ['廣角：近的特別大', '一般：接近眼睛看到的', '望遠：前後壓在一起'],
    look: [16, 14, 6.4],
    aim: [0, 0.9, 0],
    fit: false,
    build(k) {
      k.floor(8);
      const p = k.still(pawn(28), { colors: { 0: INK[1] }, smooth: 40, bare: true });
      p.obj.position.z = 0.4;
      list(4).forEach((i) => {
        for (const x of [-1.6, 1.6]) {
          const c = k.still(
            join(
              box(0.5, 0.2, 0.5),
              move(cylinder(0.17, 1.7, 14), [0, 0.2, 0]),
              move(box(0.5, 0.2, 0.5), [0, 1.9, 0]),
            ),
          );
          c.obj.position.set(x, 0, 1.3 - i * 1.8);
        }
      });
      const say = k.label('', [0, 2.45, 0.4]);
      const mm = [16, 50, k.v.mm];
      return (s) => {
        const f =
          s.at === 0 ? mm[0] : s.at === 1 ? lerp(mm[0], mm[1], s(1)) : lerp(mm[1], mm[2], s(2));
        k.fov = (2 * Math.atan(12 / f) * 180) / Math.PI;
        say.text(`${Math.round(f)} mm`);
      };
    },
  },
};
export { CORNER, card, flatUv };
