/** 杯子旁邊與底下的東西：桌面、杯墊、長湯匙、立著的小卡、杯口的糖、燒杯的刻度、淋醬與灑料。 */
import {
  BoxGeometry,
  type BufferGeometry,
  CanvasTexture,
  CylinderGeometry,
  Float32BufferAttribute,
  PlaneGeometry,
  RepeatWrapping,
  SRGBColorSpace,
} from 'three';
import type { CupShape } from './cups';
import { emblemSlab, heartCandy } from './forms-deco';
import { bake } from './forms-food';
import type { Recipe, Rim, Table, Under } from './model';
import {
  ball,
  curve,
  dice,
  join,
  lathe,
  many,
  mix,
  noise,
  type Part,
  painted,
  put,
  type RGB,
  rgb,
  skin,
  step,
  TAU,
  times,
  tube,
  type V3,
} from './mold';

const canvasOf = (w: number, h: number) => {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return { canvas, ctx: canvas.getContext('2d') as CanvasRenderingContext2D };
};
const textureOf = (canvas: HTMLCanvasElement): CanvasTexture => {
  const t = new CanvasTexture(canvas);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};

/* ---------- 桌面 ---------- */

/** 桌面的圖：一塊正方形，四邊接得起來 */
export function tableTexture(kind: Table, tint: string): CanvasTexture | null {
  if (kind === 'none' || kind === 'plain' || kind === 'glass') return null;
  const n = 1024;
  const { canvas, ctx } = canvasOf(n, n);
  const r = dice(`table-${kind}`);
  if (kind === 'wood') {
    for (let i = 0; i < 4; i++) {
      const x = i * 256;
      const base = 30 + r.range(-5, 5);
      ctx.fillStyle = `hsl(${base} 38% ${46 + r.range(-6, 6)}%)`;
      ctx.fillRect(x, 0, 256, n);
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, 0, 256, n);
      ctx.clip();
      for (let k = 0; k < 90; k++) {
        const y0 = x + r.range(0, 256);
        ctx.strokeStyle = `hsla(${base - 6} 45% ${r.next() > 0.5 ? 26 : 64}% / ${r.range(0.05, 0.22)})`;
        ctx.lineWidth = r.range(0.6, 3);
        ctx.beginPath();
        const w = r.range(2, 9);
        const f = r.int(1, 2);
        const o = r.range(0, 6);
        for (let y = 0; y <= n; y += 16) ctx.lineTo(y0 + Math.sin((y / n) * TAU * f + o) * w, y);
        ctx.stroke();
      }
      ctx.restore();
      ctx.fillStyle = 'rgba(30,14,4,.55)';
      ctx.fillRect(x, 0, 3, n);
    }
  } else if (kind === 'marble') {
    ctx.fillStyle = '#f4f2ef';
    ctx.fillRect(0, 0, n, n);
    ctx.filter = 'blur(2px)';
    for (let i = 0; i < 26; i++) {
      let [x, y] = [r.range(0, n), r.range(0, n)];
      let a = r.range(0.3, 1.1);
      ctx.strokeStyle = `rgba(92,96,108,${r.range(0.06, 0.34)})`;
      ctx.lineWidth = r.range(0.8, 5);
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let k = 0; k < 34; k++) {
        a += r.signed() * 0.42;
        x += Math.cos(a) * 26;
        y += Math.sin(a) * 26;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.filter = 'none';
  } else if (kind === 'gingham') {
    ctx.fillStyle = '#fffdf8';
    ctx.fillRect(0, 0, n, n);
    ctx.fillStyle = tint;
    ctx.globalAlpha = 0.5;
    for (let i = 0; i < 8; i++) {
      ctx.fillRect(i * 128, 0, 64, n);
      ctx.fillRect(0, i * 128, n, 64);
    }
    ctx.globalAlpha = 0.07;
    ctx.fillStyle = '#000';
    for (let i = 0; i < n; i += 4) {
      ctx.fillRect(i, 0, 1, n);
      ctx.fillRect(0, i, n, 1);
    }
    ctx.globalAlpha = 1;
  } else {
    /* 魔法陣：放在中央，不重複 */
    ctx.fillStyle = '#1b1430';
    ctx.fillRect(0, 0, n, n);
    ctx.translate(n / 2, n / 2);
    ctx.strokeStyle = tint;
    ctx.fillStyle = tint;
    ctx.shadowColor = tint;
    ctx.shadowBlur = 16;
    const hoop = (k: number, w: number) => {
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.arc(0, 0, k, 0, TAU);
      ctx.stroke();
    };
    for (const [k, w] of [
      [430, 5],
      [404, 2],
      [322, 3],
      [300, 2],
    ] as const)
      hoop(k, w);
    ctx.lineWidth = 3;
    for (const o of [0, 1]) {
      ctx.beginPath();
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * TAU + (o * Math.PI) / 3 - Math.PI / 2;
        ctx.lineTo(Math.cos(a) * 322, Math.sin(a) * 322);
      }
      ctx.closePath();
      ctx.stroke();
    }
    for (let i = 0; i < 36; i++) {
      ctx.save();
      ctx.rotate((i / 36) * TAU);
      ctx.translate(0, -363);
      ctx.lineWidth = 3;
      ctx.beginPath();
      const g = dice(i * 7 + 3);
      ctx.moveTo(g.range(-12, 12), -24);
      for (let k = 0; k < 3; k++) ctx.lineTo(g.range(-13, 13), -14 + k * 17);
      ctx.stroke();
      if (i % 3 === 0) {
        ctx.beginPath();
        ctx.arc(0, 0, 5, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }
  }
  const t = textureOf(canvas);
  if (kind !== 'magic') {
    t.wrapS = RepeatWrapping;
    t.wrapT = RepeatWrapping;
  }
  return t;
}

/* ---------- 杯墊、湯匙、小卡 ---------- */

export function underParts(kind: Under, foot: number): { parts: Part[]; thick: number } {
  if (kind === 'none') return { parts: [], thick: 0 };
  const r = foot + (kind === 'saucer' ? 2 : 1.3);
  if (kind === 'doily') {
    const n = 1024;
    const { canvas, ctx } = canvasOf(n, n);
    ctx.translate(n / 2, n / 2);
    ctx.fillStyle = '#fffdf8';
    ctx.beginPath();
    for (let i = 0; i <= 480; i++) {
      const a = (i / 480) * TAU;
      const k = 440 + 44 * Math.abs(Math.sin(a * 12)) ** 0.7;
      ctx.lineTo(Math.cos(a) * k, Math.sin(a) * k);
    }
    ctx.fill();
    ctx.globalCompositeOperation = 'destination-out';
    const hole = (k: number, count: number, size: number, turn = 0, tall = 1) => {
      for (let i = 0; i < count; i++) {
        ctx.save();
        ctx.rotate(((i + turn) / count) * TAU);
        ctx.beginPath();
        ctx.ellipse(0, -k, size, size * tall, 0, 0, TAU);
        ctx.fill();
        ctx.restore();
      }
    };
    hole(452, 24, 13, 0.5);
    hole(410, 48, 7);
    hole(372, 24, 13, 0.5, 1.9);
    hole(372, 24, 8, 0, 2.2);
    hole(326, 72, 4.5);
    const g = new PlaneGeometry(r * 2.1, r * 2.1);
    g.rotateX(-Math.PI / 2);
    g.translate(0, 0.012, 0);
    g.setAttribute('color', new Float32BufferAttribute(new Array(12).fill(1), 3));
    return { parts: [{ mat: 'plain', geo: g, map: textureOf(canvas) }], thick: 0.02 };
  }
  if (kind === 'saucer') {
    const white = rgb('#fdfcf8');
    return {
      thick: 0.3,
      parts: [
        {
          mat: 'candy',
          geo: put(
            lathe(
              [
                [0, -0.02],
                [foot * 0.7, -0.02],
                [r * 0.98, 0.42],
                [r, 0.5],
                [r * 0.96, 0.53],
                [r * 0.72, 0.2],
                [foot * 1.02, 0.1],
                [foot, 0],
                [0, 0],
              ].map(([x, y]) => [x as number, (y as number) + 0.3] as const),
              white,
              { nu: 96, nv: 60 },
            ),
            [0, -0.3, 0],
          ),
        },
      ],
    };
  }
  const wood = kind === 'wood';
  const a = rgb(wood ? '#b98650' : '#3e4348');
  const g = lathe(
    [
      [0, -0.35],
      [r - 0.05, -0.35],
      [r, -0.3],
      [r, -0.06],
      [r - 0.06, 0],
      [r * 0.5, 0],
      [0, 0],
    ],
    (_u, _v, p) =>
      wood
        ? mix(
            times(a, 0.75),
            times(a, 1.15),
            noise(p[0] * 0.9, p[1], p[2] * 9) * 0.6 + noise(p[0] * 3, 1, p[2] * 24) * 0.4,
          )
        : times(a, 0.8 + noise(p[0] * 3, p[1] * 3, p[2] * 3) * 0.4),
    { nu: 80, sharp: true },
  );
  return { parts: [{ mat: wood ? 'baked' : 'plain', geo: g }], thick: 0.35 };
}
export function spoonParts(foot: number): Part[] {
  const steel = rgb('#e9ebee');
  const handle = tube(
    (t) => [0, 0.16 + Math.sin(t * Math.PI) * 0.2, 1.2 - t * 12.5],
    (v) => 0.13 + 0.08 * step(0.7, 1, v),
    steel,
    { nu: 14, nv: 40, flat: 0.6 },
  );
  const scoop = skin(
    40,
    20,
    (u, v) => {
      const a = u * TAU;
      const q = v < 0.5 ? v * 2 : (1 - v) * 2;
      return [
        Math.cos(a) * q * 0.85,
        0.42 - 0.36 * (1 - q * q) + (v < 0.5 ? -0.05 : 0),
        2.5 + Math.sin(a) * q * 1.4,
      ];
    },
    steel,
  );
  return [{ mat: 'metal', geo: put(join([handle, scoop]), [foot + 2.6, 0, 1.6], [0, -16, 0]) }];
}
export function signParts(canvas: HTMLCanvasElement, foot: number): Part[] {
  const [w, h] = [4.4, 5.9];
  const paper = rgb('#fdf9f0');
  const lean = 12;
  const front = new BoxGeometry(w, h, 0.05);
  const face = new PlaneGeometry(w, h);
  face.translate(0, 0, 0.032);
  face.setAttribute('color', new Float32BufferAttribute(new Array(12).fill(1), 3));
  const at: V3 = [-foot - 4.1, h / 2 - 0.06, 0.9];
  const back = put(
    painted(new BoxGeometry(w, h, 0.05), times(paper, 0.86)),
    [0, 0, 0],
    [lean, 0, 0],
  );
  back.translate(0, 0, -Math.sin((lean * Math.PI) / 180) * h);
  const pose = (g: BufferGeometry) => put(g, at, [0, 20, 0]);
  return [
    {
      mat: 'plain',
      geo: join([pose(put(painted(front, paper), [0, 0, 0], [-lean, 0, 0])), pose(back)]),
    },
    { mat: 'plain', geo: pose(put(face, [0, 0, 0], [-lean, 0, 0])), map: textureOf(canvas) },
  ];
}

/* ---------- 杯口、刻度 ---------- */

export function rimParts(cup: CupShape, rim: Rim): Part[] {
  if (rim === 'none') return [];
  const wall = cup.cup.wall;
  const at = (a: number, down: number, out: number): V3 => {
    const y = cup.rim - down;
    const [dr, dy] = cup.wave(y, a);
    const r = cup.radius(y) + dr + wall / 2 + out;
    return [Math.cos(a) * r, y + dy, Math.sin(a) * r];
  };
  const metal = rim === 'gold' || rim === 'silver';
  if (metal || rim === 'choco') {
    const c = rgb(rim === 'gold' ? '#f0bf55' : rim === 'silver' ? '#eceef2' : '#4a2a1c');
    const g = dice(4);
    const deep = Array.from({ length: 40 }, () => g.range(0.25, 1.15));
    return [
      {
        mat: metal ? 'metal' : 'choco',
        geo: skin(
          160,
          8,
          (u, v) => {
            const a = u * TAU;
            const long = metal
              ? 0.16
              : 0.35 +
                (curve(
                  [...deep, ...deep.slice(0, 2)].map((x) => [x]),
                  (u * 40) / 41,
                )[0] as number) *
                  0.8;
            const t = v * 2 - 1;
            const side = Math.sign(t) * Math.min(1, Math.abs(t) * 3.2);
            return at(
              a,
              (Math.abs(t) - 0.14) * long - (metal ? 0 : 0.03),
              -side * (wall / 2 + (metal ? 0.012 : 0.07)),
            );
          },
          c,
        ),
      },
    ];
  }
  const r = dice(`rim-${rim}`);
  const white: RGB = [1, 1, 1];
  const spots = Array.from({ length: 900 }, () => {
    const a = r.range(0, TAU);
    const p = at(a, r.range(-0.1, 0.42) * r.next(), r.signed() * wall * 0.75);
    return {
      at: p,
      up: [r.signed(), r.signed(), r.signed()] as V3,
      scale: r.range(0.6, 1.4),
      spin: r.range(0, 3),
    };
  });
  return [
    {
      mat: rim === 'sugar' ? 'candy' : 'plain',
      geo: many(painted(new BoxGeometry(0.095, 0.095, 0.095), white), spots),
    },
  ];
}
export function markParts(cup: CupShape): Part[] {
  if (!cup.cup.marks) return [];
  const { canvas, ctx } = canvasOf(512, 1024);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 74px "Noto Sans TC", sans-serif';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < 8; i++) {
    const y = 960 - i * 122;
    const long = i % 2;
    ctx.fillRect(40, y - 6, long ? 210 : 120, 12);
    if (long) ctx.fillText(String((i + 1) * 25), 276, y + 4);
  }
  const r = cup.radius(5) + cup.cup.wall + 0.015;
  const g = new CylinderGeometry(r, r, 6.6, 24, 1, true, -0.62, 1);
  g.translate(0, 4.7, 0);
  g.setAttribute(
    'color',
    new Float32BufferAttribute(new Array(g.getAttribute('position').count * 3).fill(1), 3),
  );
  return [{ mat: 'plain', geo: g, map: textureOf(canvas) }];
}

/* ---------- 淋醬與灑料 ---------- */

/** 從正上方看下去，每一格最高多高 */
export class Heights {
  static readonly N = 112;
  static readonly HALF = 6.6;
  readonly data = new Float32Array(Heights.N * Heights.N).fill(-99);
  private cell(v: number): number {
    return Math.round(((v / Heights.HALF + 1) / 2) * (Heights.N - 1));
  }
  add(x: number, y: number, z: number): void {
    const [i, j] = [this.cell(x), this.cell(z)];
    const n = Heights.N;
    for (let b = -1; b <= 1; b++)
      for (let a = -1; a <= 1; a++) {
        const [p, q] = [i + a, j + b];
        if (p < 0 || q < 0 || p >= n || q >= n) continue;
        const k = q * n + p;
        const v = y - (a || b ? 0.02 : 0);
        if (v > (this.data[k] as number)) this.data[k] = v;
      }
  }
  /** 削掉太細的東西（櫻桃梗、薄片），醬才不會沿著它爬上去 */
  smooth(k: number): void {
    const n = Heights.N;
    const sweep = (from: Float32Array, pick: (a: number, b: number) => number): Float32Array => {
      const pass = (src: Float32Array, step: number, line: number) => {
        const out = new Float32Array(n * n);
        for (let q = 0; q < n; q++)
          for (let i = 0; i < n; i++) {
            let v = src[q * line + i * step] as number;
            for (let d = Math.max(0, i - k); d <= Math.min(n - 1, i + k); d++)
              v = pick(v, src[q * line + d * step] as number);
            out[q * line + i * step] = v;
          }
        return out;
      };
      return pass(pass(from, 1, n), n, 1);
    };
    this.data.set(sweep(sweep(this.data, Math.min), Math.max));
  }
  at(x: number, z: number): number {
    const n = Heights.N;
    const fx = Math.min(n - 1.001, Math.max(0, ((x / Heights.HALF + 1) / 2) * (n - 1)));
    const fz = Math.min(n - 1.001, Math.max(0, ((z / Heights.HALF + 1) / 2) * (n - 1)));
    const [i, j] = [Math.floor(fx), Math.floor(fz)];
    const [a, b] = [fx - i, fz - j];
    const g = (p: number, q: number) => this.data[(j + q) * n + i + p] as number;
    const top = Math.max(g(0, 0), g(1, 0), g(0, 1), g(1, 1));
    if (top < -50) return -99;
    const v = (p: number, q: number) => (g(p, q) < -50 ? top : g(p, q));
    return (v(0, 0) * (1 - a) + v(1, 0) * a) * (1 - b) + (v(0, 1) * (1 - a) + v(1, 1) * a) * b;
  }
}
export function syrupParts(
  r: Recipe,
  h: Heights,
  mouth: number,
  hill: readonly number[] | null,
): Part[] {
  if (r.syrup === 'none') return [];
  const color = rgb(r.syrupColor);
  const much = r.syrupMuch / 100;
  if (r.syrup === 'drip') {
    /* 從最大的那一球頂端往下流 */
    const [cx, , cz, big] = (hill ?? [0, 0, 0, mouth * 0.6]) as [number, number, number, number];
    const g = dice(9);
    const n = 9;
    const arms = Array.from({ length: n }, () => g.range(0.62, 1.12));
    const reach = (a: number) => {
      const t = ((a / TAU) * n + n) % n;
      const i = Math.floor(t);
      const f = 0.5 - 0.5 * Math.cos((t - i) * TAU);
      return (
        big * (0.52 + much * 0.3) * (1 - 0.34 * (1 - f) + ((arms[i] as number) - 0.85) * f * 0.7)
      );
    };
    /* 醬只會往下流：每個方向往外走時不再往上 */
    const crown = h.at(cx, cz) + 0.02;
    const sheet = skin(
      120,
      30,
      (u, v) => {
        const a = u * TAU;
        const q = 1 - v;
        const k = Math.min(big * 0.985, reach(a)) * q;
        const [x, z] = [cx + Math.cos(a) * k, cz + Math.sin(a) * k];
        const y = h.at(x, z);
        return [x, Math.min(crown, y < -50 ? 0 : y) + 0.09 - q ** 10 * 0.11, z];
      },
      color,
    );
    return [{ mat: 'choco', geo: sheet }];
  }
  const R = mouth * 0.92;
  const turns = r.syrup === 'spiral' ? 2 + much * 4 : 4 + much * 8;
  const n = 420;
  const pts: number[][] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    let [x, z] = [0, 0];
    if (r.syrup === 'spiral') {
      const a = t * turns * TAU;
      [x, z] = [Math.cos(a) * R * t, Math.sin(a) * R * t];
    } else {
      const a = 0.5;
      const p = (t * 2 - 1) * 0.94;
      const w = Math.sqrt(1 - p * p) * Math.sin(t * turns * Math.PI);
      [x, z] = [(p * Math.cos(a) - w * Math.sin(a)) * R, (p * Math.sin(a) + w * Math.cos(a)) * R];
    }
    const y = h.at(x, z);
    if (y > -50) pts.push([x, y + 0.03, z]);
  }
  if (pts.length < 4) return [];
  /* 高低差修得圓一點 */
  for (let k = 0; k < 2; k++)
    for (let i = 1; i < pts.length - 1; i++) {
      const [a, b, c] = [pts[i - 1], pts[i], pts[i + 1]] as [number[], number[], number[]];
      b[1] = Math.max(b[1] as number, ((a[1] as number) + (b[1] as number) + (c[1] as number)) / 3);
    }
  return [
    {
      mat: 'choco',
      geo: tube(
        (t) => curve(pts, t) as unknown as V3,
        (v) => 0.075 + 0.03 * much + (noise(v * 60, 1, 1) - 0.5) * 0.03,
        color,
        { nu: 7, nv: pts.length },
      ),
    },
  ];
}
export function sprinkleParts(r: Recipe, h: Heights, mouth: number): Part[] {
  if (r.sprinkle === 'none') return [];
  const g = dice(`sprinkle-${r.sprinkle}`);
  const base = rgb(r.sprinkleColor);
  const white: RGB = [1, 1, 1];
  const hues = ['#ffffff', '#ffd34d', '#6fc7e8', '#9ad36a'].map(rgb);
  const n = Math.round(
    12 + r.sprinkleMuch * (r.sprinkle === 'stars' || r.sprinkle === 'hearts' ? 0.7 : 2),
  );
  const spots: { at: V3; up: V3; scale: number; spin: number; color: RGB }[] = [];
  for (let i = 0; i < n * 3 && spots.length < n; i++) {
    const a = g.range(0, TAU);
    const k = Math.sqrt(g.next()) * mouth * 0.94;
    const [x, z] = [Math.cos(a) * k, Math.sin(a) * k];
    const y = h.at(x, z);
    if (y < -50) continue;
    const e = 0.12;
    const [dx, dz] = [h.at(x + e, z) - h.at(x - e, z), h.at(x, z + e) - h.at(x, z - e)];
    if (Math.hypot(dx, dz) > 0.75) continue;
    const up: V3 = [-dx / (2 * e), 1, -dz / (2 * e)];
    const lie = r.sprinkle === 'rods';
    spots.push({
      at: [x, y + 0.025, z],
      up: lie ? [g.signed() + up[2], (dx + dz) * 0.5, g.signed()] : up,
      scale: g.range(0.8, 1.2),
      spin: g.range(0, 6),
      color:
        r.sprinkle === 'rods' || r.sprinkle === 'beads'
          ? g.next() < 0.45
            ? base
            : g.pick(hues)
          : times(base, g.range(0.85, 1.1)),
    });
  }
  if (!spots.length) return [];
  const flat = (geo: BufferGeometry, k: number) => put(geo, [0, 0, 0], [-90, 0, 0], k);
  switch (r.sprinkle) {
    case 'rods':
      return [
        {
          mat: 'plain',
          geo: many(
            tube((t) => [0, (t - 0.5) * 0.36, 0], 0.055, white, { nu: 7, nv: 3 }),
            spots,
          ),
        },
      ];
    case 'beads':
      return [{ mat: 'candy', geo: many(ball(0.09, white, { nu: 12, nv: 8 }), spots) }];
    case 'stars':
      return [{ mat: 'candy', geo: many(flat(emblemSlab('star5', 0.5, 0.12, white), 1), spots) }];
    case 'hearts': {
      const p = heartCandy({ a: white, b: white, seed: 1 }).parts[0] as Part;
      return [{ mat: 'candy', geo: many(flat(p.geo, 0.17), spots) }];
    }
    case 'nuts':
      return [
        {
          mat: 'baked',
          geo: many(
            ball(1, bake(white, 1), {
              nu: 8,
              nv: 6,
              shape: ([x, y, z]) => {
                const k = 0.17 * (0.7 + noise(x * 2, y * 2, z * 2) * 0.7);
                return [x * k, y * k * 0.8, z * k];
              },
            }),
            spots,
          ),
        },
      ];
    default:
      return [
        {
          mat: 'metal',
          geo: many(
            skin(
              3,
              3,
              (u, v) => [(u - 0.5) * 0.24, noise(u * 4, v * 4, 1) * 0.06, (v - 0.5) * 0.2],
              white,
              false,
            ),
            spots,
          ),
        },
      ];
  }
}
