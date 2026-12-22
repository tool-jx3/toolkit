/**
 * 側掛招牌：從牆上直角伸出來，招牌的正面朝著路人。牆只看得到側面（畫面旁邊一條），
 * 壁座用螺栓鎖在牆上，上下兩根鐵臂夾著招牌，上面一根斜撐拉住前端。
 */
import { type Colors, letterCount } from '../model';
import { drawPlate, type PlateLook, plateLayout } from './enamel';
import type { Job, Part, Piece } from './job';
import {
  type Box,
  fillBox,
  hexRgb,
  inset,
  linear,
  rgbCss,
  type Sheet,
  sheet,
  stamp,
  type Work,
} from './kit';
import {
  type AcrylicLook,
  acrylicLayout,
  backlight,
  boxHalos,
  drawAcrylic,
  drawFrame,
  lampCells,
} from './lightbox';
import { drawBolt, type Spot, weatherMetal } from './metal';

const FRAME = 15;
/** 招牌離牆、箱子的厚度 */
const GAP = 96;
const DEEP = 30;
const ARM = 15;
const IRON = '#3d4442';

interface Shape {
  /** 招牌的正面 */
  face: Box;
  all: Box;
  wallX: number;
  right: boolean;
  /** 壁座、上下鐵臂的高度 */
  plate: Box;
  upper: number;
  lower: number;
  tie: number;
}

function shapeOf(w: number, h: number, right: boolean, deep: number): Shape {
  /* 牆在 x＝0；往左伸時整個左右反過來 */
  const face: Box = { x: right ? GAP : -GAP - w, y: 0, w, h };
  const upper = Math.min(70, h * 0.12);
  const lower = h - Math.min(80, h * 0.13);
  const tie = -Math.min(150, w * 0.5);
  const top = tie - 40;
  const x0 = right ? 0 : -GAP - w - deep;
  return {
    face,
    wallX: 0,
    right,
    plate: { x: right ? 0 : -13, y: tie - 34, w: 13, h: lower + 48 - (tie - 34) },
    upper,
    lower,
    tie,
    all: { x: x0, y: top, w: GAP + w + deep, h: h + deep * 0.6 - top },
  };
}

/** 一根鐵條（從 a 到 b），上亮下暗 */
function bar(s: Sheet, ax: number, ay: number, bx: number, by: number, t: number): void {
  const { ctx } = s;
  const [r, g, b] = hexRgb(IRON);
  const len = Math.hypot(bx - ax, by - ay);
  ctx.save();
  ctx.translate(ax, ay);
  ctx.rotate(Math.atan2(by - ay, bx - ax));
  const flip = bx < ax;
  const tone = (f: number) => rgbCss([r * f, g * f, b * f]);
  ctx.fillStyle = linear(ctx, 0, -t / 2, 0, t / 2, [
    [0, tone(flip ? 0.55 : 1.9)],
    [0.22, tone(flip ? 0.7 : 1.35)],
    [0.62, tone(flip ? 1.1 : 0.9)],
    [1, tone(flip ? 1.9 : 0.5)],
  ]);
  ctx.fillRect(0, -t / 2, len, t);
  ctx.restore();
}

/** 鐵臂、壁座、斜撐 */
function* drawIron(job: Job, g: Shape): Work<Sheet> {
  const s = sheet(g.all, job.k);
  const { ctx } = s;
  const dir = g.right ? 1 : -1;
  const near = g.right ? g.face.x : g.face.x + g.face.w;
  const far = near + dir * g.face.w;
  const base = dir * 6;
  /* 斜撐：從壁座上端拉到上臂的前端 */
  bar(s, base, g.tie, far - dir * 34, -9, 8);
  /* 上臂沿著招牌的上緣走到前端 */
  bar(s, base, -9, far - dir * 8, -9, ARM);
  bar(s, base, g.lower, near + dir * 8, g.lower, ARM);
  bar(s, base, g.upper, near + dir * 8, g.upper, ARM * 0.8);
  /* 小斜撐：下臂底下 */
  bar(s, base, g.lower + 44, near - dir * 14, g.lower + 4, 8);
  /* 壁座 */
  const [r, gr, b] = hexRgb(IRON);
  fillBox(
    ctx,
    g.plate,
    2,
    linear(ctx, g.plate.x, 0, g.plate.x + g.plate.w, 0, [
      [0, rgbCss([r * 0.7, gr * 0.7, b * 0.7])],
      [0.5, rgbCss([r * 1.5, gr * 1.5, b * 1.5])],
      [1, rgbCss([r * 0.8, gr * 0.8, b * 0.8])],
    ]),
  );
  /* 吊住前端的耳朵 */
  for (const x of [near + dir * 30, far - dir * 34]) {
    fillBox(ctx, { x: x - 7, y: -14, w: 14, h: 26 }, 3, rgbCss([r * 1.25, gr * 1.25, b * 1.25]));
  }
  const bolts: Spot[] = [
    ...[g.tie - 18, g.tie + 20, g.upper, (g.upper + g.lower) / 2, g.lower - 14, g.lower + 34].map(
      (y) => ({ x: dir * 9, y, r: 5 }),
    ),
    { x: near + dir * 30, y: -5, r: 4 },
    { x: far - dir * 34, y: -5, r: 4 },
  ];
  yield* weatherMetal(s, {
    box: g.all,
    radius: 0,
    holes: bolts,
    seed: job.seed + 11,
    chip: job.wear('rust') * 0.95,
    rust: job.wear('rust'),
    fade: job.wear('fade') * 0.4,
    stain: job.wear('stain') * 0.5,
    coat: 'paint',
  });
  for (const q of bolts) drawBolt(s, q, 'rivet', job.wear('rust'), job.seed);
  return s;
}

/** 招牌的厚度：看得到離牆遠的那一側和底面 */
function* drawDepth(job: Job, g: Shape, deep: number, tone: string): Work<Sheet> {
  const s = sheet(g.all, job.k);
  const { ctx } = s;
  const { face: f } = g;
  const [r, gr, b] = hexRgb(tone);
  const dx = g.right ? deep : -deep;
  const dy = deep * 0.5;
  const x = g.right ? f.x + f.w : f.x;
  const back = g.right ? f.x : f.x + f.w;
  const quad = (p: readonly (readonly [number, number])[], fill: string | CanvasGradient) => {
    ctx.beginPath();
    p.forEach(([u, v], i) => {
      if (i) ctx.lineTo(u, v);
      else ctx.moveTo(u, v);
    });
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  };
  quad(
    [
      [x - Math.sign(dx) * 4, f.y + 4],
      [x + dx, f.y + dy],
      [x + dx, f.y + f.h + dy],
      [x - Math.sign(dx) * 4, f.y + f.h],
    ],
    linear(ctx, x, 0, x + dx, 0, [
      [0, rgbCss([r * 0.62, gr * 0.62, b * 0.62])],
      [1, rgbCss([r * 0.42, gr * 0.42, b * 0.42])],
    ]),
  );
  quad(
    [
      [back, f.y + f.h - 3],
      [x, f.y + f.h - 3],
      [x + dx, f.y + f.h + dy],
      [back + dx * 0.6, f.y + f.h + dy],
    ],
    rgbCss([r * 0.3, gr * 0.3, b * 0.3]),
  );
  yield* weatherMetal(s, {
    box: { x: Math.min(x, x + dx), y: f.y, w: Math.abs(dx), h: f.h + dy },
    radius: 0,
    holes: [],
    seed: job.seed + 17,
    chip: job.wear('rust') * 0.7,
    rust: job.wear('rust'),
    fade: job.wear('fade') * 0.4,
    stain: job.wear('stain'),
    coat: 'paint',
  });
  return s;
}

export function side(job: Job): Piece {
  const look = job.doc.looks.side;
  const right = look.toward === 'right';
  const colors: Colors = look.colors;
  if (look.face === 'plate') {
    const plate: PlateLook = { vertical: true, mount: 'rivet', edge: 'single', colors };
    const { box } = plateLayout(job, plate);
    const g = shapeOf(box.w, box.h, right, 7);
    return {
      bounds: g.all,
      reach: 0,
      stand: 0,
      aim: { box: g.face, base: -16 },
      side: { x: 0, toward: look.toward, face: g.face },
      *make() {
        const parts: Part[] = [
          { art: yield* drawIron(job, g), lift: 0 },
          { art: yield* drawDepth(job, g, 7, colors.ground), lift: 0 },
          { art: yield* drawPlate(job, plate, g.face), lift: 0 },
        ];
        return { parts };
      },
    };
  }
  const acrylic: AcrylicLook = { vertical: true, band: true, colors };
  const { face } = acrylicLayout(job, acrylic);
  const g = shapeOf(face.w + FRAME * 2, face.h + FRAME * 2, right, DEEP);
  const inner = inset(g.face, FRAME);
  const reach = 300;
  return {
    bounds: g.all,
    reach,
    stand: 0,
    side: { x: 0, toward: look.toward, face: g.face },
    *make() {
      const cells = lampCells(face, inner, true, letterCount(job.text.name));
      const panel = yield* drawAcrylic(job, acrylic, inner, face, cells);
      const back = sheet(g.face, job.k);
      fillBox(back.ctx, g.face, 8, '#2c2a26');
      stamp(back, panel);
      return {
        parts: [
          { art: yield* drawIron(job, g), lift: 0 },
          { art: yield* drawDepth(job, g, DEEP, '#8d9391'), lift: 0 },
          { art: back, lift: 0 },
          { art: yield* drawFrame(job, g.face, FRAME, '#8d9391', 8), lift: 0 },
        ],
        *light(circuits) {
          const lits = backlight(inner, cells, circuits, true, job.k);
          return {
            through: { part: 2, lits },
            halos: yield* boxHalos(panel, lits, inset(g.all, -reach), job.k),
          };
        },
      };
    },
  };
}
