/** 把零件疊成一個人，再加上小東西、字、底色；每一張貼圖、整組的一覽、會動的樣子。規格：docs/refactor/specs/chibi-sticker.md */
import { SIGN } from '@/core/chibi/body';
import { ell, fill, group, type Pen, starPath } from '@/core/chibi/brush';
import { captionShapes } from '@/core/chibi/caption';
import { figure, type Who } from '@/core/chibi/figure';
import { blinked, clipSeconds, type Pulse, pulse, STILL } from '@/core/chibi/motion';
import { prop } from '@/core/chibi/props';
import type { Picture, Shape } from '@/core/vector';
import { num } from '@/core/vector';
import { silhouette } from '@/core/vector/silhouette';
import { type Card, type ChibiDoc, SIZE, type Style } from './model';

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
  const letters = captionShapes(card.caption, line);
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
