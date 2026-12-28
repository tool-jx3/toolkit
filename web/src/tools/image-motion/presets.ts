/** 現成的組合：只管動作、效果、登場退場與時間，不動圖、文字與尺寸 */
import { asRecord } from '@/core/storage';
import {
  type EffectItem,
  initialDoc,
  type MotionDoc,
  newEffect,
  newMotion,
  normalize,
} from './model';
import type { EffectId, MotionId, MotionItem } from './rules';

const mv = (id: MotionId, amount?: number, times?: number): MotionItem => {
  const v = newMotion(id);
  return { ...v, amount: amount ?? v.amount, times: times ?? v.times };
};
const fx = (id: EffectId, o: Partial<Omit<EffectItem, 'id'>> = {}): EffectItem => ({
  ...newEffect(id),
  ...o,
});
/** 組合會決定的設定；沒寫到的回到預設，才不會留著上一個組合的東西 */
const KEYS = [
  'motions',
  'effects',
  'ease',
  'pathX',
  'pathY',
  'pathBends',
  'pathCurve',
  'pathWay',
  'pathFace',
  'pivot',
  'reverse',
  'inKind',
  'inSeconds',
  'inEase',
  'inColor',
  'inMotif',
  'inMoves',
  'main',
  'outKind',
  'outSeconds',
  'outEase',
  'outColor',
  'outMotif',
  'outMoves',
  'holdIn',
  'holdOut',
  'gap',
  'loop',
] as const satisfies readonly (keyof MotionDoc)[];
export type Part = Partial<Pick<MotionDoc, (typeof KEYS)[number]>>;
export interface Preset {
  id: string;
  name: string;
  group: string;
  part: Part;
}
const LOOP = '一直循環';
const SHOW = '登場與退場';

export const PRESETS: readonly Preset[] = [
  {
    id: 'float',
    name: '漂浮的道具',
    group: LOOP,
    part: { motions: [mv('updown', 4)], effects: [fx('shine')] },
  },
  {
    id: 'relic',
    name: '發光的聖物',
    group: LOOP,
    part: {
      motions: [mv('updown', 3)],
      effects: [fx('glow', { color: '#ffe08a' }), fx('rays'), fx('sparkle')],
      main: 4,
    },
  },
  {
    id: 'cursed',
    name: '被詛咒的東西',
    group: LOOP,
    part: {
      motions: [mv('tremble', 0.6, 24)],
      effects: [fx('glow', { color: '#8f2bd6', strength: 60 }), fx('smoke', { strength: 85 })],
    },
  },
  {
    id: 'coin',
    name: '轉動的硬幣',
    group: LOOP,
    part: { motions: [mv('coin')], effects: [fx('metal', { strength: 45 })], main: 2 },
  },
  {
    id: 'hypnosis',
    name: '催眠的懷錶',
    group: LOOP,
    part: { motions: [mv('pendulum', 24)], main: 2.4 },
  },
  {
    id: 'heart',
    name: '心跳',
    group: LOOP,
    part: {
      motions: [mv('heartbeat', 14, 2)],
      effects: [fx('ring', { color: '#ff4d6a', times: 2, strength: 70 })],
      main: 2,
    },
  },
  {
    id: 'crush',
    name: '心動',
    group: LOOP,
    part: {
      motions: [mv('heartbeat', 10, 2)],
      effects: [fx('puff', { times: 1, strength: 75 })],
      main: 2.4,
    },
  },
  {
    id: 'prize',
    name: '得獎了',
    group: LOOP,
    part: { motions: [mv('sway', 4, 1)], effects: [fx('shine'), fx('stars')] },
  },
  {
    id: 'hologram',
    name: '全像投影',
    group: LOOP,
    part: {
      motions: [mv('updown', 2)],
      effects: [fx('glitch', { strength: 25, times: 2, random: 80 }), fx('holo')],
    },
  },
  {
    id: 'broken',
    name: '壞掉的畫面',
    group: LOOP,
    part: {
      effects: [
        fx('scan', { color: '#ffffff', strength: 35 }),
        fx('glitch', { strength: 75 }),
        fx('dropout'),
      ],
      motions: [],
    },
  },
  {
    id: 'underwater',
    name: '沉在水裡',
    group: LOOP,
    part: {
      motions: [mv('drift', 4, 1), mv('ripple', 1.2, 2)],
      effects: [fx('caustic'), fx('bubble')],
      main: 5,
    },
  },
  {
    id: 'electric',
    name: '通電',
    group: LOOP,
    part: {
      motions: [mv('tremble', 0.8, 30)],
      effects: [
        fx('spark', { strength: 80, times: 4 }),
        fx('glow', { color: '#6fb6ff', times: 3 }),
      ],
      main: 2,
    },
  },
  {
    id: 'burning',
    name: '餘燼',
    group: LOOP,
    part: {
      motions: [mv('updown', 2)],
      effects: [
        fx('glow', { color: '#ff7a2b', times: 2, strength: 70 }),
        fx('ember', { strength: 90 }),
      ],
      main: 4,
    },
  },
  {
    id: 'happy',
    name: '開心地跳',
    group: LOOP,
    part: { motions: [mv('hop', 16, 2), mv('sway', 5, 1)], main: 1.6 },
  },
  {
    id: 'banner',
    name: '風中的旗子',
    group: LOOP,
    part: { motions: [mv('flag', 4, 2)], main: 2 },
  },
  {
    id: 'ghost',
    name: '幽靈',
    group: LOOP,
    part: {
      motions: [mv('drift', 5, 1), mv('wind', 7, 2)],
      effects: [
        fx('flicker', { strength: 45, times: 2, random: 0 }),
        fx('aura', { color: '#9fd8ff', strength: 45 }),
      ],
      main: 4,
    },
  },
  {
    id: 'ablaze',
    name: '燒起來了',
    group: LOOP,
    part: {
      motions: [mv('tremble', 0.4, 20)],
      effects: [fx('flame', { strength: 75 }), fx('ember', { strength: 70 })],
      main: 2.4,
    },
  },
  {
    id: 'awaken',
    name: '覺醒',
    group: LOOP,
    part: {
      motions: [mv('updown', 2)],
      effects: [
        fx('aura', { strength: 85, times: 2 }),
        fx('inner', { color: '#bfe0ff', strength: 70 }),
        fx('bolt', { strength: 60, times: 2 }),
      ],
      main: 3,
    },
  },
  {
    id: 'gaming',
    name: '電競彩虹',
    group: LOOP,
    part: { motions: [mv('spin')], effects: [fx('rainbow'), fx('rays', { color: '#ffffff' })] },
  },
  {
    id: 'videotape',
    name: '錄影帶裡的人',
    group: LOOP,
    part: { motions: [], effects: [fx('vhs', { strength: 65 })], main: 3 },
  },
  {
    id: 'mirage',
    name: '海市蜃樓',
    group: LOOP,
    part: {
      motions: [mv('updown', 1.5)],
      effects: [fx('heat', { strength: 70 }), fx('focus', { strength: 14 })],
      main: 4,
    },
  },
  {
    id: 'falling-leaf',
    name: '搖搖晃晃落下',
    group: SHOW,
    part: {
      inKind: 'fade',
      inSeconds: 0.5,
      motions: [mv('path', 0, 1), mv('sway', 14, 3)],
      pathX: 0,
      pathY: 90,
      pathBends: [
        [22, 22],
        [-22, 45],
        [18, 68],
      ],
      pathWay: 'once',
      effects: [],
      main: 3.4,
      outKind: 'fade',
      outSeconds: 0.5,
    },
  },
  {
    id: 'clue',
    name: '線索浮現',
    group: SHOW,
    part: {
      inKind: 'dissolve',
      inSeconds: 1.2,
      motions: [mv('updown', 2)],
      effects: [fx('shine', { times: 1 })],
      outKind: 'fade',
      loop: false,
    },
  },
  {
    id: 'impact',
    name: '重重登場',
    group: SHOW,
    part: {
      inKind: 'slam',
      inSeconds: 0.35,
      inEase: 'in',
      motions: [mv('hit', 6, 1)],
      effects: [fx('flash', { times: 1 })],
      main: 1.8,
      outKind: 'fade',
      outSeconds: 0.5,
      loop: false,
    },
  },
  {
    id: 'summon',
    name: '召喚',
    group: SHOW,
    part: {
      inKind: 'white',
      inSeconds: 1,
      motions: [mv('updown', 3)],
      effects: [fx('rays'), fx('sparkle', { strength: 80 })],
      outKind: 'zoom',
      outSeconds: 0.6,
      loop: false,
    },
  },
  {
    id: 'burnout',
    name: '燒成灰',
    group: SHOW,
    part: {
      main: 1,
      motions: [],
      outKind: 'burn',
      outSeconds: 2,
      outEase: 'linear',
      gap: 0.4,
      loop: false,
    },
  },
  {
    id: 'vanish',
    name: '化成沙散去',
    group: SHOW,
    part: {
      main: 1,
      motions: [],
      outKind: 'sand',
      outSeconds: 2,
      outEase: 'linear',
      gap: 0.4,
      loop: false,
    },
  },
  {
    id: 'shatter',
    name: '碎掉',
    group: SHOW,
    part: {
      main: 1,
      motions: [mv('tremble', 1.4, 24)],
      outKind: 'shards',
      outSeconds: 1.1,
      outEase: 'linear',
      gap: 0.4,
      loop: false,
    },
  },
  {
    id: 'teleport',
    name: '傳送過來又走',
    group: SHOW,
    part: {
      inKind: 'warp',
      inSeconds: 0.7,
      motions: [mv('updown', 2)],
      effects: [fx('glow', { color: '#9ff4ff', strength: 50 })],
      main: 2,
      outKind: 'warp',
      outSeconds: 0.6,
    },
  },
  {
    id: 'hacked',
    name: '訊號接通',
    group: SHOW,
    part: {
      inKind: 'glitch',
      inSeconds: 0.9,
      motions: [],
      effects: [fx('scan'), fx('chroma', { strength: 20, times: 2 })],
      outKind: 'pixel',
      outSeconds: 0.8,
    },
  },
  {
    id: 'blossom',
    name: '花瓣中現身',
    group: SHOW,
    part: {
      inKind: 'motif',
      inSeconds: 1.8,
      inEase: 'linear',
      motions: [mv('updown', 2)],
      effects: [fx('petals', { strength: 45 })],
      main: 3,
      outKind: 'motif',
      outSeconds: 1.6,
      outEase: 'linear',
    },
  },
  {
    id: 'slashed',
    name: '一刀兩斷',
    group: SHOW,
    part: {
      main: 0.8,
      motions: [],
      outKind: 'slash',
      outSeconds: 1.1,
      outEase: 'linear',
      gap: 0.4,
      loop: false,
    },
  },
  {
    id: 'icebound',
    name: '冰封',
    group: SHOW,
    part: {
      inKind: 'freeze',
      inSeconds: 1.4,
      inEase: 'linear',
      motions: [],
      effects: [fx('inner', { color: '#bfe9ff', strength: 70 }), fx('sparkle')],
      outKind: 'fade',
      loop: false,
    },
  },
  {
    id: 'neon-logo',
    name: '科幻標誌',
    group: SHOW,
    part: {
      inKind: 'trace',
      inSeconds: 1.6,
      inEase: 'linear',
      inColor: '#7fe8ff',
      motions: [],
      effects: [
        fx('glow', { color: '#59e0ff', strength: 60 }),
        fx('glitch', { strength: 35, times: 2 }),
      ],
      outKind: 'corrupt',
      outSeconds: 0.7,
      outEase: 'linear',
    },
  },
];

/** 換掉組合管的設定，其他的不動 */
export function applyPart(d: MotionDoc, part: Part): void {
  const next = { ...initialDoc(), effects: [], ...part };
  Object.assign(d, Object.fromEntries(KEYS.map((k) => [k, structuredClone(next[k])])));
}
/** 現在的設定裡，組合管的那些 */
export const partOf = (d: MotionDoc): Part =>
  Object.fromEntries(KEYS.map((k) => [k, structuredClone(d[k])]));
/** 不認得、超出範圍的值整理好 */
export const cleanPart = (raw: unknown): Part =>
  partOf(normalize({ ...initialDoc(), ...asRecord(raw) }));
export const partPatch = (part: Part): Partial<MotionDoc> => {
  const d = initialDoc();
  applyPart(d, part);
  return partOf(d);
};
