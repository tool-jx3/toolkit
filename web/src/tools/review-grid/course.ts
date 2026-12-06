/**
 * 「TRPG 人生全餐」的菜單（規格 1.10、3.10；2026-12-06）：前 8 格依序放進 8 道菜（model 的 COURSES），排成 1200 × 1600 的一張菜單。
 * 點子來自 futakad/trpg-fullcourse（作者條款，只取「把劇本排成一份全餐」的點子）；版面、分類名、文字都是本站自己做的。
 * 和九宮格、清單一樣只靠 env.measure 排版（單元測試可以用假的字寬），預覽與下載同一份。
 */
import type { Rect, SceneNode, TextFont } from '@/core/scene';
import {
  CARD_FONT,
  type CardLayout,
  type ChipStyle,
  cardFontUses,
  chipsBlock,
  ellipsize,
  hasProfile,
  type LayoutEnv,
  layoutCard,
} from './layout';
import { COURSES, type ReviewState } from './model';

/** 菜單的標題、每一道的序號、最下面的一句（畫在圖上的字） */
export const COURSE_TEXT = {
  title: 'TRPG 人生全餐',
  owner: (name: string) => `${name}的私房菜單`,
  number: (n: number) => `第 ${n} 道`,
  footer: '— 請慢用 —',
} as const;

const SERIF = 'Noto Serif TC';

export const COURSE_COLORS = {
  paper: '#fbf6ec',
  ink: '#3b2b20',
  accent: '#9a6b3a',
  sub: '#8a7764',
  line: '#d8c8ad',
  plate: '#ffffff',
  plateEmpty: '#efe5d3',
  badge: '#3b2b20',
  badgeText: '#fbf6ec',
  chip: '#f2e8d5',
  chipText: '#5a4530',
} as const;

/** 菜單的尺寸（1 倍） */
export const COURSE = {
  width: 1200,
  height: 1600,
  frameOuter: 28,
  frameInner: 40,
  left: 100,
  right: 1100,
  titleTop: 92,
  titleSize: 64,
  titleLine: 80,
  ornamentGap: 14,
  profileTop: 30,
  avatar: 80,
  avatarGap: 20,
  ownerSize: 30,
  ownerLine: 38,
  handleSize: 16,
  handleLine: 22,
  ownerGap: 4,
  rowsGap: 36,
  rowsBottom: 1496,
  numberSize: 15,
  numberLine: 20,
  courseSize: 34,
  courseLine: 44,
  courseWidth: 230,
  plateMax: 112,
  platePad: 24,
  plateRim: 8,
  textGap: 28,
  scenarioSize: 28,
  scenarioLine: 36,
  infoSize: 17,
  infoLine: 24,
  badgeSize: 13,
  badgeHeight: 24,
  badgePadX: 10,
  lineGap: 6,
  chipsTop: 8,
  footerSize: 18,
  footerLine: 24,
  footerTop: 14,
} as const;

export const COURSE_CHIP: ChipStyle = {
  size: 13,
  weight: 600,
  line: 16,
  padX: 10,
  padY: 5,
  radius: 12,
  gap: 6,
  fill: COURSE_COLORS.chip,
  color: COURSE_COLORS.chipText,
};

const font = (family: string, size: number, weight: number): TextFont => ({
  family,
  size,
  weight,
});

const text = (
  x: number,
  y: number,
  w: number,
  lines: readonly string[],
  f: TextFont,
  color: string,
  linePx: number,
  align: 'left' | 'center' = 'left',
): SceneNode => ({
  kind: 'text',
  x,
  y,
  w,
  h: lines.length * linePx,
  text: lines.join('\n'),
  font: f,
  color,
  align,
  wrap: 'none',
  lineHeight: linePx / f.size,
});

/** 一道菜：序號、分類名、盤子（圓形的圖）、劇本名稱、規則＋作者、心得標籤 */
function courseRow(
  env: LayoutEnv,
  d: ReviewState,
  index: number,
  y: number,
  h: number,
  nodes: SceneNode[],
) {
  const C = COURSE;
  const cell = d.cells[index];
  /* 序號與分類名：在這一列裡垂直置中 */
  const headH = C.numberLine + C.courseLine;
  const hy = y + (h - headH) / 2;
  nodes.push(
    text(
      C.left,
      hy,
      C.courseWidth,
      [COURSE_TEXT.number(index + 1)],
      font(CARD_FONT, C.numberSize, 500),
      COURSE_COLORS.sub,
      C.numberLine,
    ),
    text(
      C.left,
      hy + C.numberLine,
      C.courseWidth,
      [ellipsize(env, font(SERIF, C.courseSize, 700), COURSES[index], C.courseWidth)],
      font(SERIF, C.courseSize, 700),
      COURSE_COLORS.accent,
      C.courseLine,
    ),
  );
  /* 盤子：白色的盤緣＋圓形的圖（沒有圖時淡色的盤心） */
  const plate = Math.min(C.plateMax, h - C.platePad);
  const px = C.left + C.courseWidth + C.plateRim;
  const py = y + (h - plate) / 2;
  const rim = C.plateRim;
  nodes.push({
    kind: 'rect',
    x: px - rim,
    y: py - rim,
    w: plate + rim * 2,
    h: plate + rim * 2,
    circle: true,
    fill: COURSE_COLORS.plate,
    stroke: { color: COURSE_COLORS.line, width: 1.5 },
  });
  const img = cell?.image ? env.image(cell.image.id) : null;
  nodes.push(
    img
      ? { kind: 'image', x: px, y: py, w: plate, h: plate, image: img, fit: 'cover', circle: true }
      : {
          kind: 'rect',
          x: px,
          y: py,
          w: plate,
          h: plate,
          circle: true,
          fill: COURSE_COLORS.plateEmpty,
        },
  );
  if (!cell) return;
  /* 文字：劇本名稱 → 規則（深色小牌）＋作者 → 心得標籤，整塊在這一列裡垂直置中；空白的不畫、不佔位置 */
  const tx = px + plate + rim + C.textGap;
  const tw = C.right - tx;
  const titleF = font(CARD_FONT, C.scenarioSize, 700);
  const title = cell.title.trim() ? ellipsize(env, titleF, cell.title.trim(), tw) : '';
  const badgeF = font(CARD_FONT, C.badgeSize, 700);
  const rule = cell.rule.trim()
    ? ellipsize(env, badgeF, cell.rule.trim(), Math.min(tw, 200) - C.badgePadX * 2)
    : '';
  const badgeW = rule ? env.measure(badgeF, rule) + C.badgePadX * 2 : 0;
  const infoF = font(CARD_FONT, C.infoSize, 500);
  const writerX = rule ? badgeW + 10 : 0;
  const writer = cell.writer.trim()
    ? ellipsize(env, infoF, cell.writer.trim(), Math.max(1, tw - writerX))
    : '';
  const chips = chipsBlock(env, cell.tags, COURSE_CHIP, tw, 0);
  const parts: { h: number; gap: number; draw: (yy: number) => SceneNode[] }[] = [];
  if (title)
    parts.push({
      h: C.scenarioLine,
      gap: 0,
      draw: (yy) => [text(tx, yy, tw, [title], titleF, COURSE_COLORS.ink, C.scenarioLine)],
    });
  if (rule || writer)
    parts.push({
      h: C.infoLine,
      gap: C.lineGap,
      draw: (yy) => {
        const out: SceneNode[] = [];
        if (rule)
          out.push(
            {
              kind: 'rect',
              x: tx,
              y: yy + (C.infoLine - C.badgeHeight) / 2,
              w: badgeW,
              h: C.badgeHeight,
              fill: COURSE_COLORS.badge,
              radius: 6,
            },
            text(
              tx + C.badgePadX,
              yy + (C.infoLine - 18) / 2,
              badgeW - C.badgePadX * 2,
              [rule],
              badgeF,
              COURSE_COLORS.badgeText,
              18,
            ),
          );
        if (writer)
          out.push(
            text(tx + writerX, yy, tw - writerX, [writer], infoF, COURSE_COLORS.sub, C.infoLine),
          );
        return out;
      },
    });
  if (chips) parts.push({ h: chips.height, gap: C.chipsTop, draw: (yy) => chips.nodes(tx, yy) });
  let total = 0;
  parts.forEach((p, i) => {
    total += (i ? p.gap : 0) + p.h;
  });
  let ty = y + (h - total) / 2;
  parts.forEach((p, i) => {
    if (i) ty += p.gap;
    nodes.push(...p.draw(ty));
    ty += p.h;
  });
}

/** 全餐的菜單（規格 3.10）；格子的範圍是每一道的那一列（第 9 格以後沒有） */
export function layoutCourse(d: ReviewState, env: LayoutEnv): CardLayout {
  const C = COURSE;
  const W = C.width;
  const H = C.height;
  const nodes: SceneNode[] = [
    { kind: 'rect', x: 0, y: 0, w: W, h: H, fill: COURSE_COLORS.paper },
    {
      kind: 'rect',
      x: C.frameOuter,
      y: C.frameOuter,
      w: W - C.frameOuter * 2,
      h: H - C.frameOuter * 2,
      stroke: { color: COURSE_COLORS.accent, width: 2 },
    },
    {
      kind: 'rect',
      x: C.frameInner,
      y: C.frameInner,
      w: W - C.frameInner * 2,
      h: H - C.frameInner * 2,
      stroke: { color: COURSE_COLORS.accent, width: 1 },
    },
  ];

  /* 標題與花紋 */
  let y: number = C.titleTop;
  nodes.push(
    text(
      C.left,
      y,
      C.right - C.left,
      [COURSE_TEXT.title],
      font(SERIF, C.titleSize, 900),
      COURSE_COLORS.ink,
      C.titleLine,
      'center',
    ),
  );
  y += C.titleLine + C.ornamentGap;
  const cx = W / 2;
  /* 花紋的高度先記下來（y 之後還會往下加，畫的時候才讀） */
  const oy = y;
  nodes.push(
    { kind: 'line', points: [cx - 180, oy, cx - 18, oy], color: COURSE_COLORS.accent, width: 1.5 },
    { kind: 'line', points: [cx + 18, oy, cx + 180, oy], color: COURSE_COLORS.accent, width: 1.5 },
    {
      kind: 'custom',
      draw: (ctx) => {
        ctx.save();
        ctx.fillStyle = COURSE_COLORS.accent;
        ctx.beginPath();
        ctx.moveTo(cx, oy - 7);
        ctx.lineTo(cx + 7, oy);
        ctx.lineTo(cx, oy + 7);
        ctx.lineTo(cx - 7, oy);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      },
    },
  );
  y += 7;

  /* 個人資料：頭像（圓形）＋「暱稱 的私房菜單」＋帳號，整組置中 */
  let profile: Rect | null = null;
  if (hasProfile(d)) {
    const p = d.profile;
    y += C.profileTop;
    const ownerF = font(SERIF, C.ownerSize, 700);
    const handleF = font(CARD_FONT, C.handleSize, 500);
    const avatar = p.image ? C.avatar : 0;
    const maxText = C.right - C.left - (avatar ? avatar + C.avatarGap : 0);
    const owner = p.name.trim()
      ? ellipsize(env, ownerF, COURSE_TEXT.owner(p.name.trim()), maxText)
      : '';
    const handle = p.handle.trim() ? ellipsize(env, handleF, p.handle.trim(), maxText) : '';
    const textW = Math.max(
      owner ? env.measure(ownerF, owner) : 0,
      handle ? env.measure(handleF, handle) : 0,
    );
    const textH =
      (owner ? C.ownerLine : 0) + (handle ? C.handleLine : 0) + (owner && handle ? C.ownerGap : 0);
    const rowH = Math.max(avatar, textH);
    const groupW = (avatar ? avatar + (textW ? C.avatarGap : 0) : 0) + textW;
    const gx = (W - groupW) / 2;
    if (p.image) {
      const img = env.image(p.image.id);
      const ay = y + (rowH - avatar) / 2;
      nodes.push(
        img
          ? {
              kind: 'image',
              x: gx,
              y: ay,
              w: avatar,
              h: avatar,
              image: img,
              fit: 'cover',
              circle: true,
            }
          : {
              kind: 'rect',
              x: gx,
              y: ay,
              w: avatar,
              h: avatar,
              circle: true,
              fill: COURSE_COLORS.plateEmpty,
            },
        {
          kind: 'rect',
          x: gx,
          y: ay,
          w: avatar,
          h: avatar,
          circle: true,
          stroke: { color: COURSE_COLORS.line, width: 1.5 },
        },
      );
    }
    const tx = gx + (avatar ? avatar + C.avatarGap : 0);
    /* 有頭像時字靠左（接在頭像右邊），沒有時兩行都置中 */
    const align = avatar ? 'left' : 'center';
    let ty = y + (rowH - textH) / 2;
    if (owner) {
      nodes.push(text(tx, ty, textW, [owner], ownerF, COURSE_COLORS.ink, C.ownerLine, align));
      ty += C.ownerLine + C.ownerGap;
    }
    if (handle)
      nodes.push(text(tx, ty, textW, [handle], handleF, COURSE_COLORS.sub, C.handleLine, align));
    profile = { x: gx, y, width: Math.max(1, groupW), height: rowH };
    y += rowH;
  }

  /* 8 道：平均分配剩下的高度，列與列之間一條虛線 */
  const top = y + C.rowsGap;
  const rowH = (C.rowsBottom - top) / COURSES.length;
  const cells: CardLayout['cells'] = [];
  COURSES.forEach((_, i) => {
    const ry = top + i * rowH;
    if (i)
      nodes.push({
        kind: 'line',
        points: [C.left, ry, C.right, ry],
        color: COURSE_COLORS.line,
        width: 1,
        dash: [3, 6],
      });
    courseRow(env, d, i, ry, rowH, nodes);
    const cell = d.cells[i];
    if (cell)
      cells.push({
        id: cell.id,
        box: { x: C.left - 12, y: ry, width: C.right - C.left + 24, height: rowH },
      });
  });

  nodes.push(
    text(
      C.left,
      C.rowsBottom + C.footerTop,
      C.right - C.left,
      [COURSE_TEXT.footer],
      font(SERIF, C.footerSize, 500),
      COURSE_COLORS.sub,
      C.footerLine,
      'center',
    ),
  );
  return { width: W, height: H, nodes, cells, profile };
}

/** 依排列方式排版：全餐用 layoutCourse，九宮格與清單用 layoutCard */
export const layoutView = (d: ReviewState, env: LayoutEnv): CardLayout =>
  d.view === 'course' ? layoutCourse(d, env) : layoutCard(d, env);

/** 用到的字（全餐另外用思源宋體畫標題、分類名、暱稱與最後一句；只算前 8 格） */
export function viewFontUses(d: ReviewState): { family: string; weight: number; text: string }[] {
  if (d.view !== 'course') return cardFontUses(d);
  const cells = d.cells.slice(0, COURSES.length);
  const uniq = (t: string) => [...new Set(Array.from(t))].join('');
  const sans = new Map<number, string>();
  const add = (w: number, t: string) => sans.set(w, (sans.get(w) ?? '') + t);
  add(500, d.profile.handle);
  for (const [i, c] of cells.entries()) {
    add(700, c.title + c.rule);
    add(500, c.writer + COURSE_TEXT.number(i + 1));
    add(600, c.tags.join(''));
  }
  for (let i = cells.length; i < COURSES.length; i++) add(500, COURSE_TEXT.number(i + 1));
  add(700, '…');
  const owner = d.profile.name.trim() ? COURSE_TEXT.owner(d.profile.name.trim()) : '';
  return [
    ...[...sans].map(([weight, t]) => ({ family: CARD_FONT, weight, text: uniq(t) })),
    { family: SERIF, weight: 900, text: uniq(COURSE_TEXT.title) },
    { family: SERIF, weight: 700, text: uniq(`${COURSES.join('')}${owner}…`) },
    { family: SERIF, weight: 500, text: uniq(COURSE_TEXT.footer) },
  ];
}
