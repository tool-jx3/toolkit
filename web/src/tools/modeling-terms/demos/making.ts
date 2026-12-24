/** 示範：骨架與動作、減量與輸出、3D 列印 */
import { DoubleSide, InstancedMesh, Matrix4, type Object3D } from 'three';
import { INK, type Kit, WHITE } from '../kit';
import {
  add,
  box,
  centerOf,
  clamp,
  cone,
  cylinder,
  decimate,
  edgeLines,
  join,
  lathe,
  len,
  lerp,
  map,
  mix,
  move,
  mul,
  normalOf,
  type Poly,
  quadSphere,
  retag,
  ring,
  rnd,
  rotZ,
  skin,
  sub,
  TAU,
  tagAll,
  triangulate,
  triCount,
  unit,
  type V3,
} from '../poly';
import { BOTTLE, DEG, PAWN, pawn, pop } from './basics';
import { list } from './generating';
import type { Demos } from './types';

/* ---------- 骨架 ---------- */

/** 骨頭：靠近根部最粗的八面體 */
function bone(a: V3, b: V3, fat = 0.11): Poly {
  const d = sub(b, a);
  const l = len(d);
  const n = unit(d);
  const s = unit(Math.abs(n[2]) > 0.9 ? [n[1], -n[0], 0] : [-n[1], n[0], 0]);
  const t: V3 = [n[1] * s[2] - n[2] * s[1], n[2] * s[0] - n[0] * s[2], n[0] * s[1] - n[1] * s[0]];
  const c = add(a, mul(d, 0.18));
  const w = Math.min(fat, l * 0.22);
  const p = [a, add(c, mul(s, w)), add(c, mul(t, w)), add(c, mul(s, -w)), add(c, mul(t, -w)), b];
  const m: Poly = { p, f: [] };
  for (let i = 0; i < 4; i++) {
    const [x, y] = [1 + i, 1 + ((i + 1) % 4)];
    m.f.push({ v: [0, y, x], tag: 0 }, { v: [5, x, y], tag: 0 });
  }
  return m;
}
/** 從根部往上，每一節多轉幾度（弧度，繞 Z）→ 關節的位置 */
function chain(
  root: V3,
  long: readonly number[],
  turn: readonly number[],
): { p: V3[]; a: number[] } {
  const p = [root];
  const a: number[] = [];
  let sum = 0;
  long.forEach((l, i) => {
    sum += turn[i];
    a.push(sum);
    p.push(add(p[i], [-Math.sin(sum) * l, Math.cos(sum) * l, 0]));
  });
  return { p, a };
}
const LONG = [0.72, 0.68, 0.62];
const HOME = chain([0, 0.12, 0], LONG, [0, 0, 0]);
/** 觸手的皮：一圈一圈，下粗上細 */
const SKIN: Poly = (() => {
  const rows = 26;
  return skin(
    list(rows + 1).map((i) => {
      const t = i / rows;
      return ring(lerp(0.42, 0.13, t) * (t > 0.94 ? 0.75 : 1), 0.02 + t * 2.2, 14);
    }),
    { bottom: true, top: true },
  );
})();
/** 每一點受三根骨頭影響多少；soft 是關節附近混合的範圍 */
const weights =
  (soft: number) =>
  (y: number): [number, number, number] => {
    const j = [HOME.p[1][1], HOME.p[2][1]];
    const up = j.map((v) => {
      const t = clamp((y - v) / (soft * 2) + 0.5);
      return t * t * (3 - 2 * t);
    });
    return [1 - up[0], up[0] * (1 - up[1]), up[0] * up[1]];
  };
function bendSkin(m: Poly, turn: readonly number[], soft = 0.22): Poly {
  const now = chain(HOME.p[0], LONG, turn);
  const w = weights(soft);
  return map(m, (p) => {
    const k = w(p[1]);
    let o: V3 = [0, 0, 0];
    for (let i = 0; i < 3; i++)
      o = add(o, mul(add(now.p[i], rotZ(sub(p, HOME.p[i]), now.a[i])), k[i]));
    return o;
  });
}
function bones(k: Kit, to: Object3D = k.root) {
  const b = list(3).map(() => k.poly({ colors: { 0: INK[1] }, wire: '#6b4408' }, to));
  const dots = k.dots(WHITE, 13, to);
  return (turn: readonly number[], grow = 1) => {
    const now = chain(HOME.p[0], LONG, turn);
    b.forEach((x, i) => {
      const t = clamp(grow * 3 - i);
      x.visible = t > 0.02;
      x.set(bone(now.p[i], mix(now.p[i], now.p[i + 1], Math.max(0.03, t))));
      const m = x.obj.material as { depthTest?: boolean };
      m.depthTest = false;
      x.obj.renderOrder = 4;
      if (x.wire) {
        x.wire.obj.material.depthTest = false;
        x.wire.obj.renderOrder = 5;
      }
    });
    dots.set(now.p.slice(0, Math.floor(grow * 3) + 1), true);
    return now;
  };
}

export const RIGGING: Demos = {
  armature: {
    steps: ['看好要彎的地方', '一根一根放骨頭', '骨頭有頭尾，也有上下關係'],
    legend: [[1, '骨頭']],
    look: [10, 8, 6.4],
    aim: [0, 1.1, 0],
    build(k) {
      k.floor();
      k.still(SKIN, { opacity: 0.35 });
      const draw = bones(k);
      const names = ['根部', '中段', '尾端'].map((n, i) => k.label(n, [0.95, 0.5 + i * 0.7, 0]));
      const joints = k.lines(INK[2], 3);
      joints.set(
        HOME.p.slice(1, 3).flatMap((p) => {
          const r = ring(0.46, p[1], 24);
          return r.flatMap((a, i): V3[] => [a, r[(i + 1) % 24]]);
        }),
      );
      return (s) => {
        joints.visible = s.at === 0;
        draw([0, 0, 0], s.lin(1));
        names.forEach((l, i) => {
          l.opacity(s.at === 2 ? pop(s.lin(2), i, 3) : 0);
        });
      };
    },
  },
  skinning: {
    steps: ['還沒綁定：骨頭動，皮不動', '把皮綁到骨頭上', '骨頭帶著皮一起彎'],
    legend: [
      [1, '骨頭'],
      [5, '綁好的皮'],
    ],
    look: [10, 8, 6.6],
    aim: [0, 1.1, 0],
    build(k) {
      k.floor();
      const body = k.poly({ opacity: 0.55, colors: { 0: INK[0], 1: INK[5] } });
      const draw = bones(k);
      return (s) => {
        const w =
          s.at === 0
            ? Math.sin(s.lin(0) * Math.PI)
            : s.at === 2
              ? Math.sin(s.lin(2) * TAU) * 0.8 + s(2) * 0.4
              : 0;
        const turn = [0.15 * w, 0.75 * w, 0.8 * w];
        draw(turn);
        const m = s.at === 2 ? bendSkin(SKIN, turn) : SKIN;
        const n = s.at === 0 ? 0 : s.at === 1 ? s.lin(1) * 2.4 : 9;
        body.set(retag(m, (_, i) => (SKIN.p[SKIN.f[i].v[0]][1] < n ? 1 : 0)));
      };
    },
  },
  'weight-paint': {
    steps: ['紅＝完全跟著這根骨頭', '範圍太窄：關節折斷', '慢慢過渡：彎得順'],
    secs: [2, 2.4, 2.8],
    look: [10, 8, 6.6],
    aim: [0, 1.1, 0],
    build(k) {
      k.floor();
      const body = k.poly({ wireWidth: 1 });
      const draw = bones(k);
      const heat = (w: number): readonly [number, number, number] => {
        const c: [number, number, number][] = [
          [0.02, 0.07, 0.55],
          [0.02, 0.5, 0.65],
          [0.1, 0.6, 0.12],
          [0.95, 0.62, 0.05],
          [0.85, 0.05, 0.04],
        ];
        const t = clamp(w) * 4;
        const i = Math.min(3, Math.floor(t));
        return mix(c[i], c[i + 1], t - i);
      };
      return (s) => {
        const wide = k.v.soft / 100;
        const soft = s.at < 2 ? 0.012 : lerp(0.012, Math.max(0.012, wide), clamp(s(2) * 2));
        const a = s.at === 0 ? 0 : s.at === 1 ? s(1) : 1;
        const turn = [0, 1.15 * a, 0.55 * a];
        const w = weights(soft);
        body.set(bendSkin(SKIN, turn, soft), { paint: (p) => heat(w(SKIN.p[p][1])[1]) });
        draw(turn);
      };
    },
  },
  fk: {
    steps: ['轉根部：整條跟著', '轉中段：上面跟著', '轉尾端：只有尾端動'],
    legend: [[1, '正在轉的骨頭']],
    look: [6, 6, 6.8],
    aim: [0, 1.1, 0],
    build(k) {
      k.floor();
      const body = k.poly({ opacity: 0.5 });
      const draw = bones(k);
      const arc = k.lines(INK[1], 5, k.root, true);
      return (s) => {
        const turn = [0.5 * s(0), -0.95 * s(1), 1.1 * s(2)];
        const now = draw(turn);
        body.set(bendSkin(SKIN, turn));
        const i = s.at;
        const from = (now.a[i] ?? 0) - turn[i];
        arc.path(
          list(17).map((q) => {
            const a = from + turn[i] * (q / 16);
            return add(now.p[i], [-Math.sin(a) * 0.55, Math.cos(a) * 0.55, 0]);
          }),
        );
      };
    },
  },
  ik: {
    steps: ['放一個目標', '拉目標，整條自己彎', '像腳踩在地上，身體怎麼動都不滑'],
    secs: [1.6, 3.6, 3],
    legend: [[2, '目標']],
    look: [6, 6, 6.8],
    aim: [0, 1.1, 0],
    build(k) {
      k.floor();
      const rig = k.group();
      const body = k.poly({ opacity: 0.5 }, rig);
      const goal = k.ball(0.11, INK[2]);
      const draw = bones(k, rig);
      const cross = k.lines(INK[2], 3, k.root, true);
      const solve = (at: V3): number[] => {
        const turn = [0.25, 0.35, 0.35];
        for (let r = 0; r < 14; r++)
          for (let i = 2; i >= 0; i--) {
            const c = chain(HOME.p[0], LONG, turn);
            const a = sub(c.p[3], c.p[i]);
            const b = sub(at, c.p[i]);
            let d = Math.atan2(b[1], b[0]) - Math.atan2(a[1], a[0]);
            d = Math.atan2(Math.sin(d), Math.cos(d));
            turn[i] = clamp(turn[i] + clamp(d, -0.3, 0.3), i ? -0.4 : -1.4, i ? 2 : 1.4);
          }
        return turn;
      };
      return (s) => {
        const t = s.lin(1);
        const start: V3 = [-1.1, 1.65, 0];
        const at: V3 =
          s.at === 0
            ? start
            : s.at === 1
              ? [-1.1 - 0.35 * Math.sin(t * TAU), 1.2 + 0.45 * Math.cos(t * TAU), 0]
              : start;
        /* 最後一步：根部左右晃，尾端還是釘在目標上 */
        const shake = s.at === 2 ? Math.sin(s.lin(2) * TAU * 1.5) * 0.3 : 0;
        rig.position.x = shake;
        const turn = solve(sub(at, [shake, 0, 0]));
        draw(turn);
        body.set(bendSkin(SKIN, turn));
        goal.position.set(...at);
        cross.set([
          add(at, [-0.24, 0, 0]),
          add(at, [0.24, 0, 0]),
          add(at, [0, -0.24, 0]),
          add(at, [0, 0.24, 0]),
        ]);
      };
    },
  },
  'blend-shape': {
    steps: ['沒有表情的臉', '另外做好幾種表情', '用滑桿混合'],
    secs: [1.2, 2.4, 3.6],
    look: [14, 4, 5.4],
    aim: [0, 1, 0],
    wire: false,
    legend: [[2, '移動過的點']],
    build(k) {
      const base = map(quadSphere(1, 22), ([x, y, z]) => [x * 0.9, y + 1, z * 0.9]);
      const eyes = [-1, 1].map((d) => k.ball(0.115, '#22262f', [d * 0.32, 1.22, 0.83]));
      const mouth = k.lines('#7a2d2d', 9);
      const body = k.poly({ smooth: true, colors: { 0: '#f0c19a' }, wireWidth: 1 });
      const say = k.label('', [0, 2.3, 0]);
      const moved = (p: V3, smile: number, angry: number): V3 => {
        if (p[2] < 0) return p;
        const cheek = Math.exp(
          -(((Math.abs(p[0]) - 0.48) / 0.26) ** 2 + ((p[1] - 0.92) / 0.24) ** 2),
        );
        const brow = Math.exp(
          -(((Math.abs(p[0]) - 0.28) / 0.2) ** 2 + ((p[1] - 1.45) / 0.12) ** 2),
        );
        const n = unit(sub(p, [0, 1, 0]));
        return add(add(p, mul(n, cheek * 0.07 * smile + brow * 0.07 * angry)), [
          0,
          -brow * 0.07 * angry,
          0,
        ]);
      };
      return (s) => {
        const goal = k.v.mix / 100;
        const smile =
          s.at === 1 ? Math.sin(clamp(s.lin(1) * 2) * Math.PI) : s.at === 2 ? goal * s(2) : 0;
        const angry = s.at === 1 ? Math.sin(clamp(s.lin(1) * 2 - 1) * Math.PI) : 0;
        body.set(map(base, (p) => moved(p, smile, angry)));
        const curve = lerp(0, 0.2, smile) - 0.15 * angry;
        mouth.path(
          list(17).map((i): V3 => {
            const x = ((i / 16) * 2 - 1) * lerp(0.2, 0.34, smile);
            const y = 0.72 + curve * ((x / 0.34) ** 2 - 0.4);
            const d = Math.sqrt(Math.max(0, 1 - (x / 0.9) ** 2 - (y - 1) ** 2)) * 0.9;
            return [x, y, d + 0.02];
          }),
        );
        for (const e of eyes)
          e.scale.set(1, lerp(1, 0.35, Math.max(smile * 0.9, angry * 0.7)), 0.6);
        say.text(
          s.at === 1
            ? s.lin(1) < 0.5
              ? `微笑 ${Math.round(smile * 100)}%`
              : `生氣 ${Math.round(angry * 100)}%`
            : `微笑 ${Math.round(smile * 100)}%`,
        );
      };
    },
  },
};

/* ---------- 減量與輸出 ---------- */

export const FINISHING: Demos = {
  decimate: {
    steps: ['密密麻麻的原稿', '合併不重要的邊', '輪廓差不多，面少很多'],
    secs: [1.4, 3.4, 1.8],
    look: [28, 14, 5.8],
    aim: [0, 0.95, 0],
    build(k) {
      k.floor();
      const src = map(
        lathe(
          PAWN.flatMap((p, i): [number, number][] =>
            i ? [[(p[0] + PAWN[i - 1][0]) / 2, (p[1] + PAWN[i - 1][1]) / 2], [...p]] : [[...p]],
          ),
          26,
        ),
        ([x, y, z]) => [x, y, z],
      );
      const goal = k.v.keep / 100;
      const all = triCount(src);
      const levels = decimate(
        src,
        [1, 0.75, 0.5, 0.25, 0].map((t) => Math.round(all * lerp(goal, 1, t))),
      );
      const body = k.poly();
      const say = k.label('', [0, 2.2, 0]);
      let old = -1;
      return (s) => {
        const i = Math.min(4, Math.round(s.lin(1) * 4));
        if (i === old) return;
        old = i;
        body.set(levels[i]);
        say.text(`${triCount(levels[i]).toLocaleString()} 個三角形`);
      };
    },
  },
  lod: {
    steps: ['近：用最細的', '中：換成簡單的', '遠：剩幾個面也看不出來'],
    secs: [2.2, 2.2, 2.2],
    shot: 1.8,
    look: [14, 16, 7],
    aim: [0, 0.8, 0],
    legend: [
      [5, '細緻'],
      [1, '中等'],
      [3, '粗略'],
    ],
    build(k) {
      k.floor(8);
      const n = [32, 12, 5];
      const g = k.group();
      const lv = n.map((c, i) => k.still(tagAll(lathe(PAWN, c), ([5, 1, 3] as const)[i]), {}, g));
      const big = k.group();
      big.position.set(2.1, 0.5, 1.2);
      big.scale.setScalar(0.62);
      const near = n.map((c, i) =>
        k.still(tagAll(lathe(PAWN, c), ([5, 1, 3] as const)[i]), {}, big),
      );
      k.label('放大看', [2.1, 1.95, 1.2]);
      const say = k.label('', [0, 0, 0]);
      return (s) => {
        const d = s.at === 0 ? s(0) * 0.2 : s.at === 1 ? lerp(0.2, 0.6, s(1)) : lerp(0.6, 1, s(2));
        const z = lerp(1.6, -11, d);
        g.position.set(-0.7 - d * 1.6, 0, z);
        const i = s.at === 0 ? 0 : s(s.at) > 0.35 ? s.at : s.at - 1;
        lv.forEach((p, j) => {
          p.visible = i === j;
        });
        near.forEach((p, j) => {
          p.visible = i === j;
        });
        say.at([-0.7 - d * 1.6, 2.25 + d * 0.9, z]);
        say.text(`LOD${i}・${triCount(lathe(PAWN, n[i]))} 個三角形`);
      };
    },
  },
  triangulate: {
    steps: ['四邊形和多邊形', '每一面都切成三角形'],
    secs: [1.6, 3.2],
    look: [28, 24, 6],
    legend: [[1, '新加的對角線']],
    build(k) {
      k.floor();
      const m = move(
        lathe(
          [
            [0, 0],
            [0.75, 0],
            [1, 0.5],
            [1, 1.1],
            [0.7, 1.6],
            [0, 1.6],
          ],
          10,
        ),
        [0, 0.05, 0],
      );
      const t = triangulate(m);
      const body = k.poly();
      const old = new Set(
        edgeLines(m)
          .map((p) => p.join())
          .flatMap((v, i, l) => (i % 2 ? [] : `${v}|${l[i + 1]}`)),
      );
      const all = edgeLines(t);
      const add2: V3[][] = [];
      for (let i = 0; i < all.length; i += 2)
        if (!old.has(`${all[i].join()}|${all[i + 1].join()}`)) add2.push([all[i], all[i + 1]]);
      const l = k.lines(INK[1], 4);
      const say = k.label('', [0, 2.1, 0]);
      body.set(m);
      return (s) => {
        const c = s.lin(1) * add2.length;
        l.set(add2.slice(0, Math.ceil(c)).flatMap(([a, b], i) => [a, mix(a, b, clamp(c - i))]));
        say.text(s(1) > 0.97 ? `${t.f.length} 個三角形` : `${m.f.length} 個面`);
      };
    },
  },
  billboard: {
    steps: ['其實只是一張圖', '鏡頭繞著走，圖也跟著轉', '遠遠的樹林幾乎不花效能'],
    secs: [1.8, 4, 2.4],
    look: [0, 12, 6.6],
    aim: [0, 0.95, 0],
    wire: true,
    build(k) {
      k.floor(8);
      const tex = k.canvas(
        256,
        256,
        (c) => {
          c.clearRect(0, 0, 256, 256);
          c.fillStyle = '#7a5636';
          c.fillRect(114, 170, 28, 86);
          for (let i = 0; i < 60; i++) {
            const a = rnd(i) * TAU;
            const r = Math.sqrt(rnd(i * 1.7)) * 78;
            c.fillStyle = `hsl(${105 + rnd(i * 3) * 25} 42% ${26 + (i / 60) * 24}%)`;
            c.beginPath();
            c.arc(128 + Math.cos(a) * r, 96 + Math.sin(a) * r * 0.95, 26, 0, TAU);
            c.fill();
          }
        },
        { repeat: false },
      );
      const mat = k.mat('#ffffff', { map: tex, alphaTest: 0.5, side: DoubleSide, roughness: 1 });
      const quad: Poly = {
        p: [
          [-0.9, 0, 0],
          [0.9, 0, 0],
          [0.9, 1.8, 0],
          [-0.9, 1.8, 0],
        ],
        f: [{ v: [0, 1, 2, 3], tag: 0 }],
      };
      const spots: V3[] = [
        [0, 0, 0],
        ...list(11).map((i): V3 => [(rnd(i + 2) - 0.5) * 6, 0, -1.3 - rnd(i * 2.9) * 2.4]),
      ];
      const trees = spots.map((p) => {
        const t = k.poly({ material: mat, wire: WHITE, wireWidth: 2 });
        t.set(quad, {
          uv: (_, i) =>
            [
              [0, 0],
              [1, 0],
              [1, 1],
              [0, 1],
            ][i] as [number, number],
        });
        t.obj.position.set(...p);
        return t;
      });
      const cam = k.group();
      k.still(
        join(
          move(box(0.34, 0.24, 0.44), [0, 0, 0]),
          map(cone(0.13, 0.2, 12), ([x, y, z]) => [x, z + 0.12, 0.22 + 0.2 - y]),
        ),
        { colors: { 0: INK[1] } },
        cam,
      );
      const ray = k.lines(INK[1], 2);
      return (s) => {
        const a = s.at === 1 ? s.lin(1) * TAU : 0;
        const at: V3 = [Math.sin(a) * 2, 0.7, Math.cos(a) * 2];
        cam.position.set(...at);
        cam.rotation.y = a + Math.PI;
        ray.set([at, [0, 0.9, 0]]);
        cam.visible = ray.visible = s.at < 2;
        trees.forEach((t, i) => {
          t.visible = i === 0 || s.lin(2) * 12 > i;
          t.obj.rotation.y = i === 0 ? a : 0;
        });
      };
    },
  },
  collider: {
    steps: ['看到的模型：很多面', '套上簡單的碰撞形狀', '計算只用簡單的那個'],
    secs: [1.6, 2, 3.4],
    look: [20, 14, 6.8],
    aim: [0, 1, 0],
    legend: [[5, '碰撞用的形狀']],
    build(k) {
      k.floor(8);
      const m = lathe(BOTTLE, 24);
      const body = k.still(m, { smooth: 40, wireWidth: 0.9 });
      const hull = join(
        tagAll(cylinder(0.8, 1.14, 10), 5),
        tagAll(move(cylinder(0.36, 0.58, 10), [0, 1.14, 0]), 5),
      );
      const c = k.still(hull, {
        opacity: 0.35,
        wire: INK[5],
        wireWidth: 2.5,
        colors: { 5: INK[5] },
      });
      const ball = k.ball(0.2, INK[1]);
      const say = k.label('', [0, 2.3, 0]);
      return (s) => {
        c.obj.scale.setScalar(Math.max(0.001, s(1)));
        c.visible = s(1) > 0;
        ball.visible = s.at === 2;
        const t = s.lin(2);
        const hit = 0.42;
        const x = t < hit ? lerp(-2.7, -1.01, t / hit) : lerp(-1.01, -2.5, (t - hit) / (1 - hit));
        const y =
          t < hit
            ? 0.75 + 0.35 * Math.sin((t / hit) * Math.PI)
            : Math.max(
                0.2,
                0.75 +
                  0.8 * Math.sin(((t - hit) / (1 - hit)) * Math.PI) -
                  ((t - hit) / (1 - hit)) * 0.55,
              );
        ball.position.set(x, y, 0);
        const flash = s.at === 2 ? Math.max(0, 1 - Math.abs(t - hit) * 9) : 0;
        c.opacity(0.3 + flash * 0.5);
        body.visible = true;
        say.text(s.at === 0 ? `外觀 ${triCount(m)} 個三角形` : `碰撞 ${triCount(hull)} 個三角形`);
      };
    },
  },
  instancing: {
    steps: ['一個模型', '同一份資料，畫很多次', '每一個的位置和顏色可以不同'],
    secs: [1.2, 2.8, 2.6],
    look: [30, 30, 8.4],
    aim: [0, 0.2, 0],
    fit: false,
    wire: false,
    build(k) {
      const n = Math.round(k.v.count);
      const p = k.poly({ smooth: 40, bare: true });
      p.set(map(pawn(12), ([x, y, z]) => [x * 0.24, y * 0.24, z * 0.24]));
      p.visible = false;
      const side = Math.ceil(Math.sqrt(n));
      const inst = new InstancedMesh(p.obj.geometry.clone(), k.mat('#ffffff'), n);
      inst.frustumCulled = false;
      k.add(inst);
      const say = k.label('', [0, 1.7, 0]);
      const col = [INK[0], INK[1], INK[2], INK[4], INK[5]];
      const M = new Matrix4();
      const C = k.mat('#fff').color;
      const step = 4.6 / side;
      const mid = Math.floor(side / 2) * side + Math.floor(side / 2);
      const dist = (i: number) =>
        Math.hypot((i % side) - side / 2, Math.floor(i / side) - side / 2);
      const far = side * 0.75;
      return (s) => {
        for (let i = 0; i < n; i++) {
          const on = i === mid % n ? 1 : clamp((s.lin(1) * far * 1.2 - dist(i)) * 0.8);
          const hop = s(2) * Math.max(0, Math.sin(s.t * 4 - dist(i) * 0.9)) * 0.3;
          const z = Math.max(0.0001, on);
          M.makeScale(z, z, z);
          M.setPosition(
            ((i % side) - (side - 1) / 2) * step,
            hop,
            (Math.floor(i / side) - (side - 1) / 2) * step,
          );
          inst.setMatrixAt(i, M);
          inst.setColorAt(i, C.set(s(2) > 0.3 ? col[Math.floor(rnd(i) * 5)] : INK[0]));
        }
        inst.instanceMatrix.needsUpdate = true;
        if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
        say.text(s.at === 0 ? '1 個・畫 1 次' : `${n} 個・還是畫 1 次`);
      };
    },
  },
};

/* ---------- 3D 列印 ---------- */

/** 剖開的杯子：外輪廓與內輪廓，轉 share 圈，切面塗上標記 */
function cutaway(
  outer: [number, number][],
  inner: [number, number][],
  share: number,
  n = 30,
  cutTag: 1 | 2 | 3 = 1,
): Poly {
  const shell = join(tagAll(lathe(outer, n, share), 0), tagAll(flipped(lathe(inner, n, share)), 6));
  const faces: Poly = { p: [], f: [] };
  /* 切面：外輪廓接內輪廓，照高度切成四邊形的帶子 */
  const at = (prof: [number, number][], t: number): [number, number] => {
    const q = t * (prof.length - 1);
    const i = Math.min(prof.length - 2, Math.floor(q));
    return [lerp(prof[i][0], prof[i + 1][0], q - i), lerp(prof[i][1], prof[i + 1][1], q - i)];
  };
  const N = (outer.length - 1) * 2;
  for (const a of [0, share * TAU]) {
    const o = faces.p.length;
    for (let i = 0; i <= N; i++)
      for (const prof of [outer, inner]) {
        const [r, y] = at(prof, i / N);
        faces.p.push([Math.cos(a) * r, y, -Math.sin(a) * r]);
      }
    for (let i = 0; i < N; i++)
      faces.f.push({ v: [o + i * 2, o + i * 2 + 2, o + i * 2 + 3, o + i * 2 + 1], tag: cutTag });
  }
  return join(shell, faces);
}
const flipped = (m: Poly): Poly => ({
  p: m.p,
  f: m.f.map((f) => ({ v: [...f.v].reverse(), tag: f.tag })),
});

export const PRINTING: Demos = {
  'wall-thickness': {
    steps: ['切開來看：牆太薄', '加到印得出來的厚度', '細的地方也要檢查'],
    look: [58, 26, 6],
    aim: [0, 0.85, 0],
    legend: [
      [3, '太薄，會破'],
      [5, '夠厚'],
    ],
    build(k) {
      k.floor();
      const body = k.poly({ double: true, colors: { 2: INK[5] }, wireWidth: 1 });
      const say = k.label('', [0, 2.15, 0]);
      const goal = k.v.wall;
      const ruler = k.lines(WHITE, 3, k.root, true);
      return (s) => {
        const mm = lerp(0.3, goal, s(1));
        const th = mm * 0.1;
        const o: [number, number][] = [
          [0, 0],
          [0.62, 0],
          [0.98, 0.5],
          [0.98, 1.2],
          [0.72, 1.7],
        ];
        const i: [number, number][] = [
          [0, th],
          [Math.max(0.05, 0.62 - th * 0.7), th],
          [0.98 - th, 0.5 + th * 0.4],
          [0.98 - th, 1.2],
          [0.72 - th, 1.7],
        ];
        const ok = mm >= 1.2;
        body.set(cutaway(o, i, 0.7, 30, ok ? 2 : 3));
        const a = 0.7 * TAU;
        const at = (r: number): V3 => [Math.cos(a) * r, 0.9, -Math.sin(a) * r];
        ruler.set([at(0.98), at(1.5), at(0.98 - th), at(Math.max(0, 0.6 - th))]);
        say.text(`牆厚 ${mm.toFixed(1)} mm`);
      };
    },
  },
  overhang: {
    steps: ['手臂下面是空的', '找出太平的面', '長出支撐，印完拆掉'],
    look: [22, -13, 6.4],
    aim: [0, 1, 0],
    legend: [
      [3, '懸空的面'],
      [2, '支撐'],
    ],
    build(k) {
      k.floor();
      const arms = join(
        move(box(0.5, 1.9, 0.5, 1, 4, 1), [0, 0, 0]),
        move(box(1, 0.3, 0.42, 4, 1, 1), [0.75, 1.3, 0]),
        map(move(box(0.36, 1.15, 0.42, 1, 5, 1), [0, 0, 0]), (p) =>
          add(rotZ(p, 0.62), [-0.16, 0.85, 0]),
        ),
        move(quadSphere(0.34, 4), [0, 2.15, 0]),
      );
      const limit = k.v.angle;
      const body = k.poly();
      const bad = arms.f
        .map((f, i) => ({ i, n: normalOf(arms, f), c: centerOf(arms, f) }))
        .filter((x) => {
          const down = Math.asin(clamp(-x.n[1], -1, 1)) / DEG;
          return (
            down > 90 - limit + 0.5 && x.c[1] > 0.05 && !(Math.abs(x.c[0]) < 0.26 && x.c[1] < 1.95)
          );
        });
      const set = new Set(bad.map((x) => x.i));
      const posts = k.poly({ colors: { 0: INK[2] }, opacity: 0.9 });
      const spots = bad.map((x) => x.c);
      const rule = k.label('', [0, 2.75, 0]);
      rule.text(`超過 ${limit}° 就需要支撐`);
      return (s) => {
        body.set(retag(arms, (_, i) => (s(1) > 0.4 && set.has(i) ? 3 : 0)));
        posts.visible = s(2) > 0.01 && spots.length > 0;
        if (spots.length)
          posts.set(
            join(
              ...spots.map((c) =>
                move(cylinder(0.045, Math.max(0.02, c[1] * s(2)), 6, 1, 0.02), [c[0], 0, c[2]]),
              ),
            ),
          );
      };
    },
  },
  'layer-height': {
    steps: ['層高 0.3 mm：看得到階梯', '層高變小', '更平滑，但印更久'],
    secs: [1.8, 3, 1.8],
    look: [20, 14, 5.4],
    aim: [0, 0.8, 0],
    build(k) {
      k.floor();
      const goal = k.v.layer;
      const H = 1.6;
      const r = (y: number) => Math.sqrt(Math.max(0, 1 - (y / H) ** 2)) * 1.1;
      const body = k.poly({ colors: { 0: INK[2] }, wireWidth: 1 });
      const say = k.label('', [0, 2.1, 0]);
      let old = 0;
      return (s) => {
        const mm = Math.round(lerp(0.3, goal, s(1)) * 100) / 100;
        if (mm === old) return;
        old = mm;
        /* 模型當作 4 mm 高的小圓頂 */
        const n = Math.max(2, Math.round(4 / mm));
        const prof: [number, number][] = [[0, 0]];
        for (let i = 0; i < n; i++)
          prof.push([r((i / n) * H), (i / n) * H], [r((i / n) * H), ((i + 1) / n) * H]);
        prof.push([0, H]);
        body.set(lathe(prof, 36));
        if (body.wire) body.wire.opacity(n > 40 ? 0.35 : 0.8);
        say.text(`層高 ${mm.toFixed(2)} mm・${n} 層`);
      };
    },
  },
  hollow: {
    steps: ['實心：重，又花材料', '掏空，只留外殼', '打洞，讓樹脂流出來'],
    look: [62, 18, 6],
    aim: [0, 0.95, 0],
    legend: [
      [1, '材料'],
      [2, '流出來的樹脂'],
    ],
    build(k) {
      k.floor();
      const body = k.poly({ double: true, wireWidth: 1 });
      const o: [number, number][] = [
        [0.0, 0.25],
        [0.55, 0.25],
        [0.92, 0.75],
        [0.92, 1.25],
        [0.55, 1.75],
        [0, 1.95],
      ];
      const th = k.v.wall * 0.06;
      const pool = k.poly({ colors: { 0: INK[2] }, opacity: 0.75, bare: true });
      const drops = k.dots(INK[2], 12);
      const say = k.label('', [0, 2.35, 0]);
      return (s) => {
        const e = s(1);
        const hole = 0.13 * clamp(s(2) * 3);
        const i: [number, number][] = [
          [0, lerp(1.0, 0.25 + th, e)],
          [0.55, 0.25],
          [0.92, 0.75],
          [0.92, 1.25],
          [0.55, 1.75],
          [0, 1.95],
        ].map(([r, y], j): [number, number] =>
          j === 0
            ? [hole, hole > 0.01 ? 0.25 : y]
            : j === 5
              ? [0.0, lerp(1.0, y - th * 1.1, e)]
              : [
                  lerp(0.001, r - th, e),
                  lerp(1.0, y + (j === 1 ? th : j === 4 ? -th * 0.5 : 0), e),
                ],
        );
        const oo = o.map(([r, y], j): [number, number] => (j === 0 ? [hole, y] : [r, y]));
        body.set(cutaway(oo, i, 0.68, 28, 1));
        const left = 1 - s.lin(2);
        const level = lerp(0.25 + th, 1.1, left);
        pool.visible = e > 0.9 && level > 0.27 + th;
        if (pool.visible)
          pool.set(
            cylinder(
              Math.max(0.05, lerp(0.42, 0.92 - th - 0.02, clamp((level - 0.25) * 1.6))),
              0.02,
              28,
            ),
          );
        pool.obj.position.y = level;
        drops.set(
          s.at === 2 && s.lin(2) < 0.95
            ? list(3).map((j): V3 => [0, 0.22 - ((s.t * 0.9 + j / 3) % 1) * 0.2, 0])
            : [[0, -9, 0]],
        );
        say.text(
          e < 0.02
            ? '材料 100%'
            : `材料約 ${Math.round((1 - e * (1 - (0.92 ** 3 - (0.92 - th) ** 3) / 0.92 ** 3)) * 100)}%`,
        );
      };
    },
  },
  'split-peg': {
    steps: ['一次印會需要很多支撐', '從中間切開，加上插銷', '插銷比洞小一點才插得進去'],
    shot: 3.9,
    look: [26, 16, 6.8],
    aim: [0, 1.05, 0],
    legend: [
      [1, '插銷'],
      [2, '切面'],
    ],
    build(k) {
      k.floor();
      const cutY = 0.98;
      const low = lathe(
        [
          [0, 0],
          [0.6, 0],
          [0.6, 0.14],
          [0.42, 0.28],
          [0.32, cutY],
          [0, cutY],
        ],
        24,
      );
      const peg = tagAll(move(cylinder(0.15, 0.34, 16), [0, cutY, 0]), 1);
      const up = lathe(
        [
          [0.18, 0],
          [0.32, 0],
          [0.55, 0.12],
          [0.55, 0.2],
          [0.34, 0.28],
          [0.48, 0.55],
          [0.5, 0.8],
          [0.34, 1.08],
          [0, 1.18],
        ],
        24,
      );
      const hole = tagAll(
        flipped(
          lathe(
            [
              [0.18, 0],
              [0.18, 0.4],
              [0, 0.4],
            ],
            24,
          ),
        ),
        2,
      );
      const a = k.still(retag(join(low, peg), (f, i) => (i >= low.f.length ? 1 : f.tag)));
      const cap = k.still(
        tagAll(
          move({ p: ring(0.315, 0, 24), f: [{ v: list(24), tag: 0 }] }, [0, cutY + 0.004, 0]),
          2,
        ),
        { bare: true },
      );
      const pin = k.still(peg);
      const b = k.still(join(up, hole), { double: true });
      const line = k.lines(INK[2], 5);
      line.path(ring(0.335, cutY, 40), true);
      const say = k.label('', [0, 2.85, 0]);
      return (s) => {
        const open = s(1) * 0.95 - (s.at === 2 ? s(2) * 0.95 : 0);
        b.obj.position.y = cutY + open;
        a.visible = true;
        cap.visible = pin.visible = open > 0.02;
        line.visible = open < 0.02;
        say.at([0, 2.45 + open, 0]);
        say.text(s.at === 0 ? '整個一起印' : `插銷 5 mm・洞 ${(5 + k.v.gap).toFixed(2)} mm`);
      };
    },
  },
  slicing: {
    steps: ['把模型交給切片軟體', '一層一層切開', '算出噴頭走的路'],
    secs: [1.4, 3, 3.4],
    shot: 5.5,
    look: [28, 24, 6.4],
    aim: [0, 0.85, 0],
    legend: [
      [1, '外牆'],
      [2, '裡面的填充'],
    ],
    build(k) {
      k.floor();
      const prof = BOTTLE;
      const m = lathe(prof, 28);
      const body = k.still(m, { opacity: 0.4 });
      const N = 22;
      const rad = (y: number) => {
        for (let i = 2; i < prof.length - 1; i++)
          if (y <= prof[i][1])
            return lerp(
              prof[i - 1][0],
              prof[i][0],
              clamp((y - prof[i - 1][1]) / (prof[i][1] - prof[i - 1][1] || 1)),
            );
        return prof[prof.length - 2][0];
      };
      const wall = k.lines(INK[1], 3);
      const inside = k.lines(INK[2], 1.8);
      const nozzle = k.still(
        map(cone(0.12, 0.3, 14), ([x, y, z]) => [x, 0.3 - y, z]),
        { colors: { 0: '#e2c069' }, bare: true },
      );
      const block = k.still(move(box(0.34, 0.2, 0.34), [0, 0.3, 0]), { colors: { 0: '#8793a6' } });
      nozzle.visible = block.visible = false;
      const infill = k.v.fill / 100;
      const all = list(N).map((i) => {
        const y = ((i + 0.5) / N) * 1.7;
        const r = rad(y) - 0.02;
        const ringPts = ring(r, y, 40);
        const w = ringPts.flatMap((p, j) => [p, ringPts[(j + 1) % 40]]);
        const f: V3[] = [];
        if (infill > 0.02) {
          const gap = 0.075 / infill;
          for (let x = -Math.floor(r / gap) * gap; x < r; x += gap) {
            const h = Math.sqrt(Math.max(0, (r - 0.03) ** 2 - x * x));
            const pts: V3[] =
              i % 2
                ? [
                    [x, y, -h],
                    [x, y, h],
                  ]
                : [
                    [-h, y, x],
                    [h, y, x],
                  ];
            f.push(...pts);
          }
        }
        return { w, f, y, r };
      });
      return (s) => {
        body.opacity(s.at === 2 ? 0 : lerp(0.75, 0.22, s(1)));
        if (s.at < 2) {
          wall.set(all.slice(0, Math.ceil(s.lin(1) * N)).flatMap((l) => l.w));
          inside.set([]);
        } else {
          const c = s.lin(2) * N;
          const done = Math.min(N - 1, Math.floor(c));
          const part = clamp(c - done);
          const cur = all[done];
          const q = Math.floor(clamp(part * 2) * 40);
          wall.set([...all.slice(0, done).flatMap((l) => l.w), ...cur.w.slice(0, q * 2)]);
          inside.set([
            ...all.slice(Math.max(0, done - 1), done).flatMap((l) => l.f),
            ...cur.f.slice(0, Math.floor(clamp(part * 2 - 1) * (cur.f.length / 2)) * 2),
          ]);
          const at: V3 =
            part < 0.5
              ? (cur.w[Math.min(q, 39) * 2] ?? [0, cur.y, 0])
              : (cur.f[Math.floor(clamp(part * 2 - 1) * (cur.f.length - 1))] ?? [0, cur.y, 0]);
          nozzle.obj.position.set(at[0], at[1], at[2]);
          block.obj.position.set(at[0], at[1], at[2]);
        }
        nozzle.visible = block.visible = s.at === 2 && s.lin(2) < 0.995;
      };
    },
  },
};
