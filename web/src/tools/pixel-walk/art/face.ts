/** 臉：輪廓、眼睛、嘴、臉上的東西。座標是頭沒有移動時的位置，整顆頭一起移動，點才不會跳 */
import type { Colors, EyesId, FaceExtraId, MouthId } from '../parts';
import { blend, ell, line, or, poly, ramp, rect, type Sprite } from './pen';
import type { Mood } from './rig';

export const SKULL = or(ell(33.5, 19.5, 11.8, 11.6), poly(24, 24, 45, 24, 41, 30, 36, 32, 31, 31));
const INK = '#2a1522';
type Pair = readonly [near: readonly string[], far: readonly string[]];
/** 眼睛從 y＝22 開始；K 睫毛、D 深、I 眼睛的顏色、L 亮、W 眼白、S 皮膚的影子 */
const EYES: Record<EyesId, Pair> = {
  round: [
    ['.KKKK', 'KKDDK', 'KWDDD', '.WIII', '.WLIL'],
    ['KKKK.', 'DDDKK', 'DDDWK', 'IIIW.', 'LILW.'],
  ],
  sharp: [
    ['KK...', '.KKKK', 'KWDDK', '.WIID', '.....'],
    ['...KK', 'KKKK.', 'KDDWK', 'DIIW.', '.....'],
  ],
  droopy: [
    ['..KKK', '.KDDK', 'KWDDD', 'KWIII', '.WLIL'],
    ['KKK..', 'DDDK.', 'DDDWK', 'IIIWK', 'LILW.'],
  ],
  calm: [
    ['.....', 'KKKKK', '.WDDD', '.WIIL', '.....'],
    ['.....', 'KKKKK', 'DDDW.', 'LIIW.', '.....'],
  ],
  sleepy: [
    ['.....', '.SSSS', 'KKKKK', '.WDIL', '.....'],
    ['.....', 'SSSS.', 'KKKKK', 'LIDW.', '.....'],
  ],
  happy: [
    ['.....', '..KK.', '.K..K', 'K....', '.....'],
    ['.....', '.KK..', 'K..K.', '....K', '.....'],
  ],
  angry: [
    ['K....', '.KK..', 'KDKKK', '.WIID', '.WII.'],
    ['....K', '..KK.', 'KKKDK', 'DIIW.', '.IIW.'],
  ],
  dot: [
    ['.....', '..KK.', '..KK.', '..KK.', '.....'],
    ['.....', '.KK..', '.KK..', '.KK..', '.....'],
  ],
  blank: [
    ['.KKKK', 'KWWWK', 'KWWWK', '.WWWK', '.....'],
    ['KKKK.', 'KWWWK', 'KWWWK', 'KWWW.', '.....'],
  ],
  spiral: [
    ['.KKK.', 'K...K', 'K.K.K', 'K.KK.', '.K...'],
    ['.KKK.', 'K...K', 'K.K.K', 'K.KK.', '.K...'],
  ],
};
const BLINK: Pair = [
  ['.....', '.....', '.....', '.KKKK', '.....'],
  ['.....', '.....', '.....', 'KKKK.', '.....'],
];
const SHUT: Pair = [
  ['.....', '.....', 'K...K', '.KKK.', '.....'],
  ['.....', '.....', 'K...K', '.KKK.', '.....'],
];
const HURT: Pair = [
  ['.....', 'KK...', '..KK.', 'KK...', '.....'],
  ['.....', '...KK', '.KK..', '...KK', '.....'],
];
const DOWN: Pair = [
  ['.....', 'K..K.', '.KK..', '.KK..', 'K..K.'],
  ['.....', '.K..K', '..KK.', '..KK.', '.K..K'],
];
/** 嘴巴從 (33, 28) 開始 */
const MOUTH: Record<MouthId | 'shout' | 'talk' | 'wail', readonly string[]> = {
  small: ['.....', '..mm.'],
  smile: ['.m..m', '..mm.'],
  open: ['.mmmm', '..rr.'],
  cat: ['.m.m.m', '..m.m.'],
  frown: ['..mm.', '.m..m'],
  flat: ['.....', '.mmmm'],
  fang: ['.mmmm', '..w..'],
  none: [],
  shout: ['.mmmm', '.mrrm', '..mm.'],
  talk: ['..mm.', '..rr.'],
  wail: ['..mm.', '.mrrm', '.mrrm'],
};

export function drawFace(
  s: Sprite,
  c: Colors,
  o: { eyes: EyesId; mouth: MouthId; extra: FaceExtraId },
  mood: Mood,
): void {
  const skin = ramp(c.skin);
  s.part(SKULL, c.skin, { shade: 1 });
  const e = ramp(c.eye);
  const inks = {
    K: INK,
    D: e.deep,
    I: e.base,
    L: blend(c.eye, '#ffffff', 0.5),
    W: '#ffffff',
    S: skin.shade,
  };
  if (o.extra === 'paint') {
    s.paint(rect(28, 28, 4, 1), c.accent).paint(rect(38, 28, 4, 1), c.accent);
    s.paint(rect(29, 30, 3, 1), c.accent).paint(rect(38, 30, 2, 1), c.accent);
  }
  if (o.extra === 'blush' || mood === 'happy') {
    const k = blend(c.skin, '#f2607a', 0.45);
    s.paint(or(rect(28, 28, 3, 1), rect(39, 28, 3, 1)), k);
  }
  if (o.extra === 'freckles')
    for (const [x, y] of [
      [29, 28],
      [31, 28],
      [30, 29],
      [39, 28],
      [41, 28],
    ] as const)
      s.dot(x, y, skin.deep);
  if (o.extra === 'scar') s.paint(line(29, 20, 31, 28), blend(c.skin, '#b03a4a', 0.6));
  const set: Pair =
    mood === 'hurt'
      ? HURT
      : mood === 'down'
        ? DOWN
        : mood === 'closed'
          ? SHUT
          : mood === 'happy'
            ? EYES.happy
            : mood === 'blink' && o.eyes !== 'happy' && o.eyes !== 'spiral'
              ? BLINK
              : EYES[o.eyes];
  s.sprite(28, 22, set[0], inks);
  s.sprite(37, 22, set[1], inks);
  const mouth =
    mood === 'hurt' || mood === 'down'
      ? MOUTH.wail
      : mood === 'shout'
        ? MOUTH.shout
        : mood === 'talk'
          ? MOUTH.talk
          : mood === 'happy'
            ? MOUTH.open
            : MOUTH[o.mouth];
  if (o.mouth !== 'none' || mood === 'talk' || mood === 'shout')
    s.sprite(33, 28, mouth, {
      m: blend(c.skin, '#8a2f3c', 0.72),
      r: '#d8505e',
      w: '#ffffff',
    });
}
/** 臉上的東西（在瀏海前面） */
export function faceExtra(s: Sprite, id: FaceExtraId, c: Colors): void {
  const INKS = '#2a2333';
  switch (id) {
    case 'glasses':
    case 'roundGlasses': {
      const k = id === 'glasses' ? c.accent : '#4a3a2c';
      const box = ['.kkkkkk', 'k......k', 'k......k', 'k......k', '.kkkkkk'];
      const round = ['..kkkk.', '.k....k', 'k......k', 'k......k', '.k....k', '..kkkk.'];
      const f = id === 'glasses' ? box : round;
      s.sprite(26, 22, f, { k }).sprite(36, 22, f, { k });
      s.paint(line(33, 24, 36, 24), k).paint(line(23, 23, 26, 23), k);
      return;
    }
    case 'shades':
      s.sprite(26, 22, ['kkkkkkkk', 'kllkkkkk', 'kkkkkkkk', '.kkkkkk.'], { k: INKS, l: '#6f7ea8' });
      s.sprite(36, 22, ['kkkkkkkk', 'kllkkkkk', 'kkkkkkkk', '.kkkkkk.'], { k: INKS, l: '#6f7ea8' });
      s.paint(line(33, 22, 36, 22), INKS).paint(line(22, 23, 26, 23), INKS);
      return;
    case 'monocle':
      s.sprite(36, 21, ['..kkkk.', '.k....k', 'k......k', 'k......k', '.k....k', '..kkkk.'], {
        k: '#d9ab45',
      });
      s.paint(line(42, 27, 43, 31), '#d9ab45');
      return;
    case 'eyepatch':
      s.paint(line(21, 25, 28, 22, 44, 16), INKS);
      s.part(poly(27.4, 21.4, 33, 21.4, 33, 25, 30.4, 27.4, 27.4, 25), INKS, {
        shade: 0,
        light: 1,
      });
      return;
    case 'mask':
      s.part(poly(28, 26.6, 42, 26.6, 41, 30, 36, 32, 30.6, 31), '#f3f5fa', { shade: 1 });
      s.tint(line(31, 28, 39, 28), '#cdd3e2').tint(line(24, 25, 28, 27), '#cdd3e2');
      return;
    case 'foxMask':
      s.part(
        poly(17, 9, 19.6, 2.6, 23, 7, 27, 7, 30.4, 2.6, 32, 9, 30, 15, 25, 18.4, 19, 15),
        '#fbf7f0',
        { shade: 1 },
      );
      s.paint(line(20, 11, 22, 12), '#c8343c').paint(line(27, 12, 29, 11), '#c8343c');
      s.dot(20, 6, '#c8343c').dot(29, 6, '#c8343c').dot(24, 16, '#c8343c').dot(25, 16, '#c8343c');
      return;
    case 'plague':
      s.part(poly(27, 20.6, 43, 20.6, 43, 26, 52, 32.4, 42, 31, 32, 31.4, 27, 27), '#3b3444', {
        light: 1,
      });
      s.part(ell(31, 24, 2), '#c8d4dc', { shade: 0 }).part(ell(40, 24, 2), '#c8d4dc', { shade: 0 });
      return;
    case 'bandage':
      s.sprite(38, 27, ['wwwww', 'wdwdw', 'wwwww'], { w: '#f7ead6', d: '#d9b48c' });
      return;
    case 'beard':
      s.part(
        poly(27, 25, 29.6, 28, 33, 27, 38, 27, 41, 28, 43, 25, 42, 32, 37, 36.6, 32, 36, 28, 32),
        c.hair,
        { shade: 1 },
      );
      s.paint(line(34, 29, 37, 29), ramp(c.hair).line);
      return;
    case 'moustache':
      s.paint(or(line(31, 28, 33, 27, 35, 27), line(36, 27, 38, 27, 40, 28)), ramp(c.hair).shade);
      s.paint(or(line(32, 28, 34, 28), line(37, 28, 39, 28)), c.hair);
      return;
    default:
      return;
  }
}
