import type { Picture, Shape } from '@/core/vector';
import { emblem } from '@/core/vector/emblems';
import { fitSize, path, polygon, rect, text } from '@/core/vector/kit';
import { type FlagDoc, randomFlag } from './model';

/** 旗面的大小 */
export function flagSize(d: Pick<FlagDoc, 'shape' | 'ratio'>): { w: number; h: number } {
  const k = d.ratio === '3:2' ? 1.5 : d.ratio === '2:1' ? 2 : 1;
  const h = d.ratio === '2:1' ? 640 : 800;
  return d.shape === 'banner' ? { w: h, h: Math.round(h * k) } : { w: Math.round(h * k), h };
}
/** 外形 */
export function outline(d: Pick<FlagDoc, 'shape'>, w: number, h: number): string {
  if (d.shape === 'swallow') return `M0 0H${w}L${w - h * 0.38} ${h / 2}L${w} ${h}H0Z`;
  if (d.shape === 'pennon') return `M0 0L${w} ${h * 0.42}V${h * 0.58}L0 ${h}Z`;
  if (d.shape === 'banner') {
    const t = w / 3;
    const y = h - t * 0.75;
    return `M0 0H${w}V${y}L${w - t / 2} ${h}L${w - t} ${y}L${w / 2} ${h}L${t} ${y}L${t / 2} ${h}L0 ${y}Z`;
  }
  return `M0 0H${w}V${h}H0Z`;
}

function field(d: FlagDoc, w: number, h: number): Shape[] {
  const [a, b, c] = d.colors;
  const box = (x: number, y: number, bw: number, bh: number, fill: string) =>
    rect(x, y, bw, bh, { fill });
  const poly = (pts: [number, number][], fill: string) => path(polygon(pts), { fill });
  const base = box(0, 0, w, h, a);
  const t = Math.min(w, h);
  /* 正十字、叉形：外面一圈第二色、裡面第三色 */
  const plus = (cx: number, cy: number, k: number, fill: string) =>
    path(`M${cx - k} 0h${k * 2}v${h}h${-k * 2}zM0 ${cy - k}h${w}v${k * 2}h${-w}z`, { fill });
  const xShape = (k: number, fill: string) =>
    path(`M0 0L${w} ${h}M${w} 0L0 ${h}`, { stroke: fill, width: k });
  switch (d.division) {
    case 'plain':
      return [base];
    case 'pale2':
      return [base, box(w / 2, 0, w / 2, h, b)];
    case 'pale3':
      return [base, box(w / 3, 0, w / 3, h, b), box((w / 3) * 2, 0, w / 3 + 1, h, c)];
    case 'fess2':
      return [base, box(0, h / 2, w, h / 2, b)];
    case 'fess3':
      return [base, box(0, h / 3, w, h / 3, b), box(0, (h / 3) * 2, w, h / 3 + 1, c)];
    case 'stripes':
      return [base, ...[1, 3, 5, 7].map((i) => box(0, (h / 9) * i, w, h / 9, b))];
    case 'quarter':
      return [base, box(w / 2, 0, w / 2, h / 2, b), box(0, h / 2, w / 2, h / 2, b)];
    case 'bend':
      return [
        base,
        poly(
          [
            [0, 0],
            [w, h],
            [0, h],
          ],
          b,
        ),
      ];
    case 'bendUp':
      return [
        base,
        poly(
          [
            [0, h],
            [w, 0],
            [w, h],
          ],
          b,
        ),
      ];
    case 'corners':
      return [
        base,
        poly(
          [
            [0, 0],
            [w / 2, h / 2],
            [0, h],
          ],
          b,
        ),
        poly(
          [
            [w, 0],
            [w / 2, h / 2],
            [w, h],
          ],
          b,
        ),
      ];
    case 'cross':
      return [base, plus(w / 2, h / 2, t * 0.13, b), plus(w / 2, h / 2, t * 0.075, c)];
    case 'nordic': {
      const [cx, cy] = d.shape === 'banner' ? [w / 2, h * 0.36] : [w * 0.36, h / 2];
      return [base, plus(cx, cy, t * 0.13, b), plus(cx, cy, t * 0.075, c)];
    }
    case 'saltire':
      return [base, xShape(t * 0.27, b), xShape(t * 0.14, c)];
    case 'band':
      return [base, path(`M0 0L${w} ${h}`, { stroke: b, width: t * 0.34, cap: 'square' })];
    case 'hoist':
      return d.shape === 'banner'
        ? [
            base,
            box(0, 0, w / 2, h, b),
            poly(
              [
                [0, 0],
                [w, 0],
                [w / 2, h * 0.42],
              ],
              c,
            ),
          ]
        : [
            base,
            box(0, h / 2, w, h / 2, b),
            poly(
              [
                [0, 0],
                [w * 0.42, h / 2],
                [0, h],
              ],
              c,
            ),
          ];
    case 'canton':
      return [
        base,
        ...[1, 3, 5].map((i) => box(0, (h / 7) * i, w, h / 7, b)),
        box(0, 0, w * 0.44, (h / 7) * 4, c),
      ];
    case 'border':
      return [
        box(0, 0, w, h, b),
        path(outline(d, w, h), { stroke: b, width: 1 }),
        box(0, 0, 0, 0, a),
        inner(d, w, h, a),
      ];
    case 'rays': {
      const out: Shape[] = [base];
      const far = w + h;
      for (let i = 0; i < 16; i++) {
        const p = (k: number): [number, number] => {
          const g = ((i + k) / 16) * Math.PI * 2;
          return [w / 2 + Math.cos(g) * far, h / 2 + Math.sin(g) * far];
        };
        out.push(poly([[w / 2, h / 2], p(-0.25), p(0.25)], b));
      }
      return out;
    }
    case 'lozenge':
      return [
        base,
        poly(
          [
            [w / 2, h * 0.05],
            [w * 0.95, h / 2],
            [w / 2, h * 0.95],
            [w * 0.05, h / 2],
          ],
          b,
        ),
      ];
  }
}
/** 鑲邊的裡面：外形縮小一圈 */
const inner = (d: FlagDoc, w: number, h: number, fill: string): Shape => {
  const k = 0.82;
  const x = d.shape === 'pennon' ? w * 0.05 : (w * (1 - k)) / 2;
  const e = (Math.min(w, h) * (1 - k)) / 2;
  return d.shape === 'rect' || d.shape === 'banner'
    ? rect(e, e, w - e * 2, h - e * (d.shape === 'banner' ? 4 : 2), { fill })
    : {
        type: 'group',
        x,
        y: (h * (1 - k)) / 2,
        scale: k,
        items: [path(outline(d, w, h), { fill })],
      };
};

function charges(d: FlagDoc, w: number, h: number): Shape[] {
  if (d.layout === 'none') return [];
  const t = Math.min(w, h);
  const k = d.size / 100;
  const at = (x: number, y: number, s: number) =>
    emblem(d.emblem, x, y, s * k, { fill: d.colors[3], line: 'rgba(0,0,0,0.45)', lineWidth: 2 });
  /* 圖案的中心：避開尾巴，十字和旗桿側的三角形跟著分割走 */
  const cx =
    d.shape === 'pennon'
      ? w * 0.3
      : d.shape === 'swallow'
        ? w * 0.42
        : d.division === 'nordic' && d.shape === 'rect'
          ? w * 0.36
          : w / 2;
  const cy = d.shape === 'banner' ? (d.division === 'nordic' ? h * 0.36 : h * 0.43) : h / 2;
  switch (d.layout) {
    case 'center':
      return [at(cx, cy, t * (d.shape === 'pennon' ? 0.42 : 0.54))];
    case 'corner':
      return d.division === 'canton'
        ? [at(w * 0.22, (h / 7) * 2, t * 0.42)]
        : [
            at(
              d.division === 'nordic' ? w * 0.36 * 0.5 - t * 0.03 : t * 0.24,
              d.shape === 'pennon' ? h * 0.36 : t * 0.2,
              t * 0.27,
            ),
          ];
    case 'hoist':
      return d.shape === 'banner' ? [at(w / 2, h * 0.15, t * 0.3)] : [at(w * 0.15, h / 2, t * 0.3)];
    case 'row':
      return [-1, 0, 1].map((i) =>
        at(cx + i * Math.min(w, h * 1.5) * (d.shape === 'pennon' ? 0.17 : 0.24), cy, t * 0.25),
      );
    case 'triangle':
      return (
        [
          [0, -0.2],
          [-0.24, 0.17],
          [0.24, 0.17],
        ] as const
      ).map(([x, y]) => at(cx + x * t, cy + y * t, t * 0.29));
    case 'ring':
      return Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
        return at(cx + Math.cos(a) * t * 0.31, cy + Math.sin(a) * t * 0.31, t * 0.12);
      });
  }
}

export function flagShapes(d: FlagDoc, w: number, h: number): Shape {
  return { type: 'group', clip: outline(d, w, h), items: [...field(d, w, h), ...charges(d, w, h)] };
}
export function flagPicture(d: FlagDoc): Picture {
  const { w, h } = flagSize(d);
  return { width: w, height: h, items: [flagShapes(d, w, h)] };
}

const COLS = 4;
const ROWS = 3;
/** 一次 12 面的圖有多大（直的旗子每格高一點） */
export const sheetSize = (d: Pick<FlagDoc, 'shape' | 'ratio'>) => {
  const { w, h } = flagSize(d);
  return { width: 1600, height: Math.round(Math.min(480, (352 * h) / w + 84)) * ROWS };
};
/** 一次 12 面：每一格的位置 */
export const sheetCell = (d: Pick<FlagDoc, 'shape' | 'ratio'>, i: number) => {
  const SHEET = sheetSize(d);
  const cw = SHEET.width / COLS;
  const ch = SHEET.height / ROWS;
  return { x: (i % COLS) * cw, y: Math.floor(i / COLS) * ch, w: cw, h: ch };
};
export const sheetFlag = (d: FlagDoc, i: number): FlagDoc => ({
  ...d,
  ...randomFlag(`${d.sheet}-${i}`),
});
export function sheetPicture(d: FlagDoc): Picture {
  const { w, h } = flagSize(d);
  const items: Shape[] = [];
  for (let i = 0; i < 12; i++) {
    const c = sheetCell(d, i);
    const k = Math.min((c.w - 48) / w, (c.h - 80) / h);
    const [x, y] = [c.x + (c.w - w * k) / 2, c.y + (c.h - 36 - h * k) / 2 + 6];
    items.push(
      {
        type: 'group',
        x: x + 5,
        y: y + 8,
        scale: k,
        items: [path(outline(d, w, h), { fill: '#000000', opacity: 0.2 })],
      },
      { type: 'group', x, y, scale: k, items: [flagShapes(sheetFlag(d, i), w, h)] },
      text(String(i + 1), c.x + c.w / 2, y + h * k + 26, fitSize('12', 24, 60), {
        anchor: 'middle',
        fill: '#5a574f',
        weight: 700,
      }),
    );
  }
  return { ...sheetSize(d), background: '#ece9e0', items };
}
