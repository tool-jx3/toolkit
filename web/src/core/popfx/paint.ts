/** 動畫風特效：把一格畫到畫布上（瀏覽器）。會挖洞，所以要畫在自己的一層；疊在別的東西上用 `drawPopFx`。 */
import { type FontValue, fontCss } from '@/core/fonts';
import { makeCanvas } from '@/core/image';
import { PICTURE_FONT } from '@/core/vector';
import type { Pt } from '@/core/vector/kit';
import { popMarks } from './motions';
import { GLOSS, type PopShape, popShapePath } from './shapes';
import type { Mark, PopFx } from './sheet';

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
export interface PopLook {
  /** 1 個以上；主角用第一個，小的隨機挑 */
  colors: readonly string[];
  /** 亮點：挖空、塗白、不要 */
  gloss: 'cut' | 'white' | 'none';
  /** 描邊的顏色；null＝不描，圖案重疊的地方留一道透明的縫 */
  outline: string | null;
  /** 描邊粗細（%，100＝短邊的 0.7%） */
  outlineWidth: number;
  /** shape 是 null 時畫的字（可以是表情符號） */
  text: string;
  /** 字的字型；family 空白＝系統的繁中黑體 */
  font: Pick<FontValue, 'family' | 'weight'>;
  /** 貼紙白邊：整個特效外面再包一圈；null＝不要 */
  rim: string | null;
  /** 白邊的粗細（%，100＝短邊的 1.4%） */
  rimWidth: number;
  /** 平塗的影子（往右下偏）；null＝不要 */
  shadow: string | null;
  /** 影子偏多遠（%，100＝短邊的 2%） */
  shadowFar: number;
  /** 光暈的顏色；null＝不要 */
  glow: string | null;
  /** 光暈的大小（%，100＝短邊的 4%） */
  glowSize: number;
}
export const defaultPopLook = (): PopLook => ({
  colors: ['#ffffff'],
  gloss: 'cut',
  outline: null,
  outlineWidth: 100,
  text: '',
  font: { family: '', weight: 900 },
  rim: null,
  rimWidth: 100,
  shadow: null,
  shadowFar: 100,
  glow: null,
  glowSize: 100,
});

const paths = new Map<PopShape, Path2D>();
const shapePath = (id: PopShape): Path2D => {
  let p = paths.get(id);
  if (!p) {
    p = new Path2D(popShapePath(id));
    paths.set(id, p);
  }
  return p;
};
const trace = (ctx: Ctx, pts: readonly Pt[]) => {
  ctx.beginPath();
  for (const [i, [x, y]] of pts.entries()) {
    if (i) ctx.lineTo(x, y);
    else ctx.moveTo(x, y);
  }
  ctx.closePath();
};
/** 沿著點走、粗細會變的一筆 */
function ribbon(points: readonly Pt[], width: number, needle: boolean): Pt[] {
  let pts = points;
  if (needle && pts.length === 2) {
    const [a, b] = pts as [Pt, Pt];
    pts = Array.from({ length: 9 }, (_, i) => [
      a[0] + ((b[0] - a[0]) * i) / 8,
      a[1] + ((b[1] - a[1]) * i) / 8,
    ]);
  }
  const left: Pt[] = [];
  const right: Pt[] = [];
  const end = pts.length - 1;
  pts.forEach(([x, y], i) => {
    const [p, q] = [pts[Math.max(0, i - 1)]!, pts[Math.min(end, i + 1)]!];
    const d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    const [nx, ny] = [-(q[1] - p[1]) / d, (q[0] - p[0]) / d];
    const s = i / end;
    const w = (width / 2) * (needle ? Math.sin(Math.PI * s) : s ** 1.3);
    left.push([x + nx * w, y + ny * w]);
    right.push([x - nx * w, y - ny * w]);
  });
  return [...left, ...right.reverse()];
}

/** 融在一起的色塊：用中點連成滑順的曲線 */
const traceGoo = (ctx: Ctx, loops: readonly (readonly Pt[])[]) => {
  ctx.beginPath();
  for (const l of loops) {
    const last = l[l.length - 1]!;
    ctx.moveTo((last[0] + l[0]![0]) / 2, (last[1] + l[0]![1]) / 2);
    for (const [i, [x, y]] of l.entries()) {
      const next = l[(i + 1) % l.length]!;
      ctx.quadraticCurveTo(x, y, (x + next[0]) / 2, (y + next[1]) / 2);
    }
    ctx.closePath();
  }
};

/** 平塗的圖形：直的邊 */
const traceFlat = (ctx: Ctx, loops: readonly (readonly Pt[])[]) => {
  ctx.beginPath();
  for (const l of loops) {
    for (const [i, [x, y]] of l.entries()) {
      if (i) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    }
    ctx.closePath();
  }
};

/** 字的字型、大小與要挪多少才會在正中間（在 100 × 100 的格子裡） */
function lettering(ctx: Ctx, text: string, { family, weight }: PopLook['font']) {
  const size = Math.min(92, 128 / [...text].length);
  if (!family) return { font: `${weight} ${size}px ${PICTURE_FONT}`, x: 0, y: 4 };
  /* 每套字型的字寬與高低差很多：照實際的墨色範圍放到剛好、對齊中間（字型可能晚一點才載好，不快取） */
  ctx.font = fontCss({ family, weight }, 100);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const m = ctx.measureText(text);
  const [l, r] = [m.actualBoundingBoxLeft, m.actualBoundingBoxRight];
  const [up, down] = [m.actualBoundingBoxAscent, m.actualBoundingBoxDescent];
  if (!(l + r > 0 && up + down > 0)) return { font: fontCss({ family, weight }, size), x: 0, y: 4 };
  const k = Math.min(128 / (l + r), 92 / (up + down));
  return {
    font: fontCss({ family, weight }, 100 * k),
    x: ((l - r) / 2) * k,
    y: ((up - down) / 2) * k,
  };
}

/** 畫一格到已經清空、自己的一層上 */
export function paintMarks(ctx: Ctx, marks: readonly Mark[], fx: PopFx, look: PopLook): void {
  const unit = Math.min(fx.width, fx.height) * fx.scale;
  const colors = look.colors.length ? look.colors : ['#ffffff'];
  const color = (tone: number) =>
    colors[Math.min(colors.length - 1, Math.floor(tone * colors.length))]!;
  const line = look.outline ? (unit * 0.007 * look.outlineWidth) / 100 : 0;
  const text = [...look.text].length ? look.text : '？';
  const type = fx.shape ? null : lettering(ctx, text, look.font);
  for (const m of marks) {
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    if (m.type === 'goo') {
      /* 只有一個顏色時分不出層次：亮面不畫，疊上去的和內圈用一道透明的縫隔開 */
      const plain = new Set(colors).size === 1;
      if (plain && m.part === 'lit') {
        ctx.restore();
        continue;
      }
      if (m.sharp) traceFlat(ctx, m.loops);
      else traceGoo(ctx, m.loops);
      ctx.lineJoin = m.sharp ? 'miter' : 'round';
      ctx.miterLimit = 3;
      if (plain && m.part !== 'base') {
        ctx.globalCompositeOperation = 'destination-out';
        ctx.lineWidth = unit * 0.012 + line * 2;
        ctx.stroke();
        ctx.globalCompositeOperation = 'source-over';
      }
      if (look.outline && (m.part === 'base' || m.part === 'over')) {
        ctx.strokeStyle = look.outline;
        ctx.lineWidth = line * 2;
        ctx.stroke();
      }
      ctx.fillStyle = colors[m.ink % colors.length]!;
      ctx.fill(m.sharp === 'solid' ? 'nonzero' : 'evenodd');
      ctx.restore();
      continue;
    }
    if (m.type === 'streak' || m.type === 'chip') {
      trace(ctx, m.type === 'chip' ? m.points : ribbon(m.points, m.width, m.needle));
      if (look.outline) {
        ctx.strokeStyle = look.outline;
        ctx.lineWidth = line * 1.4;
        ctx.stroke();
      }
      ctx.fillStyle = color(m.tone);
      ctx.fill();
      ctx.restore();
      continue;
    }
    /* 字不能從中間挖空，改成縮小；光圈用圓形 */
    const word = m.type === 'shape' && (m.solid || m.clips) ? type : null;
    const isText = !!word;
    const hole = m.type === 'shape' && !isText ? m.hole : 0;
    const k = (m.size / 100) * (m.type === 'shape' && isText ? Math.sqrt(1 - m.hole) : 1);
    ctx.translate(m.x, m.y);
    ctx.rotate((m.rotate * Math.PI) / 180);
    ctx.scale(k, k);
    if (m.type === 'cut') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath();
      for (const [i, [x, y]] of m.points.entries()) {
        if (i) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
      }
      ctx.lineJoin = 'miter';
      ctx.lineWidth = m.width;
      ctx.stroke();
      ctx.restore();
      continue;
    }
    for (const c of m.clips ?? []) {
      trace(ctx, c);
      ctx.clip();
    }
    const body = shapePath(fx.shape ?? 'dot');
    if (word) {
      ctx.font = word.font;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
    }
    const fill = () => (word ? ctx.fillText(text, word.x, word.y) : ctx.fill(body));
    const stroke = () => (word ? ctx.strokeText(text, word.x, word.y) : ctx.stroke(body));
    if (m.solid) {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineWidth = (2 * (line + Math.min(unit * 0.007, m.size * 0.045))) / k;
      stroke();
      fill();
      ctx.globalCompositeOperation = 'source-over';
    }
    if (look.outline && (m.solid || m.clips)) {
      ctx.strokeStyle = look.outline;
      ctx.lineWidth = (2 * Math.min(line, m.size * 0.08) * (1 - hole)) / k;
      stroke();
    }
    ctx.fillStyle = color(m.tone);
    fill();
    const spot = fx.shape ? GLOSS[fx.shape] : undefined;
    if (spot && look.gloss !== 'none' && hole === 0 && (m.solid || m.clips)) {
      const [x, y, s] = spot;
      ctx.save();
      ctx.clip(body);
      if (look.gloss === 'cut') ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(x, y, 7 * s, 11.5 * s, 0.72, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x - 6 * s, y + 18 * s, 3.8 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    if (hole > 0) {
      /* 上下先挖穿，剩左右兩道弧 */
      ctx.globalCompositeOperation = 'destination-out';
      ctx.scale(hole, hole * (1 + 0.16 * hole * hole));
      fill();
    }
    ctx.restore();
  }
}
const zoom = (ctx: Ctx) => {
  const m = ctx.getTransform();
  return Math.max(0.05, Math.hypot(m.a, m.b));
};
/** 畫在自己空白的一層；有影子或光暈時先畫好一張再加上去 */
export function paintPopFx(ctx: Ctx, fx: PopFx, look: PopLook, t: number): void {
  if (look.shadow || look.glow || look.rim) drawPopFx(ctx, fx, look, t);
  else paintMarks(ctx, popMarks(fx, t), fx, look);
}
/** 在一層的外面包一圈同色的邊：把剪影往四周各印一次，墊在下面 */
function rimmed(layer: ReturnType<typeof makeCanvas>, own: Ctx, color: string, w: number): void {
  const flat = makeCanvas(layer.width, layer.height);
  const c = flat.getContext('2d') as Ctx | null;
  if (!c || w <= 0) return;
  c.drawImage(layer, 0, 0);
  c.globalCompositeOperation = 'source-in';
  c.fillStyle = color;
  c.fillRect(0, 0, flat.width, flat.height);
  own.save();
  own.setTransform(1, 0, 0, 1, 0, 0);
  own.globalCompositeOperation = 'destination-over';
  const n = Math.min(40, Math.max(12, Math.ceil(w * 2.4)));
  for (let i = 0; i < n; i++) {
    const a = (Math.PI * 2 * i) / n;
    own.drawImage(flat, Math.cos(a) * w, Math.sin(a) * w);
  }
  own.restore();
}
/** 疊到已經有東西的畫布上（照目前的縮放畫一層再貼上，不會挖到底下的圖） */
export function drawPopFx(ctx: Ctx, fx: PopFx, look: PopLook, t: number): void {
  const k = zoom(ctx);
  const layer = makeCanvas(Math.ceil(fx.width * k), Math.ceil(fx.height * k));
  const own = layer.getContext('2d') as Ctx | null;
  if (!own) return;
  own.scale(k, k);
  paintMarks(own, popMarks(fx, t), fx, look);
  /* 影子的距離與模糊不吃畫布的縮放，要自己乘 */
  const unit = Math.min(fx.width, fx.height) * fx.scale * k;
  if (look.rim) rimmed(layer, own, look.rim, (unit * 0.014 * look.rimWidth) / 100);
  const put = () => ctx.drawImage(layer, 0, 0, layer.width / k, layer.height / k);
  ctx.save();
  if (look.glow) {
    ctx.shadowColor = look.glow;
    ctx.shadowBlur = (unit * 0.04 * look.glowSize) / 100;
    put();
    put();
    ctx.shadowBlur = 0;
  }
  if (look.shadow) {
    ctx.shadowColor = look.shadow;
    ctx.shadowOffsetX = (unit * 0.014 * look.shadowFar) / 100;
    ctx.shadowOffsetY = (unit * 0.014 * look.shadowFar) / 100;
  }
  if (look.shadow || !look.glow) put();
  ctx.restore();
}
