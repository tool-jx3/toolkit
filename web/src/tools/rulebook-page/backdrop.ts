/** 紙面：整頁墊在最下面的圖樣。畫到出血的外面（B），裁掉也不會露白 */
import type { Gradient, Shape } from '@/core/vector';
import {
  circle,
  createRandom,
  line,
  linear,
  num,
  paperGrain,
  path,
  polygon,
  radial,
  rect,
  smooth,
} from '@/core/vector/kit';
import { alpha, dotted, type Env, MM, mix } from './env';

export const BLEED = 3 * MM;

export interface PageBox {
  w: number;
  h: number;
  side: 'l' | 'r';
}

export function backdrop(env: Env, { w, h, side }: PageBox): Shape[] {
  const { c, look } = env;
  const B = BLEED;
  const k = look.strength / 100;
  const u = w / 182;
  const full = (fill: string | Gradient): Shape => rect(-B, -B, w + B * 2, h + B * 2, { fill });
  const base = full(c.paper);
  /* 淡淡的圖樣：紙色往字色靠一點 */
  const faint = (t: number, to = c.ink) => mix(c.paper, to, Math.min(1, t * k));
  const outer = side === 'r' ? w : 0;
  const s = side === 'r' ? 1 : -1;
  switch (look.backdrop) {
    case 'none':
      return [base];
    case 'frame': {
      const m = 6 * u;
      return [base, rect(m, m, w - m * 2, h - m * 2, { stroke: c.main, width: 0.5 * u * k })];
    }
    case 'double': {
      const [a, b] = [5.5 * u, 7.5 * u];
      return [
        base,
        rect(a, a, w - a * 2, h - a * 2, { stroke: c.main, width: 1 * u * k }),
        rect(b, b, w - b * 2, h - b * 2, { stroke: c.main, width: 0.35 * u * k }),
      ];
    }
    case 'corners': {
      const m = 7 * u;
      const out: Shape[] = [base];
      for (const [x, y, sx, sy] of [
        [m, m, 1, 1],
        [w - m, m, -1, 1],
        [m, h - m, 1, -1],
        [w - m, h - m, -1, -1],
      ] as const) {
        const p = (a: number, b: number) => `${num(x + a * u * sx)} ${num(y + b * u * sy)}`;
        out.push(
          path(
            `M${p(0, 26)}C${p(0, 12)} ${p(3, 4)} ${p(9, 4)}C${p(14, 4)} ${p(14, 11)} ${p(9, 11)}C${p(6, 11)} ${p(6, 7.5)} ${p(8.5, 7.5)}M${p(26, 0)}C${p(12, 0)} ${p(4, 3)} ${p(4, 9)}C${p(4, 14)} ${p(11, 14)} ${p(11, 9)}C${p(11, 6)} ${p(7.5, 6)} ${p(7.5, 8.5)}`,
            { stroke: c.accent, width: 0.7 * u * k, cap: 'round' },
          ),
          circle(x + 1.6 * u * sx, y + 1.6 * u * sy, 1.1 * u, { fill: c.accent }),
          line(x + 29 * u * sx, y, w / 2, y, { stroke: c.accent, width: 0.35 * u * k }),
          line(x, y + 29 * u * sy, x, h / 2, { stroke: c.accent, width: 0.35 * u * k }),
        );
      }
      return out;
    }
    case 'parchment': {
      const dark = mix(c.paper, c.accent, 0.62);
      const edge = (x1: number, y1: number, x2: number, y2: number) =>
        full(
          linear(x1, y1, x2, y2, [0, alpha(dark, Math.min(0.75, 0.55 * k))], [1, alpha(dark, 0)]),
        );
      const r = createRandom('parchment');
      return [
        base,
        ...Array.from({ length: 9 }, () => {
          const [x, y, s] = [r.range(0, w), r.range(0, h), r.range(16, 46) * u];
          return circle(x, y, s, {
            fill: radial(
              x,
              y,
              s,
              [0, alpha(dark, 0.2 * k)],
              [0.7, alpha(dark, 0.09 * k)],
              [1, alpha(dark, 0)],
            ),
          });
        }),
        edge(-B, 0, 22 * u, 0),
        edge(w + B, 0, w - 22 * u, 0),
        edge(0, -B, 0, 22 * u),
        edge(0, h + B, 0, h - 22 * u),
        ...paperGrain(w, h, 'rulebook', { color: mix(c.accent, c.ink, 0.5), amount: 0.7 * k }),
      ];
    }
    case 'grid': {
      const out: Shape[] = [base];
      for (const [step, t, lw] of [
        [4, 0.13, 0.12],
        [20, 0.28, 0.22],
      ] as const) {
        let d = '';
        for (let x = (w / 2) % (step * u); x < w + B; x += step * u)
          d += `M${num(x)} ${-B}V${num(h + B)}`;
        for (let y = (h / 2) % (step * u); y < h + B; y += step * u)
          d += `M${-B} ${num(y)}H${num(w + B)}`;
        out.push(path(d, { stroke: faint(t), width: lw * u * 1.4 }));
      }
      return out;
    }
    case 'notes': {
      let d = '';
      for (let y = 18 * u; y < h + B; y += 7 * u) d += `M${-B} ${num(y)}H${num(w + B)}`;
      const inner = side === 'r' ? 9 * u : w - 9 * u;
      return [
        base,
        path(d, { stroke: faint(0.2, c.main), width: 0.22 * u }),
        line(inner, -B, inner, h + B, {
          stroke: mix(c.paper, c.accent, 0.6 * Math.min(1, k)),
          width: 0.35 * u,
        }),
        ...Array.from({ length: 13 }, (_, i) =>
          circle(side === 'r' ? 4 * u : w - 4 * u, (h * (i + 0.5)) / 13, 1.5 * u, {
            fill: mix(c.paper, c.ink, 0.16),
          }),
        ),
      ];
    }
    case 'dots':
      return [
        base,
        ...[0, 1, 2, 3, 4, 5].flatMap((i) => {
          const band = (h * 0.34) / 6;
          const r = Math.max(0.1, (1 - i / 6) * 0.95 * u);
          return [
            path(dotted(-B, h + B - band * (i + 1), w + B * 2, band, 3.2 * u, r), {
              fill: faint(0.16, c.main),
            }),
            path(dotted(-B, -B + band * i * 0.5, w + B * 2, band * 0.5, 3.2 * u, r * 0.8), {
              fill: faint(0.12, c.main),
            }),
          ];
        }),
      ];
    case 'speed': {
      const r = createRandom('speed');
      const [cx, cy] = [w * 0.46, h * 0.27];
      const far = Math.hypot(w, h);
      let d = '';
      for (let a = 0; a < 360; a += r.range(1.1, 3.4)) {
        const t = (a * Math.PI) / 180;
        const near =
          Math.hypot(Math.cos(t) * w * 0.44, Math.sin(t) * h * 0.25) * r.range(0.95, 1.5);
        const half = r.range(0.12, 0.62) * (Math.PI / 180);
        d += polygon([
          [cx + Math.cos(t) * near, cy + Math.sin(t) * near],
          [cx + Math.cos(t - half) * far, cy + Math.sin(t - half) * far],
          [cx + Math.cos(t + half) * far, cy + Math.sin(t + half) * far],
        ]);
      }
      const box = `M${-B} ${-B}H${w + B}V${h + B}H${-B}Z`;
      return [base, { type: 'group', clip: box, items: [path(d, { fill: faint(0.62) })] }];
    }
    case 'waves': {
      const r = 9 * u;
      const color = faint(0.24, c.main);
      const out: Shape[] = [];
      let row = 0;
      let d = '';
      for (let y = -B; y < h + B + r; y += r / 2, row++)
        for (let x = -B + (row % 2 ? r : 0); x < w + B + r * 2; x += r * 2)
          for (const q of [1, 0.72, 0.44])
            d += `M${num(x - r * q)} ${num(y)}A${num(r * q)} ${num(r * q)} 0 0 1 ${num(x + r * q)} ${num(y)}`;
      out.push(path(d, { stroke: color, width: 0.28 * u }));
      /* 只留頁首與頁尾，中間淡出 */
      const fade = linear(
        0,
        -B,
        0,
        h + B,
        [0, alpha(c.paper, 0)],
        [0.16, alpha(c.paper, 0.6)],
        [0.26, c.paper],
        [0.84, c.paper],
        [0.93, alpha(c.paper, 0.6)],
        [1, alpha(c.paper, 0)],
      );
      return [base, ...out, full(fade)];
    }
    case 'stars': {
      const r = createRandom('stars');
      const out: Shape[] = [base];
      let tiny = '';
      for (let i = 0; i < 260; i++) {
        const [x, y, s] = [r.range(-B, w + B), r.range(-B, h + B), r.range(0.12, 0.5) * u];
        tiny += `M${num(x - s)} ${num(y)}a${num(s)} ${num(s)} 0 1 0 ${num(s * 2)} 0a${num(s)} ${num(s)} 0 1 0 ${num(-s * 2)} 0Z`;
      }
      out.push(path(tiny, { fill: faint(0.7, c.accent) }));
      const ring = { stroke: faint(0.36, c.accent), width: 0.3 * u } as const;
      const [cx, cy] = [w / 2, h * 0.3];
      for (const q of [30, 47, 64, 88])
        out.push(circle(cx, cy, q * u, q === 47 ? { ...ring, dash: [1 * u, 1.6 * u] } : ring));
      let ticks = '';
      for (let a = 0; a < 360; a += 6) {
        const t = (a * Math.PI) / 180;
        const to = a % 30 ? 66 : 69;
        ticks += `M${num(cx + Math.cos(t) * 64 * u)} ${num(cy + Math.sin(t) * 64 * u)}L${num(cx + Math.cos(t) * to * u)} ${num(cy + Math.sin(t) * to * u)}`;
      }
      out.push(path(ticks, { stroke: ring.stroke, width: 0.3 * u }));
      for (let n = 0; n < 5; n++) {
        let [x, y] = [r.range(0.1, 0.9) * w, (n + r.range(0.2, 0.8)) * (h / 5)];
        const pts: [number, number][] = [[x, y]];
        for (let i = 0; i < 4; i++) {
          x += r.signed() * 20 * u;
          y += r.signed() * 14 * u;
          pts.push([x, y]);
        }
        out.push(path(polygon(pts, false), { stroke: faint(0.3, c.accent), width: 0.22 * u }));
        for (const [px, py] of pts)
          out.push(circle(px, py, 0.8 * u, { fill: faint(0.7, c.accent) }));
      }
      return out;
    }
    case 'hazard': {
      const band = (y: number, t: number): Shape => {
        let d = '';
        for (let x = -B - t * 2; x < w + B + t; x += t * 1.9)
          d += polygon([
            [x, y + t],
            [x + t, y],
            [x + t * 1.95, y],
            [x + t * 0.95, y + t],
          ]);
        return {
          type: 'group',
          clip: `M${-B} ${y}H${w + B}V${y + t}H${-B}Z`,
          items: [path(d, { fill: c.main })],
        };
      };
      const t = 5 * u;
      return [
        base,
        path(
          polygon([
            [-B, h * 0.32],
            [w + B, h * 0.12],
            [w + B, h * 0.4],
            [-B, h * 0.6],
          ]),
          { fill: mix(c.soft, c.paper, 1 - Math.min(1, 0.7 * k)) },
        ),
        rect(-B, h - t, w + B * 2, t + B, { fill: c.accent }),
        band(h - t, t + B),
      ];
    }
    case 'scan': {
      let d = '';
      for (let y = -B; y < h + B; y += 1.6 * u) d += `M${-B} ${num(y)}H${num(w + B)}`;
      const m = 6 * u;
      const out: Shape[] = [
        base,
        full(
          radial(w / 2, h * 0.35, h * 0.75, [0, alpha(c.main, 0.12 * k)], [1, alpha(c.main, 0)]),
        ),
        path(d, { stroke: faint(0.08, c.main), width: 0.35 * u }),
        rect(m, m, w - m * 2, h - m * 2, {
          stroke: faint(0.4, c.main),
          width: 0.25 * u,
        }),
      ];
      for (let i = 1; i < 12; i++) {
        const y = m + ((h - m * 2) * i) / 12;
        const long = i % 3 ? 2 : 4;
        out.push(
          line(m, y, m + long * u, y, { stroke: faint(0.6, c.main), width: 0.3 * u }),
          line(w - m, y, w - m - long * u, y, { stroke: faint(0.6, c.main), width: 0.3 * u }),
        );
      }
      for (const [x, y, a, b] of [
        [m, m, 1, 1],
        [w - m, m, -1, 1],
        [m, h - m, 1, -1],
        [w - m, h - m, -1, -1],
      ] as const)
        out.push(
          path(`M${x + a * 9 * u} ${y}H${x}V${y + b * 9 * u}`, { stroke: c.main, width: 0.9 * u }),
        );
      return out;
    }
    case 'band': {
      const bw = 9 * u;
      const x = side === 'r' ? w - bw : -B;
      return [
        base,
        rect(x, -B, bw + B, h + B * 2, { fill: c.main }),
        rect(outer - s * bw - (s > 0 ? 1.2 * u : 0), -B, 1.2 * u, h + B * 2, { fill: c.accent }),
        path(
          polygon([
            [outer + s * B, -B],
            [outer - s * w * 0.62, -B],
            [outer + s * B, h * 0.42],
          ]),
          { fill: mix(c.paper, c.soft, Math.min(1, 0.8 * k)) },
        ),
        rect(x, -B, bw + B, h * 0.42 + B, { fill: c.main }),
      ];
    }
    case 'ink': {
      const r = createRandom('ink-wash');
      const blot = (x: number, y: number, s: number, t: number): Shape[] => {
        const pts = Array.from({ length: 22 }, (_, i) => {
          const a = (i / 22) * Math.PI * 2;
          const q = s * r.range(0.72, 1.12);
          return [x + Math.cos(a) * q * 1.25, y + Math.sin(a) * q * 0.86] as const;
        });
        const d = smooth(pts, true);
        return [
          path(d, {
            fill: radial(
              x,
              y,
              s * 1.3,
              [0, alpha(c.ink, t * 0.55)],
              [0.75, alpha(c.ink, t)],
              [1, alpha(c.ink, t * 0.4)],
            ),
          }),
          ...Array.from({ length: 12 }, () => {
            const a = r.range(0, Math.PI * 2);
            const q = s * r.range(1.15, 1.9);
            return circle(x + Math.cos(a) * q, y + Math.sin(a) * q * 0.8, r.range(0.3, 2) * u, {
              fill: alpha(c.ink, t * 1.4),
            });
          }),
        ];
      };
      const box = `M${-B} ${-B}H${w + B}V${h + B}H${-B}Z`;
      return [
        base,
        {
          type: 'group',
          clip: box,
          items: [
            ...blot(w * 0.52, h * 0.24, 46 * u, 0.12 * k),
            ...blot(w * 0.16, h * 0.4, 24 * u, 0.1 * k),
            ...blot(w * 0.94, h * 0.98, 30 * u, 0.12 * k),
          ],
        },
      ];
    }
    case 'petals': {
      const r = createRandom('petals');
      return [
        base,
        ...Array.from({ length: 34 }, () => {
          const onEdge = r.next() < 0.72;
          const x = onEdge
            ? (r.next() < 0.5 ? r.range(-2, 13) : r.range(169, 184)) * u
            : r.range(0, w);
          const y = onEdge
            ? r.range(0, h)
            : (r.next() < 0.5 ? r.range(0, 12) : r.range(h / u - 14, h / u)) * u;
          const q = r.range(2.2, 5) * u;
          return {
            type: 'group' as const,
            x,
            y,
            rotate: r.range(0, 360),
            items: [
              path(
                `M0 ${num(q)}C${num(-q)} ${num(q * 0.2)} ${num(-q * 0.7)} ${num(-q)} ${num(-q * 0.12)} ${num(-q * 0.8)}L0 ${num(-q * 0.6)}L${num(q * 0.12)} ${num(-q * 0.8)}C${num(q * 0.7)} ${num(-q)} ${num(q)} ${num(q * 0.2)} 0 ${num(q)}Z`,
                {
                  fill: faint(r.range(0.18, 0.42), r.next() < 0.75 ? c.main : c.accent),
                },
              ),
            ],
          };
        }),
      ];
    }
    case 'damask': {
      const [sx, sy] = [18 * u, 26 * u];
      let a = '';
      let b = '';
      let row = 0;
      for (let y = -B; y < h + B + sy; y += sy / 2, row++)
        for (let x = -B + (row % 2 ? sx / 2 : 0); x < w + B + sx; x += sx) {
          a += polygon([
            [x, y - sy / 2],
            [x + sx / 2, y],
            [x, y + sy / 2],
            [x - sx / 2, y],
          ]);
          const q = 3 * u;
          b += `M${num(x)} ${num(y - q * 1.7)}C${num(x + q * 0.3)} ${num(y - q * 0.5)} ${num(x + q * 0.5)} ${num(y - q * 0.3)} ${num(x + q * 1.2)} ${num(y)}C${num(x + q * 0.5)} ${num(y + q * 0.3)} ${num(x + q * 0.3)} ${num(y + q * 0.5)} ${num(x)} ${num(y + q * 1.7)}C${num(x - q * 0.3)} ${num(y + q * 0.5)} ${num(x - q * 0.5)} ${num(y + q * 0.3)} ${num(x - q * 1.2)} ${num(y)}C${num(x - q * 0.5)} ${num(y - q * 0.3)} ${num(x - q * 0.3)} ${num(y - q * 0.5)} ${num(x)} ${num(y - q * 1.7)}Z`;
        }
      const box = `M${-B} ${-B}H${w + B}V${h + B}H${-B}Z`;
      return [
        base,
        {
          type: 'group',
          clip: box,
          items: [
            path(a, { stroke: faint(0.09, c.accent), width: 0.3 * u }),
            path(b, { fill: faint(0.1, c.main) }),
          ],
        },
      ];
    }
    case 'folder': {
      const t = 7 * u;
      const tab = side === 'r' ? w * 0.62 : w * 0.1;
      const sheet = mix(c.paper, '#ffffff', 0.55);
      return [
        full(mix(c.paper, c.ink, 0.16)),
        path(
          `M${-B} ${t}H${tab}L${tab + 3 * u} ${1.5 * u}H${tab + 48 * u}L${tab + 51 * u} ${t}H${w + B}V${h + B}H${-B}Z`,
          { fill: c.paper },
        ),
        line(-B, t, w + B, t, { stroke: mix(c.paper, c.ink, 0.3), width: 0.3 * u }),
        rect(5 * u, 10.5 * u, w - 10 * u, h - 15 * u, {
          fill: sheet,
          stroke: mix(c.paper, c.ink, 0.22),
          width: 0.25 * u,
        }),
        ...paperGrain(w, h, 'folder', { color: c.ink, amount: 0.35 * k }),
      ];
    }
  }
}
