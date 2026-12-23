/** 把零件疊成一個人，再加上小東西、字、底色；每一張貼圖、整組的一覽、會動的樣子。規格：docs/refactor/specs/chibi-sticker.md */
import type { Picture, Shape } from '@/core/vector';
import { estimateTextWidth, num } from '@/core/vector';
import { vertical } from '@/core/vector/kit';
import { silhouette } from '@/core/vector/silhouette';
import { arms, behind, legs, neckwear, outfit, SIGN, straps } from './body';
import { ell, fill, group, type Pen, starPath, WHITE } from './brush';
import { brows, ears, eyes, face, mouth, over } from './face';
import { backHair, bangs, sides, tops } from './hair';
import { gear, glasses, halo, hat, horns, LOW_GLASSES } from './head';
import type { Card, Character, ChibiDoc, Style } from './model';
import { SIZE } from './model';
import { prop } from './props';

export const ROUND_FONT = 'Huninn';
const ROUND = `"${ROUND_FONT}", "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif`;

type Who = Pick<Character, 'look' | 'colors'>;
type Acting = Pick<Card, 'mood' | 'pose' | 'flip'> & { turn: number; eyeSize: number };
/** 一個人（中心是臉，還沒放大） */
export function figure(who: Who, act: Acting, lineWidth: number): Shape[] {
  const { look, colors } = who;
  const k: Pen = { c: colors, o: lineWidth };
  const t = act.turn / 100;
  const cap = hat(k, look);
  const o = outfit(k, look);
  const { low, high } = arms(k, look, act.pose, act.flip);
  const wear = glasses(k, look, t);
  const under = LOW_GLASSES.includes(look.glasses);
  const blind = look.glasses === 'blindfold';
  return [
    ...behind(k, look),
    ...(cap.back ?? []),
    ...backHair(k, look),
    ...legs(k, look, o),
    ...low,
    ...(o.skirt ?? []),
    ...o.body,
    ...neckwear(k, look),
    ...straps(k, look),
    ...ears(k, look),
    ...horns(k, look),
    ...tops(k, look),
    ...face(k, look, act.mood, t),
    ...(blind ? [] : eyes(k, look, act.mood, t, act.eyeSize / 100)),
    ...mouth(k, act.mood, t),
    ...over(k, act.mood, t),
    ...(under ? wear : []),
    ...sides(k, look),
    ...bangs(k, look, cap.shade ?? null),
    ...brows(k, act.mood, t),
    ...(under || look.glasses === 'fox' ? [] : wear),
    ...cap.front,
    ...gear(k, look),
    ...(look.glasses === 'fox' ? wear : []),
    ...halo(k, look),
    ...high,
  ];
}

/* ---------- 字 ---------- */
export function captionShapes(card: Card, line: string): Shape[] {
  const { caption: p } = card;
  const rows = p.text.split('\n').filter((r) => r.trim());
  if (!rows.length) return [];
  const base = { family: ROUND, weight: 400, anchor: 'middle' as const };
  const put = (paint: { fill: string; stroke?: string; width?: number }): Shape[] =>
    p.vertical
      ? rows.flatMap((r, i) => {
          const h = [...r].length * p.size * 1.06;
          return vertical(
            r,
            ((rows.length - 1) / 2 - i) * p.size * 1.2,
            -h / 2 + p.size * 0.53,
            p.size,
            { ...paint, family: ROUND, weight: 400, pitch: p.size * 1.06 },
          );
        })
      : rows.map(
          (r, i): Shape => ({
            type: 'text',
            x: 0,
            y: (i - (rows.length - 1) / 2) * p.size * 1.16,
            text: r,
            size: p.size,
            ...base,
            ...paint,
          }),
        );
  const long = Math.max(
    ...rows.map((r) => (p.vertical ? [...r].length * p.size * 1.06 : estimateTextWidth(r, p.size))),
  );
  const [w, h] = p.vertical
    ? [rows.length * p.size * 1.2, long]
    : [long, rows.length * p.size * 1.16];
  const layers: Shape[] = [];
  /* 字本身描一圈同色的細線＝加粗 */
  const fat = p.size * 0.05;
  if (p.style === 'bubble') {
    const [x, y] = [w / 2 + p.size * 0.5, h / 2 + p.size * 0.34];
    const r = Math.min(x, y, p.size * 0.7);
    layers.push({
      type: 'path',
      d: `M${num(-x + r)} ${num(-y)}H${num(x - r)}Q${num(x)} ${num(-y)} ${num(x)} ${num(-y + r)}V${num(y - r)}Q${num(x)} ${num(y)} ${num(x - r)} ${num(y)}H${num(p.size * 0.3)}L${num(-p.size * 0.1)} ${num(y + p.size * 0.42)}L${num(-p.size * 0.24)} ${num(y)}H${num(-x + r)}Q${num(-x)} ${num(y)} ${num(-x)} ${num(y - r)}V${num(-y + r)}Q${num(-x)} ${num(-y)} ${num(-x + r)} ${num(-y)}Z`,
      fill: WHITE,
      stroke: line,
      width: Math.max(4, p.size * 0.11),
      join: 'round',
    });
  } else if (p.style === 'double') {
    layers.push(
      ...put({ fill: line, stroke: line, width: p.size * 0.44 }),
      ...put({ fill: WHITE, stroke: WHITE, width: p.size * 0.26 }),
    );
  } else if (p.style === 'outline')
    layers.push(...put({ fill: line, stroke: line, width: p.size * 0.32 }));
  layers.push(...put({ fill: p.color, stroke: p.color, width: fat }));
  return [group(layers, { x: p.x, y: p.y, rotate: p.rotate })];
}

/* ---------- 底 ---------- */
function backdrop(style: Style): Shape[] {
  const [a, b] = [style.back, style.back2];
  const all = `M0 0H${SIZE}V${SIZE}H0Z`;
  const m = SIZE / 2;
  switch (style.scene) {
    case 'none':
      return [];
    case 'solid':
      return [fill(all, a)];
    case 'circle':
      return [fill(ell(m, m, m - 14), a)];
    case 'rays': {
      const n = 14;
      let d = '';
      for (let i = 0; i < n; i++) {
        const p = (q: number) => `${num(m + Math.cos(q) * SIZE)} ${num(m + Math.sin(q) * SIZE)}`;
        const at = (i * 2 * Math.PI) / n;
        d += `M${m} ${m}L${p(at)}L${p(at + Math.PI / n)}Z`;
      }
      return [group([fill(all, a), fill(d, b)], { clip: all })];
    }
    case 'dots': {
      let d = '';
      for (let j = 0; j < 9; j++)
        for (let i = 0; i < 9; i++) d += ell(i * 80 + (j % 2 ? 40 : 0), j * 80, 15);
      return [group([fill(all, a), fill(d, b)], { clip: all })];
    }
    case 'check': {
      let d = '';
      for (let j = 0; j < 8; j++)
        for (let i = j % 2; i < 8; i += 2) d += `M${i * 80} ${j * 80}h80v80h-80Z`;
      return [fill(all, a), fill(d, b)];
    }
    case 'stripes': {
      let d = '';
      for (let i = -8; i < 9; i += 2) d += `M${i * 80} 0h80l640 640h-80Z`;
      return [group([fill(all, a), fill(d, b)], { clip: all })];
    }
    case 'stars': {
      let d = '';
      for (let j = 0; j < 6; j++)
        for (let i = 0; i < 6; i++)
          d += starPath(24, 5, 0.5, i * 128 + (j % 2 ? 64 : 0), 40 + j * 120);
      return [group([fill(all, a), fill(d, b)], { clip: all })];
    }
  }
}

/* ---------- 一張貼圖 ---------- */

/** 動作在某個時間的位移（人、小東西、字各自動） */
export interface Pulse {
  x: number;
  y: number;
  rotate: number;
  scale: number;
  stretch: number;
  /** 小東西 */
  prop: (i: number) => { y: number; rotate: number; scale: number };
  textScale: number;
  textRotate: number;
  blink: boolean;
}
export const STILL: Pulse = {
  x: 0,
  y: 0,
  rotate: 0,
  scale: 1,
  stretch: 1,
  prop: () => ({ y: 0, rotate: 0, scale: 1 }),
  textScale: 1,
  textRotate: 0,
  blink: false,
};

/** 動畫一輪幾秒（Discord 的動態貼圖最長 5 秒） */
export const clipSeconds = (speed: number): number => Math.round((2 / (speed / 100)) * 10) / 10;
/** p：一輪的進度 0～1（頭尾接得起來）；power：幅度（1＝預設） */
export function pulse(motion: Card['motion'], p: number, power: number): Pulse {
  const wave = (n: number, at = 0): number => Math.sin((p * n + at) * Math.PI * 2);
  const hop = (n: number): number => Math.abs(Math.sin(p * n * Math.PI));
  const w = power;
  const out: Pulse = {
    ...STILL,
    prop: (i) => ({
      y: wave(1, i * 0.31) * 9 * w,
      rotate: wave(1, i * 0.31 + 0.25) * 7 * w,
      scale: 1 + wave(2, i * 0.4) * 0.05 * w,
    }),
    blink: p > 0.9 && p < 0.965,
  };
  switch (motion) {
    case 'none':
      return STILL;
    case 'breathe':
      return { ...out, stretch: 1 + wave(1) * 0.018 * w, y: 0 };
    case 'bounce': {
      const h = hop(4);
      return {
        ...out,
        y: -h * 46 * w,
        stretch: 1 + (h - 0.35) * 0.09 * w,
        textScale: 1 + h * 0.05 * w,
      };
    }
    case 'sway':
      return { ...out, rotate: wave(2) * 7 * w, x: wave(2) * 10 * w, textRotate: -wave(2) * 3 * w };
    case 'shake':
      return {
        ...out,
        x: (Math.round(p * 40) % 2 ? 1 : -1) * 7 * w,
        y: (Math.round(p * 40) % 4 > 1 ? 1 : -1) * 3 * w,
        textRotate: (Math.round(p * 20) % 2 ? 1 : -1) * 1.5 * w,
      };
    case 'nod':
      return { ...out, y: hop(3) * 24 * w, stretch: 1 - hop(3) * 0.07 * w };
    case 'zoom':
      return { ...out, scale: 1 + (0.5 - 0.5 * Math.cos(p * Math.PI * 4)) * 0.12 * w };
    case 'float':
      return { ...out, y: wave(1) * 20 * w, rotate: wave(1, 0.25) * 2.4 * w };
    case 'squash':
      return { ...out, stretch: 1 + wave(4) * 0.09 * w, textScale: 1 + wave(4) * 0.03 * w };
    case 'tilt':
      return {
        ...out,
        rotate: (wave(1) > 0 ? 1 : -1) * 6 * w,
        textRotate: (wave(1) > 0 ? -1 : 1) * 3 * w,
      };
    case 'peek':
      return { ...out, y: Math.max(0, Math.cos(p * Math.PI * 2)) ** 0.6 * 300 * Math.min(1.4, w) };
  }
}
const SHUT: Readonly<Record<string, 1>> = {
  open: 1,
  teary: 1,
  sparkle: 1,
  wide: 1,
  dead: 1,
  half: 1,
  sleepy: 1,
};
/** 眨眼時的表情（本來就閉著的不變） */
export const blinked = (m: Card['mood']): Card['mood'] => ({
  ...m,
  eyeL: SHUT[m.eyeL] ? 'closed' : m.eyeL,
  eyeR: SHUT[m.eyeR] ? 'closed' : m.eyeR,
});

/** 畫一張貼圖的函式：人只組一次，每一格只換位置 */
export function cardPainter(who: Who, card: Card, style: Style): (at?: Pulse) => Picture {
  const { frame } = card;
  const scale = frame.zoom / 100;
  const line = who.colors.line;
  const make = (mood: Card['mood']): Shape[] => {
    const f = figure(
      who,
      { mood, pose: card.pose, flip: card.flip, turn: frame.turn, eyeSize: style.eyeSize },
      style.line,
    );
    return style.edge ? [group(silhouette(f, style.edgeColor, style.edge / scale)), ...f] : f;
  };
  const made = new Map<boolean, Shape[]>();
  const person = (blink: boolean): Shape[] => {
    const old = made.get(blink);
    if (old) return old;
    const f = make(blink ? blinked(card.mood) : card.mood);
    made.set(blink, f);
    return f;
  };
  const k: Pen = { c: who.colors, o: style.line };
  const small = style.edge * 0.7;
  const props = card.props.map((p) => {
    const items = prop(k, p.kind, p.color);
    return {
      p,
      items: small
        ? [...silhouette(items, style.edgeColor, small / (p.size / 100)), ...items]
        : items,
    };
  });
  const letters = captionShapes(card, line);
  const rim =
    letters.length && small && card.caption.style !== 'plain'
      ? silhouette(letters, style.edgeColor, small)
      : [];
  const back = backdrop(style);
  const hasSign = card.pose === 'sign';
  return (at = STILL) => {
    const put = (behindPerson: boolean): Shape[] =>
      props
        .filter(({ p }) => p.behind === behindPerson)
        .map(({ p, items }, i) => {
          const m = at.prop(i);
          return group(items, {
            x: p.x,
            y: p.y + m.y,
            rotate: p.rotate + m.rotate,
            scale: (p.size / 100) * m.scale,
            mirror: p.mirror,
          });
        });
    const text = [...rim, ...letters];
    /* 腳底不動，往上壓扁或拉長 */
    const foot = SIZE - frame.y;
    const body = group(
      [
        group(person(at.blink), {
          x: frame.x - SIZE / 2,
          y: -foot,
          rotate: frame.tilt,
          scale,
          mirror: frame.mirror,
        }),
      ],
      {
        x: SIZE / 2 + at.x,
        y: SIZE + at.y,
        rotate: at.rotate,
        scale: at.scale,
        stretch: at.stretch,
      },
    );
    const words: Shape[] = text.length
      ? [
          group([group(text, { x: -card.caption.x, y: -card.caption.y })], {
            x: card.caption.x + (hasSign ? at.x : 0),
            y: card.caption.y + (hasSign ? at.y : 0),
            scale: at.textScale,
            rotate: at.textRotate,
          }),
        ]
      : [];
    return {
      width: SIZE,
      height: SIZE,
      items: [...back, ...put(true), body, ...put(false), ...words],
    };
  };
}
export const cardPicture = (who: Who, card: Card, style: Style): Picture =>
  cardPainter(who, card, style)();

/** 會動的那一張 */
export function cardClip(who: Who, card: Card, style: Style) {
  const duration = clipSeconds(style.speed);
  const paint = cardPainter(who, card, style);
  return {
    width: SIZE,
    height: SIZE,
    duration,
    loop: true,
    frame: (t: number): Picture =>
      paint(pulse(card.motion, (((t / duration) % 1) + 1) % 1, style.power / 100)),
  };
}
/** 整組排在一張圖上 */
export function sheetPicture(d: ChibiDoc): Picture {
  const n = Math.max(1, d.cards.length);
  const cols = n <= 4 ? Math.min(n, 2) : n <= 9 ? 3 : n <= 16 ? 4 : 5;
  const rows = Math.ceil(n / cols);
  const gap = 24;
  const cell = 320;
  return {
    width: cols * cell + gap * (cols + 1),
    height: rows * cell + gap * (rows + 1),
    background: d.style.sheetBack || undefined,
    items: d.cards.map((c, i) =>
      group([group(cardPicture(d, c, d.style).items, { clip: `M0 0H${SIZE}V${SIZE}H0Z` })], {
        x: gap + (i % cols) * (cell + gap),
        y: gap + Math.floor(i / cols) * (cell + gap),
        scale: cell / SIZE,
      }),
    ),
  };
}
/** 牌子在圖上的位置（字自動放上去） */
export const signSpot = (card: Card): { x: number; y: number; size: number } => {
  const s = card.frame.zoom / 100;
  return {
    x: Math.round(card.frame.x + SIGN.x * s),
    y: Math.round(card.frame.y + SIGN.y * s),
    size: Math.round(SIGN.h * 0.4 * s),
  };
};
