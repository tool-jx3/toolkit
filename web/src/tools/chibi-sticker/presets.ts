/** 表情範本。配色與範例角色在 `@/core/chibi/cast` */
import type { Caption, Prop } from '@/core/chibi/character';
import type { MotionId } from '@/core/chibi/motion';
import type { Mood, PoseId, PropId } from '@/core/chibi/parts';
import type { Frame, FrameId } from './model';

/** 小東西：種類、位置、大小 */
type P = readonly [PropId, number, number, number, Partial<Prop>?];
export interface Template {
  name: string;
  mood: Partial<Mood>;
  pose?: PoseId;
  flip?: boolean;
  frame?: FrameId;
  at?: Partial<Frame>;
  props?: readonly P[];
  caption?: Partial<Caption>;
  motion?: MotionId;
}
export const TEMPLATES: readonly Template[] = [
  { name: '發呆', mood: {}, frame: 'close', at: { turn: 22 } },
  {
    name: '開心',
    mood: { eyeL: 'happy', eyeR: 'happy', mouth: 'laugh', brow: 'arc' },
    pose: 'cheer',
    props: [
      ['flower', 84, 120, 110],
      ['flower', 566, 92, 84],
    ],
    motion: 'bounce',
  },
  {
    name: '大笑',
    mood: { eyeL: 'squeeze', eyeR: 'squeeze', mouth: 'laugh', brow: 'worried', marks: ['tear'] },
    frame: 'close',
    caption: { text: '哈哈哈', y: 92, size: 96, rotate: -6, color: '#ff9a3c' },
    motion: 'squash',
  },
  {
    name: '大哭',
    mood: { eyeL: 'squeeze', eyeR: 'squeeze', mouth: 'cry', brow: 'worried', marks: ['stream'] },
    frame: 'close',
    props: [['drops', 566, 96, 130]],
    motion: 'shake',
  },
  {
    name: '泫然欲泣',
    mood: { eyeL: 'teary', eyeR: 'teary', mouth: 'wavy', brow: 'worried', blush: 'both' },
    pose: 'pray',
    motion: 'breathe',
  },
  {
    name: '生氣',
    mood: { eyeL: 'glare', eyeR: 'glare', mouth: 'frown', brow: 'angry' },
    pose: 'hips',
    props: [
      ['anger', 530, 108, 130],
      ['puff', 80, 170, 100],
    ],
    motion: 'nod',
  },
  {
    name: '暴怒',
    mood: { eyeL: 'white', eyeR: 'white', mouth: 'shout', brow: 'angry', blush: 'heavy' },
    frame: 'close',
    props: [
      ['anger', 552, 90, 150],
      ['fire', 84, 110, 140],
    ],
    motion: 'shake',
  },
  {
    name: '驚訝',
    mood: { eyeL: 'wide', eyeR: 'wide', mouth: 'gasp', brow: 'arc', blush: 'none' },
    props: [['both', 546, 110, 160]],
    motion: 'zoom',
  },
  {
    name: '害羞',
    mood: { eyeL: 'open', eyeR: 'open', mouth: 'wavy', brow: 'worried', blush: 'heavy' },
    pose: 'cheeks',
    props: [['heart', 550, 110, 90]],
    motion: 'sway',
  },
  {
    name: '心動',
    mood: { eyeL: 'heart', eyeR: 'heart', mouth: 'open', brow: 'arc', blush: 'both' },
    pose: 'cheeks',
    props: [
      ['heart', 92, 130, 110, { rotate: -16 }],
      ['heart', 560, 100, 80, { rotate: 14 }],
    ],
    motion: 'zoom',
  },
  {
    name: '閃亮',
    mood: { eyeL: 'sparkle', eyeR: 'sparkle', mouth: 'open', brow: 'arc' },
    pose: 'fists',
    props: [
      ['sparkle', 92, 110, 120],
      ['sparkle', 560, 150, 90],
    ],
    motion: 'bounce',
  },
  {
    name: '得意',
    mood: { eyeL: 'closed', eyeR: 'closed', mouth: 'smirk', brow: 'angry' },
    pose: 'hips',
    props: [['sparkle', 540, 120, 110]],
    motion: 'sway',
  },
  {
    name: '壞笑',
    mood: { eyeL: 'half', eyeR: 'half', mouth: 'grin', brow: 'up', marks: ['shadow'] },
    frame: 'close',
    motion: 'breathe',
  },
  {
    name: '無言',
    mood: { eyeL: 'half', eyeR: 'half', mouth: 'flat', brow: 'flat', blush: 'none' },
    props: [['dots', 530, 110, 130]],
    motion: 'none',
  },
  {
    name: '冒冷汗',
    mood: { eyeL: 'dot', eyeR: 'dot', mouth: 'zigzag', brow: 'worried', blush: 'none' },
    props: [
      ['sweat', 548, 150, 130],
      ['sweat', 86, 190, 90],
    ],
    motion: 'shake',
  },
  {
    name: '臉色發青',
    mood: {
      eyeL: 'wide',
      eyeR: 'wide',
      mouth: 'zigzag',
      brow: 'worried',
      blush: 'none',
      marks: ['gloom'],
    },
    frame: 'close',
    motion: 'shake',
  },
  {
    name: '想睡',
    mood: { eyeL: 'sleepy', eyeR: 'sleepy', mouth: 'o', brow: 'flat' },
    props: [['zzz', 540, 110, 130]],
    motion: 'float',
  },
  {
    name: '晚安',
    mood: { eyeL: 'closed', eyeR: 'closed', mouth: 'drool', brow: 'soft' },
    at: { tilt: 12 },
    props: [['zzz', 548, 96, 140]],
    caption: { text: '晚安', color: '#7f9bff' },
    motion: 'breathe',
  },
  {
    name: '暈頭轉向',
    mood: { eyeL: 'spiral', eyeR: 'spiral', mouth: 'wavy', brow: 'worried' },
    props: [
      ['swirl', 90, 116, 110],
      ['star', 548, 110, 90],
    ],
    motion: 'sway',
  },
  {
    name: '靈魂出竅',
    mood: {
      eyeL: 'white',
      eyeR: 'white',
      mouth: 'o',
      brow: 'worried',
      blush: 'none',
      marks: ['soul'],
    },
    props: [['ghost', 552, 120, 130]],
    motion: 'float',
  },
  {
    name: '失去光彩',
    mood: {
      eyeL: 'dead',
      eyeR: 'dead',
      mouth: 'flat',
      brow: 'none',
      blush: 'none',
      marks: ['gloom'],
    },
    frame: 'close',
    motion: 'none',
  },
  {
    name: '疑問',
    mood: { eyeL: 'open', eyeR: 'open', mouth: 'o', brow: 'up' },
    pose: 'think',
    at: { tilt: 10 },
    props: [['question', 548, 116, 150, { rotate: 12 }]],
    motion: 'tilt',
  },
  {
    name: '靈光一閃',
    mood: { eyeL: 'sparkle', eyeR: 'sparkle', mouth: 'open', brow: 'arc' },
    pose: 'point',
    props: [['bulb', 548, 96, 140]],
    motion: 'bounce',
  },
  {
    name: '眨眼',
    mood: { eyeL: 'open', eyeR: 'squeeze', mouth: 'tongue', brow: 'arc' },
    pose: 'peace',
    props: [['star', 96, 120, 110]],
    motion: 'sway',
  },
  {
    name: '鬧彆扭',
    mood: { eyeL: 'line', eyeR: 'line', mouth: 'puff', brow: 'angry', blush: 'both' },
    pose: 'crossed',
    props: [['puff', 548, 140, 110]],
    motion: 'nod',
  },
  {
    name: '親一個',
    mood: { eyeL: 'closed', eyeR: 'closed', mouth: 'kiss', brow: 'soft', blush: 'both' },
    props: [['heart', 540, 150, 110]],
    motion: 'float',
  },
  {
    name: '打招呼',
    mood: { eyeL: 'open', eyeR: 'open', mouth: 'open', brow: 'arc' },
    pose: 'wave',
    caption: { text: '你好呀', color: '#4aa8ff' },
    motion: 'sway',
  },
  {
    name: '收到',
    mood: { eyeL: 'open', eyeR: 'open', mouth: 'smile', brow: 'angry' },
    pose: 'salute',
    caption: { text: '收到！', color: '#4cb06a' },
    motion: 'nod',
  },
  {
    name: '謝謝',
    mood: { eyeL: 'happy', eyeR: 'happy', mouth: 'smile', brow: 'soft', blush: 'both' },
    pose: 'pray',
    caption: { text: '謝謝', color: '#ff7da0' },
    motion: 'nod',
  },
  {
    name: '讚',
    mood: { eyeL: 'open', eyeR: 'squeeze', mouth: 'grin', brow: 'arc' },
    pose: 'thumb',
    caption: { text: '讚啦', color: '#ff9a3c' },
    motion: 'squash',
  },
  {
    name: '不行',
    mood: { eyeL: 'line', eyeR: 'line', mouth: 'frown', brow: 'angry' },
    pose: 'stop',
    caption: { text: '不行！', color: '#f0475b' },
    motion: 'shake',
  },
  {
    name: '加油',
    mood: { eyeL: 'sparkle', eyeR: 'sparkle', mouth: 'shout', brow: 'angry' },
    pose: 'fists',
    props: [
      ['fire', 90, 110, 120],
      ['fire', 552, 110, 120],
    ],
    caption: { text: '加油！', color: '#ff7a3c' },
    motion: 'bounce',
  },
  {
    name: '喝茶',
    mood: { eyeL: 'closed', eyeR: 'closed', mouth: 'smile', brow: 'soft' },
    pose: 'cup',
    props: [['note', 540, 130, 100]],
    motion: 'breathe',
  },
  {
    name: '偷看',
    mood: { eyeL: 'open', eyeR: 'open', mouth: 'none', brow: 'soft' },
    frame: 'close',
    at: { y: 520 },
    motion: 'peek',
  },
  /* 跑團 */
  {
    name: '大成功',
    mood: { eyeL: 'star', eyeR: 'star', mouth: 'laugh', brow: 'arc', blush: 'both' },
    pose: 'cheer',
    frame: 'bust',
    props: [
      ['sparkle', 80, 110, 120],
      ['d20', 560, 110, 130, { rotate: 14 }],
    ],
    caption: { text: '大成功！', color: '#ffb02e', size: 96 },
    motion: 'bounce',
  },
  {
    name: '大失敗',
    mood: { eyeL: 'x', eyeR: 'x', mouth: 'cry', brow: 'worried', blush: 'none', marks: ['gloom'] },
    props: [
      ['skull', 550, 110, 130, { rotate: 12 }],
      ['drops', 84, 110, 120],
    ],
    caption: { text: '大失敗', color: '#7f63c4', size: 96 },
    motion: 'shake',
  },
  {
    name: '擲骰',
    mood: { eyeL: 'open', eyeR: 'open', mouth: 'cat', brow: 'angry' },
    pose: 'dice',
    frame: 'bust',
    caption: { text: '看我的', color: '#9b7bff' },
    motion: 'bounce',
  },
  {
    name: '拜託骰子',
    mood: { eyeL: 'squeeze', eyeR: 'squeeze', mouth: 'wavy', brow: 'worried' },
    pose: 'pray',
    props: [
      ['d20', 96, 120, 130, { rotate: -14 }],
      ['sweat', 552, 150, 110],
    ],
    caption: { text: '求過！', color: '#58a6ff' },
    motion: 'shake',
  },
  {
    name: '理智檢定',
    mood: {
      eyeL: 'spiral',
      eyeR: 'wide',
      mouth: 'zigzag',
      brow: 'worried',
      blush: 'none',
      marks: ['gloom'],
    },
    pose: 'cheeks',
    caption: { text: 'SAN 值檢定', color: '#8f7bd6', size: 78 },
    motion: 'shake',
  },
  {
    name: '翻規則書',
    mood: { eyeL: 'half', eyeR: 'half', mouth: 'pout', brow: 'flat' },
    pose: 'book',
    frame: 'bust',
    props: [['question', 540, 130, 120]],
    motion: 'nod',
  },
  {
    name: '調查',
    mood: { eyeL: 'open', eyeR: 'open', mouth: 'o', brow: 'up' },
    pose: 'loupe',
    frame: 'bust',
    props: [['bang', 92, 130, 130]],
    motion: 'sway',
  },
  {
    name: '探索',
    mood: { eyeL: 'wide', eyeR: 'wide', mouth: 'wavy', brow: 'worried' },
    pose: 'light',
    frame: 'bust',
    props: [['sweat', 90, 150, 110]],
    motion: 'shake',
  },
  {
    name: '可疑',
    mood: { eyeL: 'half', eyeR: 'half', mouth: 'smirk', brow: 'up', marks: ['shadow'] },
    pose: 'knife',
    frame: 'bust',
    caption: { text: '不是我', color: '#f0475b' },
    motion: 'breathe',
  },
  {
    name: '撕卡',
    mood: {
      eyeL: 'white',
      eyeR: 'white',
      mouth: 'o',
      brow: 'worried',
      blush: 'none',
      marks: ['soul'],
    },
    at: { tilt: -10 },
    caption: { text: '我撕卡了', color: '#8b9ba3' },
    motion: 'float',
  },
  {
    name: '舉牌',
    mood: { eyeL: 'open', eyeR: 'open', mouth: 'cat', brow: 'soft' },
    pose: 'sign',
    frame: 'bust',
    caption: { text: '等我一下', style: 'plain', color: '#26222e', x: 320, y: 538, size: 52 },
    motion: 'sway',
  },
];
/** 一開始放的幾張 */
export const STARTERS: readonly string[] = [
  '發呆',
  '開心',
  '生氣',
  '大哭',
  '害羞',
  '疑問',
  '大成功',
  '大失敗',
  '調查',
];
