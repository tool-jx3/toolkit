/** 盒子裡轉的小人偶：全部用簡單的立體形狀拼，高約 1.8，站在 y＝0。 */
import {
  type BufferGeometry,
  CapsuleGeometry,
  CatmullRomCurve3,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  LatheGeometry,
  type Material,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Shape,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
} from 'three';
import { createRandom } from '@/core/timeline/random';
import { sheet, textureOf } from './looks';
import type { FigureId } from './model';

type P3 = readonly [number, number, number];
const china = (color: string, rough = 0.28) =>
  new MeshPhysicalMaterial({ color, roughness: rough, clearcoat: 0.7, clearcoatRoughness: 0.15 });
const plain = (color: string, rough = 0.6) => new MeshStandardMaterial({ color, roughness: rough });
const put = (
  g: Group,
  geo: BufferGeometry,
  mat: Material,
  at: P3 = [0, 0, 0],
  scale: P3 | number = 1,
  turn: P3 = [0, 0, 0],
): Mesh => {
  const m = new Mesh(geo, mat);
  m.position.set(...at);
  if (typeof scale === 'number') m.scale.setScalar(scale);
  else m.scale.set(...scale);
  m.rotation.set(...turn);
  m.castShadow = true;
  m.receiveShadow = true;
  g.add(m);
  return m;
};
const ball = (r = 1) => new SphereGeometry(r, 28, 20);
const tube = (pts: readonly P3[], r: number, seg = 28) =>
  new TubeGeometry(new CatmullRomCurve3(pts.map((p) => new Vector3(...p))), seg, r, 10);
const lathe = (pts: readonly (readonly [number, number])[], seg = 36) =>
  new LatheGeometry(
    pts.map((p) => new Vector2(...p)),
    seg,
  );

function dancer(g: Group) {
  const skin = china('#f8e3d6');
  const pink = china('#f3b3bf', 0.4);
  const hair = china('#5b3726', 0.4);
  /* 站著的腳、彎起來的腳 */
  put(
    g,
    tube(
      [
        [0, 0.02, 0],
        [0.012, 0.3, 0.012],
        [0, 0.62, 0],
        [0, 0.88, 0],
      ],
      0.042,
    ),
    skin,
  );
  put(g, new ConeGeometry(0.042, 0.16, 12), pink, [0, 0.075, 0], 1, [Math.PI, 0, 0]);
  put(
    g,
    tube(
      [
        [0.02, 0.86, 0],
        [0.24, 0.72, 0.07],
        [0.27, 0.63, 0.06],
        [0.05, 0.47, 0.03],
      ],
      0.04,
    ),
    skin,
  );
  put(g, ball(0.047), pink, [0.045, 0.45, 0.03], [1, 1.7, 1], [0, 0, -0.9]);
  /* 蓬裙：一層一層波浪邊的圓盤 */
  const tulle = new MeshPhysicalMaterial({
    color: '#ffe3e8',
    roughness: 0.7,
    side: DoubleSide,
    transparent: true,
    opacity: 0.9,
  });
  [0.46, 0.5, 0.44].forEach((r, i) => {
    const geo = lathe(
      [
        [0.07, 0.03],
        [r * 0.45, 0.02],
        [r * 0.8, -0.015],
        [r, -0.05],
      ],
      96,
    );
    const pos = geo.attributes.position!;
    for (let k = 0; k < pos.count; k++) {
      const [x, z] = [pos.getX(k), pos.getZ(k)];
      const q = Math.hypot(x, z) / r;
      pos.setY(k, pos.getY(k) + Math.sin(Math.atan2(z, x) * 16 + i * 2) * 0.026 * q ** 2);
    }
    geo.computeVertexNormals();
    put(g, geo, tulle, [0, 0.93 - i * 0.032, 0]);
  });
  put(
    g,
    lathe([
      [0.001, 0.88],
      [0.1, 0.89],
      [0.085, 1.0],
      [0.074, 1.05],
      [0.1, 1.17],
      [0.105, 1.22],
      [0.07, 1.27],
      [0.034, 1.3],
      [0.03, 1.36],
    ]),
    pink,
  );
  put(
    g,
    lathe([
      [0.106, 1.215],
      [0.072, 1.272],
      [0.036, 1.3],
      [0.031, 1.4],
      [0.001, 1.4],
    ]),
    skin,
    [0, 0.002, 0],
    1.004,
  );
  put(g, ball(0.1), skin, [0, 1.46, 0], [0.92, 1.08, 0.96]);
  put(g, ball(0.107), hair, [0, 1.482, -0.016], [0.95, 1.02, 0.95]);
  put(g, ball(0.05), hair, [0, 1.6, -0.035]);
  put(g, new TorusGeometry(0.046, 0.014, 8, 20), pink, [0, 1.572, -0.03], 1, [Math.PI / 2, 0, 0]);
  /* 臉露出來的部分 */
  put(g, ball(0.093), skin, [0, 1.448, 0.024], [0.88, 1.02, 0.92]);
  const ink = plain('#4a2a22');
  for (const s of [-1, 1]) {
    put(g, ball(0.0095), ink, [s * 0.034, 1.456, 0.106], [1.2, 0.8, 0.5]);
    put(g, ball(0.017), china('#f2a6a0'), [s * 0.05, 1.426, 0.094], [1, 0.6, 0.3]);
    /* 手舉成一個圓 */
    put(
      g,
      tube(
        [
          [s * 0.1, 1.215, 0],
          [s * 0.25, 1.32, 0.05],
          [s * 0.255, 1.52, 0.07],
          [s * 0.14, 1.72, 0.06],
          [s * 0.03, 1.77, 0.05],
        ],
        0.0245,
      ),
      skin,
    );
  }
  put(g, ball(0.011), china('#d9606a'), [0, 1.408, 0.107], [1.3, 0.6, 0.5]);
}
function rabbit(g: Group) {
  const fur = china('#fbf6ef', 0.45);
  const pink = china('#f0b6b8', 0.5);
  const ink = china('#2b1d1d', 0.15);
  put(g, ball(0.36), fur, [0, 0.36, 0], [1, 1.06, 0.92]);
  put(g, ball(0.27), fur, [0, 0.88, 0.04], [1.04, 0.95, 0.95]);
  put(g, ball(0.1), fur, [0, 0.24, -0.35]);
  for (const s of [-1, 1]) {
    put(g, ball(0.09), fur, [s * 0.12, 1.32, 0], [0.75, 3, 0.5], [0, 0, s * -0.16]);
    put(g, ball(0.06), pink, [s * 0.123, 1.32, 0.034], [0.65, 3.2, 0.3], [0, 0, s * -0.16]);
    put(g, ball(0.034), ink, [s * 0.105, 0.92, 0.27], [0.85, 1.15, 0.6]);
    put(g, ball(0.0095), china('#ffffff', 0.1), [s * 0.105 + 0.01, 0.935, 0.292]);
    put(g, ball(0.044), pink, [s * 0.17, 0.84, 0.235], [1, 0.6, 0.35]);
    put(g, ball(0.085), fur, [s * 0.16, 0.5, 0.27], [0.75, 1.3, 0.8], [-0.5, 0, s * 0.4]);
    put(g, ball(0.13), fur, [s * 0.18, 0.075, 0.2], [0.8, 0.55, 1.3]);
  }
  put(g, ball(0.024), pink, [0, 0.862, 0.296], [1.2, 0.8, 0.7]);
  const ribbon = china('#c23a4b', 0.35);
  for (const s of [-1, 1])
    put(
      g,
      new ConeGeometry(0.085, 0.15, 18),
      ribbon,
      [s * 0.085, 0.655, 0.25],
      [1, 1, 0.55],
      [0, 0, s * 1.57],
    );
  put(g, ball(0.036), ribbon, [0, 0.655, 0.27]);
}
function cat(g: Group) {
  const fur = china('#26242b', 0.32);
  const gold = new MeshStandardMaterial({ color: '#e8b954', metalness: 1, roughness: 0.25 });
  put(
    g,
    lathe([
      [0.001, 0],
      [0.32, 0.02],
      [0.37, 0.16],
      [0.31, 0.42],
      [0.2, 0.68],
      [0.15, 0.86],
      [0.001, 0.92],
    ]),
    fur,
    [0, 0, 0],
    [1, 1, 0.92],
  );
  put(g, ball(0.245), fur, [0, 1.02, 0.06], [1.12, 0.94, 0.95]);
  for (const s of [-1, 1]) {
    put(
      g,
      new ConeGeometry(0.11, 0.24, 4),
      fur,
      [s * 0.165, 1.27, 0.04],
      [1, 1, 0.55],
      [0, 0.78, s * -0.22],
    );
    put(g, ball(0.055), gold, [s * 0.095, 1.05, 0.268], [1, 0.86, 0.35]);
    put(g, ball(0.02), plain('#08070a'), [s * 0.095, 1.05, 0.289], [0.6, 1.9, 0.4]);
    put(g, new CapsuleGeometry(0.062, 0.4, 6, 14), fur, [s * 0.1, 0.27, 0.27], 1, [-0.1, 0, 0]);
    put(g, ball(0.075), fur, [s * 0.1, 0.055, 0.34], [1, 0.75, 1.3]);
  }
  put(g, ball(0.019), china('#d58a90'), [0, 0.985, 0.302], [1.3, 0.8, 0.6]);
  put(
    g,
    tube(
      [
        [0.18, 0.1, -0.25],
        [0.5, 0.08, -0.15],
        [0.56, 0.3, 0.05],
        [0.44, 0.5, 0.05],
        [0.5, 0.66, 0.02],
      ],
      0.052,
      40,
    ),
    fur,
  );
  put(g, new TorusGeometry(0.17, 0.02, 10, 32), china('#b3202e'), [0, 0.835, 0.03], 1, [1.5, 0, 0]);
  put(g, ball(0.05), gold, [0, 0.79, 0.205]);
}
function swan(g: Group) {
  const white = china('#fdfcfa', 0.36);
  put(g, ball(0.42), white, [0, 0.36, -0.08], [0.78, 0.6, 1.15], [0.1, 0, 0]);
  put(g, new ConeGeometry(0.16, 0.4, 18), white, [0, 0.52, -0.56], [1, 1, 0.5], [-1, 0, 0]);
  put(
    g,
    tube(
      [
        [0, 0.42, 0.28],
        [0, 0.72, 0.5],
        [0, 0.98, 0.36],
        [0, 1.2, 0.2],
        [0, 1.4, 0.28],
        [0, 1.42, 0.42],
      ],
      0.07,
      44,
    ),
    white,
  );
  put(g, ball(0.105), white, [0, 1.41, 0.43], [0.85, 0.85, 1.15]);
  put(
    g,
    new ConeGeometry(0.045, 0.2, 14),
    china('#ec8a35'),
    [0, 1.37, 0.6],
    [1, 1, 0.7],
    [1.75, 0, 0],
  );
  const ink = china('#1d1a1c', 0.2);
  put(g, ball(0.035), ink, [0, 1.41, 0.525], [1, 0.9, 0.7]);
  for (const s of [-1, 1]) {
    put(g, ball(0.013), ink, [s * 0.077, 1.44, 0.47]);
    /* 翅膀：五片羽毛疊著往後翹 */
    for (let i = 0; i < 5; i++)
      put(
        g,
        ball(0.3),
        white,
        [s * (0.29 - i * 0.012), 0.5 + i * 0.062, -0.12 - i * 0.085],
        [0.16, 0.36 - i * 0.03, 1.02],
        [0.34 + i * 0.13, s * -0.1, s * 0.22],
      );
  }
  put(
    g,
    new TorusGeometry(0.1, 0.026, 8, 24),
    new MeshStandardMaterial({ color: '#e8b954', metalness: 1, roughness: 0.25 }),
    [0, 1.52, 0.4],
    1,
    [1.4, 0, 0],
  );
}
function tree(g: Group) {
  const r = createRandom('music-box:tree');
  const green = plain('#2f6b46', 0.75);
  const snow = plain('#f4f8fb', 0.8);
  put(g, new CylinderGeometry(0.07, 0.085, 0.24, 14), plain('#6b452b'), [0, 0.12, 0]);
  const tiers = [
    [0.56, 0.6, 0.45],
    [0.45, 0.54, 0.79],
    [0.33, 0.48, 1.12],
    [0.2, 0.38, 1.42],
  ] as const;
  for (const [w, h, y] of tiers) {
    const geo = new ConeGeometry(w, h, 40, 3);
    const pos = geo.attributes.position!;
    for (let k = 0; k < pos.count; k++) {
      const [x, z] = [pos.getX(k), pos.getZ(k)];
      const a = Math.atan2(z, x);
      const q = Math.hypot(x, z) / w;
      const f = 1 + Math.sin(a * 9) * 0.07 * q;
      pos.setXYZ(k, x * f, pos.getY(k) - Math.cos(a * 9) * 0.025 * q, z * f);
    }
    geo.computeVertexNormals();
    put(g, geo, green, [0, y, 0]);
    put(g, new ConeGeometry(w * 0.52, h * 0.5, 30), snow, [0, y + h * 0.265, 0], [1.02, 1, 1.02]);
  }
  const colors = ['#d43b45', '#e8b954', '#4f8fd6', '#f4f1ea'].map((c) => china(c, 0.15));
  for (const [w, h, y] of tiers)
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + y * 2;
      put(g, ball(0.037), r.pick(colors), [
        Math.cos(a) * w * 0.86,
        y - h * 0.4,
        Math.sin(a) * w * 0.86,
      ]);
    }
  put(
    g,
    starShape(0.15, 0.05),
    new MeshStandardMaterial({
      color: '#ffd35e',
      metalness: 0.9,
      roughness: 0.25,
      emissive: '#a06a10',
      emissiveIntensity: 0.5,
    }),
    [0, 1.71, -0.025],
  );
}
function starShape(r: number, depth: number) {
  const s = new Shape();
  for (let i = 0; i < 10; i++) {
    const q = i % 2 ? r * 0.45 : r;
    const a = (i * Math.PI) / 5 + Math.PI / 2;
    if (i) s.lineTo(Math.cos(a) * q, Math.sin(a) * q);
    else s.moveTo(Math.cos(a) * q, Math.sin(a) * q);
  }
  return new ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelSize: 0.012,
    bevelThickness: 0.012,
    bevelSegments: 2,
  });
}
function castle(g: Group) {
  const wall = china('#efe6f2', 0.5);
  const roof = china('#5a6fb8', 0.3);
  const glow = new MeshBasicMaterial({ color: '#ffdf96' });
  put(g, new CylinderGeometry(0.58, 0.64, 0.16, 40), plain('#7d9a72', 0.9), [0, 0.08, 0]);
  put(g, new CylinderGeometry(0.36, 0.38, 0.42, 8), wall, [0, 0.36, 0]);
  const tower = (x: number, z: number, r: number, h: number, color = roof) => {
    put(g, new CylinderGeometry(r, r * 1.05, h, 18), wall, [x, 0.14 + h / 2, z]);
    put(g, new CylinderGeometry(r * 1.2, r, 0.05, 18), wall, [x, 0.14 + h, z]);
    put(g, new ConeGeometry(r * 1.32, r * 3.3, 20), color, [x, 0.16 + h + r * 1.65, z]);
    put(
      g,
      ball(0.018),
      new MeshStandardMaterial({ color: '#e8b954', metalness: 1, roughness: 0.3 }),
      [x, 0.17 + h + r * 3.32, z],
    );
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + 0.4;
      put(
        g,
        ball(0.03),
        glow,
        [x + Math.cos(a) * r, h * 0.8, z + Math.sin(a) * r],
        [0.7, 1.7, 0.7],
      );
    }
  };
  tower(0, 0, 0.17, 1.05);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.3;
    tower(
      Math.cos(a) * 0.38,
      Math.sin(a) * 0.38,
      0.095,
      0.5 + (i % 3) * 0.14,
      i % 2 ? china('#c76a8a', 0.3) : roof,
    );
  }
  put(
    g,
    new CylinderGeometry(0.075, 0.075, 0.2, 16, 1, false, 0, Math.PI),
    plain('#5a3d2a'),
    [0, 0.26, 0.335],
    1,
    [0, -1.57, 0],
  );
}
function moon(g: Group) {
  const gold = new MeshStandardMaterial({ color: '#f1cf7d', metalness: 0.85, roughness: 0.26 });
  const s = new Shape();
  s.absarc(0, 0, 0.56, 0.9, Math.PI * 2 - 0.9, false);
  s.absarc(0.27, 0, 0.46, -1.24, 1.24, true);
  put(
    g,
    new ExtrudeGeometry(s, {
      depth: 0.1,
      bevelEnabled: true,
      bevelSize: 0.03,
      bevelThickness: 0.04,
      bevelSegments: 5,
      curveSegments: 48,
    }),
    gold,
    [0.05, 1.06, -0.05],
    1,
    [0, 0, 0.25],
  );
  put(g, new CylinderGeometry(0.022, 0.022, 0.54, 12), gold, [0, 0.27, 0]);
  put(
    g,
    lathe([
      [0.001, 0.09],
      [0.05, 0.08],
      [0.2, 0.02],
      [0.2, 0],
    ]),
    gold,
  );
  const pale = china('#fff2cf', 0.2);
  put(g, new CylinderGeometry(0.004, 0.004, 0.26, 6), gold, [0.3, 1.25, 0]);
  put(g, starShape(0.13, 0.05), pale, [0.3, 1.04, -0.025]);
  put(g, starShape(0.075, 0.04), pale, [0.5, 1.36, -0.02], 1, [0, 0, 0.3]);
  put(g, starShape(0.055, 0.04), pale, [0.44, 0.78, -0.02], 1, [0, 0, -0.2]);
}
function rose(g: Group) {
  const green = china('#3f7048', 0.45);
  const red = new MeshPhysicalMaterial({
    color: '#b3142d',
    roughness: 0.42,
    clearcoat: 0.4,
    side: DoubleSide,
  });
  put(
    g,
    tube(
      [
        [0, 0, 0],
        [0.05, 0.4, 0.02],
        [-0.03, 0.8, 0],
        [0, 1.18, 0],
      ],
      0.03,
    ),
    green,
  );
  for (const [y, a, s] of [
    [0.42, 0.4, 1],
    [0.66, 3.5, 0.85],
    [0.3, 2.2, 0.8],
  ] as const) {
    const leaf = put(
      g,
      ball(0.2),
      green,
      [Math.cos(a) * 0.2 * s, y + 0.06, Math.sin(a) * 0.2 * s],
      [1.25 * s, 0.1, 0.6 * s],
    );
    leaf.rotation.set(0, -a, 0.45);
  }
  /* 花瓣：杯子形狀的一片，由裡到外越來越開 */
  const rings = [
    [2, 0.075, 0.27, 0],
    [3, 0.13, 0.27, 0.1],
    [4, 0.19, 0.27, 0.3],
    [5, 0.25, 0.255, 0.58],
    [6, 0.3, 0.23, 0.95],
  ] as const;
  rings.forEach(([n, r, h, open], ring) => {
    for (let i = 0; i < n; i++) {
      const wide = ((Math.PI * 2) / n) * 1.45;
      const geo = new PlaneGeometry(1, 1, 12, 10);
      const pos = geo.attributes.position!;
      for (let k = 0; k < pos.count; k++) {
        const u = pos.getX(k);
        const v = pos.getY(k) + 0.5;
        const a = u * wide * (0.5 + 0.5 * Math.sin(Math.min(1, v * 1.1) * Math.PI * 0.6));
        const out = r * (0.45 + 0.55 * Math.sin(v * 1.7)) + open * v ** 2.4 * 0.14;
        pos.setXYZ(
          k,
          Math.sin(a) * out,
          h * v * (1 - u * u * 0.75) - open * v ** 4 * 0.06,
          Math.cos(a) * out,
        );
      }
      geo.computeVertexNormals();
      put(g, geo, red, [0, 1.15, 0], 1.15, [0, (i / n) * Math.PI * 2 + ring * 0.8, 0]);
    }
  });
  put(g, ball(0.1), green, [0, 1.16, 0], [1, 0.6, 1]);
}
function skull(g: Group) {
  const bone = china('#ece2cb', 0.5);
  const dark = plain('#15100d', 1);
  const books = [
    ['#5c2323', 0.62, 0.1],
    ['#28415a', 0.56, -0.2],
    ['#5a4a22', 0.5, 0.3],
  ] as const;
  books.forEach(([c, w, turn], i) => {
    const at = 0.075 + i * 0.15;
    const b = new Shape();
    b.moveTo(-w / 2, -0.21)
      .lineTo(w / 2, -0.21)
      .lineTo(w / 2, 0.21)
      .lineTo(-w / 2, 0.21);
    const cover = new ExtrudeGeometry(b, {
      depth: 0.13,
      bevelEnabled: true,
      bevelSize: 0.01,
      bevelThickness: 0.008,
      bevelSegments: 2,
    });
    put(g, cover, plain(c, 0.7), [0, at - 0.065, 0], 1, [-Math.PI / 2, 0, turn]);
    put(
      g,
      cover,
      plain('#e8dcc0', 0.9),
      [0.012 * Math.cos(turn), at - 0.045, 0.02],
      [0.99, 0.985, 0.7],
      [-Math.PI / 2, 0, turn],
    );
  });
  const y = 0.86;
  put(g, ball(0.34), bone, [0, y, -0.04], [0.92, 0.96, 1.1]);
  put(g, ball(0.2), bone, [0, y - 0.19, 0.16], [1.1, 0.95, 0.85]);
  put(
    g,
    new CapsuleGeometry(0.105, 0.13, 6, 18),
    bone,
    [0, y - 0.335, 0.17],
    [1, 0.75, 1],
    [0, 0, 1.57],
  );
  for (const s of [-1, 1]) {
    put(g, ball(0.09), dark, [s * 0.12, y - 0.075, 0.265], [1, 1.08, 0.55]);
    put(g, ball(0.075), bone, [s * 0.215, y - 0.17, 0.2], [0.8, 0.6, 1]);
  }
  put(g, new ConeGeometry(0.042, 0.1, 3), dark, [0, y - 0.19, 0.325], [1, 1, 0.5]);
  for (let i = -3; i <= 3; i++) {
    put(g, new CapsuleGeometry(0.018, 0.045, 4, 8), bone, [
      i * 0.036,
      y - 0.29,
      0.285 - Math.abs(i) * 0.011,
    ]);
    put(g, new CapsuleGeometry(0.0055, 0.06, 4, 6), dark, [
      i * 0.036 + 0.018,
      y - 0.295,
      0.293 - Math.abs(i + 0.5) * 0.011,
    ]);
  }
  const wax = china('#f6edd8', 0.5);
  put(g, new CylinderGeometry(0.07, 0.08, 0.2, 18), wax, [0, y + 0.41, -0.04]);
  put(g, ball(0.09), wax, [0, y + 0.325, -0.04], [1.2, 0.35, 1.2]);
  put(
    g,
    ball(0.034),
    new MeshBasicMaterial({ color: '#ffd27a' }),
    [0, y + 0.575, -0.04],
    [1, 2.1, 1],
  );
}
function own(g: Group, image: ImageBitmap) {
  const k = Math.min(1, 1024 / Math.max(image.width, image.height));
  const c = sheet(
    Math.max(1, Math.round(image.width * k)),
    Math.max(1, Math.round(image.height * k)),
    (x) => x.drawImage(image, 0, 0, image.width * k, image.height * k),
  );
  const tall = Math.min(1.95, (1.7 * image.height) / image.width);
  const wide = (tall * image.width) / image.height;
  const m = new MeshStandardMaterial({
    map: textureOf(c),
    transparent: true,
    alphaTest: 0.35,
    side: DoubleSide,
    roughness: 0.4,
  });
  const card = put(g, new PlaneGeometry(wide, tall), m, [0, tall / 2 + 0.05, 0]);
  card.receiveShadow = false;
  const clear = new MeshPhysicalMaterial({
    color: '#ffffff',
    transparent: true,
    opacity: 0.35,
    roughness: 0.05,
    clearcoat: 1,
  });
  put(g, new CylinderGeometry(0.4, 0.42, 0.06, 40), clear, [0, 0.03, 0]);
}

const MAKE: Partial<Record<FigureId, (g: Group) => void>> = {
  dancer,
  rabbit,
  cat,
  swan,
  tree,
  castle,
  moon,
  rose,
  skull,
};
export function makeFigure(id: FigureId, image: ImageBitmap | null): Group {
  const g = new Group();
  if (id === 'own') {
    if (image) own(g, image);
  } else MAKE[id]?.(g);
  return g;
}
