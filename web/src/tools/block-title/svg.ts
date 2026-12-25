/**
 * 向量版：把看得到的每一格算成平面的色塊，由遠到近疊起來（painter's algorithm）。
 * 同一個字裡：描邊的殼 → 側面（離消失點遠的先畫）→ 正面。同色的格子併成大塊，檔案才不會太大。
 */
import type { Built, Piece, Vec } from './build';
import { type Eye, type Frame, project } from './camera';
import type { TitleDoc } from './doc';
import { effectSizes } from './stage';

const WIDE = 2000;
const hex = (r: number, g: number, b: number): string =>
  `#${[r, g, b]
    .map((v) =>
      Math.min(255, Math.round(v / 5) * 5)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
const far = (eye: Eye, p: Vec) => Math.hypot(p[0] - eye.at[0], p[1] - eye.at[1], p[2] - eye.at[2]);
type Spot = readonly [number, number];
interface Shape {
  color: string;
  /** 幾格 */
  size: number;
  path: string;
}
/** 畫面上的四個點是不是逆時針（面向鏡頭） */
const facing = (p: readonly Spot[]): number => {
  let a = 0;
  for (let i = 0; i < p.length; i++) {
    const [x, y] = p[i] as Spot;
    const [u, v] = p[(i + 1) % p.length] as Spot;
    a += x * v - u * y;
  }
  return a;
};
const at = (list: Float32Array, i: number): Vec => [
  list[i * 3] as number,
  list[i * 3 + 1] as number,
  list[i * 3 + 2] as number,
];
const mix = (a: Vec, b: Vec, k: number): Vec => [
  a[0] + (b[0] - a[0]) * k,
  a[1] + (b[1] - a[1]) * k,
  a[2] + (b[2] - a[2]) * k,
];

/** 一塊長方形的格子併成同色的大塊 */
export function mergeCells(
  w: number,
  h: number,
  colorAt: (x: number, y: number) => string,
): { x: number; y: number; w: number; h: number; color: string }[] {
  const grid = Array.from({ length: w * h }, (_, i) => colorAt(i % w, Math.floor(i / w)));
  const used = new Uint8Array(w * h);
  const out: { x: number; y: number; w: number; h: number; color: string }[] = [];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const color = grid[y * w + x];
      if (!color || used[y * w + x]) continue;
      let wide = 1;
      while (x + wide < w && !used[y * w + x + wide] && grid[y * w + x + wide] === color) wide++;
      let tall = 1;
      const same = (row: number) => {
        for (let i = x; i < x + wide; i++)
          if (used[row * w + i] || grid[row * w + i] !== color) return false;
        return true;
      };
      while (y + tall < h && same(y + tall)) tall++;
      for (let j = y; j < y + tall; j++) used.fill(1, j * w + x, j * w + x + wide);
      out.push({ x, y, w: wide, h: tall, color });
    }
  return out;
}

export function titleSvg(built: Built, d: TitleDoc, eye: Eye, frame: Frame): string {
  const tall = Math.round((WIDE * (frame.top - frame.bottom)) / (frame.right - frame.left));
  const k = WIDE / (frame.right - frame.left);
  const flat = (p: Vec): Spot => {
    const [x, y] = project(eye, p[0], p[1], p[2]);
    return [x, y];
  };
  const pt = ([x, y]: Spot) =>
    `${Math.round((x - frame.left) * k * 10) / 10} ${Math.round((frame.top - y) * k * 10) / 10}`;
  const poly = (p: readonly Spot[]) =>
    `M${(facing(p) < 0 ? [...p].reverse() : p).map(pt).join('L')}z`;
  /** 同色的收成一條路徑 */
  const paint = (shapes: readonly Shape[]) => {
    const by = new Map<string, string[]>();
    for (const { color, path } of shapes) {
      const list = by.get(color);
      if (list) list.push(path);
      else by.set(color, [path]);
    }
    return [...by].map(([c, v]) => `<path fill="${c}" d="${v.join('')}"/>`).join('');
  };
  /** 先墊一整片最常見的顏色（邊緣多畫一點點），格子之間才不會露出細縫 */
  const under = (shapes: readonly Shape[], outline: string) => {
    const count = new Map<string, number>();
    for (const { color, size } of shapes) count.set(color, (count.get(color) ?? 0) + size);
    const [color] = [...count].sort((x, y) => y[1] - x[1])[0] ?? ['#000'];
    return `<path fill="${color}" stroke="${color}" stroke-width=".7" d="${outline}"/>${paint(
      shapes.filter((v) => v.color !== color),
    )}`;
  };

  const outer: string[] = [];
  const drawPiece = (p: Piece): string => {
    const { pos, uv, tone, kind } = p.faces;
    const { skin } = p;
    const color = (u: number, v: number, shade: number) => {
      const i = (v * skin.w + u) * 4;
      return hex(
        (skin.data[i] as number) * shade,
        (skin.data[i + 1] as number) * shade,
        (skin.data[i + 2] as number) * shade,
      );
    };
    const caps: Shape[] = [];
    const cap: string[] = [];
    const walls: { key: number; out: string }[] = [];
    const n = tone.length / 4;
    for (let q = 0; q < n; q++) {
      const v3 = [0, 1, 2, 3].map((c) => at(pos, q * 4 + c)) as [Vec, Vec, Vec, Vec];
      const v2 = v3.map(flat);
      if (facing(v2) <= 1e-12) continue;
      const whole = poly(v2);
      outer.push(whole);
      const tex = (c: number): Spot => [
        uv[(q * 4 + c) * 2] as number,
        uv[(q * 4 + c) * 2 + 1] as number,
      ];
      const [a, b, e] = [tex(0), tex(1), tex(3)];
      const side = kind[q * 4] === 0;

      const [near, deep] = [tone[q * 4] as number, tone[q * 4 + 2] as number];
      /* 四個點 → 平面上的任何一點：a→b 是橫的，a→e 是直的 */
      const spot = (u: number, v: number): Spot =>
        flat(mix(mix(v3[0], v3[1], u), mix(v3[3], v3[2], u), v));
      const steps = (p0: Spot, p1: Spot) =>
        Math.max(1, Math.round(Math.abs(p1[0] - p0[0]) + Math.abs(p1[1] - p0[1])));
      const [w, h] = [steps(a, b), steps(a, e)];
      const cells = mergeCells(w, h, (x, y) => {
        const [fu, fv] = [(x + 0.5) / w, (y + 0.5) / h];
        const u = Math.floor(a[0] + (b[0] - a[0]) * fu + (e[0] - a[0]) * fv);
        const v = Math.floor(a[1] + (b[1] - a[1]) * fu + (e[1] - a[1]) * fv);
        return color(u, v, near + (deep - near) * fv);
      }).map((r) => ({
        color: r.color,
        size: r.w * r.h,
        path: poly([
          spot(r.x / w, r.y / h),
          spot((r.x + r.w) / w, r.y / h),
          spot((r.x + r.w) / w, (r.y + r.h) / h),
          spot(r.x / w, (r.y + r.h) / h),
        ]),
      }));
      if (side) walls.push({ key: far(eye, mix(v3[0], v3[1], 0.5)), out: under(cells, whole) });
      else {
        caps.push(...cells);
        cap.push(whole);
      }
    }
    const rim: string[] = [];
    for (let i = 0; i < p.hull.length / 12; i++) {
      const v2 = [0, 1, 2, 3].map((c) => flat(at(p.hull, i * 4 + c)));
      if (facing(v2) >= 0) continue;
      rim.push(poly(v2));
    }
    outer.push(...rim);
    const [r, g, b] = p.outline;
    walls.sort((x, y) => y.key - x.key);
    return `<g>${rim.length ? `<path fill="${hex(r, g, b)}" d="${rim.join('')}"/>` : ''}${walls
      .map((v) => v.out)
      .join('')}${cap.length ? under(caps, cap.join('')) : ''}</g>`;
  };

  /* 一段一段由遠到近；同一段裡離消失點遠的字先畫 */
  const rows = new Map<number, Piece[]>();
  for (const p of built.pieces) rows.set(p.row, [...(rows.get(p.row) ?? []), p]);
  const middle = (list: Piece[]) =>
    list.reduce((sum, p) => sum + far(eye, p.center), 0) / list.length;
  const body = [...rows.values()]
    .sort((a, b) => middle(b) - middle(a))
    .map((list) =>
      [...list]
        .sort((a, b) => far(eye, b.center) - far(eye, a.center))
        .map(drawPiece)
        .join(''),
    )
    .join('');
  const unit = WIDE / 1000;
  const { ring, shadow, glow } = effectSizes(d, unit);
  const shape = `<path id="o" stroke-linejoin="round" d="${outer.join('')}"/>`;
  const need = d.ring || d.glow || d.shadow;
  const blur = (id: string, r: number) =>
    `<filter id="${id}" x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation="${r.toFixed(1)}"/></filter>`;
  const behind = [
    d.shadow &&
      `<use href="#o" y="${shadow.toFixed(1)}" fill="#000" stroke="#000" stroke-width="${ring}" opacity=".6" filter="url(#s)"/>`,
    d.glow &&
      `<g fill="${d.glowColor}" stroke="${d.glowColor}" stroke-width="${ring}"><use href="#o" filter="url(#g)"/><use href="#o" filter="url(#g)"/><use href="#o" filter="url(#h)"/></g>`,
    d.ring &&
      `<use href="#o" fill="${d.ringColor}" stroke="${d.ringColor}" stroke-width="${(ring * 2).toFixed(1)}"/>`,
  ].filter(Boolean);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDE} ${tall}" width="${WIDE}" height="${tall}">${
    need
      ? `<defs>${shape}${d.shadow ? blur('s', shadow * 0.45) : ''}${d.glow ? blur('g', glow) + blur('h', glow * 0.3) : ''}</defs>`
      : ''
  }${d.back ? `<rect width="100%" height="100%" fill="${d.backColor}"/>` : ''}${behind.join('')}${body}</svg>`;
}
