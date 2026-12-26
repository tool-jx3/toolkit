/** 展示（規格 3.7）：罩子、底座、名牌、背板、佈景的設定與現成搭配；排版在這裡，圖在 skin.ts，畫在 core/spin/stage.ts */
import type { AssetImageRef } from '@/core/assets';
import type { SpinBox } from '@/core/spin/rules';
import { type SpinBits, type SpinStage, stageReach } from '@/core/spin/stage';
import { asBool, asHex, asNumber, asOneOf, asRecord, asText } from '@/core/storage';
import { EMBLEM_IDS, type EmblemId } from '@/core/vector/emblems';
import { lightness } from '@/core/vector/kit';
import { SCENES, type SceneKind, type SceneTime, TIMES } from '@/core/vector/scenery';
import { asImageRef } from '@/ui/DocImage';

/** off＝只有角色（以前的樣子）；none＝轉台，沒有罩子 */
export const COVERS = ['off', 'none', 'box', 'tube', 'dome'] as const;
export const BASES = [
  'color',
  'gloss',
  'wood',
  'marble',
  'gold',
  'silver',
  'clear',
  'none',
] as const;
export const TOPS = [
  'plain',
  'dial',
  'magic',
  'grid',
  'check',
  'stars',
  'petals',
  'emblem',
] as const;
export const CARDS = ['none', 'sky', 'stars', 'rays', 'dots', 'check', 'view', 'own'] as const;
export const ROOMS = [
  'none',
  'studio',
  'black',
  'pastel',
  'desk',
  'neon',
  'cabinet',
  'space',
  'view',
  'own',
] as const;
export const BITS = ['none', 'glow', 'star', 'petal', 'snow'] as const;
export const RATIOS = ['auto', '1:1', '4:5', '9:16', '16:9'] as const;
export const SHOTS = ['full', 'half', 'face'] as const;
export type Shot = (typeof SHOTS)[number];

export interface Display {
  cover: (typeof COVERS)[number];
  /** 罩子比角色大多少（%） */
  room: number;
  tint: string;
  tone: number;
  rainbow: boolean;
  shine: number;
  base: (typeof BASES)[number];
  baseColor: string;
  top: (typeof TOPS)[number];
  emblem: EmblemId;
  /** 底座上的圖案與名牌的顏色 */
  trim: string;
  plate: boolean;
  /** 名牌的第二行 */
  sub: string;
  led: boolean;
  ledColor: string;
  mirror: number;
  card: (typeof CARDS)[number];
  cardColor: string;
  cardView: SceneKind;
  cardTime: SceneTime;
  cardImage: AssetImageRef | null;
  scene: (typeof ROOMS)[number];
  sceneView: SceneKind;
  sceneTime: SceneTime;
  sceneImage: AssetImageRef | null;
  /** 佈景糊多少 0～100 */
  blur: number;
  bits: (typeof BITS)[number];
  bitColor: string;
  /** 從多高往下看（度） */
  pitch: number;
  ratio: (typeof RATIOS)[number];
}
export const initialDisplay = (): Display => ({
  cover: 'box',
  room: 100,
  tint: '#dbe9ff',
  tone: 25,
  rainbow: false,
  shine: 70,
  base: 'gloss',
  baseColor: '#f4f2ee',
  top: 'dial',
  emblem: EMBLEM_IDS[0]!,
  trim: '#8a7f70',
  plate: true,
  sub: '',
  led: false,
  ledColor: '#6fd3ff',
  mirror: 60,
  card: 'none',
  cardColor: '#9cc4f2',
  cardView: 'forest',
  cardTime: 'dusk',
  cardImage: null,
  scene: 'studio',
  sceneView: 'mountain',
  sceneTime: 'dusk',
  sceneImage: null,
  blur: 30,
  bits: 'none',
  bitColor: '#fff3c4',
  pitch: 10,
  ratio: 'auto',
});
/** 以前存的文件沒有這一段：照舊只有角色 */
export function asDisplay(raw: unknown): Display {
  const d = asRecord(raw);
  const f = initialDisplay();
  return {
    cover: asOneOf(d.cover, COVERS, 'off'),
    room: asNumber(d.room, f.room, 90, 160),
    tint: asHex(d.tint, f.tint),
    tone: asNumber(d.tone, f.tone, 0, 100),
    rainbow: asBool(d.rainbow, false),
    shine: asNumber(d.shine, f.shine, 0, 100),
    base: asOneOf(d.base, BASES, f.base),
    baseColor: asHex(d.baseColor, f.baseColor),
    top: asOneOf(d.top, TOPS, f.top),
    emblem: asOneOf(d.emblem, EMBLEM_IDS, f.emblem),
    trim: asHex(d.trim, f.trim),
    plate: asBool(d.plate, true),
    sub: asText(d.sub, '', 40),
    led: asBool(d.led, false),
    ledColor: asHex(d.ledColor, f.ledColor),
    mirror: asNumber(d.mirror, f.mirror, 0, 100),
    card: asOneOf(d.card, CARDS, 'none'),
    cardColor: asHex(d.cardColor, f.cardColor),
    cardView: asOneOf(d.cardView, SCENES, f.cardView),
    cardTime: asOneOf(d.cardTime, TIMES, f.cardTime),
    cardImage: asImageRef(d.cardImage),
    scene: asOneOf(d.scene, ROOMS, f.scene),
    sceneView: asOneOf(d.sceneView, SCENES, f.sceneView),
    sceneTime: asOneOf(d.sceneTime, TIMES, f.sceneTime),
    sceneImage: asImageRef(d.sceneImage),
    blur: asNumber(d.blur, f.blur, 0, 100),
    bits: asOneOf(d.bits, BITS, 'none'),
    bitColor: asHex(d.bitColor, f.bitColor),
    pitch: asNumber(d.pitch, f.pitch, 3, 18),
    ratio: asOneOf(d.ratio, RATIOS, 'auto'),
  };
}

/* ---------- 現成的搭配 ---------- */
type Look = Partial<Omit<Display, 'cardImage' | 'sceneImage' | 'sub'>>;
const PLAIN: Look = {
  room: 100,
  tint: '#dbe9ff',
  tone: 25,
  rainbow: false,
  shine: 70,
  led: false,
  mirror: 60,
  card: 'none',
  bits: 'none',
  blur: 30,
};
export const LOOKS: readonly { id: string; name: string; look: Look }[] = [
  {
    id: 'classic',
    name: '白底收藏盒',
    look: {
      cover: 'box',
      base: 'gloss',
      baseColor: '#f4f2ee',
      top: 'dial',
      trim: '#8a7f70',
      scene: 'studio',
    },
  },
  {
    id: 'night',
    name: '黑色展示盒',
    look: {
      cover: 'box',
      base: 'gloss',
      baseColor: '#1b1d24',
      top: 'plain',
      trim: '#e7d9b0',
      scene: 'black',
      mirror: 100,
    },
  },
  {
    id: 'aurora',
    name: '極光壓克力',
    look: {
      cover: 'box',
      rainbow: true,
      tone: 70,
      base: 'clear',
      baseColor: '#ffffff',
      top: 'stars',
      trim: '#b48be0',
      scene: 'pastel',
      bits: 'star',
      bitColor: '#ffffff',
    },
  },
  {
    id: 'glassdome',
    name: '玻璃鐘罩',
    look: {
      cover: 'dome',
      base: 'wood',
      baseColor: '#7a4a2a',
      top: 'petals',
      trim: '#f0c0c8',
      scene: 'desk',
      bits: 'petal',
      bitColor: '#f7a8bb',
      tone: 12,
    },
  },
  {
    id: 'summon',
    name: '召喚陣',
    look: {
      cover: 'none',
      base: 'gloss',
      baseColor: '#1a1530',
      top: 'magic',
      trim: '#b79bff',
      led: true,
      ledColor: '#8f6bff',
      scene: 'space',
      bits: 'glow',
      bitColor: '#cbb8ff',
      mirror: 80,
    },
  },
  {
    id: 'led',
    name: '霓虹燈座',
    look: {
      cover: 'tube',
      base: 'gloss',
      baseColor: '#14161f',
      top: 'grid',
      trim: '#47e6ff',
      led: true,
      ledColor: '#28d7ff',
      scene: 'neon',
      mirror: 100,
      tint: '#a8ecff',
    },
  },
  {
    id: 'hall',
    name: '大理石展台',
    look: {
      cover: 'none',
      base: 'marble',
      baseColor: '#f2efe9',
      top: 'plain',
      trim: '#a88a4a',
      scene: 'studio',
      mirror: 45,
    },
  },
  {
    id: 'shelf',
    name: '木頭展示櫃',
    look: {
      cover: 'box',
      base: 'wood',
      baseColor: '#5b3620',
      top: 'plain',
      trim: '#e8c98c',
      scene: 'cabinet',
      tone: 10,
      mirror: 35,
    },
  },
  {
    id: 'board',
    name: '戰棋棋子',
    look: {
      cover: 'none',
      base: 'color',
      baseColor: '#5c6b4a',
      top: 'grid',
      trim: '#e9e2c4',
      scene: 'desk',
      mirror: 0,
    },
  },
  {
    id: 'diorama',
    name: '森林場景盒',
    look: {
      cover: 'box',
      base: 'wood',
      baseColor: '#6d4a2c',
      top: 'plain',
      trim: '#f1deb0',
      card: 'view',
      cardView: 'forest',
      cardTime: 'dusk',
      scene: 'studio',
      bits: 'glow',
      bitColor: '#ffe59a',
      mirror: 20,
    },
  },
  {
    id: 'winter',
    name: '雪花球',
    look: {
      cover: 'dome',
      base: 'silver',
      baseColor: '#c8d2de',
      top: 'stars',
      trim: '#5c7ba6',
      card: 'view',
      cardView: 'snow',
      cardTime: 'night',
      scene: 'pastel',
      bits: 'snow',
      bitColor: '#ffffff',
      tint: '#d5e8ff',
    },
  },
  {
    id: 'idol',
    name: '應援色圓筒',
    look: {
      cover: 'tube',
      tint: '#ffb3d1',
      tone: 60,
      base: 'color',
      baseColor: '#ff8fb8',
      top: 'check',
      trim: '#ffffff',
      scene: 'pastel',
      bits: 'star',
      bitColor: '#ffffff',
    },
  },
  {
    id: 'gothic',
    name: '血月禮拜',
    look: {
      cover: 'dome',
      base: 'gold',
      baseColor: '#b48a3c',
      top: 'magic',
      trim: '#4a1420',
      card: 'view',
      cardView: 'ruins',
      cardTime: 'blood',
      scene: 'black',
      bits: 'glow',
      bitColor: '#ff7a6b',
      mirror: 70,
    },
  },
  {
    id: 'plain',
    name: '透明底盒子',
    look: {
      cover: 'box',
      base: 'clear',
      baseColor: '#ffffff',
      top: 'plain',
      trim: '#64748b',
      scene: 'none',
      mirror: 25,
    },
  },
];
export const wear = (d: Display, look: Look): Display => ({ ...d, ...PLAIN, ...look });

/* ---------- 排版 ---------- */
const rgb = (hex: string): string =>
  [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16)).join(',');
const DARK_ROOMS = new Set<Display['scene']>(['black', 'neon', 'space', 'cabinet']);
export const isDark = (d: Display, back: string | null): boolean =>
  DARK_ROOMS.has(d.scene) ||
  (d.scene === 'view' && ['night', 'blood', 'dusk'].includes(d.sceneTime)) ||
  (d.scene === 'none' && !!back && lightness(back) < 0.42);

export interface Layout {
  width: number;
  height: number;
  box: SpinBox;
  stage: SpinStage;
}
/** 角色（w × h，任何單位）放進高 H 的畫面：先用角色的高當 1 排好，再整個放大 */
export function layOut(d: Display, w: number, h: number, H: number, back: string | null): Layout {
  const half = w / h / 2;
  const cover = d.cover === 'off' ? 'none' : d.cover;
  const square = cover === 'box';
  const lone = cover === 'none';
  const wide = Math.max(half * 1.04 + 0.015, 0.2);
  const r = wide * (d.room / 100);
  const tall = 1.05 * (0.45 + (0.55 * d.room) / 100) + (cover === 'dome' ? r * 0.42 : 0);
  /* 沒有罩子時底座小一點：武器、裙襬可以伸到外面 */
  const baseR = lone ? Math.max(0.24, Math.min(half * 0.92, 0.36)) * (d.room / 100) : r * 1.09;
  const base = d.base === 'none' ? 0 : lone ? 0.075 : 0.085;
  const one = {
    cover,
    square,
    r: lone ? baseR : r,
    tall,
    baseR,
    base,
    mid: 0.5,
    dist: 4.4,
    pitch: (d.pitch * Math.PI) / 180,
  } as const;
  const reach = stageReach(one);
  const up = Math.max(reach.up, 1.02);
  const side = Math.max(reach.side, half);
  const free = d.ratio === 'auto';
  const [a, b] = free ? [0, 1] : d.ratio.split(':').map(Number);
  let k = (H * 0.89) / (up + reach.down);
  let width = free ? Math.min(H * 1.6, Math.max(H * 0.62, side * 2 * k * 1.16)) : (H * a!) / b!;
  width = 2 * Math.round(width / 2);
  k = Math.min(k, (width * 0.94) / (side * 2));
  const foot = (H + (up - reach.down) * k) / 2 + H * 0.008;
  const px = (v: number) => Math.round(v * k * 100) / 100;
  return {
    width,
    height: H,
    /* 腳尖比腳跟前面一點，站在圓心才不會像浮著 */
    box: { x: width / 2 - half * k, y: foot - k * 0.988, w: half * 2 * k, h: k },
    stage: {
      cover,
      square,
      cx: width / 2,
      foot,
      r: px(one.r),
      tall: px(tall),
      baseR: px(baseR),
      base: px(base),
      mid: px(one.mid),
      dist: px(one.dist),
      pitch: one.pitch,
      tint: rgb(d.tint),
      tone: d.tone / 100,
      rainbow: d.rainbow,
      shine: d.shine / 100,
      led: d.led ? rgb(d.ledColor) : '',
      mirror: (d.mirror / 100) * ({ wood: 0.45, color: 0.35, clear: 0.6 }[d.base as string] ?? 1),
      dark: isDark(d, back),
      shadow: 1,
      bits: d.bits as SpinBits,
      bitTint: rgb(d.bitColor),
    },
  };
}
