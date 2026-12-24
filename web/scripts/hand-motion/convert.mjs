/**
 * 把 Handcraft（https://github.com/kevintngo/handcraft，MIT）的手部動作轉成網頁用的小檔案。
 *
 *   node scripts/hand-motion/convert.mjs <handcraft 的資料夾>
 *
 * 只把那個資料夾的 library/ 當資料讀，不執行裡面的程式。手和道具在場景裡怎麼擺是這裡自己算的：
 * 原作的資料是「道具在手掌的哪裡」，固定的東西不動、手靠過去；拿得起來的東西握住以後跟著手走。
 * 單位 mm，y 往上；一律先算右手做主角，左手是鏡像。每秒 30 格。
 */
import fs from 'node:fs';
import path from 'node:path';
import { deflateSync } from 'fflate';
import { Euler, Quaternion, Vector3 } from 'three';

const from = process.argv[2];
if (!from) throw new Error('用法：node scripts/hand-motion/convert.mjs <handcraft 的資料夾>');
const out = new URL('../../src/tools/hand-motion/data/', import.meta.url).pathname;
const json = (name) => JSON.parse(fs.readFileSync(path.join(from, 'library', name), 'utf8'));

/* ---------- 讀 ---------- */

const catalog = json('catalog.json');
const objects = json('objects.json');
const seat = json('seat.json');
const pressure = json('pressure.json');
const tripod = json('tripod.json');
const glb = (() => {
  const raw = fs.readFileSync(path.join(from, 'library', 'hands.glb'));
  const n = raw.readUInt32LE(12);
  const doc = JSON.parse(raw.subarray(20, 20 + n).toString('utf8'));
  const bin = raw.subarray(28 + n);
  const width = { SCALAR: 1, VEC3: 3, VEC4: 4, MAT4: 16 };
  const array = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array, 5121: Uint8Array };
  const read = (i) => {
    const a = doc.accessors[i];
    const v = doc.bufferViews[a.bufferView];
    const T = array[a.componentType];
    const at = bin.byteOffset + (v.byteOffset ?? 0) + (a.byteOffset ?? 0);
    return new T(bin.buffer.slice(at, at + a.count * width[a.type] * T.BYTES_PER_ELEMENT));
  };
  return { doc, read };
})();

const FINGERS = ['index', 'middle', 'ring', 'pinky', 'thumb'];
export const BONES = FINGERS.flatMap((f) => [1, 2, 3].map((i) => `${f}_0${i}`));
/** 動作名 → 骨頭名（沒有左右）→ 每格的四元數 */
const tracks = new Map();
for (const a of glb.doc.animations) {
  const bones = {};
  for (const c of a.channels)
    bones[glb.doc.nodes[c.target.node].name.replace(/_[lr]$/, '')] = glb.read(
      a.samplers[c.sampler].output,
    );
  tracks.set(a.name, bones);
}
const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);
const Q = (x = 0, y = 0, z = 0, w = 1) => new Quaternion(x, y, z, w);
const RAD = Math.PI / 180;
const turn = (axis, deg) => Q().setFromAxisAngle(axis, deg * RAD);
const X = V(1, 0, 0);
const Y = V(0, 1, 0);
const Z = V(0, 0, 1);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/** 慢慢開始、慢慢停；b 比 a 小時反過來 */
const s = (f, a, b) => {
  const u = clamp((f - a) / (b - a), 0, 1);
  return u * u * u * (10 + u * (6 * u - 15));
};
const hold = (f, a, b, c, d) => s(f, a, b) * (1 - s(f, c, d));
const wobble = (f, at, slow) => {
  const u = Math.max(0, (f - at) / slow);
  return Math.exp(-1.5 * u) * Math.sin(3.67 * u);
};
const pick = (buf, f, to = Q()) => {
  const n = buf.length / 4;
  const i = Math.min(Math.floor(f), n - 2);
  return to.fromArray(buf, i * 4).slerp(Q().fromArray(buf, i * 4 + 4), f - i);
};

/* ---------- 手指 ---------- */

/** 左手的旋轉 → 右手的（鏡像） */
const flip = (q) => q.set(-q.x, -q.y, q.z, q.w);
/** 晚一點收、早一點放的手指：用握緊那一格混過去 */
const WRAP = {
  Line: {
    at: 68,
    pinky: [30, 45, 114, 135],
    ring: [33, 49, 109, 130],
    middle: [41, 55, 107, 125],
    index: [46, 59, 105, 119],
    thumb: [48, 60, 105, 117],
  },
  Feed: { at: 72, pinky: [42, 61, 146, 163], ring: [47, 63, 149, 162], middle: [51, 64, 146, 159] },
};
function fingersAt(id, side, f) {
  const clip = tracks.get(`${id}_${side}`);
  const list = BONES.map((b) => pick(clip[b], f));
  const w = WRAP[id];
  if (w)
    BONES.forEach((b, i) => {
      const t = w[b.split('_')[0]];
      if (t) list[i].slerp(pick(clip[b], w.at), hold(f, ...t) * (id === 'Feed' ? 0.8 : 1));
    });
  FINGERS.forEach((_, k) => {
    const a = seat[`${id}_${side}`]?.[k];
    if (a) {
      const i = f - a[0];
      if (i >= 0 && i <= a[1].length / 3 - 1) {
        const [x, y, z] = [0, 1, 2].map((n) => a[1][Math.round(i) * 3 + n] / 1e5);
        list[k * 3].multiply(Q(x, y, z, Math.sqrt(1 - x * x - y * y - z * z)));
      }
    }
    const p = pressure[`${id}_${side}`]?.[k];
    if (p) {
      const i = f - p[0];
      if (i >= 0 && i <= p[1].length / 6 - 1) {
        const [x, y, z, pip, dip] = [0, 1, 2, 3, 4].map((n) => p[1][Math.round(i) * 6 + n] / 1e5);
        list[k * 3].multiply(Q(x, y, z, Math.sqrt(1 - x * x - y * y - z * z)));
        list[k * 3 + 1].multiply(Q().setFromAxisAngle(Y, pip));
        list[k * 3 + 2].multiply(Q().setFromAxisAngle(Y, dip));
      }
    }
  });
  return side === 'l' ? list.map(flip) : list;
}
const wristAt = (id, side, f) => {
  const q = pick(tracks.get(`${id}_${side}_wrist`).hand, f);
  return side === 'l' ? flip(q) : q;
};

/* ---------- 道具在手掌的哪裡（右手：掌心是 −z） ---------- */

function propAt(o, f) {
  const p = o.path;
  const i = p ? clamp(Math.floor(f), 0, p.length - 2) : 0;
  const v = [0, 1, 2, 3, 4, 5].map((k) =>
    p ? (p[i][k] ?? 0) + ((p[i + 1][k] ?? 0) - (p[i][k] ?? 0)) * clamp(f - i, 0, 1) : 0,
  );
  const at = V(o.center[0] + v[0], o.center[1] + v[1], -(o.center[2] + v[2]));
  const e = o.rotation.map((r, k) => (r + v[k + 3]) * RAD);
  return { p: at, q: flip(Q().setFromEuler(new Euler(e[0], e[1], e[2], 'ZYX'))) };
}

/* ---------- 手在場景裡怎麼擺 ---------- */

const BASE = {
  /** 手指朝右、大拇指朝上、掌心朝裡 */
  side: Q(),
  /** 掌心朝下 */
  down: turn(X, -90),
  /** 手指朝上、看到手背 */
  back: turn(Z, 90),
  /** 手指朝上、看到掌心 */
  palm: turn(Y, 180).multiply(turn(Z, 90)),
};
const PALM = new Set(
  'Halt Wave Two Circle Oppose Ripple Gather Countdown Quotation Articulate Fan Beckon Flick'.split(
    ' ',
  ),
);
const SIDE = new Set('Rail Handle Line Dial Approve Point Feed RollGrip Hesitate'.split(' '));
const baseOf = (m) =>
  m.group === 'Climbing'
    ? 'back'
    : PALM.has(m.id)
      ? 'palm'
      : SIDE.has(m.id) || m.synchronization
        ? 'side'
        : m.prop || m.id === 'Easy'
          ? 'down'
          : 'back';

/** 拿起來多高（mm）、從第幾格到第幾格 */
const LIFT = {
  Cup: [79, 99, 108, 129, 78],
  Loop: [80, 98, 106, 125, 66],
  Case: [85, 111, 120, 143, 70],
  Token: [68, 88, 115, 138, 42],
  Card: [61, 82, 106, 126, 40],
  Pinch: [65, 84, 98, 117, 40],
};
const PEN = { long: 143, r: 5.75 };

const hand = (side, p, q, wrist, fingers, on = 1) => ({
  side,
  p: p.clone(),
  q: q.clone(),
  /** 前臂 */
  fore: q.clone().multiply(side === 'l' ? flip(wrist.clone()).invert() : wrist.clone().invert()),
  fingers,
  on,
});
/** 手擺在「道具剛好在 at」的地方 */
const reach = (at, q, p) => at.clone().sub(p.clone().applyQuaternion(q));

function solo(m, f) {
  const base = BASE[baseOf(m)];
  const wrist = wristAt(m.id, 'r', f);
  const fingers = fingersAt(m.id, 'r', f);
  const o = objects[m.id];
  if (!o)
    return { hands: [hand('r', V(), base.clone().multiply(wrist), wrist, fingers)], props: [] };
  const rel = propAt(o, f);
  let q = base.clone();
  const at = V();
  const lift = LIFT[m.id];
  if (lift) {
    const [a, b, c, d, high] = lift;
    const held = hold(f, a, b, c, d);
    /* 握住以後，手腕帶著東西轉 */
    const still = base.clone().multiply(wristAt(m.id, 'r', a).invert());
    if (['Token', 'Card', 'Pinch', 'Cup'].includes(m.id))
      q.slerp(still.multiply(wrist), held * (m.id === 'Cup' ? 0.6 : 0.8));
    at.y = high * held - (m.id === 'Case' || m.id === 'Loop' ? 9 : 4) * wobble(f, b - 6, 13) * held;
  }
  if (m.id === 'RollGrip') q = turn(Y, 22 * hold(f, 14, 43, 66, 102)).multiply(q);
  if (m.id === 'Dial')
    q = turn(Y, 26 * s(f, 61, 85) - 23 * s(f, 84, 100) + 19 * s(f, 118, 143)).multiply(q);
  if (m.id === 'Feed') at.addScaledVector(V(0.174, 0.985, 0), 28 * s(f, 91, 122) - 14);
  const quat = q.clone().multiply(rel.q);
  const props = [{ kind: o.style, p: at, q: quat }];
  /* 繩子從手裡滑過去：手不跟著走 */
  const feed = m.id === 'Feed';
  const p = reach(feed ? V() : at, q, rel.p);
  if (feed) p.y += rel.p.y - o.center[1];
  if (m.id === 'Cover') {
    const lever = propAt(o.parts[0], f);
    props.push({
      kind: 'lever',
      p: lever.p.clone().applyQuaternion(q).add(p),
      q: q.clone().multiply(lever.q),
    });
  }
  return { hands: [hand('r', p, q, wrist, fingers)], props };
}

/* ---------- 寫字 ---------- */

const written = (line, f) => {
  const u = clamp((f - (line ? 124 : 83)) / (line ? 20 : 22), 0, 1);
  const e = 0.18;
  if (u < e) return (u * u) / (2 * e * (1 - e));
  if (u > 1 - e) return 1 - (1 - u) ** 2 / (2 * e * (1 - e));
  return (u - e / 2) / (1 - e);
};
/** 紙上的線（mm）：x、y、粗細 */
export const inkAt = (line, t) => {
  const a = 2 * Math.PI * t;
  const force =
    (line
      ? 0.58 + 0.17 * Math.cos(a)
      : 0.62 + 0.29 * Math.sin(a * 2.22 - 0.54) + 0.06 * Math.cos(4 * a)) *
    s(t, 0, 0.086) *
    (1 - s(t, 0.91, 1));
  return line
    ? { x: -20 + 47 * t, y: -11 + 2.6 * Math.sin(Math.PI * t), force }
    : {
        x: -27 + 51 * t + 5.8 * Math.sin(2.2 * a),
        y: 3 + 5.1 * Math.sin(2.2 * a - 0.6) + 3.4 * t,
        force,
      };
};
const LOOSE = [
  [-6, 18, 4, 26, 17],
  [1, 22, 2, 31, 19],
  [6, 28, -5, 43, 25],
  [11, 32, -8, 43, 25],
  [-106, -43, 10, 12, 9],
];
function writing(f) {
  const lines = [written(0, f), written(1, f)];
  const wave =
    0.93 * Math.sin(4.4 * Math.PI * lines[0] - 0.6) * hold(f, 76, 83, 105, 116) +
    0.47 * Math.sin(Math.PI * lines[1]);
  const u = clamp(2 + 2 * wave, 0, 4);
  const i = Math.min(3, Math.floor(u));
  const [a, b] = [tripod.poses[i], tripod.poses[i + 1]];
  const mix = (m, n) => m + (n - m) * (u - i);
  const away = 116 * (1 - s(f, 4, 64)) + 116 * s(f, 158, 222);
  const open = Math.min(1, away / 30);
  const fingers = FINGERS.flatMap((_, k) => {
    const [x, y, z, pip, dip] = a.bend[k].map((v, n) => {
      const closed = mix(v, b.bend[k][n]);
      return (closed + (LOOSE[k][n] - closed) * open) * RAD;
    });
    return [
      Q().setFromEuler(new Euler(x, y, z, 'XYZ')),
      Q().setFromAxisAngle(Y, pip),
      Q().setFromAxisAngle(Y, dip),
    ];
  });
  const nib = V(...a.nib)
    .lerp(V(...b.nib), u - i)
    .addScaledVector(V(1, 0.24, -0.55), away);
  const shaft = V(...a.shaft)
    .lerp(V(...b.shaft), u - i)
    .normalize();
  /* 紙的座標（x 右、y 往紙的上面、z 離開紙） */
  const [p, r] = [inkAt(0, lines[0]), inkAt(1, lines[1])];
  const go = s(f, 106, 122);
  const tip = V(
    p.x + (r.x - p.x) * go,
    p.y + (r.y - p.y) * go,
    0.1 + 5.2 * hold(f, 105, 112, 116, 124),
  );
  const rack = V(-65, 44, 12);
  const used = hold(f, 70, 83, 144, 156);
  tip.lerp(rack, 1 - used);
  tip.z += 31 * used * (1 - used);
  const flat = turn(X, -90);
  const q = flat
    .clone()
    .multiply(turn(Z, 4.6 * (lines[0] - 0.5) * hold(f, 77, 84, 105, 115)))
    .multiply(Q(...tripod.orientation));
  const at = tip.applyQuaternion(flat);
  const pos = at.clone().sub(nib.clone().applyQuaternion(q));
  const along = shaft.applyQuaternion(q);
  const wrist = wristAt('Stylus', 'r', f);
  return {
    hands: [hand('r', pos, q, wrist, fingers)],
    props: [
      {
        kind: 'stylus',
        /* 筆的 y 往筆尖的反方向 */
        p: at.clone().addScaledVector(along, PEN.long / 2),
        q: Q().setFromUnitVectors(Y, along),
      },
      { kind: 'paper', p: V(), q: Q() },
    ],
    ink: lines,
  };
}

/* ---------- 兩隻手 ---------- */

/** 左手掌心朝同一邊時多轉的半圈 */
const OVER = turn(X, 180);
function pair(m, f) {
  const layout = m.synchronization.layout;
  const other = catalog.takes.find((t) => t.id === m.partner);
  const hands = [];
  const props = [];
  /* 橫著擺比較好看：繩子、橫桿 */
  const lay = layout === 'line' ? turn(X, -90) : Q();
  [
    [m, 'r'],
    [other, 'l'],
  ].forEach(([t, side]) => {
    const role = t.synchronization.role;
    const sign = side === 'r' ? 1 : -1;
    const own = side === 'r' ? Q() : OVER.clone();
    const o = objects[t.id];
    const rel = propAt(o, f);
    /* 左手的資料是右手的鏡像：道具位置也要翻回左手自己的座標 */
    if (side === 'l') {
      rel.p.z *= -1;
      flip(rel.q);
    }
    let q = own;
    const at = V();
    if (layout === 'opposed') {
      q = turn(Y, role ? 180 : 0).multiply(own);
      at.set(-34 + 75 * s(f, 23, 173), 14 * hold(f, 29, 91, 119, 189), 0);
      if (!role) props.push({ kind: o.style, p: at.clone(), q: turn(Y, 90) });
    } else if (layout === 'bar') {
      const load = hold(f, 101, 129, 151, 181);
      const tilt = 2.2 * load * (role ? -1 : 1) * sign;
      q = turn(X, -90 + tilt).multiply(own);
      at.set(17 * load, 93 * load - 9 * wobble(f, 121, 12) * load, 0);
      if (!role) props.push({ kind: 'bar', p: at.clone(), q: turn(X, -90) });
    } else if (layout === 'line') {
      const open = role ? hold(f, 100, 111, 137, 151) : hold(f, 19, 30, 57, 70);
      const pull = 14 * s(f, -6, 20) + 48 * s(f, 72, 100) + 41 * s(f, 151, 181);
      const y = role ? 68 + pull - 102 * s(f, 108, 139) : -61 + pull - 102 * s(f, 27, 58);
      q = lay
        .clone()
        .multiply(turn(Y, 4 - 13 * open))
        .multiply(own);
      at.set(0, sign * (role ? -1 : 1) * y, 0).applyQuaternion(lay);
      rel.p.y = 0;
      if (!role)
        props.push({
          kind: 'line',
          p: V(0, sign * pull, 0).applyQuaternion(lay),
          q: lay.clone(),
        });
    } else {
      const deg = role
        ? 40 * s(f, 61, 85) - 38 * s(f, 85, 111) + 46 * s(f, 114, 148)
        : 6 * hold(f, 42, 87, 139, 174);
      q = turn(Y, deg).multiply(own);
      at.set(
        role ? 43 * s(f, 165, 197) : 0,
        role ? 72.5 + 50 * s(f, 138, 194) : -74.7,
        role ? 17 * s(f, 148, 197) : 0,
      );
      props.push({ kind: role ? 'cap' : 'tube', p: at.clone(), q: q.clone().multiply(rel.q) });
    }
    hands.push(
      hand(side, reach(at, q, rel.p), q, wristAt(t.id, side, f), fingersAt(t.id, side, f)),
    );
  });
  return { hands, props };
}

/* ---------- 丟球、接球 ---------- */

/** 經過每個點的平滑曲線；第三個數字＝那一點的斜率 */
function curve(t, points) {
  const n = points.length;
  if (t <= points[0][0]) return points[0][1];
  if (t >= points[n - 1][0]) return points[n - 1][1];
  let i = 1;
  while (points[i][0] < t) i++;
  const slope = (j) => {
    if (points[j][2] !== undefined) return points[j][2];
    const d = (k) => (points[k + 1][1] - points[k][1]) / (points[k + 1][0] - points[k][0]);
    if (j === 0) return d(0);
    if (j === n - 1) return d(n - 2);
    const [a, b] = [d(j - 1), d(j)];
    return a * b > 0 ? (2 * a * b) / (a + b) : 0;
  };
  const [a, b] = [points[i - 1], points[i]];
  const w = b[0] - a[0];
  const u = (t - a[0]) / w;
  const e = u * u * (3 - 2 * u);
  return a[1] + (b[1] - a[1]) * e + w * u * (1 - u) * ((1 - u) * slope(i - 1) - u * slope(i));
}
const FLY = 20 / 60;
const G = 9810;
const GAP = 234;
const [VX, VY] = [GAP / FLY, (G * FLY) / 2];
/** 丟：球心在哪裡、手掌抬幾度（t＝離手後幾秒） */
const throwing = (t) => ({
  pitch: curve(t, [
    [-1.4, 20],
    [-1, 26],
    [-0.54, 18],
    [-0.2, 2],
    [-0.08, -14],
    [-0.03, -14],
    [0, -10, 220],
    [0.09, 12, 89],
    [0.14, 14, 0],
    [0.42, 2],
    [0.85, -12],
  ]),
  x: curve(t, [
    [-1.4, -136],
    [-0.94, -121, 0],
    [-0.41, -142, -70],
    [-0.12, -158, 0],
    [0, -117, VX],
    [0.087, -86, 0],
    [0.24, -112, -194],
    [0.6, -144],
    [1.1, -137, 0],
  ]),
  y: curve(t, [
    [-1.4, -4],
    [-0.98, 7, 0],
    [-0.58, -5, -48],
    [-0.31, -41, -220],
    [-0.105, -100, 0],
    [0, -13, VY],
    [0.052, 24, 0],
    [0.21, -6, -261],
    [0.61, -56, 0],
    [1, -42, 0],
  ]),
});
const taking = (t) => ({
  pitch: curve(t, [
    [-1.8, 18],
    [-1.15, 8],
    [-0.67, -6],
    [-0.21, 1],
    [-0.03, -10],
    [0, -11, 0],
    [0.074, -16, 0],
    [0.21, 6, 155],
    [0.59, 38, 26],
    [0.88, 42, 0],
    [1.4, 38, 0],
    [2.3, 41],
    [4.9, 40, 0],
  ]),
  x: -curve(t, [
    [-1.8, 186],
    [-1.23, 177],
    [-0.72, 153],
    [-0.34, 122],
    [-0.054, 110, 0],
    [0, 117, 241],
    [0.083, 138, 0],
    [0.33, 128, -60],
    [0.82, 115, 0],
    [1.5, 120],
    [2.8, 118, 0],
  ]),
  y: curve(t, [
    [-1.8, -56],
    [-1.25, -41],
    [-0.71, -43],
    [-0.22, -20, 82],
    [-0.041, -8, 0],
    [0, -13, -300],
    [0.013, -29, -1190],
    [0.081, -64, 0],
    [0.19, -54, 158],
    [0.55, -16, 40],
    [0.79, -11, 0],
    [1.47, -18, 0],
    [2.5, -13, 0],
  ]),
});
function ball(m, f) {
  const toss = m.id === 'Toss';
  /* 主角在畫面左邊、手指朝右；d＝朝哪一邊 */
  const place = (at, d, side) => {
    const q = turn(Z, d * at.pitch)
      .multiply(turn(Y, d > 0 ? 0 : 180))
      .multiply(turn(X, side === 'r' ? 90 : -90));
    return { q, at: V(at.x * d, at.y, 0) };
  };
  const t = toss ? f : f + 20;
  const u = (t - 58) / 60;
  const w = (t - 78) / 60;
  const give = place(throwing(u), 1, toss ? 'r' : 'l');
  const get = place(taking(w), -1, toss ? 'l' : 'r');
  const act = (id, side, frame, where, seated) => {
    const wrist = wristAt(id, side, frame);
    const inside = V(100, 0, (side === 'r' ? -1 : 1) * (48 - 1.6 * seated));
    return hand(side, reach(where.at, where.q, inside), where.q, wrist, fingersAt(id, side, frame));
  };
  const a = act('Toss', toss ? 'r' : 'l', clamp(t, 0, 148), give, 1);
  const b = act('Catch', toss ? 'l' : 'r', clamp(t - 20, 0, toss ? 102 : 192), get, 1);
  const at =
    u < 0
      ? give.at.clone()
      : w < 0
        ? V(-GAP / 2 + VX * u, -13 + VY * u - 0.5 * G * u * u, 0)
        : get.at.clone();
  const roll = turn(Z, u < 0 ? give.q && throwing(u).pitch : -Math.min(u, FLY + 0.02) * 300 - 10);
  return { hands: toss ? [a, b] : [b, a], props: [{ kind: 'ball', p: at, q: roll }] };
}

/* ---------- 全部轉一遍 ---------- */

const STEP = 2;
const chunks = [];
const clips = [];
const push = (columns) => {
  /* 一欄一欄存差值，高低位元組分開，壓得比較小 */
  for (const col of columns) {
    const n = col.length;
    const bytes = new Uint8Array(n * 2);
    let last = 0;
    col.forEach((v, i) => {
      const d = (v - last) & 0xffff;
      last = v;
      bytes[i] = d & 255;
      bytes[n + i] = d >> 8;
    });
    chunks.push(bytes);
  }
};
const quatColumns = (list) => {
  const cols = [[], [], [], []];
  let last = null;
  for (const q of list) {
    if (last && last.dot(q) < 0) q.set(-q.x, -q.y, -q.z, -q.w);
    last = q;
    for (const [k, v] of [q.x, q.y, q.z, q.w].entries()) cols[k].push(Math.round(v * 32767));
  }
  return cols;
};
const jointColumns = (list) => {
  const cols = [[], [], []];
  for (const q of list) {
    const g = q.w < 0 ? -1 : 1;
    for (const [k, v] of [q.x, q.y, q.z].entries()) cols[k].push(Math.round(v * g * 32767));
  }
  return cols;
};
const placeColumns = (list) => {
  const cols = [[], [], []];
  for (const v of list)
    [v.x, v.y, v.z].forEach((c, k) => {
      if (Math.abs(c) > 640) throw new Error(`離太遠：${c}`);
      cols[k].push(Math.round(c * 50));
    });
  return cols;
};
for (const m of catalog.takes) {
  const at =
    m.id === 'Stylus'
      ? writing
      : m.id === 'Toss' || m.id === 'Catch'
        ? (f) => ball(m, f)
        : m.synchronization
          ? (f) => pair(m, f)
          : (f) => solo(m, f);
  const frames = [];
  for (let f = 0; f < m.frames - 1; f += STEP) frames.push(at(f));
  frames.push(at(m.frames - 1));
  const first = frames[0];
  first.hands.forEach((_, h) => {
    push(placeColumns(frames.map((v) => v.hands[h].p)));
    push(quatColumns(frames.map((v) => v.hands[h].q)));
    push(quatColumns(frames.map((v) => v.hands[h].fore)));
    BONES.forEach((_b, i) => {
      push(jointColumns(frames.map((v) => v.hands[h].fingers[i])));
    });
  });
  first.props.forEach((_, k) => {
    push(placeColumns(frames.map((v) => v.props[k].p)));
    push(quatColumns(frames.map((v) => v.props[k].q)));
  });
  if (first.ink) push([0, 1].map((k) => frames.map((v) => Math.round(v.ink[k] * 32767))));
  clips.push({
    id: m.id,
    /** 格數（30 fps）與最後一格的時間 */
    count: frames.length,
    seconds: (m.frames - 1) / 60,
    loop: m.loop,
    hands: first.hands.map((h) => h.side).join(''),
    props: first.props.map((p) => p.kind),
    ...(first.ink ? { ink: 1 } : {}),
    /** 說明用的時刻（秒） */
    beats: ((m.interaction ?? m).events ?? m.events).map((e) => +(e.frame / 60).toFixed(3)),
  });
}
const total = chunks.reduce((n, c) => n + c.length, 0);
const all = new Uint8Array(total);
let to = 0;
for (const c of chunks) {
  all.set(c, to);
  to += c.length;
}
const packed = deflateSync(all, { level: 9 });
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'moves.bin'), packed);
fs.writeFileSync(path.join(out, 'moves.json'), `${JSON.stringify(clips)}\n`);
console.log(clips.length, '個動作', total, '→', packed.length, 'bytes');
