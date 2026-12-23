/** 一個游標的一格：小人（或自己的圖）＋左上角的符號。同樣的設定、同樣的格數一定畫出同樣的點 */
import { ARMS, arm, behind, blanket, drawBody, isRaised, seatDrop } from './body';
import { drawFx } from './fx';
import { backHair, drawHead, earsBack } from './head';
import { drawMascot } from './mascots';
import {
  type Colors,
  type FaceId,
  type FxId,
  isFront,
  isSizeRole,
  type Look,
  type MascotId,
  type MoveId,
  type PoseId,
  type PropId,
  type Role,
} from './parts';
import { N, Pix } from './pix';
import { drawProp, GRIP } from './props';
import { drawSymbol, type Spot, type SymbolStyle } from './symbols';

/** 一輪 16 格，每格 0.1 秒 */
export const FRAMES = 16;
export const FRAME_MS = 100;

/** 一個游標的內容 */
export interface Card {
  prop: PropId;
  face: FaceId;
  pose: PoseId;
  fx: FxId;
  move: MoveId;
  /** 有沒有小人（縮放游標：有沒有小臉） */
  show: boolean;
  /** 這個游標自己的圖（圖片庫的 id） */
  image: string | null;
}
export interface Scene {
  look: Look;
  colors: Colors;
  symbol: SymbolStyle;
  mascot: MascotId;
  mascotColor: string;
  /** 外圍的邊：0～2 點 */
  edge: number;
  edgeColor: string;
  flip: boolean;
  /** 小人整個移動幾點 */
  dx: number;
  dy: number;
}

const wave = (t: number, k = 1): number => Math.sin((t / FRAMES) * Math.PI * 2 * k);
/** 頭、整個人在這一格移動多少 */
export function motion(move: MoveId, t: number): { head: [number, number]; all: [number, number] } {
  const none: [number, number] = [0, 0];
  switch (move) {
    case 'still':
      return { head: none, all: none };
    case 'breathe':
      return { head: [0, t % 16 < 8 ? 0 : 1], all: none };
    case 'hop':
      return { head: none, all: [0, [0, -2, -4, -5, -4, -2, 0, 0][t % 8]!] };
    case 'sway':
      return { head: [Math.round(wave(t) * 1.4), 0], all: none };
    case 'shake':
      return { head: [[0, -1, 0, 1][t % 4]!, 0], all: none };
    case 'float':
      return { head: none, all: [0, Math.round(wave(t) * 2)] };
    case 'nod':
      return { head: [0, [0, 0, 1, 2, 2, 1, 0, 0][t % 8]!], all: none };
    case 'tremble':
      return { head: none, all: [t % 2, 0] };
  }
}
/** 眨眼：第 12～14 格 */
const blinkAt = (t: number): 0 | 1 | 2 => (t === 13 ? 2 : t === 12 || t === 14 ? 1 : 0);

export const poseOf = (c: Pick<Card, 'pose' | 'prop'>): Exclude<PoseId, 'auto'> =>
  c.pose !== 'auto' ? c.pose : c.prop === 'none' ? 'rest' : isFront(c.prop) ? 'hold' : 'raise';

/** 畫過的零件留著：一輪 16 格裡大半是一樣的 */
const cache = new Map<string, Pix>();
function layer(key: string, draw: (p: Pix) => void): Pix {
  const hit = cache.get(key);
  if (hit) return hit;
  const p = new Pix();
  draw(p);
  if (cache.size > 500) cache.clear();
  cache.set(key, p);
  return p;
}

/** 小人（不含外圍的邊） */
export function figure(look: Look, colors: Colors, card: Card, t: number): Pix {
  const base = JSON.stringify([look, colors]);
  const pose = poseOf(card);
  const m = motion(card.move, t);
  const wag = card.move === 'still' ? 0 : wave(t, 1);
  const w = Math.round(wag);
  const kick = card.move === 'still' ? 0 : w;
  const drop = seatDrop(look.seat);
  const raised = isRaised(pose);
  const wrap = pose === 'wrap';
  const [hx, hy] = m.head;
  const p = new Pix();
  p.over(
    layer(`b${w}${base}`, (q) => behind(q, look, colors, w)),
    0,
    drop,
  );
  p.over(
    layer(`h${base}`, (q) => {
      backHair(q, look, colors);
      earsBack(q, look, colors);
    }),
    hx,
    hy + drop,
  );
  p.over(
    layer(`c${kick}${base}`, (q) => drawBody(q, look, colors, kick)),
    0,
    drop,
  );
  const waving =
    card.move !== 'still' && (pose === 'wave' || pose === 'cheer')
      ? [0, -1, -1, 0, 1, 1, 0, 0][t % 8]!
      : 0;
  const grip = isFront(card.prop) && pose === 'hold' ? (GRIP[card.prop] ?? 5) : null;
  const shiftOf = (side: 'l' | 'r'): [number, number] => {
    if (grip === null) return [0, waving];
    const x = side === 'l' ? 38.4 - grip : 38.4 + grip;
    return [x - ARMS.hold[side][2], 1];
  };
  const arms = (what: 'sleeve' | 'hand', sides: readonly ('l' | 'r')[]) => {
    if (wrap) return;
    for (const s of sides) {
      const [ax, ay] = shiftOf(s);
      p.over(
        layer(`a${what}${s}${pose}${ax}/${ay}${base}`, (q) =>
          arm(q, look, colors, pose, s, what, ax, ay),
        ),
        0,
        drop,
      );
    }
  };
  /* 舉起來的手（raise、point 只有左手）畫在頭前面 */
  const front: ('l' | 'r')[] = !raised
    ? []
    : pose === 'cheer' || pose === 'cover'
      ? ['l', 'r']
      : ['l'];
  const back = (['l', 'r'] as const).filter((s) => !front.includes(s));
  arms('sleeve', back);
  if (pose !== 'hold') arms('hand', back);
  const blink = blinkAt(t);
  p.over(
    layer(`f${card.face}${blink}${base}`, (q) => drawHead(q, look, colors, card.face, blink)),
    hx,
    hy + drop,
  );
  if (wrap)
    p.over(
      layer(`w${base}`, (q) => blanket(q, colors)),
      0,
      drop,
    );
  arms('sleeve', front);
  if (card.prop !== 'none')
    p.over(
      layer(`p${card.prop}${t}${colors.item}${colors.accent}`, (q) =>
        drawProp(q, card.prop, colors, t),
      ),
      0,
      drop,
    );
  arms('hand', pose === 'hold' ? ['l', 'r'] : front);
  return p;
}

/** 往上移動時不要超出畫布 */
function topOf(p: Pix): number {
  for (let i = 0; i < p.data.length; i++) if (p.data[i]! >>> 24) return Math.floor(i / N);
  return N;
}

/** 一格；image 是已經變成像素的自己的圖 */
export function renderFrame(
  s: Scene,
  role: Role,
  card: Card,
  t: number,
  image?: Pix | null,
  only: 'all' | 'body' | 'mark' = 'all',
): { pix: Pix; hot: Spot } {
  const p = new Pix();
  const size = isSizeRole(role);
  if (only === 'mark') {
    /* 只要符號 */
  } else if (card.show && size && !image) {
    if (s.mascot !== 'none')
      p.over(
        layer(`m${s.mascot}${s.mascotColor}${blinkAt(t) ? 1 : 0}`, (q) =>
          drawMascot(q, s.mascot, s.mascotColor, 31, 31, blinkAt(t) > 0),
        ),
      );
    p.edge(s.edgeColor, s.edge);
  } else if (card.show) {
    const body = image ? new Pix() : figure(s.look, s.colors, card, t);
    const m = motion(card.move, t);
    if (image) body.over(image, m.head[0], m.head[1]);
    if (s.flip && !size) {
      const f = body.flip(38.5);
      body.data = f.data;
    }
    body.edge(s.edgeColor, s.edge);
    const dx = size ? 0 : s.dx;
    const dy = size ? 0 : s.dy;
    p.over(body, m.all[0] + dx, Math.max(m.all[1] + dy, -Math.max(0, topOf(body))));
    if (card.fx !== 'none' && !size) p.over(layer(`x${card.fx}${t}`, (q) => drawFx(q, card.fx, t)));
  }
  const mark = new Pix();
  const hot = drawSymbol(mark, role, s.symbol, t, card.show && (s.mascot !== 'none' || !!image));
  if (only !== 'body') p.over(mark);
  return { pix: p, hot };
}
