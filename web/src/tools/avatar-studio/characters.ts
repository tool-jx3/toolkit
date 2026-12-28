/** 現成的體型、角色、配色，與隨機抽 */
import {
  type Avatar,
  avatarOf,
  CLOTH_SLOTS,
  type ClothSlot,
  GEAR_KINDS,
  type GearSlot,
  plainAvatar,
} from './avatar';
import type { Figure } from './body';
import { mixHex, tint } from './color';
import { rng } from './craft';
import { BROW_KINDS, EYE_SHAPES, LASHES, NOSES } from './face';
import { AHOGES, BACKS_HAIR, BEARDS, FRONTS, SIDES_HAIR, TAILS } from './strands';
import { IRISES } from './textures';
import type { Outfit } from './wear';

type Deep<T> = {
  [K in keyof T]?: T[K] extends readonly unknown[] ? T[K] : T[K] extends object ? Deep<T[K]> : T[K];
};
type Look = Deep<Avatar>;
const isObject = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && !Array.isArray(v);
function over<T>(base: T, add: unknown): T {
  if (!isObject(add) || !isObject(base)) return (add === undefined ? base : add) as T;
  const out: Record<string, unknown> = { ...base };
  for (const [k, v] of Object.entries(add)) out[k] = over((base as Record<string, unknown>)[k], v);
  return out as T;
}
export const avatarWith = (look: Look, base: Avatar = plainAvatar()): Avatar =>
  avatarOf(over(base, look));

/* ---------- 體型 ---------- */
export interface Build {
  id: string;
  name: string;
  body: Figure;
}
const body = (id: string, name: string, v: Partial<Figure>): Build => ({
  id,
  name,
  body: { ...plainAvatar().body, ...v },
});
export const BUILDS: readonly Build[] = [
  body('girl', '少女', {}),
  body('boy', '少年', {
    height: 168,
    shoulder: 92,
    chest: 94,
    waist: 98,
    hip: 90,
    bust: 0,
    frame: 45,
    limb: 92,
    head: 108,
  }),
  body('lady', '成年女性', {
    height: 168,
    head: 104,
    shoulder: 84,
    bust: 55,
    waist: 90,
    hip: 102,
    leg: 106,
    limb: 90,
  }),
  body('man', '成年男性', {
    height: 180,
    head: 101,
    shoulder: 104,
    chest: 104,
    waist: 102,
    hip: 93,
    bust: 0,
    frame: 85,
    limb: 102,
    hand: 98,
    leg: 105,
  }),
  body('neutral', '中性', {
    height: 170,
    shoulder: 88,
    chest: 92,
    waist: 94,
    hip: 92,
    bust: 5,
    frame: 25,
    limb: 88,
    head: 106,
  }),
  body('strong', '壯碩', {
    height: 188,
    head: 98,
    shoulder: 122,
    chest: 122,
    waist: 112,
    hip: 100,
    bust: 0,
    frame: 100,
    limb: 125,
    hand: 112,
    leg: 102,
  }),
  body('tall', '高挑', {
    height: 178,
    head: 98,
    shoulder: 88,
    bust: 30,
    waist: 88,
    hip: 94,
    leg: 114,
    arm: 102,
    limb: 84,
  }),
  body('kid', '小孩', {
    height: 128,
    head: 132,
    shoulder: 82,
    chest: 92,
    waist: 104,
    hip: 90,
    bust: 0,
    frame: 0,
    leg: 90,
    arm: 92,
    limb: 92,
    hand: 92,
  }),
  body('chibi', 'Q 版', {
    height: 100,
    head: 205,
    shoulder: 78,
    chest: 92,
    waist: 104,
    hip: 92,
    bust: 0,
    frame: 0,
    leg: 70,
    arm: 80,
    limb: 108,
    hand: 104,
  }),
  body('soft', '圓潤', {
    height: 160,
    head: 108,
    shoulder: 92,
    chest: 112,
    waist: 122,
    hip: 118,
    bust: 60,
    frame: 10,
    limb: 114,
  }),
];
const build = (id: string): Figure => (BUILDS.find((b) => b.id === id) as Build).body;

/* ---------- 角色 ---------- */
export interface Sample {
  id: string;
  name: string;
  /** 配哪個姿勢、哪個表情 */
  pose: string;
  mood: string;
  look: Look;
}
const MALE_FACE = {
  eye: 'almond',
  eyeSize: 82,
  eyeHeight: 82,
  lash: 'soft',
  lashSize: 60,
  brow: 'thick',
  blush: 12,
} as const;
const MALE_HEAD = { jaw: 30, chin: 25, cheek: -20 } as const;
export const SAMPLES: readonly Sample[] = [
  {
    id: 'school',
    name: '水手服',
    pose: 'contrapposto',
    mood: 'smile',
    look: {
      hair: { front: 'soft', side: 'thin', back: 'long', backLength: 92 },
      hue: {
        hair: '#4a3b44',
        tip: '#4a3b44',
        brow: '#4a3b44',
        eyeTop: '#3b6fbf',
        eyeLow: '#9adcf2',
      },
      outfit: {
        top: { collar: 'sailor', neck: 'v', fit: 24, sleeveLength: 26 },
        tie: 'bow',
        socks: 'thigh',
        shoes: 'loafer',
      },
      cloth: {
        top: { main: '#fbfaf7', sub: '#2f3f68', trim: '#ffffff' },
        bottom: { main: '#2f3f68' },
        tie: { main: '#c23746', sub: '#c23746' },
        socks: { main: '#262834' },
      },
    },
  },
  {
    id: 'blazer',
    name: '西裝制服',
    pose: 'pockets',
    mood: 'serious',
    look: {
      body: build('boy'),
      head: MALE_HEAD,
      face: MALE_FACE,
      hair: { front: 'side', side: 'none', back: 'short', messy: 45 },
      hue: {
        hair: '#c9a56b',
        tip: '#c9a56b',
        brow: '#8d6d45',
        eyeTop: '#3f7d5b',
        eyeLow: '#a9e0a4',
        skin: '#fbe0cc',
      },
      outfit: {
        top: { collar: 'shirt', front: 'button', sleeve: 'plain', sleeveLength: 100, fit: 24 },
        bottom: { kind: 'pants' },
        outer: { kind: 'blazer', open: 30 },
        tie: 'necktie',
        socks: 'crew',
        shoes: 'loafer',
        waist: 'belt',
      },
      cloth: {
        outer: { main: '#3a4467', trim: '#d9b765' },
        bottom: { main: '#767d8f', pattern: 'check', ink: '#666d80' },
        tie: { main: '#a63344', sub: '#a63344' },
        shoes: { main: '#3a2c2a' },
      },
    },
  },
  {
    id: 'maid',
    name: '女僕',
    pose: 'clasp',
    mood: 'gentle',
    look: {
      hair: { front: 'full', side: 'hime', back: 'none', tail: 'bun' },
      hue: {
        hair: '#6f5a86',
        tip: '#6f5a86',
        brow: '#5b4a70',
        eyeTop: '#7d4fae',
        eyeLow: '#d8a9ea',
      },
      outfit: {
        top: { sleeve: 'puff', sleeveLength: 24, collar: 'round', neck: 'crew', hem: 'frill' },
        bottom: { kind: 'circle', length: 112, hem: 'frill', joined: true },
        waist: 'apron',
        tie: 'bow',
        socks: 'thigh',
        shoes: 'mary',
      },
      cloth: {
        top: { main: '#33303f', sub: '#fdfcf9', trim: '#fdfcf9' },
        waist: { main: '#fdfcf9', sub: '#fdfcf9' },
        tie: { main: '#8b3a5a', sub: '#8b3a5a' },
        socks: { main: '#fbfaf7' },
        shoes: { main: '#2b2733' },
      },
      gear: { hat: { kind: 'maid', a: '#fdfcf9', b: '#fdfcf9' } },
    },
  },
  {
    id: 'witch',
    name: '魔女',
    pose: 'staff-stand',
    mood: 'smug',
    look: {
      body: build('lady'),
      face: { eye: 'cat', lash: 'doll', marks: ['mole-mouth'] },
      hair: { front: 'curtain', side: 'wavy', back: 'curly', backLength: 118, wave: 60 },
      hue: {
        hair: '#e9dff2',
        tip: '#a88bd0',
        fade: 40,
        brow: '#a792bd',
        eyeTop: '#8a3fa8',
        eyeLow: '#f2b2f0',
        lip: '#c9566f',
      },
      outfit: {
        top: { neck: 'square', sleeve: 'bell', sleeveLength: 92, sleeveFit: 60, fit: 14 },
        bottom: { kind: 'mermaid', length: 100, joined: true },
        tie: 'choker',
        waist: 'corset',
        shoes: 'lace',
        socks: 'tights',
      },
      cloth: {
        top: { main: '#3a2c54', sub: '#6d4a93', trim: '#d9b765' },
        waist: { main: '#241c36', sub: '#d9b765' },
        tie: { main: '#241c36', sub: '#241c36' },
        shoes: { main: '#2a2036' },
        socks: { main: '#2c2438' },
      },
      gear: { hat: { kind: 'witch', a: '#3a2c54', b: '#d9b765' }, earring: { kind: 'drop' } },
    },
  },
  {
    id: 'knight',
    name: '騎士',
    pose: 'sword-rest',
    mood: 'serious',
    look: {
      body: build('lady'),
      face: { eye: 'sharp', brow: 'straight' },
      hair: { front: 'side', side: 'thin', back: 'short', tail: 'highpony', tailLength: 110 },
      hue: {
        hair: '#f0cf72',
        tip: '#f0cf72',
        brow: '#b38f44',
        eyeTop: '#2f7f9a',
        eyeLow: '#a5ecec',
      },
      outfit: {
        top: { sleeveLength: 100, fit: 6, sleeve: 'tight', neck: 'high' },
        bottom: { kind: 'tight', length: 80 },
        outer: { kind: 'armor' },
        gloves: 'gauntlet',
        shoes: 'greave',
        socks: 'tights',
      },
      cloth: {
        top: { main: '#3a4a78' },
        bottom: { main: '#3a4a78', sub: '#d9b765' },
        outer: { main: '#cfd6e2', sub: '#3a4a78', trim: '#d9b765' },
        gloves: { main: '#cfd6e2' },
        shoes: { main: '#cfd6e2' },
        socks: { main: '#2c3146' },
      },
    },
  },
  {
    id: 'miko',
    name: '巫女',
    pose: 'attention',
    mood: 'calm',
    look: {
      face: { eye: 'droop', blush: 30 },
      hair: { front: 'full', side: 'hime', back: 'hime', backLength: 130 },
      hue: {
        hair: '#2f2a36',
        tip: '#2f2a36',
        brow: '#2f2a36',
        eyeTop: '#8f3340',
        eyeLow: '#e79a92',
      },
      outfit: {
        top: { collar: 'kimono', neck: 'v', sleeve: 'wide', sleeveLength: 92, fit: 26 },
        bottom: { kind: 'hakama' },
        socks: 'crew',
        shoes: 'geta',
      },
      cloth: {
        top: { main: '#fdfcfa', sub: '#d23b3b', trim: '#d23b3b' },
        bottom: { main: '#d0343a', sub: '#b52830', trim: '#a82a32' },
        socks: { main: '#fbfaf7' },
        shoes: { main: '#8a5a3a' },
      },
      gear: { pin: { kind: 'kanzashi', a: '#e8b84a', b: '#d23b3b' } },
    },
  },
  {
    id: 'idol',
    name: '偶像',
    pose: 'half-peace',
    mood: 'wink',
    look: {
      face: { eye: 'bright', lash: 'long', marks: ['heart'] },
      iris: 'star',
      hair: { front: 'airy', side: 'long', back: 'short', tail: 'twin', tailLength: 116, wave: 30 },
      hue: {
        hair: '#ff9fc2',
        tip: '#8fd3ff',
        fade: 45,
        brow: '#d9789c',
        eyeTop: '#d9447f',
        eyeLow: '#ffd2a8',
        paint: '#ff6f9f',
      },
      outfit: {
        top: { sleeve: 'cap', neck: 'square', fit: 10, hem: 'lace' },
        bottom: { kind: 'tiered', length: 82, flare: 130, joined: true, hem: 'lace' },
        tie: 'bigbow',
        gloves: 'cuffs',
        socks: 'over',
        shoes: 'boots',
        waist: 'backbow',
      },
      cloth: {
        top: { main: '#ffffff', sub: '#ff8fb8', trim: '#ffd9e6', pattern: 'plain' },
        tie: { main: '#ff7fae', sub: '#ff7fae' },
        waist: { main: '#ff7fae', sub: '#ff7fae' },
        gloves: { main: '#ffffff', sub: '#ff8fb8' },
        socks: { main: '#ffffff', trim: '#ff8fb8' },
        shoes: { main: '#ffffff', sub: '#ff8fb8' },
      },
      gear: { pin: { kind: 'twinbow', a: '#ff6f9f', b: '#ffffff' } },
    },
  },
  {
    id: 'detective',
    name: '偵探',
    pose: 'thinking',
    mood: 'serious',
    look: {
      body: build('neutral'),
      face: { eye: 'narrow', eyeSize: 92, lash: 'simple', brow: 'sharp' },
      hair: { front: 'long', side: 'none', back: 'wolf', messy: 50 },
      hue: {
        hair: '#5b5866',
        tip: '#5b5866',
        brow: '#4a4754',
        eyeTop: '#93681f',
        eyeLow: '#f4d583',
      },
      outfit: {
        top: { collar: 'shirt', front: 'button', sleeveLength: 100, fit: 20 },
        bottom: { kind: 'slim' },
        outer: { kind: 'trench', open: 55 },
        tie: 'necktie',
        shoes: 'short',
        gloves: 'short',
      },
      cloth: {
        outer: { main: '#b99a6c', sub: '#a08457', trim: '#8a6f47' },
        bottom: { main: '#383a46' },
        tie: { main: '#4b2f39', sub: '#4b2f39' },
        shoes: { main: '#4a342b' },
        gloves: { main: '#33303a' },
      },
      gear: { hat: { kind: 'newsboy', a: '#a08457', b: '#8a6f47' } },
    },
  },
  {
    id: 'demon',
    name: '小惡魔',
    pose: 'hip-one',
    mood: 'tease',
    look: {
      ear: 'elf',
      face: { eye: 'cat', fang: true, lash: 'heavy' },
      iris: 'cat',
      hair: { front: 'spiky', side: 'long', back: 'short', tail: 'twin', tailLength: 92 },
      hue: {
        hair: '#3a2b3f',
        tip: '#c23b5d',
        fade: 55,
        brow: '#3a2b3f',
        eyeTop: '#c22645',
        eyeLow: '#ff9a8c',
        skin: '#fbe3dc',
      },
      outfit: {
        top: { neck: 'high', sleeve: 'none', fit: 4, front: 'zip' },
        bottom: { kind: 'shorts' },
        outer: { kind: 'bolero' },
        waist: 'chain',
        socks: 'thigh',
        shoes: 'boots',
        gloves: 'fingerless',
      },
      cloth: {
        top: { main: '#2c2433', sub: '#c23b5d', trim: '#c23b5d' },
        bottom: { main: '#2c2433' },
        outer: { main: '#7d2440', sub: '#2c2433', trim: '#e2b64f' },
        waist: { main: '#2c2433', sub: '#2c2433' },
        socks: { main: '#2c2433', trim: '#c23b5d', pattern: 'stripe', ink: '#7d2440' },
        shoes: { main: '#2c2433' },
        gloves: { main: '#2c2433' },
      },
      gear: {
        horns: { kind: 'demon', a: '#3a2b3f' },
        wings: { kind: 'devil', a: '#3a2b3f', b: '#7d2440' },
        tail: { kind: 'devil', a: '#3a2b3f', b: '#c23b5d' },
      },
    },
  },
  {
    id: 'angel',
    name: '天使',
    pose: 'prayer',
    mood: 'gentle',
    look: {
      face: { eye: 'droop', lash: 'long' },
      iris: 'jewel',
      hair: { front: 'soft', side: 'wavy', back: 'long', backLength: 125, wave: 45 },
      hue: {
        hair: '#fbf0d6',
        tip: '#f4d7a0',
        fade: 50,
        brow: '#d9bf8c',
        eyeTop: '#4f8fd9',
        eyeLow: '#d6f2ff',
        skin: '#fdeae0',
      },
      outfit: {
        top: { neck: 'off', sleeve: 'bell', sleeveLength: 88, fit: 14 },
        bottom: { kind: 'long', joined: true },
        waist: 'sash',
        shoes: 'sandal',
        socks: 'none',
      },
      cloth: {
        top: { main: '#ffffff', sub: '#cfe2f6', trim: '#e8c870' },
        waist: { main: '#e8c870', sub: '#cfe2f6' },
        shoes: { main: '#d9b765' },
      },
      gear: { halo: { kind: 'ring' }, wings: { kind: 'angel', a: '#ffffff', b: '#dce7f7' } },
    },
  },
  {
    id: 'cat',
    name: '貓耳帽T',
    pose: 'pockets',
    mood: 'smile',
    look: {
      face: { eye: 'cat', fang: true, marks: ['whiskers'] },
      iris: 'cat',
      hair: { front: 'drop', side: 'thin', back: 'bob', messy: 40 },
      hue: {
        hair: '#8f8a99',
        tip: '#f2eef6',
        fade: 60,
        brow: '#77717f',
        eyeTop: '#a88b1c',
        eyeLow: '#fff09a',
      },
      outfit: {
        top: {
          collar: 'hood',
          sleeveLength: 100,
          fit: 78,
          length: 70,
          tuck: false,
          sleeve: 'plain',
          sleeveFit: 60,
          pocket: true,
          hem: 'plain',
        },
        bottom: { kind: 'shorts' },
        socks: 'over',
        shoes: 'sneaker',
      },
      cloth: {
        top: { main: '#f4b860', sub: '#f4b860', trim: '#fff6e4' },
        bottom: { main: '#46506b' },
        socks: { main: '#ffffff', trim: '#f4b860' },
        shoes: { main: '#ffffff', sub: '#f4b860' },
      },
      gear: {
        ears: { kind: 'cat', a: '#8f8a99', b: '#f5bcb8' },
        tail: { kind: 'cat', a: '#8f8a99' },
      },
    },
  },
  {
    id: 'butler',
    name: '執事',
    pose: 'butler',
    mood: 'gentle',
    look: {
      body: build('man'),
      head: MALE_HEAD,
      face: { ...MALE_FACE, eye: 'narrow', brow: 'arch' },
      hair: { front: 'swept', side: 'none', back: 'neat', messy: 12 },
      hue: {
        hair: '#2e2f3a',
        tip: '#2e2f3a',
        brow: '#2e2f3a',
        eyeTop: '#6f2f3f',
        eyeLow: '#d98f92',
      },
      outfit: {
        top: { collar: 'stand', front: 'button', sleeveLength: 100, fit: 18 },
        bottom: { kind: 'slim' },
        outer: { kind: 'coat', open: 45, fit: 25 },
        tie: 'ribbon',
        gloves: 'short',
        shoes: 'loafer',
      },
      cloth: {
        outer: { main: '#2b2c38', sub: '#20212b', trim: '#c9b277' },
        bottom: { main: '#2b2c38' },
        tie: { main: '#7d2440', sub: '#7d2440' },
        gloves: { main: '#ffffff' },
        shoes: { main: '#1f1d24' },
      },
      gear: { glasses: { kind: 'monocle', a: '#c9b277' } },
    },
  },
  {
    id: 'gothic',
    name: '哥德蘿莉',
    pose: 'curtsy',
    mood: 'empty',
    look: {
      face: { eye: 'doll', lash: 'doll', eyeSize: 112 },
      iris: 'cross',
      hair: { front: 'full', side: 'drill', back: 'long', backLength: 105 },
      hue: {
        hair: '#e8e2ea',
        tip: '#e8e2ea',
        brow: '#b9aebd',
        eyeTop: '#7f1f38',
        eyeLow: '#e0788a',
        skin: '#fdeee9',
        lip: '#b94a5f',
      },
      outfit: {
        top: {
          collar: 'frill',
          neck: 'high',
          sleeve: 'lantern',
          sleeveLength: 96,
          fit: 10,
          hem: 'lace',
        },
        bottom: { kind: 'tiered', length: 108, flare: 140, hem: 'frill', joined: true },
        tie: 'jabot',
        waist: 'corset',
        socks: 'tights',
        shoes: 'mary',
      },
      cloth: {
        top: { main: '#28222e', sub: '#f7f3f5', trim: '#7f1f38' },
        tie: { main: '#7f1f38', sub: '#f7f3f5' },
        waist: { main: '#7f1f38', sub: '#28222e' },
        socks: { main: '#28222e', pattern: 'lace', ink: '#5b4a5f' },
        shoes: { main: '#28222e' },
      },
      gear: {
        hat: { kind: 'headband', a: '#28222e', b: '#7f1f38' },
        pin: { kind: 'rose', a: '#7f1f38', b: '#28222e' },
      },
    },
  },
  {
    id: 'street',
    name: '街頭',
    pose: 'crossed',
    mood: 'disgust',
    look: {
      body: build('boy'),
      head: MALE_HEAD,
      face: { ...MALE_FACE, eye: 'fox', marks: ['plaster'] },
      hair: { front: 'spiky', side: 'none', back: 'under', messy: 70 },
      hue: {
        hair: '#4aa6b8',
        tip: '#d9f2f2',
        fade: 50,
        brow: '#2f7583',
        eyeTop: '#b0561f',
        eyeLow: '#ffc98a',
        skin: '#eec3a2',
      },
      outfit: {
        top: { fit: 88, length: 80, tuck: false, sleeveLength: 40, sleeveFit: 80 },
        bottom: { kind: 'wide' },
        outer: { kind: 'none' },
        socks: 'crew',
        shoes: 'high',
        tie: 'pendant',
      },
      cloth: {
        top: { main: '#2f323d', ink: '#e85a4a', pattern: 'camo' },
        bottom: { main: '#8b8a78' },
        shoes: { main: '#e85a4a', sub: '#ffffff' },
      },
      gear: {
        hat: { kind: 'beanie', a: '#e85a4a', b: '#2f323d' },
        earring: { kind: 'hoop' },
        mask: { kind: 'none' },
      },
    },
  },
  {
    id: 'priest',
    name: '白魔法師',
    pose: 'staff-raise',
    mood: 'happy',
    look: {
      hair: { front: 'center', side: 'braid', back: 'long', backLength: 108 },
      hue: {
        hair: '#a9d49a',
        tip: '#e6f3c0',
        fade: 45,
        brow: '#7fae74',
        eyeTop: '#c06a22',
        eyeLow: '#ffdf8f',
      },
      ear: 'long',
      outfit: {
        top: { sleeveLength: 100, sleeve: 'plain', fit: 10, neck: 'crew' },
        bottom: { kind: 'long' },
        outer: { kind: 'robe', open: 60 },
        tie: 'cross',
        shoes: 'boots',
      },
      cloth: {
        top: { main: '#f4ecdc' },
        bottom: { main: '#f4ecdc', sub: '#d9b765' },
        outer: { main: '#ffffff', sub: '#d8473f', trim: '#d8473f' },
        tie: { main: '#d9b765' },
        shoes: { main: '#a87a4f' },
      },
    },
  },
  {
    id: 'sage',
    name: '老賢者',
    pose: 'staff-stand',
    mood: 'smile',
    look: {
      body: build('man'),
      face: { ...MALE_FACE, eye: 'droop' },
      hair: {
        front: 'back',
        side: 'none',
        back: 'long',
        backLength: 70,
        beard: 'wizard',
        beardLength: 110,
      },
      hue: {
        hair: '#e9ecf2',
        tip: '#c9d0e0',
        fade: 40,
        brow: '#d3d8e3',
        eyeTop: '#3a5f8f',
        eyeLow: '#a9d4f0',
      },
      outfit: {
        top: { sleeve: 'plain', sleeveLength: 100, neck: 'crew', fit: 20 },
        bottom: { kind: 'long' },
        outer: { kind: 'robe', open: 45 },
        waist: 'sash',
        shoes: 'boots',
      },
      cloth: {
        top: { main: '#4a5a86' },
        bottom: { main: '#4a5a86', sub: '#d9b765' },
        outer: { main: '#2f3c66', sub: '#d9b765', trim: '#d9b765' },
        waist: { main: '#d9b765' },
        shoes: { main: '#5a4636' },
      },
    },
  },
  {
    id: 'rogue',
    name: '盜賊',
    pose: 'taunt',
    mood: 'smug',
    look: {
      body: build('neutral'),
      face: { eye: 'fox', marks: ['scar-cheek'], brow: 'sharp' },
      hair: { front: 'long', side: 'thin', back: 'wolf', messy: 65 },
      hue: {
        hair: '#a8433a',
        tip: '#a8433a',
        brow: '#7d2f29',
        eyeTop: '#4b7a2c',
        eyeLow: '#cdeb8a',
        skin: '#f3cdae',
      },
      outfit: {
        top: { sleeve: 'tight', sleeveLength: 100, neck: 'high', fit: 4 },
        bottom: { kind: 'slim' },
        outer: { kind: 'cloak', open: 70 },
        waist: 'pouch',
        gloves: 'fingerless',
        shoes: 'long',
      },
      cloth: {
        top: { main: '#3b3a42' },
        bottom: { main: '#4d463f' },
        outer: { main: '#3f5148', sub: '#334239', trim: '#8a7a52' },
        waist: { main: '#6b4634' },
        gloves: { main: '#33302f' },
        shoes: { main: '#4a3428' },
      },
    },
  },
  {
    id: 'doctor',
    name: '研究員',
    pose: 'notes',
    mood: 'sleepy',
    look: {
      body: build('lady'),
      face: { eye: 'sleepy', lash: 'soft' },
      hair: {
        front: 'airy',
        side: 'long',
        back: 'none',
        tail: 'lowpony',
        messy: 75,
        tailLength: 90,
      },
      hue: {
        hair: '#7c93b8',
        tip: '#7c93b8',
        brow: '#5f7391',
        eyeTop: '#46738a',
        eyeLow: '#bfe6de',
      },
      outfit: {
        top: { neck: 'high', sleeveLength: 100, fit: 22 },
        bottom: { kind: 'tight', length: 104 },
        outer: { kind: 'lab', open: 70, fit: 55 },
        socks: 'tights',
        shoes: 'pumps',
      },
      cloth: {
        top: { main: '#3f4a5c' },
        bottom: { main: '#2f3440' },
        outer: { main: '#fbfcfd', trim: '#d7dee6' },
        socks: { main: '#3a3440' },
        shoes: { main: '#2f2a30' },
      },
      gear: { glasses: { kind: 'half', a: '#3a3440' } },
    },
  },
  {
    id: 'samurai',
    name: '武士',
    pose: 'iai',
    mood: 'serious',
    look: {
      body: build('man'),
      head: MALE_HEAD,
      face: { ...MALE_FACE, eye: 'sharp', brow: 'sharp' },
      hair: {
        front: 'long',
        side: 'none',
        back: 'none',
        tail: 'highpony',
        messy: 45,
        tailLength: 90,
      },
      hue: {
        hair: '#343642',
        tip: '#343642',
        brow: '#343642',
        eyeTop: '#5a4c8a',
        eyeLow: '#b8b0e8',
        skin: '#f4d2b6',
      },
      outfit: {
        top: { collar: 'kimono', neck: 'v', sleeve: 'wide', sleeveLength: 78, fit: 26 },
        bottom: { kind: 'hakama' },
        outer: { kind: 'haori', open: 70 },
        waist: 'sash',
        shoes: 'geta',
        socks: 'crew',
      },
      cloth: {
        top: { main: '#dfe3ea', sub: '#3c4a6d' },
        bottom: { main: '#3a3f52', sub: '#2f3344', trim: '#2f3344' },
        outer: {
          main: '#3c6a8a',
          sub: '#335c78',
          trim: '#ffffff',
          pattern: 'wave',
          ink: '#5e8dac',
        },
        waist: { main: '#a63344', sub: '#a63344' },
        socks: { main: '#ffffff' },
        shoes: { main: '#5a3f30' },
      },
    },
  },
  {
    id: 'ranger',
    name: '精靈遊俠',
    pose: 'bow',
    mood: 'serious',
    look: {
      ear: 'long',
      body: build('tall'),
      face: { eye: 'almond', brow: 'arch' },
      hair: { front: 'center', side: 'braid', back: 'layer', tail: 'halfup' },
      hue: {
        hair: '#f3e2a6',
        tip: '#f3e2a6',
        brow: '#bfa766',
        eyeTop: '#2f8a62',
        eyeLow: '#b8f0c0',
      },
      outfit: {
        top: {
          sleeve: 'plain',
          sleeveLength: 96,
          front: 'lace',
          neck: 'v',
          fit: 14,
          tuck: false,
          length: 72,
        },
        bottom: { kind: 'slim' },
        outer: { kind: 'cape' },
        waist: 'belt',
        gloves: 'fingerless',
        shoes: 'long',
      },
      cloth: {
        top: { main: '#e9ddc0', sub: '#7a5a3a' },
        bottom: { main: '#6d5a44' },
        outer: { main: '#4f7a52', sub: '#446a47', trim: '#d9b765' },
        waist: { main: '#7a5a3a' },
        gloves: { main: '#7a5a3a' },
        shoes: { main: '#7a5a3a' },
      },
      gear: { hat: { kind: 'none' }, pin: { kind: 'feather', a: '#4f7a52', b: '#d9b765' } },
    },
  },
  {
    id: 'courier',
    name: '夜行信使',
    pose: 'hip-one',
    mood: 'smile',
    look: {
      face: { eye: 'almond', lash: 'ink', lashSize: 105, eyeSize: 104, iris: 108, eyeTilt: 14 },
      iris: 'layer',
      gleam: 'star',
      shine: { kind: 'cut', power: 55 },
      hair: { front: 'soft', side: 'long', back: 'layer', backLength: 82, messy: 34, volume: 108 },
      hue: {
        hair: '#b2593a',
        tip: '#e39a5c',
        fade: 30,
        brow: '#7d3d2b',
        eyeTop: '#14706c',
        eyeLow: '#8ff0cf',
        suit: '#2c3036',
      },
      outfit: {
        top: { sleeve: 'none', neck: 'high', fit: 0, hem: 'plain' },
        bottom: { kind: 'shorts', length: 62 },
        outer: { kind: 'drop', open: 62, length: 104, fit: 45 },
        socks: 'tights',
        shoes: 'lace',
        gloves: 'fingerless',
        waist: 'utility',
        kit: ['badge', 'cords', 'strap', 'knees'],
      },
      cloth: {
        top: { main: '#2c3036', sub: '#2c3036', trim: '#454b54' },
        bottom: { main: '#434a3f', sub: '#393f36', trim: '#5b6455' },
        outer: { main: '#d8c7a3', sub: '#8d7a58', trim: '#3f7d73' },
        socks: { main: '#25272e' },
        shoes: { main: '#3a322d', sub: '#24201e', trim: '#5fd3b4' },
        gloves: { main: '#2c3036', sub: '#2c3036' },
        waist: { main: '#2b2e33', sub: '#5fd3b4', trim: '#6d6a5e' },
        kit: { main: '#2b2e33', sub: '#3f7d73', trim: '#5fd3b4' },
      },
      gear: { hat: { kind: 'headphones', a: '#2b2e33', b: '#5fd3b4' } },
    },
  },
  {
    id: 'mecha',
    name: '機械少女',
    pose: 'float',
    mood: 'empty',
    look: {
      ear: 'none',
      face: { eye: 'stern', blush: 0, marks: ['stripe'] },
      iris: 'ring',
      hair: { front: 'full', side: 'hime', back: 'long', backLength: 120, lock: 130, messy: 5 },
      hue: {
        hair: '#dfe7f0',
        tip: '#59d0e8',
        fade: 55,
        brow: '#9fb0c2',
        eyeTop: '#1f9fbf',
        eyeLow: '#a8ffff',
        paint: '#38c6e0',
        skin: '#fbe9e4',
        metal: '#9fb2c8',
      },
      outfit: {
        top: { neck: 'high', sleeve: 'tight', sleeveLength: 60, fit: 0, front: 'zip' },
        bottom: { kind: 'tight', length: 60, joined: true },
        outer: { kind: 'none' },
        waist: 'wide',
        gloves: 'gauntlet',
        shoes: 'greave',
        socks: 'thigh',
      },
      cloth: {
        top: { main: '#f2f5f9', sub: '#38c6e0', trim: '#38c6e0' },
        waist: { main: '#38465c', sub: '#38c6e0' },
        gloves: { main: '#dfe7f0' },
        shoes: { main: '#dfe7f0' },
        socks: { main: '#38465c', trim: '#38c6e0' },
      },
      gear: {
        hat: { kind: 'headphones', a: '#dfe7f0', b: '#38c6e0' },
        halo: { kind: 'gear', a: '#7fe6f5' },
        wings: { kind: 'mecha', a: '#dfe7f0', b: '#38c6e0' },
      },
    },
  },
  {
    id: 'dragon',
    name: '龍裔',
    pose: 'hero',
    mood: 'serious',
    look: {
      body: build('strong'),
      head: { ...MALE_HEAD, jaw: 45 },
      face: { ...MALE_FACE, eye: 'stern', brow: 'thick', fang: true, marks: ['scar-eye'] },
      iris: 'cat',
      ear: 'elf',
      hair: { front: 'back', side: 'none', back: 'spiky', backLength: 125, messy: 60 },
      hue: {
        hair: '#8a2f2c',
        tip: '#e08a3a',
        fade: 50,
        brow: '#5a211f',
        eyeTop: '#d9881f',
        eyeLow: '#fff08a',
        skin: '#d9a283',
      },
      outfit: {
        top: { sleeve: 'none', neck: 'deep', fit: 8 },
        bottom: { kind: 'sarouel' },
        outer: { kind: 'vest' },
        waist: 'sash',
        gloves: 'cuffs',
        shoes: 'boots',
      },
      cloth: {
        top: { main: '#3a2a2c' },
        bottom: { main: '#4a3b3a' },
        outer: { main: '#8a2f2c', trim: '#e2b64f', pattern: 'scale', ink: '#a8433a' },
        waist: { main: '#e2b64f', sub: '#8a2f2c' },
        gloves: { main: '#e2b64f' },
        shoes: { main: '#3a2a2c' },
      },
      gear: {
        horns: { kind: 'dragon', a: '#3a2a2c' },
        tail: { kind: 'dragon', a: '#8a2f2c', b: '#e2b64f' },
        wings: { kind: 'dragon', a: '#8a2f2c', b: '#e08a3a' },
      },
    },
  },
  {
    id: 'kid',
    name: '小朋友',
    pose: 'jump-joy',
    mood: 'laugh',
    look: {
      body: build('kid'),
      face: { eye: 'round', eyeSize: 112, blush: 60 },
      hair: { front: 'short', side: 'none', back: 'bob', tail: 'none', ahoge: 'one' },
      hue: {
        hair: '#c98246',
        tip: '#c98246',
        brow: '#a0622f',
        eyeTop: '#5a7a2a',
        eyeLow: '#d8ee8f',
        blush: '#ff7f6f',
      },
      outfit: {
        top: { fit: 60, sleeveLength: 34, collar: 'round', tuck: true },
        bottom: { kind: 'shorts' },
        tie: 'scarf',
        socks: 'crew',
        shoes: 'sneaker',
      },
      cloth: {
        top: { main: '#ffffff', sub: '#ffd166', pattern: 'stripe', ink: '#ef6f5a' },
        bottom: { main: '#3f6fa8' },
        tie: { main: '#ffd166', sub: '#ffd166' },
        shoes: { main: '#ef6f5a', sub: '#ffffff' },
      },
      gear: { hat: { kind: 'cap', a: '#ffd166', b: '#ef6f5a' } },
    },
  },
  {
    id: 'fox',
    name: '狐仙',
    pose: 'half-hush',
    mood: 'smug',
    look: {
      body: build('lady'),
      face: { eye: 'fox', shadow: 60, marks: ['fang-paint'], lash: 'heavy' },
      hair: { front: 'center', side: 'hime', back: 'hime', backLength: 145 },
      hue: {
        hair: '#fbf7f0',
        tip: '#f0b27a',
        fade: 60,
        brow: '#cdb8a2',
        eyeTop: '#c9731f',
        eyeLow: '#ffe58a',
        lip: '#d23b4a',
        paint: '#d23b4a',
      },
      outfit: {
        top: { collar: 'kimono', neck: 'off', sleeve: 'wide', sleeveLength: 90, fit: 26 },
        bottom: { kind: 'long', joined: true },
        waist: 'obi',
        shoes: 'geta',
        socks: 'crew',
      },
      cloth: {
        top: {
          main: '#8f2436',
          sub: '#f7d9a0',
          trim: '#f7d9a0',
          pattern: 'flower',
          ink: '#d9835a',
        },
        waist: { main: '#2f2a3a', sub: '#e2b64f' },
        shoes: { main: '#2f2a3a' },
        socks: { main: '#ffffff' },
      },
      gear: {
        ears: { kind: 'fox', a: '#fbf7f0', b: '#f5bcb8' },
        tail: { kind: 'nine', a: '#fbf7f0', b: '#f0b27a' },
        mask: { kind: 'none' },
        pin: { kind: 'kanzashi', a: '#e2b64f', b: '#d23b4a' },
      },
    },
  },
  {
    id: 'chibi',
    name: 'Q 版雨天',
    pose: 'half-wave',
    mood: 'happy',
    look: {
      body: build('chibi'),
      face: { eye: 'doll', eyeSize: 118 },
      hair: { front: 'soft', side: 'short', back: 'flip', tail: 'twobun' },
      hue: {
        hair: '#5a7fb8',
        tip: '#a6d4f2',
        fade: 40,
        brow: '#48699b',
        eyeTop: '#3a66c0',
        eyeLow: '#c8ecff',
      },
      outfit: {
        top: { fit: 40, sleeveLength: 60 },
        bottom: { kind: 'bubble' },
        outer: { kind: 'hoodie', open: 25, fit: 60 },
        shoes: 'boots',
        socks: 'high',
      },
      cloth: {
        top: { main: '#ffffff' },
        bottom: { main: '#ffd766' },
        outer: { main: '#ffd766', trim: '#ffffff' },
        shoes: { main: '#ffcb3d' },
        socks: { main: '#ffffff' },
      },
    },
  },
];
export const sampleAvatar = (id: string): Avatar => {
  const s = SAMPLES.find((v) => v.id === id) ?? (SAMPLES[0] as Sample);
  return avatarWith({ ...s.look, name: '' });
};

/* ---------- 配色 ---------- */
export const SKINS = [
  '#fdeee6',
  '#fde3d3',
  '#f9d3b8',
  '#eec3a2',
  '#dba27c',
  '#b87b57',
  '#8a573c',
  '#5f3a2a',
  '#e6dcef',
  '#cfe0c6',
  '#b9d3e6',
  '#e7a5a0',
] as const;
export const HAIR_HUES = [
  '#2f2a36',
  '#4a3b44',
  '#6b4a3a',
  '#8a6a5a',
  '#c98246',
  '#f0cf72',
  '#fbf0d6',
  '#e8e2ea',
  '#8f8a99',
  '#a8433a',
  '#ff9fc2',
  '#b98fd6',
  '#6f5a86',
  '#5a7fb8',
  '#4aa6b8',
  '#a9d49a',
] as const;
export const EYE_HUES: readonly (readonly [string, string])[] = [
  ['#3b6fbf', '#9adcf2'],
  ['#1f9fbf', '#a8ffff'],
  ['#2f8a62', '#b8f0c0'],
  ['#5a7a2a', '#d8ee8f'],
  ['#a88b1c', '#fff09a'],
  ['#c06a22', '#ffdf8f'],
  ['#8f3340', '#e79a92'],
  ['#c22645', '#ff9a8c'],
  ['#d9447f', '#ffc4d6'],
  ['#7d4fae', '#d8a9ea'],
  ['#4a3b34', '#b08a6c'],
  ['#5f6675', '#d5dbe6'],
];
export interface Palette {
  id: string;
  name: string;
  /** 主色、深色、點綴、淺色 */
  colors: readonly [main: string, deep: string, accent: string, light: string];
}
export const PALETTES: readonly Palette[] = [
  { id: 'navy', name: '藍白制服', colors: ['#33466f', '#262834', '#c23746', '#fbfaf7'] },
  { id: 'rose', name: '玫瑰', colors: ['#c2556e', '#5a2a3a', '#f2c9b8', '#fff4ee'] },
  { id: 'forest', name: '森林', colors: ['#4f7a52', '#4a3b2c', '#d9b765', '#efe6cf'] },
  { id: 'night', name: '夜色', colors: ['#2b2c38', '#1f1d26', '#8b6fc0', '#dcd8e6'] },
  { id: 'candy', name: '糖果', colors: ['#ff9fc2', '#7a5a9a', '#8fd3ff', '#fffaf2'] },
  { id: 'sunny', name: '晴天', colors: ['#f4b860', '#46506b', '#ef6f5a', '#fff8ea'] },
  { id: 'mint', name: '薄荷', colors: ['#8fcfc0', '#3f5a62', '#f29f8a', '#fbfffb'] },
  { id: 'wine', name: '酒紅與金', colors: ['#7d2440', '#2c2433', '#e2b64f', '#f4ecdc'] },
  { id: 'mono', name: '黑白灰', colors: ['#5c606c', '#26272d', '#a9adb8', '#f7f8fa'] },
  { id: 'cyber', name: '電子', colors: ['#38465c', '#1c2230', '#38c6e0', '#eaf2f8'] },
  { id: 'autumn', name: '秋葉', colors: ['#a8633a', '#4a342b', '#d9a441', '#f4e6cf'] },
  { id: 'sakura', name: '櫻花', colors: ['#e8a9b8', '#6d4a5a', '#b9343f', '#fffafa'] },
];
/** 全身換一套顏色：哪一件用哪一色是固定的，配起來才不會亂 */
export function wearPalette(a: Avatar, p: Palette): void {
  const [main, deep, accent, light] = p.colors;
  const put = (s: ClothSlot, m: string, sub: string, trim: string) => {
    const c = a.cloth[s];
    c.main = m;
    c.sub = sub;
    c.trim = trim;
    c.ink = mixHex(m, m === light ? main : light, 0.35);
  };
  const joined = a.outfit.bottom.joined;
  put('top', joined ? main : light, joined ? light : main, joined ? light : accent);
  put('bottom', main, tint(main, 0.86), light);
  put('outer', deep, main, accent);
  put('socks', a.outfit.bottom.kind === 'none' ? main : deep, deep, light);
  put('shoes', tint(deep, 0.9), accent, light);
  put('gloves', light, main, accent);
  put('tie', accent, accent, light);
  put('waist', deep, accent, light);
  a.gear.hat.a = main;
  a.gear.hat.b = accent;
  a.gear.pin.a = accent;
  a.gear.pin.b = light;
}

/* ---------- 隨機 ---------- */
export type RollPart = 'all' | 'face' | 'hair' | 'wear' | 'color';
export function roll(seed: number, a: Avatar, part: RollPart): Avatar {
  const r = rng(seed);
  const pick = <T>(l: readonly T[]): T => l[Math.floor(r() * l.length)] as T;
  const range = (lo: number, hi: number) => Math.round(lo + (hi - lo) * r());
  const out = structuredClone(a);
  /* 換一個髮型、一身衣服：載入的先拿下來，不然看不到換了什麼 */
  if (part === 'all' || part === 'hair') out.own.hair = null;
  if (part === 'all' || part === 'wear') out.own.wear = [];
  if (part === 'all') {
    const b = pick(
      BUILDS.filter((v) => !['strong', 'chibi', 'kid', 'soft'].includes(v.id) || r() < 0.4),
    );
    out.body = { ...b.body };
    out.ear = r() < 0.75 ? 'human' : pick(['elf', 'long'] as const);
    out.hue.skin = r() < 0.75 ? pick(SKINS.slice(0, 5)) : pick(SKINS);
  }
  const firm = out.body.frame >= 60;
  if (part === 'all' || part === 'face') {
    out.head = {
      ...out.head,
      width: range(-25, 25),
      cheek: range(-30, 35),
      jaw: firm ? range(5, 45) : range(-35, 15),
      chin: firm ? range(0, 30) : range(-25, 20),
    };
    Object.assign(out.face, {
      eye: pick(
        firm ? (['almond', 'sharp', 'narrow', 'stern', 'fox', 'half'] as const) : EYE_SHAPES,
      ),
      eyeSize: firm ? range(74, 92) : range(90, 116),
      eyeHeight: range(88, 110),
      eyeGap: range(-25, 25),
      eyeTilt: range(-35, 35),
      iris: range(90, 112),
      lash: firm ? pick(['simple', 'soft'] as const) : pick(LASHES),
      lashSize: firm ? range(40, 80) : range(80, 130),
      brow: pick(BROW_KINDS),
      browSize: range(80, 125),
      nose: pick(NOSES.filter((n) => n !== 'none')),
      blush: firm ? range(0, 20) : range(15, 60),
      fang: r() < 0.12,
      marks:
        r() < 0.25
          ? [pick(['mole-eye', 'mole-mouth', 'freckles', 'star', 'scar-cheek', 'plaster'] as const)]
          : [],
    });
    out.iris = r() < 0.55 ? 'clear' : pick(IRISES);
    const [t, l] = pick(EYE_HUES);
    out.hue.eyeTop = t;
    out.hue.eyeLow = l;
    if (r() < 0.06) [out.hue.oddTop, out.hue.oddLow] = pick(EYE_HUES) as [string, string];
    else out.hue.oddTop = out.hue.oddLow = '';
  }
  if (part === 'all' || part === 'hair') {
    out.edits = {};
    out.extra = [];
    const tail = firm
      ? r() < 0.85
        ? 'none'
        : pick(['lowpony', 'highpony'] as const)
      : r() < 0.5
        ? 'none'
        : pick(TAILS);
    out.hair = {
      ...out.hair,
      front: pick(FRONTS.filter((f) => f !== 'none')),
      side: firm ? 'none' : pick(SIDES_HAIR),
      back:
        tail !== 'none' && tail !== 'halfup'
          ? pick(['short', 'neat', 'none'] as const)
          : pick(
              firm
                ? (['short', 'neat', 'wolf', 'under', 'spiky', 'layer'] as const)
                : BACKS_HAIR.filter((b) => b !== 'none' && b !== 'under'),
            ),
      tail,
      ahoge: r() < 0.8 ? 'none' : pick(AHOGES),
      frontLength: range(88, 112),
      sideLength: range(80, 130),
      backLength: range(75, 130),
      tailLength: range(80, 125),
      volume: range(92, 118),
      lock: range(80, 125),
      wave: r() < 0.7 ? 0 : range(20, 70),
      messy: range(5, 60),
      part: range(-40, 40),
      seed: Math.floor(r() * 1e8) + 1,
      beard: firm && r() < 0.22 ? pick(BEARDS) : 'none',
    };
    const h = pick(HAIR_HUES);
    out.hue.hair = h;
    out.hue.tip = r() < 0.7 ? h : mixHex(pick(HAIR_HUES), h, 0.2);
    out.hue.brow = tint(h, 0.8);
  }
  if (part === 'all' || part === 'wear') {
    /* 整套從範例借，再換一兩件：亂數拼的衣服通常不能看 */
    const from = sampleAvatar(pick(SAMPLES).id);
    const o: Outfit = structuredClone(from.outfit);
    if (r() < 0.45) o.outer = { ...sampleAvatar(pick(SAMPLES).id).outfit.outer };
    if (r() < 0.5) o.shoes = sampleAvatar(pick(SAMPLES).id).outfit.shoes;
    if (r() < 0.5) o.tie = sampleAvatar(pick(SAMPLES).id).outfit.tie;
    out.outfit = o;
    for (const s of Object.keys(GEAR_KINDS) as GearSlot[]) {
      out.gear[s] = {
        ...from.gear[s],
        kind: from.gear[s].kind !== 'none' && r() < 0.8 ? from.gear[s].kind : 'none',
      };
    }
    if (r() < 0.25) out.gear.glasses.kind = pick(['round', 'square', 'half', 'oval'] as const);
    if (r() < 0.2) out.gear.pin.kind = pick(GEAR_KINDS.pin);
    for (const s of CLOTH_SLOTS) out.cloth[s] = { ...from.cloth[s] };
  }
  if (part === 'color' || (part !== 'face' && part !== 'hair' && r() < 0.7))
    wearPalette(out, pick(PALETTES));
  if (part === 'all') out.name = '';
  return avatarOf(out);
}
