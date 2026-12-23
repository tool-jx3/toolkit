/** 小人的樣子（規格 1.1）：頭、頭髮、帽子、衣服、背上、手上的東西，全部用算式決定哪裡有方塊。 */
import { buildPart, type Fill, type Part } from './vox';

export const BUILDS = ['chibi', 'normal', 'tall', 'big'] as const;
export type Build = (typeof BUILDS)[number];
export const HAIRS = [
  'none',
  'short',
  'bob',
  'long',
  'pony',
  'twin',
  'spiky',
  'messy',
  'bun',
  'braid',
  'afro',
  'part',
  'hime',
  'mohawk',
  'drill',
  'wolf',
] as const;
export type Hair = (typeof HAIRS)[number];
export const HATS = [
  'none',
  'cap',
  'wizard',
  'crown',
  'knight',
  'viking',
  'hood',
  'straw',
  'tophat',
  'beret',
  'band',
  'headphone',
  'halo',
  'flower',
  'nurse',
  'pirate',
  'detective',
  'space',
  'ribbon',
  'santa',
  'kasa',
  'bucket',
] as const;
export type Hat = (typeof HATS)[number];
export const EARS = [
  'none',
  'elf',
  'cat',
  'fox',
  'rabbit',
  'dog',
  'horns',
  'demon',
  'antenna',
] as const;
export type Ears = (typeof EARS)[number];
export const FACES = [
  'dot',
  'big',
  'smile',
  'sleepy',
  'angry',
  'glass',
  'patch',
  'mask',
  'beard',
  'visor',
  'skull',
  'cry',
  'blush',
  'fox',
] as const;
export type Face = (typeof FACES)[number];
export const TOPS = [
  'tee',
  'stripe',
  'hoodie',
  'suit',
  'sailor',
  'robe',
  'armor',
  'leather',
  'kimono',
  'coat',
  'dress',
  'vest',
  'apron',
  'overall',
  'bone',
  'space',
  'maid',
  'cloak',
] as const;
export type Top = (typeof TOPS)[number];
export const BOTTOMS = [
  'pants',
  'shorts',
  'skirt',
  'long',
  'greave',
  'baggy',
  'tights',
  'bone',
] as const;
export type Bottom = (typeof BOTTOMS)[number];
export const BACKS = [
  'none',
  'pack',
  'cape',
  'angel',
  'devil',
  'fairy',
  'quiver',
  'catTail',
  'foxTail',
  'dragonTail',
  'greatsword',
  'guitar',
  'shell',
  'jet',
  'scarf',
] as const;
export type Back = (typeof BACKS)[number];
export const HOLDS = [
  'none',
  'sword',
  'greatsword',
  'dagger',
  'axe',
  'hammer',
  'katana',
  'gun',
  'wand',
  'staff',
  'spear',
  'scythe',
  'broom',
  'flag',
  'umbrella',
  'bow',
  'shield',
  'book',
  'mug',
  'lantern',
  'torch',
  'flower',
  'balloon',
  'fish',
  'key',
  'mic',
  'orb',
  'pan',
] as const;
export type Hold = (typeof HOLDS)[number];

export interface Look {
  build: Build;
  hair: Hair;
  hat: Hat;
  ears: Ears;
  face: Face;
  top: Top;
  bottom: Bottom;
  back: Back;
  right: Hold;
  left: Hold;
  colors: Colors;
}
export interface Colors {
  skin: string;
  hair: string;
  eye: string;
  top: string;
  trim: string;
  bottom: string;
  shoe: string;
  hat: string;
  back: string;
  item: string;
}
export const COLOR_KEYS = [
  'skin',
  'hair',
  'eye',
  'top',
  'trim',
  'bottom',
  'shoe',
  'hat',
  'back',
  'item',
] as const satisfies readonly (keyof Colors)[];

export interface Size {
  thigh: number;
  shin: number;
  torso: number;
  /** 身體的寬（左右的一半）、厚（前後的一半） */
  wide: number;
  deep: number;
  arm: number;
  hip: number;
}
export const SIZE: Record<Build, Size> = {
  chibi: { thigh: 3.4, shin: 3.6, torso: 8, wide: 4.2, deep: 2.9, arm: 3.4, hip: 2.1 },
  normal: { thigh: 5, shin: 5, torso: 10, wide: 4.6, deep: 3, arm: 4.4, hip: 2.3 },
  tall: { thigh: 7, shin: 7, torso: 12, wide: 5, deep: 3.1, arm: 5.6, hip: 2.5 },
  big: { thigh: 5, shin: 5, torso: 13, wide: 7.2, deep: 4.6, arm: 6, hip: 3.4 },
};

/* ---------- 形狀 ---------- */

/** 圓角方塊：p 越大越方 */
const egg = (x: number, y: number, z: number, a: number, b: number, c: number, p = 2.6) =>
  Math.abs(x / a) ** p + Math.abs(y / b) ** p + Math.abs(z / c) ** p <= 1;
const disc = (x: number, y: number, a: number, b = a) => (x / a) ** 2 + (y / b) ** 2 <= 1;
const STEEL = '#b9c1cb';
const DARK = '#2b2a33';
const WOOD = '#8a5a36';
const GOLD = '#f0c04c';
const WHITE = '#f6f3ec';

const HZ = 5.6;
const skull = (x: number, y: number, z: number, more = 0) =>
  egg(x, y, z - HZ, 5.6 + more, 5.9 + more, 5.7 + more, 3);

/* ---------- 頭 ---------- */

function faceAt(look: Look, y: number, z: number, x: number): string | null {
  const a = Math.abs(y);
  const front = x > 3.4;
  if (!front) {
    if (look.face === 'beard' && x > 0 && z < 3.2) return 'hair';
    if (look.face === 'mask' && x > -1 && z < 4.2) return 'trim';
    if (look.face === 'visor' && x > 0.4 && z > 3 && z < 8.4) return '#1b2440';
    return null;
  }
  const eye = (w0: number, w1: number, z0: number, z1: number) =>
    a > w0 && a < w1 && z > z0 && z < z1;
  switch (look.face) {
    case 'big':
      if (eye(1.9, 4, 3, 6)) return a > 3 || z < 5 ? 'eye' : WHITE;
      if (a < 1 && z > 1.4 && z < 2.6) return '#c25a5a';
      break;
    case 'smile':
      if (eye(1.9, 4.1, 4, 5) || (a > 2.4 && a < 3.6 && z > 5 && z < 6)) return 'eye';
      if (a < 1.6 && z > 1.5 && z < 2.5) return '#c25a5a';
      break;
    case 'sleepy':
      if (eye(1.8, 4.1, 3.4, 4.4)) return 'eye';
      if (a < 0.8 && z > 1.4 && z < 2.4) return '#a85a5a';
      break;
    case 'angry':
      if (eye(2, 3.4, 3, 5.4)) return 'eye';
      if ((a > 1 && a < 2.4 && z > 5.4 && z < 6.4) || (a >= 2.4 && a < 4.1 && z > 6.4 && z < 7.4))
        return DARK;
      if (a < 1.6 && z > 1.4 && z < 2.4) return '#7a3a3a';
      break;
    case 'glass':
      if (eye(2.4, 3.6, 3.4, 5.4)) return 'eye';
      if (
        a < 5.2 &&
        z > 2.6 &&
        z < 6.4 &&
        (a < 1.6 ? z > 4 && z < 5.2 : a > 4.4 || z > 5.4 || z < 3.4 || a < 2)
      )
        return DARK;
      break;
    case 'patch':
      if (y > 1.6 && y < 4.6 && z > 2.8 && z < 6.2) return DARK;
      if (z > 6 && z < 7 && y > -5) return DARK;
      if (y < -1.9 && y > -3.6 && z > 3 && z < 5.4) return 'eye';
      if (a < 1.4 && z > 1.4 && z < 2.4) return '#a85a5a';
      break;
    case 'mask':
      if (z < 4) return 'trim';
      if (eye(2, 3.6, 4.6, 6.4)) return 'eye';
      break;
    case 'beard':
      if (eye(2, 3.4, 4, 6)) return 'eye';
      if (z < 3 && !(a < 1.2 && z > 1.8)) return 'hair';
      break;
    case 'visor':
      if (z > 3 && z < 8.4 && a < 5.2)
        return z > 6.4 && y < -1.4 && y > -3.6 ? '#c4d8f6' : '#1b2440';
      break;
    case 'skull':
      if (eye(1.3, 4.1, 3.4, 6.6))
        return a > 2 && a < 3.2 && z > 4.4 && z < 5.6 ? 'eye' : '#1a1418';
      if (a < 0.8 && z > 2.4 && z < 3.6) return '#1a1418';
      if (z < 2 && a < 3 && Math.floor(a * 1.2) % 2) return '#1a1418';
      break;
    case 'cry':
      if (eye(1.9, 3.9, 3.6, 5.8)) return z > 4.8 ? 'eye' : '#8fd0f0';
      if (a > 2.4 && a < 3.4 && z < 3.6) return '#8fd0f0';
      if (a < 1.2 && z > 1.2 && z < 2.2) return '#7a3a3a';
      break;
    case 'blush':
      if (eye(2, 3.6, 3.4, 5.8)) return 'eye';
      if (a > 3.2 && a < 5.2 && z > 2.2 && z < 3.4) return '#f0a0a0';
      if (a < 1.2 && z > 1.6 && z < 2.6) return '#c25a5a';
      break;
    case 'fox':
      if (z < 7.4) {
        if (eye(1.6, 4, 4, 5)) return '#c0392b';
        if (a < 0.9 && z > 2.2 && z < 3.2) return '#1a1418';
        if (a > 3.4 && z < 3.6 && z > 2.4) return '#c0392b';
        return WHITE;
      }
      break;
    default:
      if (eye(2, 3.4, 3.2, 5.6)) return 'eye';
      if (a < 0.9 && z > 1.6 && z < 2.5) return '#b86a5a';
  }
  return null;
}
/** 瀏海以下、臉的前面留空 */
const openFace = (x: number, y: number, z: number, brow: number, cheek = 5) =>
  z < brow && (x > 2.6 || (x > 1.2 && z < brow - 1.6)) && Math.abs(y) < cheek + (x > 2.6 ? 1.4 : 0);

function hairAt(look: Look, x: number, y: number, z: number): boolean {
  const a = Math.abs(y);
  const shell = (more: number) => skull(x, y, z, more) && !skull(x, y, z, -0.4);
  switch (look.hair) {
    case 'none':
      return false;
    case 'short':
      return shell(0.9) && z > (x > 0 ? 7 : 3.4) && !openFace(x, y, z, 8);
    case 'part':
      return (
        shell(1) && z > (x > 0 ? 5 : 3) && !openFace(x, y, z, y > 1 ? 7 + y * 0.2 : 8.6 + y * 0.3)
      );
    case 'bob':
      return shell(1.2) && z > 1 && !openFace(x, y, z, 7.4);
    case 'hime':
      return (
        (shell(1.2) && !openFace(x, y, z, 7)) ||
        (a > 4.2 && a < 6.8 && x > 1 && x < 4.6 && z > -1 && z < 7)
      );
    case 'long':
    case 'pony':
    case 'twin':
    case 'braid':
    case 'drill':
      return (
        shell(1) &&
        z > (look.hair === 'long' ? 0 : 2.4) &&
        !openFace(x, y, z, 7.4 + (Math.floor(a) % 2) * 0.8)
      );
    case 'bun':
      return (
        (shell(0.9) && z > 3 && !openFace(x, y, z, 7.8)) ||
        egg(x + 1.6, y, z - 13, 2.8, 2.8, 2.4, 2)
      );
    case 'spiky': {
      if (openFace(x, y, z, 7.6 + (Math.floor(a) % 2) * 1.2)) return false;
      if (shell(0.9) && z > (x > 0 ? 6 : 3.2)) return true;
      const t = Math.atan2(y, x);
      const spike = Math.abs(((t * 4) / Math.PI) % 1) < 0.5 ? 1 : 0;
      return (
        z > 8 && z < 15 - Math.hypot(x, y) * 0.55 - (spike ? 0 : 2.4) && Math.hypot(x, y) < 6.6
      );
    }
    case 'messy':
      return (
        (shell(1 + Math.sin(x * 1.9 + y * 2.3 + z * 1.3) * 0.7) &&
          z > 2.6 &&
          !openFace(x, y, z, 7.4 + Math.sin(y * 2.4) * 0.8)) ||
        egg(x - 0.5, y - 1.5, z - 12.4, 0.9, 1.2, 1.6, 2)
      );
    case 'afro':
      return (
        egg(x + 0.8, y, z - 8, 7.6, 8.4, 7, 2.1) &&
        !openFace(x, y, z, 7.6, 5) &&
        !skull(x, y, z, -0.4) &&
        z > 3
      );
    case 'mohawk':
      return (
        a < 1.2 &&
        skull(x, y, z, 3.6 + (Math.floor(x + 20) % 2) * 1) &&
        !skull(x, y, z, -0.4) &&
        z > 6.4 + Math.max(0, x) * 0.4
      );
    case 'wolf':
      return (
        (shell(1.1) && z > 1.6 && !openFace(x, y, z, 7.2 + (Math.floor(a + 0.5) % 2) * 1.1)) ||
        (x < -3.4 && x > -7 && a < 4.6 - (Math.floor(a) % 2) && z > -2 + a * 0.4 && z < 3)
      );
  }
}
/** 垂在後面、會晃的頭髮（另外一個部位，接在後腦） */
export const hasTail = (h: Hair): boolean =>
  ['long', 'pony', 'twin', 'braid', 'drill', 'hime'].includes(h);
const tailFill =
  (hair: Hair): Fill =>
  (x, y, z) => {
    const a = Math.abs(y);
    switch (hair) {
      case 'long':
      case 'hime':
        return (
          disc(x + 0.6, y, 1.9, 5.8) &&
          z < 1 &&
          z > -12 + (hair === 'long' ? (Math.floor(a) % 2) * 1.4 : 0) &&
          'hair'
        );
      case 'pony':
        if (egg(x, y, z - 2.6, 1.4, 1.6, 1.2)) return 'trim';
        return z < 2.4 && egg(x + 1.6, y, z + 3.4, 2, 2.2, 6.4, 2) && 'hair';
      case 'braid':
        return (
          z < 1 &&
          z > -13 &&
          (z < -11 ? disc(x, y, 1.2) : disc(x, y, 1.9 - (Math.floor(z + 40) % 3) * 0.45)) &&
          (z < -10 && z > -11.4 ? 'trim' : 'hair')
        );
      default:
        return false;
    }
  };
const twinFill =
  (hair: Hair): Fill =>
  (x, y, z) => {
    if (egg(x, y, z - 0.6, 1.5, 1.5, 1.2)) return 'trim';
    if (hair === 'drill') {
      const r = 2.7 - Math.max(0, -z) * 0.19;
      const t = Math.atan2(y, x) + z * 0.9;
      return z < 0 && z > -11 && disc(x, y, r + Math.sin(t * 2) * 0.35) && 'hair';
    }
    return z < 0 && egg(x, y, z + 6, 1.9, 2, 7, 2) && 'hair';
  };

function hatAt(look: Look, x: number, y: number, z: number): string | null {
  const a = Math.abs(y);
  const r = Math.hypot(x, y);
  const over = (more: number) => skull(x, y, z, more);
  switch (look.hat) {
    case 'cap':
      if (over(1.7) && z > 7.6) return z < 8.8 ? 'trim' : 'hat';
      if (x > 3 && x < 10 && z > 7.4 && z < 8.6 && egg(x - 3, y, 0, 6.6, 5.4, 1, 2)) return 'trim';
      break;
    case 'wizard': {
      if (z > 8.4 && z < 9.6 && r < 10.4) return 'hat';
      if (z >= 9.6 && z < 23) {
        const h = z - 9.6;
        const lean = h > 7 ? (h - 7) * 0.45 : 0;
        if (Math.hypot(x + lean, y) < 6.4 - h * 0.45)
          return h < 1.8 ? 'trim' : h > 1.8 && a < 1.4 && x > 0 && h < 3 ? GOLD : 'hat';
      }
      break;
    }
    case 'crown':
      if (
        z > 9.4 &&
        z < 14.4 &&
        r < 6.2 &&
        r > 4.6 &&
        z < 11.6 + (Math.cos(Math.atan2(y, x) * 6) > 0.1 ? 2.6 : 0)
      )
        return z > 10 && z < 11 && Math.cos(Math.atan2(y, x) * 3) > 0.8 ? 'trim' : GOLD;
      break;
    case 'knight':
      if (over(1.5) && !over(-0.2)) {
        if (x > 2.4 && z > 4.2 && z < 5.8 && a < 4.6) return '#15161c';
        if (x > 3.4 && z < 4 && z > 1.4 && Math.floor(a) % 2 && a < 4) return '#15161c';
        return a < 0.9 && z > 6 ? 'trim' : 'hat';
      }
      if (a < 1.2 && z > 11 && z < 17 && egg(x + 2, 0, z - 12, 5.4, 1, 4.6, 2)) return 'trim';
      break;
    case 'viking':
      if (over(1.5) && z > 7.2) return z < 8.6 || a < 0.9 ? GOLD : 'hat';
      if (
        a > 5.6 &&
        a < 10.6 &&
        z > 8 &&
        z < 15 &&
        disc(x, z - 8.6 - (a - 5.6) ** 2 * 0.24, 1.7 - (a - 5.6) * 0.2)
      )
        return WHITE;
      break;
    case 'hood':
      if (over(1.9) && !openFace(x, y, z, 9, 4.8)) return z > 9 || x > 3 ? 'hat' : 'hat';
      if (z > 11 && z < 15 && r < (15 - z) * 1.1 && x < 1) return 'hat';
      break;
    case 'straw':
      if (z > 8 && z < 9.2 && r < 11 && (r < 10 || Math.floor(Math.atan2(y, x) * 9) % 2))
        return '#e8c878';
      if (over(1.6) && z >= 9) return z < 10.4 ? 'hat' : '#e8c878';
      break;
    case 'tophat':
      if (z > 9 && z < 10.2 && r < 8) return 'hat';
      if (z >= 10.2 && z < 18 && r < 5.2) return z < 12 ? 'trim' : 'hat';
      break;
    case 'beret':
      if (egg(x + 0.6, y - 1, z - 11.4, 7, 7.6, 2.4, 2)) return 'hat';
      if (z > 13 && z < 15 && disc(x + 0.6, y - 1, 0.9)) return 'hat';
      if (over(1.3) && z > 8.6 && z < 10) return 'trim';
      break;
    case 'band':
      if (over(1.5) && !over(0.2) && z > 7 && z < 8.8) return 'hat';
      if (
        x < -5.4 &&
        x > -11 &&
        a < 2.4 &&
        z > 7 - (-x - 5.4) * 0.7 - a * 0.5 &&
        z < 8.8 - (-x - 5.4) * 0.5 - a * 0.5
      )
        return 'hat';
      break;
    case 'headphone':
      if (a > 5.4 && a < 8.4 && egg(x, 0, z - 5.4, 2.8, 1, 2.8, 2)) return a > 7.2 ? 'trim' : 'hat';
      if (Math.abs(x) < 1.2 && skull(0, y, z, 2) && !skull(0, y, z, 1) && z > 6) return 'hat';
      break;
    case 'halo':
      if (z > 14.6 && z < 15.8 && r < 6 && r > 4.4) return '#ffe27a';
      break;
    case 'flower': {
      if (over(1.6) && !over(0.4) && z > 7.8 && z < 9.6) {
        const k = Math.floor(((Math.atan2(y, x) / Math.PI) * 6 + 12) % 12);
        return k % 3 === 0 ? '#7ab86a' : k % 3 === 1 ? 'hat' : 'trim';
      }
      break;
    }
    case 'nurse':
      if (x > -2 && x < 4.4 && a < 4.4 && z > 10.6 && z < 14 + a * 0.2)
        return x > 3.2 && ((a < 0.7 && z > 11 && z < 14) || (a < 1.8 && z > 12 && z < 13))
          ? '#d8433e'
          : WHITE;
      break;
    case 'pirate':
      if (over(1.5) && z > 8.6) return 'hat';
      if (
        z > 8.4 &&
        z < 13.6 - Math.abs(a - 1) * 0.3 &&
        egg(x, y, 0, 5.4, 9.4, 1, 2) &&
        Math.abs(x) > 2.6 - a * 0.2
      ) {
        if (x > 2.4 && a < 1.6 && z > 9.4 && z < 12) return WHITE;
        return z > 12.4 - Math.abs(a - 1) * 0.3 ? 'trim' : 'hat';
      }
      break;
    case 'detective':
      if (over(1.6) && z > 7.8)
        return (Math.floor(y / 2 + 20) + Math.floor(z / 2) + Math.floor(x / 2 + 20)) % 2
          ? 'hat'
          : 'trim';
      if (z > 7.2 && z < 8.6 && a < 4.4 && Math.abs(x) > 4 && Math.abs(x) < 9.2 - a * 0.4)
        return 'hat';
      break;
    case 'space':
      if (over(2.6) && !over(1.2)) {
        if (x > 0.4 && a < 5.6 && z > 1.8 && z < 9.6) return null;
        return a < 1 && z > 8 ? 'trim' : 'hat';
      }
      break;
    case 'ribbon':
      if (
        x > -2.4 &&
        x < 1 &&
        z > 10.4 &&
        z < 15.4 &&
        a < 5.6 &&
        a > 0.8 &&
        Math.abs(z - 12.8) < 0.6 + (a - 0.8) * 0.5
      )
        return 'hat';
      if (egg(x + 0.6, y, z - 12.8, 1.9, 1.4, 1.5)) return 'trim';
      break;
    case 'santa': {
      if (over(1.9) && z > 7.6 && z < 9.8) return WHITE;
      if (z >= 9.8 && z < 18) {
        const h = z - 9.8;
        if (Math.hypot(x + h * 0.5, y - h * 0.25) < 6 - h * 0.62) return 'hat';
      }
      if (egg(x + 4.6, y - 2.2, z - 18, 1.7, 1.7, 1.7, 2)) return WHITE;
      break;
    }
    case 'kasa': {
      const h = z - 8;
      if (h > 0 && h < 6.6 && r < 11 - h * 1.7 && r > 8.6 - h * 1.7)
        return Math.floor(z) % 2 ? '#d8b878' : '#c49a58';
      if (h > 5.4 && h < 6.6 && r < 2) return '#c49a58';
      break;
    }
    case 'bucket':
      if (over(1.7) && z > 8 && z < 13) return z < 9.6 ? 'trim' : 'hat';
      if (z > 6.4 && z <= 8.2 && r < 9 - (z - 6.4) * 0.9 && !over(1)) return 'hat';
      break;
  }
  return null;
}
function earAt(look: Look, x: number, y: number, z: number): string | null {
  const a = Math.abs(y);
  switch (look.ears) {
    case 'elf':
      if (
        a > 5.2 &&
        a < 9.6 &&
        Math.abs(x + (a - 5.2) * 0.3) < 1.2 &&
        Math.abs(z - 5.6 - (a - 5.2) * 0.4) < 1.7 - (a - 5.2) * 0.3
      )
        return 'skin';
      break;
    case 'cat': {
      const h = z - 10;
      if (h > 0 && h < 5.4 && Math.abs(a - 4 - h * 0.12) < 2.6 - h * 0.5 && Math.abs(x) < 1.2)
        return x > 0.4 && h < 3.4 && Math.abs(a - 4) < 1.4 - h * 0.3 ? '#f0a8b0' : 'hair';
      break;
    }
    case 'fox': {
      const h = z - 9.6;
      if (h > 0 && h < 8 && Math.abs(a - 4.2 - h * 0.12) < 3 - h * 0.38 && Math.abs(x) < 1.6)
        return h > 5.6
          ? DARK
          : x > 0.8 && h < 5 && Math.abs(a - 4.2) < 1.7 - h * 0.28
            ? WHITE
            : 'hair';
      break;
    }
    case 'rabbit':
      if (z > 10 && z < 21 && egg(x, a - 2.8 - (z - 10) * 0.08, z - 15.4, 1.2, 1.9, 5.8, 2.4))
        return x > 0.4 && a > 2 && a < 4.6 && z > 12 && z < 19 ? '#f0a8b0' : 'hair';
      break;
    case 'dog':
      if (
        a > 4.6 &&
        a < 7.8 &&
        z > 5 &&
        z < 11.6 &&
        Math.abs(x) < 2.2 &&
        a < 7.8 - Math.max(0, z - 9.6) &&
        z > 5 + Math.max(0, Math.abs(x) - 1)
      )
        return 'hair';
      break;
    case 'horns':
      if (
        z > 9.6 &&
        z < 16 &&
        disc(x - 1, a - 3.6 - Math.sin((z - 9.6) * 0.4) * 1.6, 1.7 - (z - 9.6) * 0.2)
      )
        return '#5a4450';
      break;
    case 'demon':
      if (
        a > 4.6 &&
        a < 9.4 &&
        z > 7 &&
        z < 14 &&
        disc(x + 0.6, z - 8.4 - (a - 5) ** 2 * 0.28, 1.7 - (a - 5) * 0.22)
      )
        return '#c04848';
      break;
    case 'antenna':
      if (z > 10.6 && z < 15 && Math.abs(x) < 0.6 && Math.abs(a - 2.6 - (z - 10.6) * 0.3) < 0.6)
        return DARK;
      if (egg(x, a - 4.2, z - 15.6, 1.3, 1.3, 1.3, 2)) return '#ffd25a';
      break;
  }
  return null;
}
/** 會把頭髮蓋掉的帽子 */
const CLOSED: readonly Hat[] = ['knight', 'space', 'hood'];
const headFill =
  (look: Look): Fill =>
  (x, y, z) => {
    const hat = hatAt(look, x, y, z);
    if (hat) return hat;
    const ear = look.hat === 'knight' || look.hat === 'space' ? null : earAt(look, x, y, z);
    if (ear) return ear;
    /* 罩起來的帽子只留瀏海 */
    if (
      !CLOSED.includes(look.hat) ||
      (look.hat === 'hood' && x > 0 && z > 6.4 && skull(x, y, z, 1.1))
    )
      if (hairAt(look, x, y, z))
        return look.hat !== 'none' &&
          z > 9.6 &&
          x > -3 &&
          !['halo', 'headphone', 'band', 'flower', 'ribbon', 'nurse', 'crown'].includes(look.hat)
          ? null
          : 'hair';
    if (!skull(x, y, z)) return null;
    if (look.hat === 'knight') return DARK;
    return faceAt(look, y, z, x) ?? 'skin';
  };

/* ---------- 身體 ---------- */

const SKIRTED: readonly Top[] = ['robe', 'coat', 'dress', 'kimono', 'maid', 'cloak', 'apron'];
export const hasSkirt = (l: Look): boolean =>
  l.bottom === 'skirt' || l.bottom === 'long' || SKIRTED.includes(l.top);

const torsoFill =
  (look: Look, s: Size): Fill =>
  (x, y, z) => {
    const h = z / s.torso;
    if (h < -0.12 || h > 1.12) return null;
    const a = Math.abs(y);
    const front = x > s.deep - 1.2;
    if (look.top === 'bone') {
      if (h < 0) return disc(x, y, 1.6, 3.4) && 'skin';
      if (disc(x + 1, y, 1.1)) return 'skin';
      const rib = Math.floor(z) % 2 === 0 && h > 0.3 && h < 0.95;
      return (
        rib &&
        disc(x, y, s.deep, s.wide * 0.86) &&
        !disc(x, y, s.deep - 1.1, s.wide * 0.86 - 1.1) &&
        'skin'
      );
    }
    /* 肩膀圓、腰細一點 */
    const waist = h < 0.45 ? 0.9 + Math.abs(h - 0.35) * 0.2 : 1;
    const top = h > 0.86 ? Math.sqrt(Math.max(0.1, 1 - ((h - 0.86) / 0.3) ** 2)) : 1;
    const bulk =
      look.top === 'armor' || look.top === 'space' || look.top === 'coat' || look.top === 'hoodie'
        ? 1.08
        : 1;
    const wide = s.wide * waist * top * bulk;
    const deep = s.deep * (h > 0.86 ? 0.55 + top * 0.45 : 1) * bulk;
    if (!egg(x, y, 0, deep, wide, 1, 2.8)) {
      /* 領巾、襟、兜帽這些凸出來的 */
      if (
        look.top === 'hoodie' &&
        h > 0.82 &&
        h < 1.1 &&
        egg(x + 1.6, y, 0, deep + 1.6, wide * 0.86, 1, 2.4) &&
        x < 1.6
      )
        return 'top';
      if (look.top === 'sailor' && x < 0 && h > 0.7 && h < 1 && a < wide * 0.94 && x > -deep - 1)
        return 'trim';
      if (
        look.top === 'sailor' &&
        front &&
        x < deep + 1 &&
        h > 0.52 &&
        h < 0.72 &&
        a < 1.8 &&
        (a > 0.6 || h > 0.62)
      )
        return '#d8433e';
      if (look.top === 'suit' && front && x < deep + 0.6 && a < 0.8 && h > 0.4 && h < 0.86)
        return '#a83a3a';
      if (
        look.top === 'maid' &&
        x < -deep + 0.6 &&
        x > -deep - 1.2 &&
        h > 0.05 &&
        h < 0.45 &&
        a < 3.4 &&
        a > 0.4 &&
        Math.abs(h - 0.25) < 0.05 + a * 0.05
      )
        return WHITE;
      return null;
    }
    const neck = h > 0.9 && front;
    switch (look.top) {
      case 'stripe':
        return Math.floor(z) % 4 < 2 ? 'top' : 'trim';
      case 'hoodie':
        return front && h > 0.08 && h < 0.36 && a < 2.6
          ? 'trim'
          : front && a < 1.6 && a > 0.8 && h > 0.62
            ? WHITE
            : 'top';
      case 'suit':
        return front && h > 0.4 && a < (h - 0.4) * 5
          ? WHITE
          : front && a < 0.7 && h < 0.4 && Math.floor(z) % 2
            ? GOLD
            : 'top';
      case 'sailor':
        return h > 0.72 && (x < 0 || a > (h - 0.6) * 5) ? 'trim' : h < 0.06 ? 'trim' : 'top';
      case 'robe':
        return a < 0.9 && front ? 'trim' : h > 0.24 && h < 0.36 ? GOLD : h > 0.9 ? 'trim' : 'top';
      case 'cloak':
        return h > 0.86 ? 'trim' : front && a < 0.8 && h > 0.7 && h < 0.86 ? GOLD : 'top';
      case 'armor':
        if (h < 0.12) return DARK;
        if (h > 0.12 && h < 0.24) return 'trim';
        return front && a < 0.7 ? '#ffffff' : h > 0.6 && h < 0.7 ? DARK : 'top';
      case 'leather':
        if (h < 0.1) return DARK;
        if (Math.abs(y * 0.9 + (h - 0.5) * s.wide * 1.8) < 0.9) return 'trim';
        return neck && a < 1.6 ? 'skin' : 'top';
      case 'kimono':
        if (h > 0.1 && h < 0.4) return 'trim';
        if (front && h >= 0.4) {
          const v = y + (h - 0.4) * 4.6;
          if (h > 0.76 && a < (h - 0.7) * 6) return 'skin';
          return Math.abs(v - 1.6) < 0.8 ? WHITE : 'top';
        }
        return 'top';
      case 'coat':
        return front && a < 1.2 && h > 0.3
          ? 'trim'
          : front && a > 1.2 && a < 2.2 && Math.floor(z) % 3 === 0 && h < 0.8
            ? GOLD
            : h > 0.92
              ? 'trim'
              : 'top';
      case 'dress':
        return h > 0.02 && h < 0.16 ? 'trim' : neck && a < 2.6 ? 'skin' : 'top';
      case 'vest':
        return front && a < 1.4 ? WHITE : h > 0.88 ? WHITE : 'top';
      case 'apron':
        return front && a < s.wide * 0.7 && h < 0.8
          ? 'trim'
          : a > s.wide * 0.4 && a < s.wide * 0.6 && h > 0.7
            ? 'trim'
            : 'top';
      case 'maid':
        return (front && a < s.wide * 0.62) || h < 0.06 ? WHITE : h > 0.88 ? WHITE : 'top';
      case 'overall':
        if (h < 0.5) return 'bottom';
        if (front && a < 2.6 && h < 0.78) return 'bottom';
        if (a > 1.8 && a < 3 && h >= 0.5) return front && h < 0.72 ? GOLD : 'bottom';
        return 'top';
      case 'space':
        if (h < 0.1 || h > 0.92) return DARK;
        return front && a < 2.4 && h > 0.36 && h < 0.66
          ? z % 2 < 1 && a < 1.4
            ? '#ff6a5a'
            : 'trim'
          : 'top';
      default:
        return h < 0.04 ? DARK : neck && a < 1.6 ? 'skin' : 'top';
    }
  };
/** 裙子、袍子、大衣的下襬：接在腰上 */
const skirtFill =
  (look: Look, s: Size): Fill =>
  (x, y, z) => {
    const leg = s.thigh + s.shin;
    const long =
      look.top === 'robe' || look.top === 'cloak' || look.bottom === 'long'
        ? leg - 1
        : look.top === 'kimono'
          ? leg - 2
          : look.top === 'coat'
            ? leg * 0.72
            : look.top === 'maid'
              ? leg * 0.7
              : leg * 0.5;
    const down = -z;
    if (down < -0.6 || down > long) return null;
    const flare =
      look.top === 'kimono'
        ? 0.4
        : look.top === 'coat'
          ? 1.4
          : look.bottom === 'long' || look.top === 'robe'
            ? 2
            : 2.8;
    const k = down / long;
    const [rx, ry] = [s.deep + 0.6 + flare * k, s.wide + 0.4 + flare * k];
    if (!disc(x, y, rx, ry)) return null;
    /* 大衣前面打開、中間是空的（才看得到腿） */
    const inside = disc(x, y, rx - 1.6, ry - 1.6);
    if (look.top === 'coat' && x > 0 && Math.abs(y) < 0.8 + k * 1.6) return null;
    if (inside && down > 1.4) return null;
    const cloth = SKIRTED.includes(look.top) ? 'top' : 'bottom';
    if (look.top === 'apron') return x > 0 && Math.abs(y) < s.wide * 0.8 ? 'trim' : 'bottom';
    if (look.top === 'maid')
      return (x > 1 && Math.abs(y) < s.wide * 0.7) || down > long - 1 ? WHITE : 'top';
    if (down > long - 1.2) return 'trim';
    if (
      cloth === 'bottom' &&
      look.bottom === 'skirt' &&
      Math.floor((Math.atan2(y, x) / Math.PI) * 9 + 18) % 3 === 0
    )
      return 'trim';
    if (look.top === 'robe' && x > 0 && Math.abs(y) < 0.9) return 'trim';
    return cloth;
  };

/** 手臂：上臂、前臂（往下長，原點在上端） */
const armFill =
  (look: Look, s: Size, lower: boolean): Fill =>
  (x, y, z) => {
    const down = -z / s.arm;
    if (down < -0.35 || down > 1.12) return null;
    const bone = look.top === 'bone';
    const thick = bone ? 1.05 : look.build === 'big' ? 2.4 : 1.75;
    const wide = ['robe', 'kimono', 'cloak'].includes(look.top) && lower ? 0.8 + down * 0.9 : 0;
    if (lower && down > 0.78)
      return (
        disc(x, y, thick * 0.95) &&
        down < 1.12 &&
        (['armor', 'space'].includes(look.top) ? 'trim' : 'skin')
      );
    if (!lower && look.top === 'armor' && down < 0.3)
      return egg(x, y, z + 0.2, 2.9, 2.9, 2.6, 2.4) && 'trim';
    if (!disc(x, y, thick + wide)) return null;
    if (bone) return 'skin';
    const short = ['tee', 'dress', 'leather', 'vest', 'apron', 'overall', 'stripe'].includes(
      look.top,
    );
    if (look.top === 'vest') return lower ? (down > 0.6 ? WHITE : WHITE) : WHITE;
    if (short)
      return lower
        ? look.top === 'leather' && down > 0.3
          ? 'trim'
          : 'skin'
        : down < 0.72
          ? look.top === 'stripe' && Math.floor(z + 40) % 4 < 2
            ? 'trim'
            : 'top'
          : 'skin';
    if (look.top === 'maid')
      return !lower && down < 0.5 ? 'top' : lower && down > 0.55 ? WHITE : !lower ? 'skin' : 'skin';
    if (lower && down > 0.6)
      return look.top === 'suit' ? WHITE : look.top === 'hoodie' ? 'top' : 'trim';
    return 'top';
  };
/** 腿：大腿、小腿（往下長） */
const legFill =
  (look: Look, s: Size, lower: boolean): Fill =>
  (x, y, z) => {
    const long = lower ? s.shin : s.thigh;
    const down = -z / long;
    if (down < -0.25 || down > 1.05) return null;
    if (look.bottom === 'bone') return disc(x, y, 1.05) && 'skin';
    const big = look.build === 'big' ? 0.8 : 0;
    const r =
      (look.bottom === 'baggy' ? 2.5 : look.bottom === 'greave' && lower ? 2.3 : 1.95) + big;
    if (!disc(x, y, r)) return null;
    if (look.bottom === 'greave')
      return down < 0.2 && lower ? 'trim' : lower ? 'bottom' : down > 0.5 ? 'bottom' : DARK;
    if (look.bottom === 'shorts') return lower ? 'skin' : down < 0.8 ? 'bottom' : 'skin';
    if (look.bottom === 'skirt') return lower && down > 0.3 ? WHITE : 'skin';
    if (look.bottom === 'tights') return DARK;
    return 'bottom';
  };
const shoeFill =
  (look: Look): Fill =>
  (x, y, z) => {
    if (z < 0 || z > 3) return null;
    const big = look.build === 'big' ? 0.6 : 0;
    if (look.bottom === 'bone')
      return z < 1.2 && x > -1.6 && x < 3.2 && Math.abs(y) < 1.4 && 'skin';
    const end = z < 1 ? 3.6 : z < 2 ? 3 : 1.6;
    if (x < -2.2 - big || x > end + big || Math.abs(y) > 2 + big) return null;
    if (x > end - 0.8 && Math.abs(y) > 1.4) return null;
    return z < 1 ? DARK : 'shoe';
  };

/* ---------- 背上 ---------- */

const backFill =
  (look: Look, s: Size): Fill =>
  (x, y, z) => {
    const a = Math.abs(y);
    const h = z / s.torso;
    switch (look.back) {
      case 'pack':
        if (x < 0 && x > -4.4 && a < 3.6 && h > 0.1 && h < 0.92)
          return h > 0.62 ? 'trim' : x < -3.4 && a < 1.2 && h > 0.44 && h < 0.62 ? GOLD : 'back';
        if (x < 0 && x > -3 && a < 4.6 && h >= 0.92 && h < 1.14 && disc(x + 1.5, z - s.torso, 1.5))
          return '#c8b080';
        break;
      case 'quiver': {
        const t = y * 0.45 + (z - s.torso * 0.5) * 0.9;
        const u = y * 0.9 - (z - s.torso * 0.5) * 0.45;
        if (disc(x + 1.6, u, 1.6) && t > -4.6 && t < 3.6) return t > 2.6 ? 'trim' : 'back';
        if (
          t >= 3.6 &&
          t < 6.6 &&
          disc(x + 1.6, u, 1.3) &&
          (Math.floor(u + 8) + Math.floor(x + 8)) % 2
        )
          return t > 5 ? WHITE : WOOD;
        break;
      }
      case 'greatsword': {
        const t = y * 0.62 + (z - s.torso * 0.5) * 0.78;
        const u = y * 0.78 - (z - s.torso * 0.5) * 0.62;
        if (x > 0 || x < -1.6) break;
        if (t > -12 && t < 5 && Math.abs(u) < 1.9 - Math.max(0, -10 - t))
          return Math.abs(u) < 0.6 ? '#8d97a4' : STEEL;
        if (t >= 5 && t < 6.4 && Math.abs(u) < 3.8) return GOLD;
        if (t >= 6.4 && t < 11 && Math.abs(u) < 0.9) return 'back';
        break;
      }
      case 'guitar': {
        const t = y * 0.62 + (z - s.torso * 0.5) * 0.78;
        const u = y * 0.78 - (z - s.torso * 0.5) * 0.62;
        if (x > 0 || x < -2) break;
        if (disc(t + 4, u, 3.6, 3.6) || disc(t - 0.4, u, 2.8, 2.8))
          return x < -1 && disc(t + 0.6, u, 1.2) ? DARK : 'back';
        if (t > 2 && t < 12 && Math.abs(u) < 0.9) return t > 10 ? DARK : WOOD;
        break;
      }
      case 'shell':
        if (egg(x + 0.4, y, z - s.torso * 0.5, 4, s.wide + 1.6, s.torso * 0.6, 2) && x < 0)
          return (Math.floor((y + 20) / 2.6) + Math.floor(z / 2.6)) % 2 ? 'back' : 'trim';
        break;
      case 'jet':
        if (x < 0 && x > -4 && Math.abs(a - 2) < 1.7 && h > 0.1 && h < 1 && disc(x + 2, a - 2, 1.9))
          return h > 0.8 ? 'trim' : STEEL;
        if (Math.abs(a - 2) < 1.4 && h > -0.24 && h <= 0.1 && disc(x + 2, a - 2, 1.3 + h * 2))
          return h < -0.04 ? '#ff8a2e' : '#ffd25a';
        break;
    }
    return null;
  };
const capeFill =
  (s: Size): Fill =>
  (x, y, z) => {
    const down = -z;
    const long = s.torso + s.thigh + s.shin * 0.5;
    if (down < 0 || down > long) return null;
    const half = s.wide * (0.86 + (down / long) * 0.5);
    const wave = Math.sin(y * 0.9) * 0.6 * (down / long);
    return Math.abs(x - wave) < 0.8 && Math.abs(y) < half && (down > long - 1.2 ? 'trim' : 'back');
  };
const wingFill =
  (kind: Back): Fill =>
  (x, y, z) => {
    if (Math.abs(x) > 0.8 || y < 0) return null;
    if (kind === 'angel') {
      const top = 5 + Math.sin(Math.min(1, y / 11) * Math.PI) * 3 - y * 0.1;
      const low = top - 4 - (11 - y) * 0.55 + (Math.floor(y) % 2) * 1.2;
      return (
        y < 12 &&
        z < top &&
        z > low &&
        (z > top - 1.6 ? WHITE : Math.floor(z * 0.7 + y) % 3 ? WHITE : '#d8dce8')
      );
    }
    if (kind === 'devil') {
      const top = 4 + y * 0.45 - Math.max(0, y - 8) ** 2 * 0.12;
      const low = -4 + Math.abs(((y + 0.5) % 4) - 2) * 1.6 + y * 0.1;
      return (
        y < 13 &&
        z < top &&
        z > low &&
        (z > top - 1.4 || Math.abs(((y + 0.5) % 4) - 0) < 0.7 ? DARK : 'back')
      );
    }
    const up = egg(0, y - 5, z - 5, 1, 5, 4.4, 2);
    const low = egg(0, y - 3.8, z + 1.8, 1, 3.8, 3.2, 2);
    if (!up && !low) return null;
    const edge = up
      ? !egg(0, y - 5, z - 5, 1, 4, 3.4, 2)
      : !egg(0, y - 3.8, z + 1.8, 1, 2.8, 2.2, 2);
    return edge ? 'trim' : 'back';
  };
/** 尾巴：一節一節 */
const furFill =
  (kind: Back, n: number): Fill =>
  (x, y, z) => {
    if (kind === 'catTail') return disc(x, y, 1.1) && z < 0.6 && z > -4.6 && 'hair';
    if (kind === 'dragonTail') {
      const r = 2.7 - n * 0.75;
      if (disc(x, y, r) && z < 0.8 && z > -4.6) return 'back';
      return (
        Math.abs(y) < 0.6 &&
        x < 0 &&
        x > -r - 1.2 &&
        Math.floor(z + 40) % 2 === 0 &&
        z < 0 &&
        z > -4.4 &&
        'trim'
      );
    }
    const r = [1.6, 2.9, 2.6][n];
    if (n === 2) return egg(x, y, z + 2.2, r, r, 3.6, 2) && (z < -2.4 ? WHITE : 'hair');
    return disc(x, y, r) && z < 1 && z > -4.8 && 'hair';
  };
const scarfFill: Fill = (x, y, z) => {
  if (z < 0 && z > -11)
    return Math.abs(x) < 0.8 && Math.abs(y) < 1.8 && (z < -9.8 ? 'trim' : 'back');
  return null;
};

/* ---------- 手上 ---------- */

/** 怎麼拿：blade 跟著前臂往前、pole 一直直立、hang 垂著、front 端在前面、guard 擋在前面 */
export type Grip = 'blade' | 'pole' | 'hang' | 'front' | 'guard';
export const GRIP: Record<Exclude<Hold, 'none'>, Grip> = {
  sword: 'blade',
  greatsword: 'blade',
  dagger: 'blade',
  axe: 'blade',
  hammer: 'blade',
  katana: 'blade',
  gun: 'blade',
  wand: 'blade',
  pan: 'blade',
  key: 'blade',
  mic: 'front',
  staff: 'pole',
  spear: 'pole',
  scythe: 'pole',
  broom: 'pole',
  flag: 'pole',
  umbrella: 'pole',
  torch: 'pole',
  flower: 'pole',
  balloon: 'pole',
  bow: 'guard',
  shield: 'guard',
  book: 'front',
  mug: 'front',
  lantern: 'hang',
  fish: 'hang',
  orb: 'front',
};
/**
 * 道具：握的地方是原點，往上（+z）是尖端。blade 類在接到手上時會轉成往前。
 */
const itemFill =
  (kind: Hold): Fill =>
  (x, y, z) => {
    const a = Math.abs(y);
    const r = Math.hypot(x, y);
    switch (kind) {
      case 'sword':
        if (z > -2.4 && z < 1.4 && r < 0.9) return WOOD;
        if (z >= 1.4 && z < 2.6 && Math.abs(x) < 3.2 && a < 0.8) return GOLD;
        return (
          z >= 2.6 &&
          z < 15 - Math.abs(x) &&
          Math.abs(x) < 1.6 &&
          a < 0.6 &&
          (Math.abs(x) < 0.6 ? 'item' : STEEL)
        );
      case 'greatsword':
        if (z > -4.4 && z < 2 && r < 0.9) return WOOD;
        if (z >= 2 && z < 3.6 && Math.abs(x) < 4.2 && a < 0.9) return GOLD;
        return (
          z >= 3.6 &&
          z < 22 - Math.abs(x) &&
          Math.abs(x) < 2.6 &&
          a < 0.8 &&
          (Math.abs(x) < 0.8 ? 'item' : STEEL)
        );
      case 'katana': {
        const bend = Math.max(0, z - 2) ** 2 * 0.012;
        if (z > -3.4 && z < 1.4 && r < 0.9) return Math.floor(z + 20) % 2 ? 'item' : DARK;
        if (z >= 1.4 && z < 2.4 && r < 1.9) return GOLD;
        return (
          z >= 2.4 &&
          z < 18 &&
          Math.abs(x + bend) < 1 &&
          a < 0.6 &&
          (x + bend > 0 ? '#e8eef4' : STEEL)
        );
      }
      case 'dagger':
        if (z > -1.4 && z < 1.4 && r < 0.9) return 'item';
        if (z >= 1.4 && z < 2.2 && Math.abs(x) < 2 && a < 0.8) return GOLD;
        return z >= 2.2 && z < 8 - Math.abs(x) && Math.abs(x) < 1.2 && a < 0.6 && STEEL;
      case 'axe':
        if (z > -4 && z < 12 && r < 0.9) return WOOD;
        return (
          z > 6 &&
          z < 12.4 &&
          x > 0 &&
          x < 5 &&
          a < 0.9 &&
          Math.abs(z - 9.2) < 1.4 + x * 0.42 &&
          (x > 4 ? '#eef2f6' : STEEL)
        );
      case 'hammer':
        if (z > -4 && z < 9 && r < 0.9) return WOOD;
        return (
          z >= 8 && z < 13 && Math.abs(x) < 4.4 && a < 2.4 && (Math.abs(x) > 3.4 ? 'item' : STEEL)
        );
      case 'gun':
        if (z > -1 && z < 1.2 && x > -2.6 && x < 0.4 && a < 0.8) return WOOD;
        return z >= 0.6 && z < 9 && Math.abs(x) < 1 && a < 0.8 && (z < 4 ? DARK : 'item');
      case 'wand':
        if (z > -2 && z < 7 && r < 0.75) return WHITE;
        return (
          z >= 7 &&
          z < 13 &&
          a < 0.8 &&
          Math.hypot(x, z - 9.8) < 1.8 + Math.max(0, Math.cos(Math.atan2(x, z - 9.8) * 5)) * 1.8 &&
          'item'
        );
      case 'pan':
        if (z > -2.4 && z < 4 && r < 0.9) return DARK;
        return (
          a < 1 &&
          Math.hypot(x, z - 7.6) < 3.8 &&
          (y > 0 && Math.hypot(x, z - 7.6) < 2.8 ? '#5a5f68' : DARK)
        );
      case 'key':
        if (a > 0.8) return null;
        if (Math.abs(Math.hypot(x, z + 2) - 2) < 0.9) return GOLD;
        return (z > 0 && z < 10 && Math.abs(x) < 0.9) ||
          (z > 6.6 && z < 10 && x > 0 && x < 3.2 && Math.floor(z) % 2 === 0)
          ? GOLD
          : null;
      case 'staff': {
        if (z > -12 && z < 12 && r < 0.95) return WOOD;
        if (
          z >= 11 &&
          z < 18.4 &&
          a < 1 &&
          Math.abs(Math.hypot(x, z - 14.6) - 3.2) < 0.8 &&
          !(x > 1 && z > 15)
        )
          return WOOD;
        return egg(x, y, z - 14.8, 1.9, 1.9, 1.9, 2) && 'item';
      }
      case 'spear':
        if (z > -12 && z < 15 && r < 0.9) return WOOD;
        if (z >= 13 && z < 15 && r < 1.6) return 'item';
        return z >= 15 && z < 21 && Math.abs(x) < (21 - z) * 0.42 && a < 0.8 && STEEL;
      case 'scythe':
        if (z > -12 && z < 15 && r < 0.9) return WOOD;
        return (
          x > -1 &&
          x < 11 &&
          a < 0.7 &&
          z < 16 - x * x * 0.05 &&
          z > 12.4 - x * x * 0.045 + x * 0.24 &&
          (z < 13.4 - x * x * 0.045 + x * 0.24 ? '#eef2f6' : 'item')
        );
      case 'broom':
        if (z > -7 && z < 14 && r < 0.9) return WOOD;
        if (z > -8.4 && z <= -7 && r < 1.8) return 'item';
        return z <= -8.4 &&
          z > -13 &&
          Math.hypot(x, y) < 1.6 + (-8.4 - z) * 0.42 &&
          (Math.floor(x + 9) + Math.floor(y + 9)) % 3
          ? '#e0b85a'
          : z <= -8.4 && z > -12.4 && r < 2
            ? '#c49a48'
            : null;
      case 'flag':
        if (z > -12 && z < 18 && r < 0.8) return WOOD;
        if (egg(x, y, z - 18.6, 1.2, 1.2, 1.2, 2)) return GOLD;
        return (
          z > 8.6 &&
          z < 17 &&
          x < 0 &&
          x > -11 &&
          Math.abs(y - Math.sin(x * 0.7) * 0.9) < 0.7 &&
          (z > 15.8 || z < 9.8 ? WHITE : 'item')
        );
      case 'umbrella': {
        if (z > -2 && z < 16 && r < 0.75) return WOOD;
        if (
          z <= -2 &&
          z > -4 &&
          Math.abs(y) < 0.7 &&
          Math.abs(Math.hypot(x - 1.2, z + 2) - 1.4) < 0.7
        )
          return WOOD;
        const top = 17.6 - r * r * 0.055;
        return (
          r < 11 &&
          z < top &&
          z > top - 1.5 &&
          (Math.floor((Math.atan2(y, x) / Math.PI) * 4 + 8) % 2 ? 'item' : WHITE)
        );
      }
      case 'torch':
        if (z > -4 && z < 5 && r < 1) return WOOD;
        return (
          z >= 5 &&
          z < 12 &&
          r < 2.4 - Math.abs(z - 7) * 0.42 &&
          (r < 1 && z < 9 ? '#fff0a0' : z > 9 ? '#ff6a1e' : '#ffa52e')
        );
      case 'flower':
        if (z > -4 && z < 6 && r < 0.7) return '#5f9a4a';
        if (z > 1 && z < 2.6 && x > 0 && x < 3 && a < 0.8) return '#5f9a4a';
        if (egg(x, y, z - 7.4, 1.2, 1.2, 1.2, 2)) return GOLD;
        return (
          Math.hypot(y, z - 7.4) < 2 + Math.max(0, Math.cos(Math.atan2(y, z - 7.4) * 5)) * 1.8 &&
          Math.abs(x) < 1 &&
          'item'
        );
      case 'balloon':
        if (z > -1 && z < 12 && r < 0.6) return '#8a8a92';
        return (
          (egg(x, y, z - 17, 4.4, 4.4, 5.2, 2) &&
            (x > 1 && y < -1 && z > 18.4 && z < 20.4 ? WHITE : 'item')) ||
          (z > 11 && z < 12.6 && r < 1.2 && 'item')
        );
      case 'bow': {
        const c = 3.4 - (z * z) / 26;
        if (Math.abs(z) < 9.6 && a < 0.8 && Math.abs(x - c) < 0.9)
          return Math.abs(z) < 1.6 ? DARK : 'item';
        return Math.abs(z) < 9.4 && a < 0.6 && Math.abs(x + 0.2) < 0.55 && WHITE;
      }
      case 'shield': {
        const k = Math.hypot(y, (z - 0.5) * (z > 0 ? 0.92 : 0.74));
        const at = x - 1.6 + (y * y) / 30;
        if (Math.abs(at) > 0.8 || k > 6.2 || z > 6) return null;
        return k > 5 || z > 4.9
          ? STEEL
          : Math.abs(y) < 0.9 || Math.abs(z - 1) < 0.9
            ? WHITE
            : 'item';
      }
      case 'book':
        if (Math.abs(x) > 1.4 || a > 3 || Math.abs(z - 1) > 3.8) return null;
        if (Math.abs(x) < 0.7)
          return y > 2 ? 'item' : a > 2.6 || Math.abs(z - 1) > 3.4 ? null : WHITE;
        return a < 1 && Math.abs(z - 1) < 1.2 ? GOLD : 'item';
      case 'mug':
        if (z > -2 && z < 2.6 && r < 2) return z > 1.6 && r < 1.4 ? WHITE : 'item';
        if (z >= 2.6 && z < 3.8 && r < 1.9) return WHITE;
        return a < 0.7 && Math.abs(Math.hypot(x - 2.4, z - 0.4) - 1.2) < 0.6 && 'item';
      case 'lantern':
        if (z < 0 && z > -2 && Math.abs(Math.hypot(x, z + 1.4) - 1.2) < 0.6 && a < 0.6) return DARK;
        if ((z <= -2 && z > -3.4) || (z < -7.4 && z > -8.6)) return r < 2.4 && DARK;
        return (
          z <= -3.4 &&
          z >= -7.4 &&
          r < 2 &&
          (Math.abs(Math.abs(x) - Math.abs(y)) < 0.5 && r > 1.5 ? DARK : 'item')
        );
      case 'fish':
        if (egg(x, y, z + 5.6, 1.9, 1.2, 4.6, 2))
          return z > -3 && y > 0 ? DARK : x > 0.6 ? WHITE : 'item';
        return z < -9.4 && z > -12.4 && a < 0.7 && Math.abs(x) < (-9 - z) * 0.9 && 'item';
      case 'orb':
        return (
          egg(x, y, z - 2, 2.9, 2.9, 2.9, 2) &&
          (x > 0 && y < -0.4 && y > -1.8 && z > 3 && z < 4 ? WHITE : 'item')
        );
      case 'mic':
        if (z > -2.6 && z < 1.6 && r < 0.9) return DARK;
        return egg(x, y, z - 2.8, 1.5, 1.5, 1.6, 2) && 'item';
      default:
        return null;
    }
  };

/* ---------- 合起來 ---------- */

export interface Body {
  size: Size;
  head: Part;
  /** 後面垂下來的頭髮 */
  tail: Part | null;
  /** 兩束（雙馬尾、鑽頭） */
  twin: Part | null;
  torso: Part;
  skirt: Part | null;
  upper: Part;
  lower: Part;
  thigh: Part;
  shin: Part;
  shoe: Part;
  back: Part | null;
  cape: Part | null;
  wing: Part | null;
  fur: readonly Part[];
  scarf: Part | null;
  right: Part | null;
  left: Part | null;
}
export function buildBody(look: Look): Body {
  const s = SIZE[look.build];
  const c = look.colors as unknown as Record<string, string>;
  const part = (b: Parameters<typeof buildPart>[0], f: Fill) => buildPart(b, f, c);
  const item = (h: Hold) => (h === 'none' ? null : part([-13, 13, -12, 12, -14, 23], itemFill(h)));
  const arm = (lower: boolean) => part([-4, 4, -4, 4, -9, 3], armFill(look, s, lower));
  const leg = (lower: boolean) => part([-4, 4, -4, 4, -9, 3], legFill(look, s, lower));
  const w = Math.ceil(s.wide) + 5;
  const tail = part([-6, 4, -7, 7, -14, 5], tailFill(look.hair));
  return {
    size: s,
    head: part([-12, 12, -12, 12, -3, 25], headFill(look)),
    tail: hasTail(look.hair) && tail.x.length ? tail : null,
    twin:
      look.hair === 'twin' || look.hair === 'drill'
        ? part([-4, 4, -4, 4, -14, 3], twinFill(look.hair))
        : null,
    torso: part([-w, w, -w, w, -3, s.torso + 3], torsoFill(look, s)),
    skirt: hasSkirt(look) ? part([-w - 3, w + 3, -w - 3, w + 3, -16, 2], skirtFill(look, s)) : null,
    upper: arm(false),
    lower: arm(true),
    thigh: leg(false),
    shin: leg(true),
    shoe: part([-4, 6, -4, 4, 0, 3], shoeFill(look)),
    back: ['pack', 'quiver', 'greatsword', 'guitar', 'shell', 'jet'].includes(look.back)
      ? part([-7, 2, -13, 13, -9, s.torso + 9], backFill(look, s))
      : null,
    cape: look.back === 'cape' ? part([-3, 3, -11, 11, -26, 1], capeFill(s)) : null,
    wing: ['angel', 'devil', 'fairy'].includes(look.back)
      ? part([-1, 1, 0, 14, -9, 12], wingFill(look.back))
      : null,
    fur: ['catTail', 'foxTail', 'dragonTail'].includes(look.back)
      ? [0, 1, 2].map((n) => part([-5, 4, -4, 4, -6, 2], furFill(look.back, n)))
      : [],
    scarf: look.back === 'scarf' ? part([-2, 2, -3, 3, -12, 1], scarfFill) : null,
    right: item(look.right),
    left: item(look.left),
  };
}
