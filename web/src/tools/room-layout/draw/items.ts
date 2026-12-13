/**
 * 每一種部件的畫法（本站自己的畫法；規格 3.4、3.5）。
 *
 * 每個部件畫在自己的畫布上：左上角是 (0, 0)、大小＝寬高（格）× cellPx。長度寫成「每格 24 px 時的 px」再乘 s（＝cellPx ÷ 24）。
 * 翻轉（左右、上下）在這裡處理；外框與保留原樣的動態 PNG 不翻轉（規格 F52）。
 */
import { boardTopLeft } from '@/ccfolia';
import { withAlpha } from '@/core/color';
import { roundRectPath } from '@/core/image';
import type {
  CardItem,
  FrameItem,
  ImageItem,
  Item,
  MapSlotItem,
  MemoItem,
  Palette,
  PolaroidItem,
  Room,
  RulesItem,
  StandeeItem,
  TitleItem,
} from '../model';
import { S } from '../strings';
import { box, type Ctx, disc, ink, polyline, punch, within } from './pen';
import {
  drawTracked,
  drawVertical,
  fitTracked,
  fontOf,
  RULE_FONTS,
  titleFont,
  trackedWidth,
  UI_FONT,
  verticalHeight,
} from './text';

type Bitmap = ImageBitmap | HTMLCanvasElement | OffscreenCanvas;

export interface DrawEnv {
  palette: Palette;
  room: Pick<Room, 'fieldWidth' | 'fieldHeight'>;
  /** 資產庫的圖（還沒讀好時 undefined） */
  image: (id: string) => Bitmap | undefined;
  /** 編輯畫面（畫透明備忘的標示、空的地圖窗的提示） */
  editor: boolean;
}

/** 部件會不會被翻轉（外框、保留原樣的動態 PNG 不翻） */
export function canFlip(it: Item): boolean {
  if (it.kind === 'frame') return false;
  if (it.kind === 'image' && it.image.apng && !it.edited) return false;
  return true;
}

/** 外框上前景窗的洞（部件內的 px；前景左上角照本站 board.ts 的 −W/2、−H/2） */
export function frameHole(
  it: Pick<Item, 'x' | 'y'>,
  room: Pick<Room, 'fieldWidth' | 'fieldHeight'>,
  cellPx: number,
): { x: number; y: number; width: number; height: number } {
  const tl = boardTopLeft(room.fieldWidth, room.fieldHeight);
  return {
    x: (tl.x - it.x) * cellPx,
    y: (tl.y - it.y) * cellPx,
    width: room.fieldWidth * cellPx,
    height: room.fieldHeight * cellPx,
  };
}

/** 圓角矩形的路徑（給 ink 用） */
function rounded(x: number, y: number, w: number, h: number, r: number) {
  return (c: Ctx) => roundRectPath(c, x, y, w, h, Math.max(0, r));
}

/** step、2 step、3 step……小於 end 的位置 */
function every(step: number, end: number): number[] {
  const out: number[] = [];
  for (let v = step; v < end; v += step) out.push(v);
  return out;
}

/** 格線：直線每隔 stepX；stepY 不是 null 時再加橫線 */
function gridRuns(w: number, h: number, stepX: number, stepY: number | null): number[][] {
  const cols = every(stepX, w).map((x) => [x, 0, x, h]);
  const rows = stepY === null ? [] : every(stepY, h).map((y) => [0, y, w, y]);
  return [...cols, ...rows];
}

/** 矩形的四個角與往內的方向（左上、右上、左下、右下） */
function cornerPoints(
  x: number,
  y: number,
  w: number,
  h: number,
): [number, number, number, number][] {
  return [
    [x, y, 1, 1],
    [x + w, y, -1, 1],
    [x, y + h, 1, -1],
    [x + w, y + h, -1, -1],
  ];
}

/** 四角的 L 形短線 */
function cornerTicks(
  ctx: Ctx,
  rect: readonly [number, number, number, number],
  len: number,
  line: string,
  width: number,
) {
  const runs = cornerPoints(...rect).map(([cx, cy, dx, dy]) => [
    cx + dx * len,
    cy,
    cx,
    cy,
    cx,
    cy + dy * len,
  ]);
  polyline(ctx, runs, { line, width });
}

/** 文字依寬度斷行（中文逐字、英文單字不拆；最多 maxLines 行，超過的最後一行加「…」） */
function wrapLines(ctx: Ctx, value: string, maxWidth: number, maxLines: number): string[] {
  const out: string[] = [];
  for (const para of value.split('\n')) {
    const tokens = para.match(/[A-Za-z0-9'’\-.]+|\s+|./gu) ?? [];
    let line = '';
    for (const tk of tokens) {
      const next = line + tk;
      if (line && ctx.measureText(next).width > maxWidth) {
        out.push(line.trimEnd());
        line = tk.trimStart();
      } else line = next;
    }
    out.push(line.trimEnd());
  }
  if (out.length > maxLines) {
    const kept = out.slice(0, maxLines);
    kept[maxLines - 1] = `${kept[maxLines - 1].replace(/.$/u, '')}…`;
    return kept;
  }
  return out;
}

/* ---------- 外框 ---------- */

/** 畫外框時共用的東西 */
interface FrameKit {
  ctx: Ctx;
  p: Palette;
  style: FrameItem['style'];
  w: number;
  h: number;
  s: number;
  /** 邊框離部件邊緣的距離 */
  inset: number;
  /** 寬銀幕上下黑帶的高 */
  band: number;
}

const GLASS_STOPS = {
  dark: ['#1d2740e6', '#131a28dc', '#271f3ce8'],
  light: ['#dcecf6eb', '#f5f3f7e0', '#f3e2d6eb'],
} as const;

/** 底色與底紋 */
function frameGround({ ctx, p, style, w, h, s, band }: FrameKit) {
  let fill: string | CanvasGradient = p.panel;
  if (style === 'glass') {
    const g = ctx.createLinearGradient(0, 0, w, h);
    GLASS_STOPS[p.dark ? 'dark' : 'light'].forEach((c, i) => {
      g.addColorStop(i / 2, c);
    });
    fill = g;
  }
  box(ctx, 0, 0, w, h, { fill });
  if (style === 'grid')
    polyline(ctx, gridRuns(w, h, 48 * s, 48 * s), { line: withAlpha(p.line, 0.08), width: s });
  if (style === 'lattice')
    polyline(ctx, gridRuns(w, h, 30 * s, null), { line: withAlpha(p.text, 0.04), width: s });
  if (style === 'letter') {
    /* 信紙四周偏暗 */
    const v = ctx.createRadialGradient(
      w / 2,
      h / 2,
      Math.min(w, h) * 0.3,
      w / 2,
      h / 2,
      Math.max(w, h) * 0.75,
    );
    v.addColorStop(0, '#7a5a3800');
    v.addColorStop(1, '#5a3e2438');
    box(ctx, 0, 0, w, h, { fill: v });
  }
  if (style === 'cinema') {
    for (const top of [0, h - band]) box(ctx, 0, top, w, band, { fill: '#030407' });
    polyline(
      ctx,
      [
        [0, band, w, band],
        [0, h - band, w, h - band],
      ],
      { line: p.accent, width: 1.2 * s },
    );
  }
}

/** 往內（正）或往外（負）縮 d 的邊框矩形 */
function insetRect({ w, h, inset }: FrameKit, d: number): [number, number, number, number] {
  const e = inset + d;
  return [e, e, w - e * 2, h - e * 2];
}

/** 和風：四角的回紋與右下的朱印 */
function latticeMarks(kit: FrameKit) {
  const { ctx, p, w, h, s, inset } = kit;
  const k = 7 * s;
  const steps = [
    [0, 3],
    [0, 0],
    [3, 0],
    [3, 2],
    [1, 2],
    [1, 1],
    [2, 1],
  ];
  const runs = cornerPoints(...insetRect(kit, 8 * s)).map(([x, y, dx, dy]) =>
    steps.flatMap(([a, b]) => [x + dx * k * a, y + dy * k * b]),
  );
  polyline(ctx, runs, { line: p.accent, width: 1.4 * s });
  const seal = 18 * s;
  const off = inset + 30 * s + seal;
  box(ctx, w - off, h - off, seal, seal, { fill: withAlpha(p.accent, 0.86) });
}

/** 信紙：虛線框、右上的郵票（齒孔是一圈小圓）、左下的封蠟 */
function letterMarks(kit: FrameKit) {
  const { ctx, p, h, s, inset } = kit;
  box(ctx, ...insetRect(kit, 0), { line: withAlpha(p.line, 0.5), width: s, dash: [6 * s, 4 * s] });
  const stamp = { w: 34 * s, h: 42 * s };
  const left = kit.w - inset - 14 * s - stamp.w;
  const top = inset + 14 * s;
  box(ctx, left, top, stamp.w, stamp.h, { fill: withAlpha(p.card, 1) });
  for (let x = left; x <= left + stamp.w; x += 5 * s) {
    for (const y of [top, top + stamp.h]) disc(ctx, x, y, 1.6 * s, { fill: p.panel });
  }
  const pad = 4 * s;
  box(ctx, left + pad, top + pad, stamp.w - pad * 2, stamp.h - pad * 2, {
    line: withAlpha(p.accent, 0.8),
    width: s,
  });
  const r = 15 * s;
  const cx = inset + 22 * s + r;
  const cy = h - inset - 22 * s - r;
  disc(ctx, cx, cy, r, { fill: p.accent });
  disc(ctx, cx, cy, r * 0.62, { line: withAlpha('#000000', 0.25), width: 2 * s });
}

/** 邊框與裝飾 */
function frameBorder(kit: FrameKit) {
  const { ctx, p, style, w, h, s, inset, band } = kit;
  const soft = { line: p.lineSoft, width: s };
  switch (style) {
    case 'cinema': {
      const top = band + 8 * s;
      box(ctx, inset, top, w - inset * 2, h - top * 2, soft);
      return;
    }
    case 'glass':
      ink(ctx, rounded(...insetRect(kit, 0), 14 * s), { line: p.glassLine, width: 1.4 * s });
      return;
    case 'letter':
      letterMarks(kit);
      return;
    case 'double':
    case 'lattice': {
      const tone = style === 'double' ? p.accent : p.accent2;
      box(ctx, ...insetRect(kit, -4 * s), { line: tone, width: 1.4 * s });
      box(ctx, ...insetRect(kit, 2 * s), { line: tone, width: 0.8 * s });
      if (style === 'lattice') {
        latticeMarks(kit);
        return;
      }
      /* 四邊中央的菱形 */
      const d = 4 * s;
      const mids = [
        [w / 2, inset - s],
        [w / 2, h - inset + s],
        [inset - s, h / 2],
        [w - inset + s, h / 2],
      ];
      for (const [mx, my] of mids)
        polyline(ctx, [[mx, my - d, mx + d, my, mx, my + d, mx - d, my]], { fill: tone });
      return;
    }
  }
  /* 細框：hairline、grid、gallery、magazine */
  const rect = insetRect(kit, 0);
  box(ctx, ...rect, soft);
  if (style === 'hairline' || style === 'grid') {
    cornerTicks(ctx, rect, 22 * s, style === 'grid' ? p.accent : p.line, 1.6 * s);
  }
  if (style === 'grid') {
    for (const [cx, cy] of cornerPoints(...rect))
      box(ctx, cx - 3 * s, cy - 3 * s, 6 * s, 6 * s, { fill: p.accent });
  }
  if (style === 'magazine') {
    box(ctx, inset, inset, w - inset * 2, 5 * s, { fill: p.accent });
    const rule = h - inset - 26 * s;
    polyline(ctx, [[inset, rule, w - inset, rule]], { line: p.line, width: 1.6 * s });
  }
}

/** 挖掉前景窗，再描窗的邊 */
function frameWindow(kit: FrameKit, hole: ReturnType<typeof frameHole>) {
  const { ctx, p, style, s } = kit;
  punch(ctx, (c) => c.rect(hole.x, hole.y, hole.width, hole.height));
  const line =
    style === 'lattice'
      ? p.accent2
      : style === 'double' || style === 'grid' || style === 'cinema'
        ? p.accent
        : p.line;
  const ring = (d: number, width: number) =>
    box(ctx, hole.x - d, hole.y - d, hole.width + d * 2, hole.height + d * 2, { line, width });
  ring(0.6 * s, 1.2 * s);
  if (style === 'double' || style === 'lattice') ring(5 * s, 0.7 * s);
}

/** 上下角落的小字 */
function frameFolio(kit: FrameKit, it: FrameItem) {
  const { ctx, p, w, h, s, inset, band } = kit;
  const cinema = it.style === 'cinema';
  ctx.font = fontOf(UI_FONT, 8.5 * s, 600);
  ctx.fillStyle = withAlpha(cinema ? p.text : p.textSub, 0.9);
  const upper = cinema ? band / 2 : inset / 2 + s;
  const lower = cinema ? h - band / 2 : h - inset / 2 - s;
  if (it.folioTop) drawTracked(ctx, it.folioTop, inset + 10 * s, upper, 1.6 * s, 'left');
  if (it.folioBottom) drawTracked(ctx, it.folioBottom, w - inset - 10 * s, lower, 1.6 * s, 'right');
}

function drawFrame(ctx: Ctx, it: FrameItem, w: number, h: number, s: number, env: DrawEnv) {
  const p = env.palette;
  const hole = it.hole ? frameHole(it, env.room, w / it.width) : null;
  /* 寬銀幕的黑帶：不超過窗上下的空間 */
  const spare = hole ? Math.min(hole.y, h - hole.y - hole.height) : Number.POSITIVE_INFINITY;
  const band = Math.round(Math.max(10 * s, Math.min(32 * s, h * 0.035, spare - 4 * s)));
  const inset = (it.style === 'gallery' ? 26 : 16) * s;
  const kit: FrameKit = { ctx, p, style: it.style, w, h, s, inset, band };
  ctx.save();
  frameGround(kit);
  if (hole && it.style === 'gallery') {
    /* 畫廊：窗的周圍有一圈帶陰影的襯板（洞挖掉之前畫） */
    const m = 10 * s;
    within(
      ctx,
      (c) => {
        c.shadowColor = p.shadow;
        c.shadowBlur = 22 * s;
        c.shadowOffsetY = 5 * s;
      },
      () =>
        box(ctx, hole.x - m, hole.y - m, hole.width + m * 2, hole.height + m * 2, { fill: p.card }),
    );
  }
  ctx.lineCap = 'square';
  frameBorder(kit);
  if (hole) frameWindow(kit, hole);
  if (it.folio) frameFolio(kit, it);
  ctx.restore();
}

/* ---------- 標題 ---------- */

interface TitleKit {
  ctx: Ctx;
  it: TitleItem;
  p: Palette;
  w: number;
  h: number;
  s: number;
  /** 先描邊（有開時、不帶陰影）再填色 */
  letter: (write: (mode: 'fill' | 'stroke') => void, fill: string) => void;
}

/** 直書：主標一欄，副標在左邊細一欄，中間一條直線 */
function titleColumn({ ctx, it, p, w, h, s, letter }: TitleKit) {
  const gap = it.tracking * s;
  const count = Math.max(1, Array.from(it.text).length);
  const size = Math.max(6 * s, Math.min(w * 0.58, (h * 0.88 - gap * (count - 1)) / count));
  const tall = verticalHeight(it.text, size, gap);
  ctx.font = fontOf(titleFont(it.font), size);
  const colX = it.sub ? w * 0.6 : w / 2;
  const top =
    it.align === 'left' ? h * 0.06 : it.align === 'right' ? h * 0.94 - tall : (h - tall) / 2;
  letter((mode) => drawVertical(ctx, it.text, colX, top, size, gap, mode), p.text);
  if (!it.sub) return;
  const subSize = Math.max(5 * s, Math.min(size * 0.34, w * 0.2));
  ctx.font = fontOf(UI_FONT, subSize, 600);
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = p.accent;
  drawVertical(ctx, it.sub, w * 0.2, top, subSize, subSize * 0.25);
  polyline(ctx, [[w * 0.34, top, w * 0.34, top + tall]], {
    line: withAlpha(p.accent, 0.7),
    width: s,
  });
}

/** 橫書：主標、短線、副標 */
function titleRow({ ctx, it, p, w, h, s, letter }: TitleKit) {
  const margin = Math.max(6 * s, w * 0.04);
  const room = w - margin * 2;
  const withSub = Boolean(it.sub);
  const start = Math.min(h * (withSub ? 0.46 : 0.62), 64 * s);
  const main = fitTracked(ctx, it.text, titleFont(it.font), start, it.tracking * s, room);
  const anchor = it.align === 'left' ? margin : it.align === 'right' ? w - margin : w / 2;
  const titleY = withSub ? h * 0.42 : h / 2;
  letter(
    (mode) => drawTracked(ctx, it.text, anchor, titleY, main.tracking, it.align, mode),
    p.text,
  );
  if (!withSub) return;
  ctx.shadowColor = 'transparent';
  const subStart = Math.max(6 * s, Math.min(main.size * 0.3, h * 0.14));
  const sub = fitTracked(ctx, it.sub, UI_FONT, subStart, 2.4 * s, room);
  ctx.font = fontOf(UI_FONT, sub.size, 600);
  ctx.fillStyle = p.textSub;
  const subY = h * 0.8;
  drawTracked(ctx, it.sub, anchor, subY, sub.tracking, it.align);
  const len = Math.min(40 * s, room * 0.3);
  const from =
    it.align === 'left' ? anchor : it.align === 'right' ? anchor - len : anchor - len / 2;
  const dashY = (titleY + main.size * 0.62 + subY - sub.size * 0.62) / 2;
  polyline(ctx, [[from, dashY, from + len, dashY]], { line: p.accent, width: 1.2 * s });
}

function drawTitle(ctx: Ctx, it: TitleItem, w: number, h: number, s: number, env: DrawEnv) {
  const p = env.palette;
  const letter: TitleKit['letter'] = (write, fill) => {
    if (it.stroke) {
      within(
        ctx,
        (c) => {
          c.shadowColor = 'transparent';
          c.strokeStyle = p.dark ? '#000000cc' : '#ffffffdd';
          c.lineWidth = 3 * s;
          c.lineJoin = 'round';
        },
        () => write('stroke'),
      );
    }
    ctx.fillStyle = fill;
    write('fill');
  };
  ctx.save();
  if (it.shadow) {
    ctx.shadowColor = p.dark ? '#000000b3' : withAlpha(p.text, 0.25);
    ctx.shadowBlur = 8 * s;
    ctx.shadowOffsetY = 2 * s;
  }
  const kit: TitleKit = { ctx, it, p, w, h, s, letter };
  if (it.vertical) titleColumn(kit);
  else titleRow(kit);
  ctx.restore();
}

/* ---------- 規則帶 ---------- */

/** 規則一項的顯示名稱：自訂的標籤，或預設（英文大寫／中文） */
export function ruleText(
  it: Pick<RulesItem, 'lang'>,
  key: RulesItem['rules'][number]['key'],
  custom: string,
): string {
  if (custom.trim()) return custom.trim();
  const d = S.rules.defaults.find((r) => r.key === key);
  if (!d) return key;
  return it.lang === 'zh' ? d.zh : d.en;
}

/** 規則帶的一項（有開的）：在部件裡的位置與大小（格，整數） */
export interface RuleCell {
  key: string;
  /** rules 裡的索引 */
  index: number;
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * 規則帶每一項的位置（格）：房間 ZIP 一項一張面板，所以一律整格（規格 3.13.4）。
 * 橫排每項寬＝⌊寬 ÷ 項數⌋（至少 2），整排置中（左邊空 ⌊剩下的 ÷ 2⌋）；直排每項高＝⌊高 ÷ 項數⌋（至少 1），從上面排。
 */
export function ruleGrid(
  it: Pick<RulesItem, 'rules' | 'vertical' | 'width' | 'height'>,
): RuleCell[] {
  const on = it.rules
    .map((r, index) => ({ key: r.key, index, enabled: r.enabled }))
    .filter((e) => e.enabled);
  const n = on.length;
  if (!n) return [];
  if (it.vertical) {
    const step = Math.max(1, Math.floor(it.height / n));
    return on.map((e, i) => ({
      key: e.key,
      index: e.index,
      x: 0,
      y: i * step,
      width: it.width,
      height: step,
    }));
  }
  const step = Math.max(2, Math.floor(it.width / n));
  const lead = Math.floor((it.width - step * n) / 2);
  return on.map((e, i) => ({
    key: e.key,
    index: e.index,
    x: lead + i * step,
    y: 0,
    width: step,
    height: it.height,
  }));
}

/** 規則帶裡每一項的位置（部件內的 px；1 格＝w ÷ 部件寬） */
export function ruleCells(it: RulesItem, w: number, h: number): RuleCell[] {
  const kx = w / it.width;
  const ky = h / it.height;
  return ruleGrid(it).map((c) => ({
    ...c,
    x: c.x * kx,
    y: c.y * ky,
    width: c.width * kx,
    height: c.height * ky,
  }));
}

function drawRules(ctx: Ctx, it: RulesItem, w: number, h: number, s: number, env: DrawEnv) {
  const p = env.palette;
  const look = RULE_FONTS[it.style];
  const cells = ruleCells(it, w, h);
  const words = cells.map((c) => {
    const rule = it.rules[c.index];
    const word = ruleText(it, rule.key, rule.label);
    return it.lang === 'en' ? word.toUpperCase() : word;
  });
  const marked = it.style !== 'serif';
  ctx.save();
  /* 每一項先找字級，取最小的一個讓整條一致 */
  const sizes = cells.map((c, i) => {
    const want = Math.min(c.height * 0.62, h * (it.vertical ? 0.9 : 1.2) * look.cap, 18 * s);
    const avail = c.width - Math.max(10 * s, c.width * 0.12) - (marked ? want * 0.8 : 0);
    return fitTracked(
      ctx,
      words[i],
      look.spec,
      want,
      want * look.trackEm,
      Math.max(8 * s, avail),
      5 * s,
    ).size;
  });
  const smallest = Math.min(...sizes);
  const size = Number.isFinite(smallest) ? smallest : 10 * s;
  const gap = size * look.trackEm;
  const lead = marked ? size * 0.8 : 0;
  ctx.font = fontOf(look.spec, size);
  const dividers: number[][] = [];
  cells.forEach((c, i) => {
    const mid = c.y + c.height / 2;
    const span = trackedWidth(ctx, Array.from(words[i]), gap);
    const left = it.vertical ? c.x + 12 * s : c.x + (c.width - span - lead) / 2;
    if (it.style === 'sans') {
      const r = Math.max(1.5 * s, size * 0.16);
      polyline(ctx, [[left + r, mid - r, left + r * 2, mid, left + r, mid + r, left, mid]], {
        fill: p.accent,
      });
    } else if (it.style === 'tag') {
      const bar = size * 0.9;
      box(ctx, left, mid - bar / 2, Math.max(1.5 * s, size * 0.14), bar, { fill: p.accent });
    }
    ctx.fillStyle = p.text;
    drawTracked(ctx, words[i], left + lead, mid, gap, 'left');
    if (!marked) {
      const under = mid + size * 0.6;
      polyline(ctx, [[left - 3 * s, under, left + span + 3 * s, under]], {
        line: withAlpha(p.accent, 0.65),
        width: Math.max(0.8 * s, size * 0.06),
      });
    }
    if (i === 0) return;
    dividers.push(
      it.vertical
        ? [c.x + c.width * 0.08, c.y, c.x + c.width * 0.92, c.y]
        : [c.x, c.y + c.height * 0.25, c.x, c.y + c.height * 0.75],
    );
  });
  /* 項目之間的分隔線 */
  if (dividers.length) polyline(ctx, dividers, { line: p.lineSoft, width: s });
  if (env.editor && !cells.length) {
    box(ctx, s, s, w - 2 * s, h - 2 * s, { line: withAlpha(p.accent, 0.6), dash: [4 * s, 3 * s] });
  }
  ctx.restore();
}

/* ---------- 透明備忘 ---------- */

function drawMemo(ctx: Ctx, it: MemoItem, w: number, h: number, s: number, env: DrawEnv) {
  if (!env.editor) return;
  const p = env.palette;
  const e = 0.6 * s;
  box(ctx, 0, 0, w, h, { fill: withAlpha(p.accent, 0.08) });
  box(ctx, e, e, w - e * 2, h - e * 2, {
    line: withAlpha(p.accent, 0.75),
    width: 1.2 * s,
    dash: [5 * s, 4 * s],
  });
  const note = S.draw.memoGuide(it.guide);
  ctx.save();
  const fit = fitTracked(ctx, note, UI_FONT, Math.min(11 * s, h * 0.42), 0, w - 12 * s, 4 * s);
  ctx.font = fontOf(UI_FONT, fit.size, 500);
  ctx.fillStyle = withAlpha(p.accent, 0.95);
  drawTracked(ctx, note, w / 2, h / 2, 0, 'center');
  ctx.restore();
}

/* ---------- 卡片 ---------- */

/** 卡片上的標籤（一行）與內文（自動斷行） */
function cardText(ctx: Ctx, it: CardItem, w: number, h: number, s: number, p: Palette) {
  const pad = Math.max(8 * s, Math.min(w, h) * 0.08);
  let y = pad;
  if (it.label) {
    const start = Math.max(6 * s, Math.min(15 * s, h * 0.2));
    const fit = fitTracked(ctx, it.label, UI_FONT, start, start * 0.18, w - pad * 2, 5 * s);
    ctx.font = fontOf(UI_FONT, fit.size, 700);
    ctx.fillStyle = p.accent;
    drawTracked(ctx, it.label, pad, y + fit.size / 2, fit.tracking, 'left');
    y += fit.size * 1.6;
  }
  if (!it.sub) return;
  const size = Math.max(6 * s, Math.min(11 * s, h * 0.16));
  const step = size * 1.45;
  Object.assign(ctx, {
    font: `400 ${size.toFixed(2)}px ${UI_FONT.stack}`,
    fillStyle: p.text,
    textAlign: 'left',
    textBaseline: 'top',
  });
  const room = Math.max(1, Math.floor((h - y - pad * 0.5) / step));
  for (const line of wrapLines(ctx, it.sub, w - pad * 2, room)) {
    if (y + size > h - pad * 0.4) break;
    ctx.fillText(line, pad, y);
    y += step;
  }
}

function drawCard(ctx: Ctx, it: CardItem, w: number, h: number, s: number, env: DrawEnv) {
  const p = env.palette;
  const r = it.radius * s;
  ctx.save();
  ctx.globalAlpha = it.opacity;
  switch (it.style) {
    case 'glass':
      ink(ctx, rounded(s, s, w - 2 * s, h - 2 * s, r), {
        fill: p.glass,
        line: p.glassLine,
        width: 1.2 * s,
      });
      /* 上緣的反光 */
      polyline(ctx, [[r + 4 * s, 3 * s, w - r - 4 * s, 3 * s]], {
        line: withAlpha('#ffffff', p.dark ? 0.18 : 0.6),
        width: 1.2 * s,
      });
      break;
    case 'hairline':
      ink(ctx, rounded(s, s, w - 2 * s, h - 2 * s, r), {
        fill: withAlpha(p.card, 0.35),
        line: p.cardLine,
        width: s,
      });
      ink(ctx, rounded(5 * s, 5 * s, w - 10 * s, h - 10 * s, r - 4 * s), {
        line: withAlpha(p.accent, 0.55),
        width: 0.8 * s,
      });
      break;
    case 'shadow':
      within(
        ctx,
        (c) => {
          c.shadowColor = p.shadow;
          c.shadowBlur = 14 * s;
          c.shadowOffsetY = 4 * s;
        },
        () => ink(ctx, rounded(6 * s, 4 * s, w - 12 * s, h - 12 * s, r), { fill: p.card }),
      );
      break;
    default:
      ink(ctx, rounded(0, 0, w, h, r), { fill: p.panel });
  }
  ctx.globalAlpha = 1;
  cardText(ctx, it, w, h, s, p);
  ctx.restore();
}

/* ---------- 立繪位 ---------- */

function drawStandee(ctx: Ctx, it: StandeeItem, w: number, h: number, s: number, env: DrawEnv) {
  const p = env.palette;
  const glass = it.style === 'glass';
  const inner = [2 * s, 2 * s, w - 4 * s, h - 4 * s] as const;
  ink(ctx, rounded(...inner, glass ? 10 * s : 3 * s), {
    fill: glass ? p.glass : p.slot,
    line: glass ? p.glassLine : p.slotLine,
    width: s,
  });
  if (it.style === 'bracket') cornerTicks(ctx, inner, Math.min(16 * s, w * 0.2), p.accent, 1.8 * s);
  /* 底邊基準線（立繪的腳對齊這條）與中央的刻度 */
  const foot = h - 2 * s;
  polyline(
    ctx,
    [
      [8 * s, foot, w - 8 * s, foot],
      [w / 2, foot, w / 2, h - 8 * s],
    ],
    { line: p.accent, width: 1.6 * s },
  );
  ctx.save();
  if (it.tag) {
    /* 左上的名牌 */
    const tagSize = Math.max(6 * s, Math.min(11 * s, w * 0.12));
    ctx.font = fontOf(UI_FONT, tagSize, 700);
    const span = trackedWidth(ctx, Array.from(it.tag), tagSize * 0.1);
    const at = 8 * s;
    box(ctx, at, at, span + tagSize * 1.1, tagSize * 1.7, { fill: p.accent });
    ctx.fillStyle = p.dark ? '#0b0d12' : '#ffffff';
    drawTracked(ctx, it.tag, at + tagSize * 0.55, at + tagSize * 0.85, tagSize * 0.1, 'left');
  }
  if (it.sub) {
    const start = Math.max(5 * s, Math.min(8 * s, w * 0.09));
    const fit = fitTracked(ctx, it.sub, UI_FONT, start, start * 0.3, w - 16 * s, 4 * s);
    ctx.font = fontOf(UI_FONT, fit.size, 600);
    ctx.fillStyle = p.textSub;
    drawTracked(ctx, it.sub, w / 2, h - 16 * s, fit.tracking, 'center');
  }
  ctx.restore();
}

/* ---------- 圖的縮放 ---------- */

/** 等比例縮放放進 (x, y, w, h) 的中央：contain＝整張放得下；cover＝填滿，多的裁掉 */
function placeImage(
  ctx: Ctx,
  img: Bitmap,
  area: { x: number; y: number; w: number; h: number },
  mode: 'contain' | 'cover',
) {
  const ratio = (mode === 'contain' ? Math.min : Math.max)(area.w / img.width, area.h / img.height);
  const size = { w: img.width * ratio, h: img.height * ratio };
  const left = area.x + (area.w - size.w) / 2;
  const top = area.y + (area.h - size.h) / 2;
  if (mode === 'contain') {
    ctx.drawImage(img, left, top, size.w, size.h);
    return;
  }
  within(
    ctx,
    (c) => {
      c.beginPath();
      c.rect(area.x, area.y, area.w, area.h);
      c.clip();
    },
    () => ctx.drawImage(img, left, top, size.w, size.h),
  );
}

export function drawContain(
  ctx: Ctx,
  img: Bitmap,
  x: number,
  y: number,
  w: number,
  h: number,
): void {
  placeImage(ctx, img, { x, y, w, h }, 'contain');
}

export function drawCover(ctx: Ctx, img: Bitmap, x: number, y: number, w: number, h: number): void {
  placeImage(ctx, img, { x, y, w, h }, 'cover');
}

/* ---------- 地圖窗 ---------- */

function drawMapSlot(ctx: Ctx, it: MapSlotItem, w: number, h: number, s: number, env: DrawEnv) {
  const p = env.palette;
  box(ctx, 0, 0, w, h, { fill: p.card });
  const img = it.image ? env.image(it.image.id) : undefined;
  if (img) {
    const m = 8 * s;
    drawContain(ctx, img, m, m, w - m * 2, h - m * 2);
  } else {
    /* 還沒放地圖：方格與標籤 */
    polyline(ctx, gridRuns(w, h, 24 * s, 24 * s), { line: p.lineSoft, width: s });
    ctx.save();
    const start = Math.max(6 * s, Math.min(14 * s, w * 0.06));
    const fit = fitTracked(ctx, it.label, UI_FONT, start, start * 0.16, w - 16 * s, 5 * s);
    ctx.font = fontOf(UI_FONT, fit.size, 700);
    ctx.fillStyle = p.textSub;
    drawTracked(ctx, it.label, w / 2, h * 0.46, fit.tracking, 'center');
    if (env.editor) {
      ctx.font = fontOf(UI_FONT, Math.max(5 * s, start * 0.72), 400);
      drawTracked(ctx, S.draw.mapEmpty, w / 2, h * 0.56, 0, 'center');
    }
    ctx.restore();
  }
  const e = 0.9 * s;
  box(ctx, e, e, w - e * 2, h - e * 2, { line: p.accent, width: 1.8 * s });
}

/* ---------- 拍立得 ---------- */

const PAPER_TONES: Record<PolaroidItem['tone'], { paper: string; ink: string }> = {
  white: { paper: '#fbfaf5', ink: '#2b2a28' },
  cream: { paper: '#eee2c8', ink: '#4a3b2a' },
  black: { paper: '#18181b', ink: '#e8e6e1' },
};

function drawPolaroid(ctx: Ctx, it: PolaroidItem, w: number, h: number, s: number, env: DrawEnv) {
  const p = env.palette;
  const tone = PAPER_TONES[it.tone];
  const turn = (it.tilt * Math.PI) / 180;
  /* 轉了之後也要放得進部件：照轉後的外接矩形縮小 */
  const cos = Math.abs(Math.cos(turn));
  const sin = Math.abs(Math.sin(turn));
  const fitK = Math.min(1, (w * 0.94) / (w * cos + h * sin), (h * 0.94) / (w * sin + h * cos));
  const paperW = w * fitK;
  const paperH = h * fitK;
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.rotate(turn);
  within(
    ctx,
    (c) => {
      c.shadowColor = p.dark ? '#000000a0' : '#0000004d';
      c.shadowBlur = 10 * s;
      c.shadowOffsetY = 3 * s;
    },
    () => box(ctx, -paperW / 2, -paperH / 2, paperW, paperH, { fill: tone.paper }),
  );
  const m = paperW * 0.07;
  const photo = {
    x: -paperW / 2 + m,
    y: -paperH / 2 + m,
    w: paperW - m * 2,
    h: paperH - m - paperH * 0.22,
  };
  const img = it.image ? env.image(it.image.id) : undefined;
  if (img) drawCover(ctx, img, photo.x, photo.y, photo.w, photo.h);
  else {
    /* 還沒放照片：主色到底色的漸層 */
    const g = ctx.createLinearGradient(0, photo.y, 0, photo.y + photo.h);
    g.addColorStop(0, withAlpha(p.accent, 0.55));
    g.addColorStop(1, withAlpha(p.panel, 1));
    box(ctx, photo.x, photo.y, photo.w, photo.h, { fill: g });
  }
  const photoBottom = photo.y + photo.h;
  const lineY = photoBottom + (paperH / 2 - photoBottom) / 2;
  ctx.fillStyle = tone.ink;
  if (it.caption) {
    const hand = titleFont('rounded');
    const start = Math.max(5 * s, Math.min(12 * s, paperH * 0.07));
    const fit = fitTracked(ctx, it.caption, hand, start, 0, photo.w * (it.date ? 0.62 : 1), 4 * s);
    ctx.font = fontOf(hand, fit.size);
    drawTracked(ctx, it.caption, it.date ? photo.x : 0, lineY, 0, it.date ? 'left' : 'center');
  }
  if (it.date) {
    ctx.font = fontOf(UI_FONT, Math.max(4 * s, Math.min(8 * s, paperH * 0.045)), 500);
    ctx.globalAlpha = 0.75;
    drawTracked(ctx, it.date, photo.x + photo.w, lineY, 0.5 * s, 'right');
  }
  ctx.restore();
}

/* ---------- 圖片 ---------- */

function drawImageItem(ctx: Ctx, it: ImageItem, w: number, h: number, s: number, env: DrawEnv) {
  const img = env.image((it.edited ?? it.image).id);
  ctx.save();
  ctx.globalAlpha = it.opacity;
  if (img) ctx.drawImage(img, 0, 0, w, h);
  else if (env.editor) {
    /* 圖還沒讀好：淡色的方塊 */
    const faint = env.palette.textSub;
    box(ctx, 0, 0, w, h, { fill: withAlpha(faint, 0.15) });
    box(ctx, s, s, w - 2 * s, h - 2 * s, { line: withAlpha(faint, 0.6), dash: [4 * s, 3 * s] });
  }
  ctx.restore();
}

type Painter<T> = (ctx: Ctx, it: T, w: number, h: number, s: number, env: DrawEnv) => void;

const PAINTERS: { [K in Item['kind']]: Painter<Extract<Item, { kind: K }>> } = {
  frame: drawFrame,
  title: drawTitle,
  rules: drawRules,
  memo: drawMemo,
  card: drawCard,
  standee: drawStandee,
  mapSlot: drawMapSlot,
  polaroid: drawPolaroid,
  image: drawImageItem,
};

/** 畫一個部件（左上角 (0,0)，大小＝寬高 × cellPx） */
export function drawItem(ctx: Ctx, it: Item, cellPx: number, env: DrawEnv): void {
  const w = it.width * cellPx;
  const h = it.height * cellPx;
  const s = cellPx / 24;
  ctx.save();
  if ((it.flipH || it.flipV) && canFlip(it)) {
    ctx.translate(it.flipH ? w : 0, it.flipV ? h : 0);
    ctx.scale(it.flipH ? -1 : 1, it.flipV ? -1 : 1);
  }
  const paint = PAINTERS[it.kind] as Painter<Item>;
  paint(ctx, it, w, h, s, env);
  ctx.restore();
}
