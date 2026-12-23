/** 把人物、桌子、鍵盤、手、特效疊成一張；每一張反應圖、會動的樣子、打字中的循環、整組一覽。規格：docs/refactor/specs/typing-pet.md */
import { arms, behind, neckwear, outfit, straps } from '@/core/chibi/body';
import { group, type Pen } from '@/core/chibi/brush';
import { captionShapes } from '@/core/chibi/caption';
import { brows, eyes, mouth, over } from '@/core/chibi/face';
import { figure } from '@/core/chibi/figure';
import { gear, glasses, halo, hat, horns } from '@/core/chibi/head';
import { blinked, clipSeconds, type Pulse, pulse, STILL } from '@/core/chibi/motion';
import type { Look, Mood } from '@/core/chibi/parts';
import { prop } from '@/core/chibi/props';
import type { Picture, Shape } from '@/core/vector';
import { silhouette } from '@/core/vector/silhouette';
import { critter, FURS } from './critters';
import { DESK, desk, device, type Press } from './desk';
import { FX_COLOR, fx } from './fx';
import { deskHands, type HandLook } from './hands';
import { item } from './items';
import { type Act, H, type PetDoc, W } from './model';
import { type CritterId, isDeskPose } from './parts';

/** 自己的圖：資產庫的 id → 解好的圖 */
export type Bitmaps = ReadonlyMap<string, CanvasImageSource & { width: number; height: number }>;
export const NO_BITMAPS: Bitmaps = new Map();
/** 人物的座標縮成畫布的倍率 */
export const SCALE = 0.5;
/** 不動的那一張：特效、手停在這個時間 */
export const STILL_AT = 0.3;

/** 眼睛往上移、縮小；有嘴喙的不畫嘴 */
const FACE_AT: Partial<Record<CritterId, { y?: number; eye?: number; beak?: true; mute?: true }>> =
  {
    mimic: { y: -40, eye: 0.8, mute: true },
    penguin: { eye: 0.8, beak: true },
    chick: { eye: 0.8, beak: true },
    owl: { eye: 0.92, beak: true },
    panda: { eye: 0.74 },
    frog: { eye: 0.8 },
    hamster: { eye: 0.8 },
    cthulhu: { mute: true, eye: 0.86 },
    mushroom: { eye: 0.8 },
    d20: { eye: 0.8 },
  };
const QUIET: readonly Mood['mouth'][] = ['cat', 'smile', 'flat', 'none'];
/** 小動物；帽子、眼鏡、脖子上的東西照人物的設定 */
export function critterShapes(
  k: Pen,
  d: Pick<PetDoc, 'critter' | 'look'>,
  mood: Mood,
  turn: number,
  eyeSize: number,
): Shape[] {
  const { kind, wear } = d.critter;
  const c = critter(k, kind, d.critter);
  const none: Look = {
    ...d.look,
    hat: 'none',
    gear: 'none',
    glasses: 'none',
    neck: 'none',
    behind: 'none',
    horn: 'none',
  };
  const look = wear ? d.look : none;
  const t = turn / 100;
  const at = FACE_AT[kind] ?? {};
  const cap = hat(k, look);
  const shift = (s: Shape[]): Shape[] => (at.y ? [group(s, { y: at.y })] : s);
  const quiet = at.mute || (at.beak && QUIET.includes(mood.mouth));
  return [
    ...behind(k, look),
    ...(cap.back ?? []),
    ...c.back,
    ...c.body,
    ...neckwear(k, look),
    ...straps(k, look),
    ...horns(k, look),
    ...c.head,
    ...shift([
      ...(look.glasses === 'blindfold' ? [] : eyes(k, look, mood, t, eyeSize * (at.eye ?? 0.86))),
      ...(quiet ? [] : [group(mouth(k, mood, t), { y: at.beak ? 22 : 8 })]),
      ...over(k, mood, t),
    ]),
    ...c.over,
    ...shift([...brows(k, mood, t), ...glasses(k, look, t)]),
    ...cap.front,
    ...gear(k, look),
    ...halo(k, look),
  ];
}

interface Who {
  shapes: (blink: boolean) => Shape[];
  /** 手勢（不在桌上的） */
  low: Shape[];
  high: Shape[];
  hand: HandLook;
}
function who(d: PetDoc, act: Act, k: Pen, bitmaps: Bitmaps): Who {
  const { look, colors, hands, source } = d;
  const { eyeSize } = d.style;
  const auto = hands.kind === 'auto';
  const f = FURS[d.critter.kind];
  let hand: HandLook;
  if (source === 'chibi') {
    const o = outfit(k, look);
    hand = {
      kind: auto ? 'round' : (hands.kind as HandLook['kind']),
      hand: hands.color || colors.skin,
      sleeve: hands.sleeve || o.sleeve,
      cuff: hands.sleeve ? undefined : o.cuff === colors.skin ? hands.color || o.cuff : o.cuff,
      wide: o.wide ?? 56,
      shoulder: [112, 238],
    };
  } else if (source === 'critter') {
    const thin = d.critter.kind === 'skeleton';
    const plain = { panda: d.critter.patch, mimic: d.critter.patch, sheep: d.critter.belly };
    const skin = plain[d.critter.kind as keyof typeof plain] ?? d.critter.fur;
    hand = {
      kind: auto ? f.hand : (hands.kind as HandLook['kind']),
      hand: hands.color || skin,
      sleeve: hands.sleeve || skin,
      wide: thin ? 26 : 54,
      shoulder: [118, 252],
    };
  } else
    hand = {
      kind: auto ? 'round' : (hands.kind as HandLook['kind']),
      hand: hands.color || colors.skin,
      sleeve: hands.sleeve || colors.cloth,
      wide: 54,
      shoulder: [d.picture.armX, d.picture.armY],
    };
  /* 不在桌上的手勢借人物的手，衣服換成現在的袖子 */
  let low: Shape[] = [];
  let high: Shape[] = [];
  if (!isDeskPose(act.pose) && act.pose !== 'behind' && hand.kind !== 'none') {
    const own = source === 'chibi' && !hands.sleeve;
    const pen: Pen = {
      ...k,
      c: { ...colors, skin: hand.hand, ...(own ? {} : { cloth: hand.sleeve }) },
    };
    const a = arms(pen, own ? look : { ...look, clothes: 'tee' }, act.pose, act.flip);
    [low, high] = [a.low, a.high];
  }
  let shapes: Who['shapes'];
  if (source === 'image') {
    const ref = act.image ?? d.picture.ref;
    const bmp = ref ? bitmaps.get(ref.id) : undefined;
    const { x, y, size, mirror } = d.picture;
    const h = 7.6 * size;
    const w = bmp ? (h * bmp.width) / Math.max(1, bmp.height) : h;
    const put: Shape[] = bmp
      ? [group([{ type: 'image', source: bmp, x: -w / 2, y: -h / 2, w, h }], { x, y, mirror })]
      : [];
    shapes = () => put;
  } else if (source === 'critter')
    shapes = (blink) =>
      critterShapes(k, d, blink ? blinked(act.mood) : act.mood, act.turn, eyeSize / 100);
  else
    shapes = (blink) =>
      figure(
        { look, colors },
        {
          mood: blink ? blinked(act.mood) : act.mood,
          pose: 'none',
          flip: false,
          turn: act.turn,
          eyeSize,
        },
        k.o,
      );
  return { shapes, low, high, hand };
}

/** 身體跟著姿勢移動：趴下、躲到桌子下 */
const BODY: Partial<Record<Act['pose'], { dy: number; tilt: number }>> = {
  flop: { dy: 128, tilt: 8 },
  hide: { dy: 214, tilt: 0 },
  left: { dy: 6, tilt: 2 },
  right: { dy: 6, tilt: -2 },
  slam: { dy: 14, tilt: 0 },
  chin: { dy: 34, tilt: -7 },
  chins: { dy: 36, tilt: 0 },
  fold: { dy: 30, tilt: 0 },
};
/** 臉的中心在畫布的哪裡（拖曳的把手用） */
export function bodyAt(d: PetDoc, act: Act): { x: number; y: number } {
  const s = (SCALE * d.view.zoom) / 100;
  const own = d.source === 'image' ? d.picture : { x: 0, y: 0 };
  return {
    x: W / 2 + d.view.x + (act.dx + own.x) * s,
    y: H - DESK.bottom * s + d.view.y + (act.dy + (BODY[act.pose]?.dy ?? 0) + own.y) * s,
  };
}
/** 桌子上面那一段才畫人；沒有桌子時畫到底 */
const CUT = (y: number) => `M-1600 -1600H1600V${y}H-1600Z`;
const FULL = `M0 0H${W}V${H}H0Z`;

export interface Moment {
  /** 一輪的進度 0～1 */
  p: number;
  m: Pulse;
  /** 整張往上跳（畫布的 px）、壓扁 */
  hop?: number;
  squash?: number;
}
const REST: Moment = { p: STILL_AT, m: STILL };
/** 畫一張反應圖的函式：不動的東西只組一次，每一格只換位置 */
export function actPainter(
  d: PetDoc,
  act: Act,
  bitmaps: Bitmaps = NO_BITMAPS,
): (at?: Moment) => Picture {
  const { style } = d;
  const k: Pen = { c: d.colors, o: style.line };
  const s = (SCALE * d.view.zoom) / 100;
  const person = who(d, act, k, bitmaps);
  const cache = new Map<boolean, Shape[]>();
  const body = (blink: boolean): Shape[] => {
    let out = cache.get(blink);
    if (!out) {
      const all = [...person.low, ...person.shapes(blink)];
      out = style.edge ? [...silhouette(all, style.edgeColor, style.edge / s), ...all] : all;
      cache.set(blink, out);
    }
    return out;
  };
  const edged = (items: Shape[], scale = s): Shape[] =>
    style.edge && items.length
      ? [...silhouette(items, style.edgeColor, style.edge / scale), ...items]
      : items;
  /** 小東西不管多大，線都和人物一樣粗 */
  const pen = (size: number): Pen => ({ ...k, o: (style.line * s * 100) / size });
  const { desk: t, device: v } = d;
  const pose = BODY[act.pose] ?? { dy: 0, tilt: 0 };
  const top = edged(desk(k, t.kind, t.width, t.color, t.trim));
  const tools = new Map<Press, Shape[]>();
  const machine = (press: Press): Shape[] => {
    let out = tools.get(press);
    if (!out) {
      out = edged(device(k, v.kind, v.color, v.trim, press));
      tools.set(press, out);
    }
    return out;
  };
  const things = d.items.map((i) =>
    group(edged(item(pen(i.size), i.kind, i.color), i.size / 100), {
      x: i.x,
      y: i.y,
      scale: i.size / 100,
      rotate: i.rotate,
      mirror: i.mirror,
    }),
  );
  const props = act.props.map((p) => ({
    p,
    items: edged(prop(pen(p.size), p.kind, p.color), p.size / 100),
  }));
  const letters = captionShapes(act.caption, d.colors.line);
  const high = edged(person.high);
  const lift = d.hands.lift / 100;
  const color = act.fxColor || FX_COLOR[act.fx];
  const ox = W / 2 + d.view.x;
  const oy = H - DESK.bottom * s + d.view.y;
  const scene = (items: Shape[], more: { rotate?: number; x?: number; y?: number } = {}): Shape =>
    group(items, { x: ox + (more.x ?? 0), y: oy + (more.y ?? 0), scale: s, rotate: more.rotate });

  return ({ p, m, hop = 0, squash = 0 } = REST) => {
    /* 手的動作：用力敲的會舉起來再敲下去 */
    let now = act.pose;
    if (now === 'slam' && p !== STILL_AT && (p * 3) % 1 < 0.34) now = 'both';
    const press: Press =
      now === 'left'
        ? 'right'
        : now === 'right' || now === 'enter'
          ? 'left'
          : now === 'slam'
            ? 'both'
            : null;
    const mx = m.x + act.dx;
    const my = m.y + pose.dy + act.dy;
    const pivot = 330;
    const moved = (items: Shape[]): Shape =>
      group([group(items, { y: -pivot })], {
        x: mx,
        y: pivot + my,
        rotate: m.rotate + pose.tilt + act.tilt,
        scale: m.scale,
        stretch: m.stretch,
      });
    const nudge = Math.sin(p * Math.PI * 6) * (p === STILL_AT ? 0 : 1);
    const flipped = act.pose === 'flip';
    const hands = isDeskPose(now)
      ? edged(
          deskHands(k, person.hand, now, lift, [
            mx + (now === 'mouse' ? nudge * 3 : 0),
            Math.min(60, my),
          ]),
        )
      : [];
    /* 握滑鼠、寫字、戳按鍵的手會動一點 */
    const wiggle =
      now === 'write' ? { x: nudge * 6, y: nudge * 2 } : now === 'poke' ? { y: nudge * 5 } : {};
    const taps = [
      ...(press === 'left' || press === 'both' ? [[-134, 372] as const] : []),
      ...(press === 'right' || press === 'both' ? [[134, 372] as const] : []),
      ...(now === 'poke' ? [[44, 340] as const] : []),
    ];
    const { back = [], front = [] } = fx(k, act.fx, p, color, taps);
    const shake = act.pose === 'slam' && now === 'slam' && p !== STILL_AT ? -6 : 0;
    const table = [scene(top, { y: shake }), scene(machine(press), { y: shake }), ...things];
    const put = (behindPerson: boolean): Shape[] =>
      props
        .filter((x) => x.p.behind === behindPerson)
        .map(({ p: q, items }, i) => {
          const e = m.prop(i);
          return group(items, {
            x: q.x,
            y: q.y + e.y,
            rotate: q.rotate + e.rotate,
            scale: (q.size / 100) * e.scale,
            mirror: q.mirror,
          });
        });
    const cut = flipped || t.kind === 'none' ? 474 : DESK.back + 60;
    const all: Shape[] = [
      ...(back.length ? [scene(back)] : []),
      ...put(true),
      scene([group([moved(body(m.blink))], { clip: CUT(cut) })]),
      ...(flipped
        ? [
            group([group(table, { x: -W / 2, y: -430 })], {
              x: W / 2 + 10 + Math.sin(p * Math.PI * 2) * 6,
              y: 392 - Math.abs(Math.sin(p * Math.PI * 2)) * 16,
              rotate: -24,
              scale: 0.92,
            }),
          ]
        : table),
      ...(high.length ? [scene([moved(high)])] : []),
      ...(hands.length ? [scene([group(hands, wiggle)], { y: shake })] : []),
      ...(front.length ? [scene(front)] : []),
      ...put(false),
      ...(letters.length
        ? [
            group([group(letters, { x: -act.caption.x, y: -act.caption.y })], {
              x: act.caption.x,
              y: act.caption.y,
              scale: m.textScale,
              rotate: m.textRotate,
            }),
          ]
        : []),
    ];
    return {
      width: W,
      height: H,
      background: style.back || undefined,
      items:
        hop || squash
          ? [
              group([group(all, { x: -W / 2, y: -H })], {
                x: W / 2,
                y: H - hop,
                stretch: 1 - squash,
              }),
            ]
          : all,
    };
  };
}
export const actPicture = (d: PetDoc, act: Act, bitmaps?: Bitmaps): Picture =>
  actPainter(d, act, bitmaps)();

const phase = (t: number, seconds: number): number => (((t / seconds) % 1) + 1) % 1;
/** 這一張會不會動（手、特效、動作有一個會動就算） */
export const moves = (act: Act): boolean =>
  act.motion !== 'none' ||
  (act.fx !== 'none' && act.fx !== 'tap') ||
  ['slam', 'write', 'poke', 'mouse', 'flip'].includes(act.pose);
/** 會動的那一張 */
export function actClip(d: PetDoc, act: Act, bitmaps?: Bitmaps) {
  const duration = clipSeconds(d.style.speed);
  const paint = actPainter(d, act, bitmaps);
  return {
    width: W,
    height: H,
    duration,
    loop: true,
    frame: (t: number): Picture => {
      const p = phase(t, duration);
      return paint({ p, m: pulse(act.motion, p, d.style.power / 100) });
    },
  };
}

/* ---------- 打字中 ---------- */
/** 一輪打字的節奏：每一下在第幾秒 */
const RHYTHM = [
  0.1, 0.26, 0.4, 0.58, 0.7, 0.86, 1.24, 1.38, 1.54, 1.66, 1.84, 2.0, 2.14, 2.6, 2.74, 2.9,
];
export const TYPING_SECONDS = 3.6;
/** 按下去之後過了 t 秒，整張跳多高、壓多扁（level 0～3） */
export function hopAt(t: number, level: number): { hop: number; squash: number } {
  if (t < 0 || t > 0.3 || !level) return { hop: 0, squash: 0 };
  const q = t / 0.3;
  return {
    hop: Math.sin(q * Math.PI) * level * 6,
    squash: Math.cos(q * Math.PI * 2) * (1 - q) * level * 0.012,
  };
}
export function typingClip(d: PetDoc, bitmaps?: Bitmaps) {
  const [base, left, right] = d.acts.slice(0, 3).map((a) => actPainter(d, a, bitmaps)) as [
    ReturnType<typeof actPainter>,
    ReturnType<typeof actPainter>,
    ReturnType<typeof actPainter>,
  ];
  const motion = d.acts[0]!.motion;
  const power = d.style.power / 100;
  return {
    width: W,
    height: H,
    duration: TYPING_SECONDS,
    loop: true,
    frame: (time: number): Picture => {
      const t = phase(time, TYPING_SECONDS) * TYPING_SECONDS;
      const i = RHYTHM.findLastIndex((x) => x <= t);
      const since = i < 0 ? 99 : t - RHYTHM[i]!;
      const move = hopAt(since, d.style.hop);
      if (since < 0.2) return (i % 2 ? right : left)({ ...REST, ...move });
      return base({ p: STILL_AT, m: pulse(motion, t / TYPING_SECONDS, power), ...move });
    },
  };
}

/** 整組排在一張圖上，下面寫按鍵 */
export function sheetPicture(
  d: PetDoc,
  bitmaps: Bitmaps | undefined,
  label: (a: Act) => string,
): Picture {
  const n = d.acts.length;
  const cols = n <= 4 ? 2 : n <= 12 ? 3 : 4;
  const rows = Math.ceil(n / cols);
  const [gap, cw, ch, cap] = [20, 400, 250, 44];
  return {
    width: cols * cw + gap * (cols + 1),
    height: rows * (ch + cap) + gap * (rows + 1),
    background: d.style.back || '#ffffff',
    items: d.acts.map((a, i) =>
      group(
        [
          group(actPicture(d, a, bitmaps).items, { scale: cw / W, clip: FULL }),
          {
            type: 'text',
            x: cw / 2,
            y: ch + cap / 2,
            text: label(a),
            size: 22,
            weight: 700,
            anchor: 'middle',
            fill: '#2b2f3a',
          },
        ],
        {
          x: gap + (i % cols) * (cw + gap),
          y: gap + Math.floor(i / cols) * (ch + cap + gap),
        },
      ),
    ),
  };
}
