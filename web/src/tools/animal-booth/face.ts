/** 臉：眼睛、嘴巴、眉毛、臉上的裝飾畫在一張透明的圖上，從正面投影到頭上。座標是頭的座標（y 往上）。 */

export const FACE_SIZE = 1024;
/** 圖的左下角與邊長（頭的座標） */
export const FACE_BOX = { x: -6.6, y: -2, size: 13.2 } as const;

export const EYE_LABEL = {
  bead: '黑豆',
  bean: '長豆',
  dot: '小點',
  sparkle: '水汪汪',
  iris: '彩色大眼',
  lash: '長睫毛',
  slit: '貓瞳',
  button: '鈕釦',
  sleepy: '半睜',
  sharp: '銳利',
  ring: '圈圈',
  void: '無神',
  gem: '寶石',
  demon: '黑底',
} as const;
export type Eye = keyof typeof EYE_LABEL;
export const EYES = Object.keys(EYE_LABEL) as Eye[];

type Lid =
  | 'open'
  | 'happy'
  | 'closed'
  | 'wide'
  | 'squeeze'
  | 'half'
  | 'flat'
  | 'angry'
  | 'sad'
  | 'spiral'
  | 'heart'
  | 'star'
  | 'dead'
  | 'white';
type Mouth =
  | 'w'
  | 'smile'
  | 'open'
  | 'laugh'
  | 'o'
  | 'flat'
  | 'frown'
  | 'wave'
  | 'tongue'
  | 'fang'
  | 'grin'
  | 'kiss'
  | 'cry'
  | 'smirk'
  | 'pout'
  | 'chew';
type Brow = 'none' | 'angry' | 'sad' | 'up' | 'one';
type Extra =
  | 'blush'
  | 'blushLines'
  | 'tear'
  | 'stream'
  | 'sweat'
  | 'anger'
  | 'gloom'
  | 'spark'
  | 'zzz'
  | 'steam';
interface Mood {
  label: string;
  L: Lid;
  R: Lid;
  mouth: Mouth;
  brow?: Brow;
  extra?: readonly Extra[];
}
const M = (
  label: string,
  L: Lid,
  mouth: Mouth,
  brow: Brow = 'none',
  extra: readonly Extra[] = [],
  R: Lid = L,
): Mood => ({ label, L, R, mouth, brow, extra });
export const MOOD_LIST = {
  calm: M('平常', 'open', 'w'),
  smile: M('微笑', 'open', 'smile'),
  happy: M('開心', 'happy', 'open'),
  laugh: M('大笑', 'squeeze', 'laugh'),
  wink: M('眨眼', 'open', 'open', 'none', [], 'happy'),
  tongue: M('吐舌', 'open', 'tongue', 'none', [], 'squeeze'),
  closed: M('閉眼', 'closed', 'w'),
  wow: M('驚訝', 'wide', 'o', 'up'),
  shy: M('害羞', 'open', 'wave', 'sad', ['blush', 'blushLines']),
  kiss: M('親一個', 'closed', 'kiss', 'none', ['blush']),
  love: M('愛心眼', 'heart', 'open', 'none', ['blush']),
  star: M('星星眼', 'star', 'open', 'up', ['spark']),
  smirk: M('得意', 'half', 'smirk', 'one'),
  fang: M('小虎牙', 'open', 'fang'),
  grin: M('露齒笑', 'happy', 'grin'),
  chew: M('鼓臉頰', 'open', 'chew'),
  pout: M('嘟嘴', 'flat', 'pout', 'angry', ['blush']),
  flat: M('無言', 'flat', 'flat'),
  angry: M('生氣', 'angry', 'frown', 'angry', ['anger']),
  rage: M('暴怒', 'angry', 'cry', 'angry', ['anger', 'steam']),
  sad: M('難過', 'sad', 'frown', 'sad'),
  tear: M('含淚', 'sad', 'wave', 'sad', ['tear']),
  cry: M('大哭', 'closed', 'cry', 'sad', ['stream']),
  nervous: M('冒汗', 'open', 'wave', 'sad', ['sweat']),
  dizzy: M('頭昏', 'spiral', 'wave', 'none', ['sweat']),
  sleep: M('睡著', 'closed', 'o', 'none', ['zzz']),
  ko: M('倒地', 'dead', 'flat'),
  shock: M('理智歸零', 'white', 'wave', 'sad', ['gloom', 'sweat']),
} as const satisfies Record<string, Mood>;
export type MoodId = keyof typeof MOOD_LIST;
export const MOODS = Object.keys(MOOD_LIST) as MoodId[];

export const DECO_LABEL = {
  blush: '腮紅',
  lines: '臉紅線',
  freckles: '雀斑',
  mole: '痣',
  whisker: '鬍鬚',
  scar: '疤痕',
  cross: '十字疤',
  stitch: '縫線',
  bandaid: 'OK 繃',
  tear: '眼淚',
  heart: '愛心',
  star: '星星',
  moon: '月亮',
  flower: '小花',
  bolt: '閃電',
  paw: '腳印',
  snow: '雪花',
  paint: '戰紋',
  rune: '魔法紋',
  glitter: '亮片',
  sauce: '沾到醬',
  shade: '黑眼圈',
} as const;
export type DecoId = keyof typeof DECO_LABEL;
export const DECOS = Object.keys(DECO_LABEL) as DecoId[];
export const DECO_COLOR: Record<DecoId, string> = {
  blush: '#ff8f96',
  lines: '#f0707c',
  freckles: '#a8694a',
  mole: '#4a3330',
  whisker: '#6b5550',
  scar: '#b4605c',
  cross: '#b4605c',
  stitch: '#4a3b3f',
  bandaid: '#f2c49b',
  tear: '#72c1f2',
  heart: '#ef5a72',
  star: '#ffc93d',
  moon: '#f3c85c',
  flower: '#f58fb0',
  bolt: '#ffc02e',
  paw: '#6d4a4a',
  snow: '#7fb8ef',
  paint: '#d8434e',
  rune: '#8a5fd6',
  glitter: '#ffd66b',
  sauce: '#b8542f',
  shade: '#6f6078',
};
/** 一開始放在哪裡 */
export const DECO_AT: Record<DecoId, readonly [number, number]> = {
  blush: [4.05, 2.35],
  lines: [4.05, 2.35],
  freckles: [3.7, 2.5],
  mole: [3.3, 2.7],
  whisker: [4.6, 2.3],
  scar: [3.0, 4.9],
  cross: [4.0, 2.2],
  stitch: [2.8, 5.9],
  bandaid: [3.9, 2.1],
  tear: [3.1, 2.5],
  heart: [4.0, 2.4],
  star: [4.0, 2.4],
  moon: [0, 7.0],
  flower: [4.0, 2.4],
  bolt: [3.9, 2.4],
  paw: [3.9, 2.4],
  snow: [3.9, 2.4],
  paint: [4.0, 2.4],
  rune: [0, 7.1],
  glitter: [3.9, 2.6],
  sauce: [1.7, 1.7],
  shade: [2.75, 3.1],
};
export interface Deco {
  id: DecoId;
  x: number;
  y: number;
  size: number;
  turn: number;
  /** 左右都有 */
  both: boolean;
  color: string;
}
export const newDeco = (id: DecoId): Deco => ({
  id,
  x: DECO_AT[id][0],
  y: DECO_AT[id][1],
  size: 1,
  turn: 0,
  both: ['blush', 'lines', 'freckles', 'whisker', 'shade', 'paint'].includes(id),
  color: DECO_COLOR[id],
});

export interface FaceLook {
  eye: Eye;
  left: string;
  right: string;
  /** 倍率 */
  eyeSize: number;
  gap: number;
  lift: number;
  blush: boolean;
  decos: readonly Deco[];
}
export interface FaceNow {
  mood: MoodId;
  /** -1～1：看左右（正＝畫面右邊）、看上下 */
  look: readonly [number, number];
  /** 眼睛張多開（眨眼用），1＝平常 */
  open?: number;
  mouth: readonly [y: number, size: number];
  beak: boolean;
  /** 眼睛、嘴巴底下是不是深色：深色的話線條換成亮的 */
  dark: boolean;
  darkMouth: boolean;
}

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
const INK = '#38262a';
const { PI } = Math;
const shade = (hex: string, by: number): string => {
  const n = Number.parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.round(by > 0 ? v + (255 - v) * by : v * (1 + by));
  return `rgb(${f((n >> 16) & 255)},${f((n >> 8) & 255)},${f(n & 255)})`;
};
function heart(c: Ctx, r: number) {
  c.beginPath();
  c.moveTo(0, -r * 0.95);
  c.bezierCurveTo(-r * 1.7, r * 0.15, -r * 0.85, r * 1.25, 0, r * 0.45);
  c.bezierCurveTo(r * 0.85, r * 1.25, r * 1.7, r * 0.15, 0, -r * 0.95);
}
function star(c: Ctx, r: number, n = 5, k = 0.48) {
  c.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const a = PI / 2 + (i * PI) / n;
    const d = i % 2 ? r * k : r;
    c.lineTo(Math.cos(a) * d, Math.sin(a) * d);
  }
  c.closePath();
}
const dot = (c: Ctx, x: number, y: number, rx: number, ry = rx, a = 0) => {
  c.beginPath();
  c.ellipse(x, y, rx, ry, a, 0, PI * 2);
  c.fill();
};
const stroke = (c: Ctx, w: number, color: string) => {
  c.lineWidth = w;
  c.strokeStyle = color;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.stroke();
};
const curve = (c: Ctx, pts: readonly (readonly [number, number])[]) => {
  const [p0, p1, p2, p3] = pts as [
    [number, number],
    [number, number],
    [number, number],
    [number, number]?,
  ];
  c.beginPath();
  c.moveTo(p0[0], p0[1]);
  if (p3) c.bezierCurveTo(p1[0], p1[1], p2[0], p2[1], p3[0], p3[1]);
  else c.quadraticCurveTo(p1[0], p1[1], p2[0], p2[1]);
};

/** 一隻眼睛；原點在眼睛中心，out＝1 是外側在 +x */
function eye(c: Ctx, lid: Lid, look: FaceLook, now: FaceNow, color: string, out: 1 | -1) {
  const line = now.dark ? '#fff6ee' : INK;
  const w = 0.24;
  const [gx, gy] = now.look;
  switch (lid) {
    case 'happy':
      curve(c, [
        [-0.95, -0.35],
        [0, 1.0],
        [0.95, -0.35],
      ]);
      stroke(c, w * 1.15, line);
      return;
    case 'closed':
      curve(c, [
        [-0.95, 0.2],
        [0, -0.95],
        [0.95, 0.2],
      ]);
      stroke(c, w * 1.15, line);
      if (look.eye === 'lash' || look.eye === 'sparkle') {
        c.beginPath();
        c.moveTo(0.8 * out, -0.05);
        c.lineTo(1.25 * out, -0.35);
        c.moveTo(0.4 * out, -0.32);
        c.lineTo(0.68 * out, -0.72);
        stroke(c, w * 0.8, line);
      }
      return;
    case 'squeeze':
      c.beginPath();
      c.moveTo(0.85 * out, 0.72);
      c.lineTo(-0.7 * out, 0);
      c.lineTo(0.85 * out, -0.72);
      stroke(c, w * 1.15, line);
      return;
    case 'dead':
      c.beginPath();
      c.moveTo(-0.68, 0.68);
      c.lineTo(0.68, -0.68);
      c.moveTo(-0.68, -0.68);
      c.lineTo(0.68, 0.68);
      stroke(c, w * 1.15, line);
      return;
    case 'spiral': {
      c.beginPath();
      for (let i = 0; i <= 60; i++) {
        const a = (i / 60) * PI * 5.2;
        const r = 0.08 + (i / 60) * 0.95;
        c.lineTo(Math.cos(a) * r * out, Math.sin(a) * r);
      }
      stroke(c, w * 0.8, line);
      return;
    }
    case 'heart':
      heart(c, 1.05);
      c.fillStyle = '#f0466a';
      c.fill();
      c.fillStyle = 'rgba(255,255,255,.85)';
      dot(c, -0.42, 0.42, 0.2, 0.14, 0.6);
      return;
    case 'star':
      star(c, 1.2, 5, 0.52);
      c.fillStyle = '#ffc22e';
      c.fill();
      stroke(c, 0.1, '#e08f1c');
      c.fillStyle = 'rgba(255,255,255,.9)';
      dot(c, -0.25, 0.3, 0.17);
      return;
    case 'white':
      c.beginPath();
      c.ellipse(0, 0, 1.05, 1.1, 0, 0, PI * 2);
      c.fillStyle = '#fff';
      c.fill();
      stroke(c, w * 0.9, INK);
      c.fillStyle = INK;
      dot(c, 0, 0, 0.14);
      return;
    default:
  }
  /* 張開的眼睛 */
  const big = lid === 'wide' ? 1.14 : 1;
  const open = Math.max(0.06, now.open ?? 1);
  c.save();
  c.scale(big, big * (open < 1 ? 0.1 + 0.9 * open : 1));
  /* 眼皮蓋住的部分先剪掉：angry、sad、half、flat */
  const cut = lid === 'half' || lid === 'flat' ? 0.12 : 0;
  const slope = lid === 'angry' ? 0.42 * out : lid === 'sad' ? -0.34 * out : 0;
  const top = lid === 'angry' ? 0.42 : lid === 'sad' ? 0.55 : cut;
  const lidded =
    lid === 'half' || lid === 'flat' || lid === 'angry' || lid === 'sad' || look.eye === 'sleepy';
  const ly = look.eye === 'sleepy' && !['half', 'flat', 'angry', 'sad'].includes(lid) ? 0.34 : top;
  c.save();
  if (lidded) {
    c.beginPath();
    c.moveTo(-3, ly - 3 * slope);
    c.lineTo(3, ly + 3 * slope);
    c.lineTo(3, -3);
    c.lineTo(-3, -3);
    c.closePath();
    c.clip();
  }
  openEye(c, look.eye, color, gx, gy, out, now.dark, lid === 'wide');
  c.restore();
  if (lidded) {
    c.beginPath();
    const r = look.eye === 'dot' ? 0.75 : 1.12;
    c.moveTo(-r, ly - r * slope);
    c.lineTo(r, ly + r * slope);
    stroke(c, w * 1.05, line);
  }
  c.restore();
}
function glints(c: Ctx, gx: number, gy: number, k = 1) {
  c.fillStyle = '#fff';
  dot(c, -0.24 * k + gx * 0.1, 0.36 * k + gy * 0.1, 0.25 * k, 0.29 * k);
  c.globalAlpha = 0.75;
  dot(c, 0.3 * k + gx * 0.1, -0.36 * k + gy * 0.1, 0.12 * k);
  c.globalAlpha = 1;
}
function openEye(
  c: Ctx,
  style: Eye,
  color: string,
  gx: number,
  gy: number,
  out: 1 | -1,
  dark: boolean,
  wide: boolean,
) {
  const mx = gx * 0.26;
  const my = gy * 0.22;
  const round = (rx: number, ry: number) => {
    const g = c.createLinearGradient(0, ry, 0, -ry);
    g.addColorStop(0, shade(color, -0.45));
    g.addColorStop(1, shade(color, 0.12));
    c.fillStyle = g;
    if (dark) {
      c.save();
      c.fillStyle = '#fffaf4';
      dot(c, mx, my, rx + 0.16, ry + 0.16);
      c.restore();
    }
    dot(c, mx, my, rx, ry);
  };
  switch (style) {
    case 'dot':
      round(0.5, 0.52);
      c.fillStyle = '#fff';
      dot(c, mx - 0.13, my + 0.17, 0.13);
      return;
    case 'bean':
      round(0.62, 0.98);
      c.save();
      c.translate(mx, my + 0.12);
      glints(c, gx, gy, 0.82);
      c.restore();
      return;
    case 'void': {
      c.fillStyle = shade(color, -0.35);
      if (dark) {
        c.fillStyle = '#fffaf4';
        dot(c, mx, my, 0.98, 1.02);
        c.fillStyle = shade(color, -0.35);
      }
      dot(c, mx, my, 0.84, 0.88);
      c.fillStyle = 'rgba(255,255,255,.16)';
      dot(c, mx, my - 0.3, 0.55, 0.42);
      return;
    }
    case 'ring':
      c.fillStyle = '#fffdfa';
      dot(c, 0, 0, 1.02, 1.05);
      c.beginPath();
      c.ellipse(0, 0, 1.02, 1.05, 0, 0, PI * 2);
      stroke(c, 0.2, color);
      c.fillStyle = color;
      dot(c, mx * 1.4, my * 1.4, wide ? 0.3 : 0.42);
      return;
    case 'button': {
      c.fillStyle = shade(color, -0.25);
      dot(c, 0, -0.05, 0.98);
      c.fillStyle = shade(color, 0.12);
      dot(c, 0, 0.03, 0.9);
      c.beginPath();
      c.arc(0, 0.03, 0.64, 0, PI * 2);
      stroke(c, 0.09, shade(color, -0.2));
      c.fillStyle = shade(color, -0.55);
      for (const [x, y] of [
        [-0.22, 0.25],
        [0.22, 0.25],
        [-0.22, -0.19],
        [0.22, -0.19],
      ] as const)
        dot(c, x, y, 0.11);
      c.beginPath();
      c.moveTo(-0.22, 0.25);
      c.lineTo(0.22, -0.19);
      c.moveTo(0.22, 0.25);
      c.lineTo(-0.22, -0.19);
      stroke(c, 0.1, '#f6ead8');
      c.fillStyle = 'rgba(255,255,255,.55)';
      dot(c, -0.42, 0.58, 0.2, 0.11, 0.6);
      return;
    }
    case 'demon':
      c.fillStyle = '#231d2b';
      dot(c, 0, 0, 1.05, 1.02);
      c.fillStyle = color;
      dot(c, mx * 1.4, my * 1.4, 0.55);
      c.fillStyle = '#17121c';
      dot(c, mx * 1.4, my * 1.4, 0.16, 0.42);
      c.fillStyle = 'rgba(255,255,255,.9)';
      dot(c, mx - 0.3, my + 0.34, 0.15);
      return;
    case 'bead':
    case 'sleepy':
      round(0.84, 0.9);
      c.save();
      c.translate(mx, my);
      glints(c, gx, gy, 0.95);
      c.restore();
      return;
    default:
  }
  /* 有虹膜的：水汪汪、彩色大眼、長睫毛、貓瞳、銳利、寶石 */
  const [rx, ry] =
    style === 'sharp' ? [1.0, 0.86] : style === 'sparkle' ? [0.98, 1.14] : [0.96, 1.05];
  c.save();
  c.beginPath();
  if (style === 'sharp') {
    c.moveTo(-1.05 * out, -0.18);
    c.quadraticCurveTo(0, 1.05, 1.15 * out, 0.62);
    c.quadraticCurveTo(0.95 * out, -0.75, 0, -0.85);
    c.quadraticCurveTo(-0.7 * out, -0.8, -1.05 * out, -0.18);
  } else c.ellipse(0, 0, rx, ry, 0, 0, PI * 2);
  const outline = shade(color, -0.68);
  c.fillStyle = style === 'sparkle' || style === 'gem' ? outline : '#fffdfa';
  c.fill();
  c.save();
  c.clip();
  const g = c.createLinearGradient(0, 0.95, 0, -0.95);
  g.addColorStop(0, shade(color, -0.55));
  g.addColorStop(0.5, color);
  g.addColorStop(1, shade(color, 0.55));
  c.fillStyle = g;
  const [ix, iy] = [mx * 1.2, my * 1.2 - 0.03];
  if (style === 'gem') {
    c.beginPath();
    for (let i = 0; i < 6; i++)
      c.lineTo(ix + Math.sin((i * PI) / 3) * 0.86, iy + Math.cos((i * PI) / 3) * 0.95);
    c.closePath();
    c.fill();
    c.beginPath();
    for (let i = 0; i < 6; i++) {
      c.moveTo(ix, iy);
      c.lineTo(ix + Math.sin((i * PI) / 3) * 0.86, iy + Math.cos((i * PI) / 3) * 0.95);
    }
    stroke(c, 0.05, 'rgba(255,255,255,.5)');
  } else {
    dot(c, ix, iy, style === 'sparkle' ? 0.9 : 0.74, style === 'sparkle' ? 1.05 : 0.86);
    c.fillStyle = shade(color, -0.78);
    if (style === 'slit') dot(c, ix, iy, wide ? 0.34 : 0.15, 0.66);
    else dot(c, ix, iy + 0.08, style === 'sparkle' ? 0.44 : 0.34, style === 'sparkle' ? 0.52 : 0.4);
    if (style === 'sparkle') {
      c.fillStyle = shade(color, 0.72);
      c.globalAlpha = 0.6;
      dot(c, ix, iy - 0.72, 0.52, 0.26);
      c.globalAlpha = 1;
    }
  }
  c.restore();
  c.save();
  c.translate(ix, iy);
  c.fillStyle = '#fff';
  if (style === 'sparkle') {
    dot(c, -0.33, 0.44, 0.31, 0.34);
    dot(c, 0.4, -0.3, 0.16);
    dot(c, 0.36, 0.34, 0.09);
  } else {
    dot(c, -0.28, 0.36, 0.23, 0.25);
    dot(c, 0.32, -0.32, 0.1);
  }
  c.restore();
  stroke(c, 0.15, outline);
  c.restore();
  if (style === 'lash' || style === 'sharp' || style === 'sparkle') {
    c.beginPath();
    if (style === 'sharp') {
      c.moveTo(-1.05 * out, -0.18);
      c.quadraticCurveTo(0, 1.05, 1.3 * out, 0.68);
      stroke(c, 0.3, outline);
    } else {
      c.ellipse(0, 0, rx, ry, 0, out > 0 ? 0.1 : PI * 0.12, out > 0 ? PI * 0.88 : PI * 0.9);
      stroke(c, 0.26, outline);
      c.beginPath();
      const n = style === 'lash' ? 3 : 2;
      for (let i = 0; i < n; i++) {
        const a = 0.12 + i * 0.42;
        c.moveTo(Math.cos(a) * rx * out, Math.sin(a) * ry);
        c.lineTo(Math.cos(a) * (rx + 0.5) * out + 0.1 * out, Math.sin(a) * (ry + 0.42) + 0.08);
      }
      stroke(c, 0.17, outline);
    }
  }
}

function brow(c: Ctx, kind: Brow, out: 1 | -1, line: string) {
  if (kind === 'none' || (kind === 'one' && out < 0)) return;
  const y = kind === 'up' || kind === 'one' ? 2.05 : 1.72;
  const s = kind === 'angry' ? 0.34 : kind === 'sad' ? -0.3 : 0;
  curve(c, [
    [-0.72, y - 0.72 * s * out],
    [0, y + (s ? 0.12 : 0.32)],
    [0.72, y + 0.72 * s * out],
  ]);
  stroke(c, 0.26, line);
}

function mouth(c: Ctx, kind: Mouth, line: string, beak: boolean) {
  const w = 0.2;
  const inside = (path: () => void, tongue = true) => {
    c.save();
    path();
    c.fillStyle = '#7c2f3a';
    c.fill();
    c.clip();
    if (tongue) {
      c.fillStyle = '#f2858c';
      dot(c, 0, -1.28, 0.85, 0.72);
    }
    c.restore();
    path();
    stroke(c, w * 0.8, line);
  };
  const D = (rx: number, ry: number) => () => {
    c.beginPath();
    c.moveTo(-rx, 0.12);
    c.quadraticCurveTo(0, -0.06, rx, 0.12);
    c.bezierCurveTo(rx * 0.95, -ry * 0.9, rx * 0.45, -ry, 0, -ry);
    c.bezierCurveTo(-rx * 0.45, -ry, -rx * 0.95, -ry * 0.9, -rx, 0.12);
    c.closePath();
  };
  switch (kind) {
    case 'w':
      if (beak) return;
      c.beginPath();
      c.moveTo(-0.95, 0.12);
      c.bezierCurveTo(-0.85, -0.5, -0.08, -0.5, 0, 0.12);
      c.bezierCurveTo(0.08, -0.5, 0.85, -0.5, 0.95, 0.12);
      stroke(c, w, line);
      return;
    case 'smile':
      if (beak) return;
      curve(c, [
        [-0.95, 0.12],
        [0, -0.85],
        [0.95, 0.12],
      ]);
      stroke(c, w, line);
      return;
    case 'open':
      inside(D(0.82, 1.12));
      return;
    case 'laugh':
      inside(D(1.25, 1.5));
      return;
    case 'grin':
      c.save();
      D(1.1, 0.95)();
      c.fillStyle = '#fff';
      c.fill();
      c.clip();
      c.beginPath();
      c.moveTo(-1.2, -0.4);
      c.lineTo(1.2, -0.4);
      for (const x of [-0.6, 0, 0.6]) {
        c.moveTo(x, 0.3);
        c.lineTo(x, -1.2);
      }
      stroke(c, 0.07, '#b9a3a3');
      c.restore();
      D(1.1, 0.95)();
      stroke(c, w * 0.8, line);
      return;
    case 'o':
      inside(() => {
        c.beginPath();
        c.ellipse(0, -0.4, 0.42, 0.52, 0, 0, PI * 2);
      }, false);
      return;
    case 'cry':
      inside(() => {
        c.beginPath();
        c.moveTo(-1.05, -0.95);
        c.bezierCurveTo(-1.1, 0.35, 1.1, 0.35, 1.05, -0.95);
        c.quadraticCurveTo(0, -0.62, -1.05, -0.95);
        c.closePath();
      });
      return;
    case 'flat':
      c.beginPath();
      c.moveTo(-0.72, -0.12);
      c.lineTo(0.72, -0.12);
      stroke(c, w, line);
      return;
    case 'frown':
      curve(c, [
        [-0.82, -0.52],
        [0, 0.4],
        [0.82, -0.52],
      ]);
      stroke(c, w, line);
      return;
    case 'wave':
      c.beginPath();
      for (let i = 0; i <= 24; i++) {
        const x = -1 + (i / 24) * 2;
        c.lineTo(x, -0.2 + Math.sin(x * 7.2) * 0.17);
      }
      stroke(c, w, line);
      return;
    case 'tongue':
      c.beginPath();
      c.moveTo(-0.45, -0.18);
      c.bezierCurveTo(-0.5, -1.25, 0.5, -1.25, 0.45, -0.18);
      c.closePath();
      c.fillStyle = '#f2858c';
      c.fill();
      stroke(c, w * 0.7, '#b84f5c');
      c.beginPath();
      c.moveTo(0, -0.3);
      c.lineTo(0, -0.62);
      stroke(c, 0.09, '#cf6470');
      if (!beak) {
        curve(c, [
          [-0.95, 0.12],
          [0, -0.55],
          [0.95, 0.12],
        ]);
        stroke(c, w, line);
      }
      return;
    case 'fang':
      c.beginPath();
      c.moveTo(0.28, -0.22);
      c.lineTo(0.48, -0.72);
      c.lineTo(0.72, -0.1);
      c.closePath();
      c.fillStyle = '#fff';
      c.fill();
      stroke(c, w * 0.55, line);
      curve(c, [
        [-0.95, 0.12],
        [0, -0.65],
        [0.98, 0.16],
      ]);
      stroke(c, w, line);
      return;
    case 'kiss':
      c.beginPath();
      c.moveTo(-0.2, 0.22);
      c.bezierCurveTo(0.6, 0.2, 0.45, -0.18, -0.05, -0.2);
      c.bezierCurveTo(0.45, -0.22, 0.6, -0.62, -0.2, -0.64);
      stroke(c, w, line);
      return;
    case 'smirk':
      curve(c, [
        [-0.7, -0.22],
        [0.35, -0.62],
        [0.95, 0.28],
      ]);
      stroke(c, w, line);
      return;
    case 'pout':
      c.beginPath();
      c.moveTo(-0.52, -0.42);
      c.quadraticCurveTo(0, 0.32, 0.52, -0.42);
      stroke(c, w, line);
      return;
    case 'chew':
      c.beginPath();
      c.moveTo(-0.42, -0.02);
      c.quadraticCurveTo(-0.2, -0.36, 0, -0.06);
      c.quadraticCurveTo(0.2, -0.36, 0.42, -0.02);
      stroke(c, w, line);
      for (const s of [-1, 1]) {
        c.beginPath();
        c.ellipse(s * 2.5, 0, 0.62, 0.72, 0, s > 0 ? -1.1 : PI - 1.1, s > 0 ? 1.1 : PI + 1.1);
        stroke(c, w * 0.85, line);
      }
      return;
  }
}

function blush(c: Ctx, x: number, y: number, color: string, k: number, power = 0.62) {
  c.save();
  c.translate(x, y);
  c.scale(1.25 * k, 0.8 * k);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, color);
  g.addColorStop(0.45, color);
  g.addColorStop(1, `${color}00`);
  c.globalAlpha *= power;
  c.fillStyle = g;
  dot(c, 0, 0, 1);
  c.restore();
}
function decorate(c: Ctx, d: Deco) {
  const { color } = d;
  c.fillStyle = color;
  switch (d.id) {
    case 'blush':
      blush(c, 0, 0, color, 1, 0.8);
      return;
    case 'lines':
      c.beginPath();
      for (const x of [-0.55, 0, 0.55]) {
        c.moveTo(x - 0.16, -0.38);
        c.lineTo(x + 0.16, 0.38);
      }
      stroke(c, 0.17, color);
      return;
    case 'freckles':
      for (const [x, y] of [
        [-0.6, 0.12],
        [-0.12, 0.3],
        [0.38, 0.1],
        [-0.32, -0.26],
        [0.2, -0.24],
      ] as const)
        dot(c, x, y, 0.12);
      return;
    case 'mole':
      dot(c, 0, 0, 0.17);
      return;
    case 'whisker':
      c.beginPath();
      for (const [y, s] of [
        [0.55, 0.28],
        [0, 0],
        [-0.55, -0.28],
      ] as const) {
        c.moveTo(-0.55, y * 0.75);
        c.lineTo(1.35, y + s);
      }
      stroke(c, 0.13, color);
      return;
    case 'scar':
      c.beginPath();
      c.moveTo(-0.12, 1.75);
      c.quadraticCurveTo(0.22, 0, -0.1, -1.95);
      stroke(c, 0.17, color);
      c.beginPath();
      for (const y of [1.1, -1.2]) {
        c.moveTo(-0.34, y + 0.1);
        c.lineTo(0.38, y - 0.08);
      }
      stroke(c, 0.12, color);
      return;
    case 'cross':
      c.beginPath();
      c.moveTo(-0.65, 0.65);
      c.lineTo(0.65, -0.65);
      c.moveTo(0.65, 0.65);
      c.lineTo(-0.65, -0.65);
      stroke(c, 0.19, color);
      return;
    case 'stitch':
      c.beginPath();
      c.moveTo(-1.25, 0);
      c.quadraticCurveTo(0, 0.3, 1.25, 0);
      for (const x of [-0.85, -0.28, 0.28, 0.85]) {
        c.moveTo(x, 0.46);
        c.lineTo(x, -0.2);
      }
      stroke(c, 0.13, color);
      return;
    case 'bandaid':
      c.save();
      c.rotate(0.5);
      c.beginPath();
      c.roundRect(-1.05, -0.4, 2.1, 0.8, 0.4);
      c.fill();
      stroke(c, 0.06, shade(color, -0.22));
      c.fillStyle = shade(color, 0.35);
      c.fillRect(-0.4, -0.4, 0.8, 0.8);
      c.fillStyle = shade(color, -0.3);
      for (const x of [-0.72, 0.72]) for (const y of [-0.13, 0.13]) dot(c, x, y, 0.055);
      c.restore();
      return;
    case 'tear':
      c.beginPath();
      c.moveTo(0, 0.75);
      c.bezierCurveTo(0.62, -0.1, 0.5, -0.68, 0, -0.68);
      c.bezierCurveTo(-0.5, -0.68, -0.62, -0.1, 0, 0.75);
      c.fill();
      c.fillStyle = 'rgba(255,255,255,.85)';
      dot(c, -0.16, -0.3, 0.12, 0.17);
      return;
    case 'heart':
      heart(c, 0.68);
      c.fill();
      return;
    case 'star':
      star(c, 0.8);
      c.fill();
      return;
    case 'moon':
      c.beginPath();
      c.arc(0, 0, 0.85, 0.9, PI * 2 - 0.9);
      c.quadraticCurveTo(-0.35, 0, 0.53, 0.66);
      c.fill();
      return;
    case 'flower':
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * PI * 2 + PI / 2;
        dot(c, Math.cos(a) * 0.42, Math.sin(a) * 0.42, 0.33);
      }
      c.fillStyle = '#ffd95e';
      dot(c, 0, 0, 0.24);
      return;
    case 'bolt':
      c.beginPath();
      for (const [x, y] of [
        [0.25, 1],
        [-0.6, -0.1],
        [-0.05, -0.1],
        [-0.3, -1],
        [0.6, 0.2],
        [0.05, 0.2],
      ] as const)
        c.lineTo(x, y);
      c.closePath();
      c.fill();
      return;
    case 'paw':
      dot(c, 0, -0.18, 0.4, 0.33);
      for (const [x, y] of [
        [-0.46, 0.2],
        [-0.16, 0.46],
        [0.16, 0.46],
        [0.46, 0.2],
      ] as const)
        dot(c, x, y, 0.145, 0.18);
      return;
    case 'snow':
      c.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * PI) / 3 + PI / 6;
        const p = (r: number, b = 0) => [Math.cos(a + b) * r, Math.sin(a + b) * r] as const;
        c.moveTo(0, 0);
        c.lineTo(...p(0.85));
        c.moveTo(...p(0.78, 0.36));
        c.lineTo(...p(0.5));
        c.lineTo(...p(0.78, -0.36));
      }
      stroke(c, 0.12, color);
      return;
    case 'paint':
      c.beginPath();
      c.moveTo(-0.85, 0.32);
      c.lineTo(0.95, 0.12);
      c.moveTo(-0.7, -0.3);
      c.lineTo(0.8, -0.44);
      stroke(c, 0.33, color);
      return;
    case 'rune':
      c.beginPath();
      c.moveTo(0, 0.95);
      c.lineTo(0.52, 0);
      c.lineTo(0, -0.95);
      c.lineTo(-0.52, 0);
      c.closePath();
      c.moveTo(-1.15, 0);
      c.lineTo(-0.8, 0);
      c.moveTo(0.8, 0);
      c.lineTo(1.15, 0);
      stroke(c, 0.14, color);
      dot(c, 0, 0, 0.17);
      return;
    case 'glitter':
      for (const [x, y, r] of [
        [0, 0, 0.42],
        [0.7, 0.42, 0.26],
        [-0.62, -0.38, 0.24],
        [0.45, -0.5, 0.18],
      ] as const) {
        c.save();
        c.translate(x, y);
        star(c, r, 4, 0.34);
        c.fill();
        c.restore();
      }
      return;
    case 'sauce':
      dot(c, 0, 0, 0.42, 0.26, 0.4);
      dot(c, 0.42, -0.22, 0.15);
      return;
    case 'shade':
      c.globalAlpha *= 0.45;
      curve(c, [
        [-1.0, 0.25],
        [0, -0.75],
        [1.0, 0.25],
      ]);
      stroke(c, 0.36, color);
      return;
  }
}
function extras(c: Ctx, list: readonly Extra[], ex: number, ey: number, my: number) {
  for (const e of list) {
    c.save();
    switch (e) {
      case 'blush':
        for (const s of [-1, 1]) blush(c, s * (ex + 1.25), ey - 1.65, '#ff6f7d', 1.05, 0.75);
        break;
      case 'blushLines':
        c.beginPath();
        for (const s of [-1, 1])
          for (const x of [-0.5, 0, 0.5]) {
            c.moveTo(s * (ex + 1.25) + x - 0.13, ey - 1.95);
            c.lineTo(s * (ex + 1.25) + x + 0.13, ey - 1.35);
          }
        stroke(c, 0.13, '#e8505f');
        break;
      case 'tear':
        for (const s of [-1, 1]) {
          c.save();
          c.translate(s * (ex + 0.5), ey - 1.25);
          c.scale(0.8, 0.8);
          decorate(c, { ...newDeco('tear') });
          c.restore();
        }
        break;
      case 'stream':
        for (const s of [-1, 1]) {
          c.beginPath();
          c.moveTo(s * (ex - 0.62), ey - 0.35);
          c.bezierCurveTo(
            s * (ex - 0.8),
            ey - 2,
            s * (ex - 0.55),
            ey - 3,
            s * (ex - 0.8),
            ey - 4.6,
          );
          c.lineTo(s * (ex + 0.7), ey - 4.6);
          c.bezierCurveTo(
            s * (ex + 0.95),
            ey - 3,
            s * (ex + 0.6),
            ey - 2,
            s * (ex + 0.62),
            ey - 0.35,
          );
          c.quadraticCurveTo(s * ex, ey - 0.95, s * (ex - 0.62), ey - 0.35);
          c.fillStyle = 'rgba(120,200,250,.88)';
          c.fill();
          c.beginPath();
          c.moveTo(s * (ex - 0.1), ey - 1.4);
          c.lineTo(s * (ex - 0.05), ey - 3.6);
          stroke(c, 0.16, 'rgba(255,255,255,.8)');
        }
        break;
      case 'sweat':
        c.translate(ex + 1.75, ey + 1.7);
        c.scale(0.95, 0.95);
        decorate(c, { ...newDeco('tear') });
        break;
      case 'anger':
        c.translate(ex + 1.5, ey + 2.3);
        c.beginPath();
        for (let i = 0; i < 4; i++) {
          c.save();
          c.rotate((i * PI) / 2);
          c.moveTo(0.22, 0.72);
          c.quadraticCurveTo(0.22, 0.22, 0.72, 0.22);
          c.restore();
        }
        stroke(c, 0.2, '#e03a48');
        break;
      case 'gloom':
        c.beginPath();
        for (let i = 0; i < 9; i++) {
          const x = 0.6 + i * 0.5;
          c.moveTo(x, 8.9 - i * 0.12);
          c.lineTo(x, 6.9 - (i % 3) * 0.35);
        }
        stroke(c, 0.12, 'rgba(70,60,110,.75)');
        break;
      case 'spark':
        c.fillStyle = '#ffcf4d';
        for (const [x, y, r] of [
          [-ex - 1.6, ey + 1.7, 0.5],
          [ex + 1.7, ey + 1.5, 0.38],
        ] as const) {
          c.save();
          c.translate(x, y);
          star(c, r, 4, 0.32);
          c.fill();
          c.restore();
        }
        break;
      case 'zzz':
        c.beginPath();
        for (const [x, y, r] of [
          [ex + 0.9, ey + 1.6, 0.36],
          [ex + 1.8, ey + 2.5, 0.52],
        ] as const) {
          c.moveTo(x - r, y + r);
          c.lineTo(x + r, y + r);
          c.lineTo(x - r, y - r);
          c.lineTo(x + r, y - r);
        }
        stroke(c, 0.17, '#6f8fd6');
        break;
      case 'steam':
        for (const s of [-1, 1]) {
          c.fillStyle = 'rgba(255,255,255,.92)';
          dot(c, s * 2.4, my + 0.2, 0.42);
          dot(c, s * 3.0, my + 0.5, 0.34);
          dot(c, s * 2.9, my - 0.05, 0.3);
        }
        break;
    }
    c.restore();
  }
}

export function drawFace(c: Ctx, look: FaceLook, now: FaceNow): void {
  const px = c.canvas.width;
  const k = px / FACE_BOX.size;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, px, px);
  c.setTransform(k, 0, 0, -k, -FACE_BOX.x * k, (FACE_BOX.y + FACE_BOX.size) * k);
  const mood = MOOD_LIST[now.mood] as Mood;
  const line = now.dark ? '#fff1e6' : INK;
  const ex = 2.75 * look.gap;
  const ey = 3.95 + look.lift;
  if (look.blush) for (const s of [-1, 1]) blush(c, s * (ex + 1.35), ey - 1.6, '#ff8f96', 1, 0.55);
  const under = look.decos.filter((d) => d.id === 'blush' || d.id === 'shade');
  const over = look.decos.filter((d) => !under.includes(d));
  const drawDecos = (list: readonly Deco[]) => {
    for (const d of list)
      for (const s of d.both ? [1, -1] : [1]) {
        c.save();
        c.scale(s, 1);
        c.translate(d.x, d.y);
        c.rotate((d.turn * PI) / 180);
        c.scale(d.size, d.size);
        decorate(c, d);
        c.restore();
      }
  };
  drawDecos(under);
  /* 畫面右邊（+x）是玩偶的左眼 */
  for (const s of [1, -1] as const) {
    c.save();
    c.translate(s * ex, ey);
    brow(c, mood.brow ?? 'none', s, line);
    c.scale(look.eyeSize, look.eyeSize);
    eye(c, s > 0 ? mood.L : mood.R, look, now, s > 0 ? look.left : look.right, s);
    c.restore();
  }
  c.save();
  c.translate(0, now.mouth[0]);
  c.scale(now.mouth[1], now.mouth[1] > 1.3 ? 1.1 : now.mouth[1]);
  mouth(c, mood.mouth, now.darkMouth ? '#fff1e6' : INK, now.beak);
  c.restore();
  drawDecos(over);
  extras(c, mood.extra ?? [], ex, ey, now.mouth[0]);
}
