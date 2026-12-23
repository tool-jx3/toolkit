/** 20 種特效與 6 種場面轉換：名字、長度、預設的樣子、固定的演法 */
import { boom, dash, quake, smoke } from './acts/blast';
import { fire, pillar, splash, water } from './acts/flow';
import {
  beam,
  bolt,
  CHARGE_AT,
  charge,
  firework,
  flash,
  lines,
  plasma,
  sparkle,
} from './acts/light';
import { ice, magic, slash, tornado } from './acts/shape';
import type { FormId, MoveId } from './motion';
import type { PaletteId } from './palettes';
import type { Act, Look } from './types';

export interface KindInfo {
  name: string;
  /** 每秒 24 格，一共幾格 */
  frames: number;
  loop?: boolean;
  /** 最有力的那一刻（衝擊格從這裡開始） */
  peak?: number;
  palettes: readonly PaletteId[];
  /** 固定演法的名字 */
  variants: readonly string[];
  look: Partial<Look>;
  seed: number;
  act: Act;
  /** 適合的來處與軌跡（抽卡時優先） */
  forms: readonly FormId[];
  moves: readonly MoveId[];
  /** 太慢會看不出形狀的，最少要多快 */
  minSpeed?: number;
  /** 轉方向也好看 */
  free?: boolean;
  /** 縮圖停在哪一刻 */
  still: number;
}
export const BASE_LOOK: Look = {
  size: 0.5,
  grain: 0.5,
  power: 0.5,
  density: 0.5,
  snap: 0.5,
  breakup: 0.5,
  rough: 0.4,
  line: 0.25,
  glow: 0.35,
  angle: 0,
  stretch: 0,
  twist: 0,
  spin: 0,
  lift: 0,
};
export const KINDS = {
  boom: {
    name: '爆炸',
    frames: 42,
    palettes: ['ember', 'dusk', 'azure', 'venom', 'charm', 'ink'],
    variants: ['半球', '蕈狀雲', '空中爆開', '往一邊噴', '一路炸過去'],
    look: { power: 0.55, density: 0.6, line: 0.2, rough: 0.35 },
    seed: 8,
    act: boom,
    forms: ['point', 'drop', 'clash', 'bounce', 'arch', 'tiers', 'run'],
    moves: ['fly', 'umbrella', 'swirl', 'recoil', 'slam', 'arcfall'],
    still: 0.24,
  },
  fire: {
    name: '火焰',
    frames: 24,
    loop: true,
    palettes: ['ember', 'azure', 'venom', 'charm', 'ink'],
    variants: ['營火', '強風', '火球', '火牆', '打轉'],
    look: { line: 0, glow: 0.5, rough: 0.5 },
    seed: 3,
    act: fire,
    forms: ['geyser', 'wall', 'ring', 'snake', 'arms', 'point', 'cut'],
    moves: ['helix', 'umbrella', 'stream', 'swirl', 'twin', 'petal'],
    still: 0.3,
  },
  water: {
    name: '水花',
    frames: 34,
    palettes: ['water', 'azure', 'venom', 'charm'],
    variants: ['皇冠', '水柱', '往一邊的浪', '四面八方'],
    look: { glow: 0, line: 0.3, rough: 0.35, power: 0.55 },
    seed: 5,
    act: water,
    forms: ['drop', 'geyser', 'clash', 'bounce', 'ring', 'wall', 'arch'],
    moves: ['arcfall', 'umbrella', 'twin', 'petal', 'stream', 'helix'],
    still: 0.36,
  },
  bolt: {
    name: '閃電',
    frames: 22,
    palettes: ['thunder', 'azure', 'charm', 'ember', 'ink'],
    variants: ['落雷', '放射', '橫著走', '球狀'],
    look: { glow: 0.7, line: 0 },
    seed: 12,
    act: bolt,
    forms: ['drop', 'clash', 'zigzag', 'ring', 'point', 'split', 'run'],
    moves: ['fork', 'pulse', 'swirl', 'umbrella', 'recoil', 'orbit'],
    minSpeed: 0.5,
    still: 0.28,
  },
  flash: {
    name: '閃光',
    frames: 16,
    palettes: ['ember', 'thunder', 'azure', 'charm', 'ink'],
    variants: ['放射', '十字', '扇形', '圓環'],
    look: { glow: 0.5, line: 0, snap: 0.6 },
    seed: 4,
    act: flash,
    forms: ['point', 'clash', 'cut', 'drop', 'ring', 'inward', 'tiers'],
    moves: ['fly', 'fork', 'recoil', 'swirl', 'spring', 'petal'],
    minSpeed: 0.3,
    free: true,
    still: 0.2,
  },
  slash: {
    name: '斬擊',
    frames: 18,
    palettes: ['azure', 'charm', 'ember', 'thunder', 'ink'],
    variants: ['交叉', '平行三連', '繞一圈', '突刺', '亂舞'],
    look: { glow: 0.5, line: 0, angle: 0.08, snap: 0.6 },
    seed: 21,
    act: slash,
    forms: ['cut', 'ring', 'zigzag', 'clash', 'arch', 'arms', 'split'],
    moves: ['petal', 'swirl', 'fork', 'orbit', 'fly', 'twin'],
    minSpeed: 0.75,
    free: true,
    still: 0.36,
  },
  smoke: {
    name: '煙',
    frames: 40,
    palettes: ['dust', 'dusk', 'ink', 'charm', 'water'],
    variants: ['往兩邊', '往上升', '啪地散開', '煙圈'],
    look: { glow: 0, rough: 0.3, density: 0.6 },
    seed: 9,
    act: smoke,
    forms: ['point', 'drop', 'geyser', 'ring', 'tiers', 'wall', 'split'],
    moves: ['umbrella', 'twin', 'swirl', 'stream', 'slam', 'recoil'],
    still: 0.28,
  },
  charge: {
    name: '集氣',
    frames: 40,
    peak: CHARGE_AT,
    palettes: ['charm', 'azure', 'thunder', 'venom', 'ember'],
    variants: ['吸進來', '螺旋', '變成光柱'],
    look: { glow: 0.7, line: 0, rough: 0.5 },
    seed: 6,
    act: charge,
    forms: ['inward', 'ring', 'arms', 'split', 'clash', 'point', 'zigzag'],
    moves: ['recoil', 'orbit', 'twin', 'swirl', 'petal', 'pulse'],
    still: 0.42,
  },
  pillar: {
    name: '火柱',
    frames: 38,
    peak: 0.08,
    palettes: ['ember', 'azure', 'charm', 'venom', 'abyss'],
    variants: ['一道', '螺旋', '連續三道', '扇形五道'],
    look: { glow: 0.5, line: 0, rough: 0.5 },
    seed: 14,
    act: pillar,
    forms: ['geyser', 'wall', 'ring', 'clash', 'tiers', 'run', 'split'],
    moves: ['helix', 'umbrella', 'twin', 'pulse', 'fly', 'recoil'],
    still: 0.42,
  },
  beam: {
    name: '光束',
    frames: 36,
    peak: 0.3,
    palettes: ['azure', 'charm', 'ember', 'thunder', 'venom', 'abyss'],
    variants: ['直射', '螺旋纏繞', '擴散', '橫掃'],
    look: { glow: 0.75, line: 0, rough: 0.45 },
    seed: 11,
    act: beam,
    forms: ['clash', 'cut', 'ring', 'zigzag', 'split', 'point', 'geyser'],
    moves: ['fork', 'orbit', 'twin', 'petal', 'pulse', 'recoil'],
    minSpeed: 0.7,
    still: 0.5,
  },
  tornado: {
    name: '龍捲風',
    frames: 24,
    loop: true,
    palettes: ['dust', 'water', 'ember', 'charm', 'abyss', 'ink'],
    variants: ['龍捲風', '平的漩渦', '兩道', '球'],
    look: { glow: 0.1, line: 0.2, rough: 0.35 },
    seed: 17,
    act: tornado,
    forms: ['geyser', 'arms', 'ring', 'wall', 'split', 'inward', 'snake'],
    moves: ['helix', 'swirl', 'twin', 'orbit', 'umbrella', 'stream'],
    still: 0.3,
  },
  quake: {
    name: '地裂',
    frames: 34,
    peak: 0.05,
    palettes: ['dust', 'ember', 'azure', 'dusk', 'abyss', 'ink'],
    variants: ['往外裂開', '沿著一條線', '岩石刺出來', '半圓震波'],
    look: { glow: 0.2, line: 0.3, rough: 0.45 },
    seed: 19,
    act: quake,
    forms: ['run', 'drop', 'bounce', 'wall', 'tiers', 'point', 'clash'],
    moves: ['arcfall', 'slam', 'fly', 'umbrella', 'pulse', 'swirl'],
    still: 0.32,
  },
  firework: {
    name: '煙火',
    frames: 44,
    peak: 0.24,
    palettes: ['thunder', 'ember', 'charm', 'azure', 'pastel', 'leaf'],
    variants: ['菊花', '垂柳', '開兩段', '愛心', '圓環'],
    look: { glow: 0.75, line: 0, rough: 0.3 },
    seed: 23,
    act: firework,
    forms: ['point', 'arch', 'split', 'ring', 'geyser', 'tiers', 'bounce'],
    moves: ['arcfall', 'fly', 'petal', 'swirl', 'recoil', 'umbrella'],
    still: 0.46,
  },
  ice: {
    name: '結冰',
    frames: 40,
    peak: 0.05,
    palettes: ['ice', 'azure', 'charm', 'leaf', 'abyss', 'ink'],
    variants: ['從地面長出來', '放射', '一排跑過去', '開成一朵花'],
    look: { glow: 0.3, line: 0.3, rough: 0.3 },
    seed: 29,
    act: ice,
    forms: ['run', 'ring', 'drop', 'arms', 'clash', 'tiers', 'zigzag'],
    moves: ['fly', 'fork', 'umbrella', 'petal', 'recoil', 'swirl'],
    still: 0.5,
  },
  plasma: {
    name: '帶電',
    frames: 24,
    loop: true,
    palettes: ['thunder', 'azure', 'charm', 'ember', 'venom', 'abyss'],
    variants: ['球', '包住身體', '圓環', '左右相連'],
    look: { glow: 0.75, line: 0, rough: 0.5 },
    seed: 31,
    act: plasma,
    forms: ['ring', 'point', 'arms', 'split', 'snake', 'clash', 'inward'],
    moves: ['orbit', 'twin', 'helix', 'petal', 'spring', 'swirl'],
    still: 0.3,
  },
  splash: {
    name: '飛濺',
    frames: 26,
    peak: 0.03,
    palettes: ['blood', 'ink', 'water', 'venom', 'abyss', 'coral'],
    variants: ['往一個方向', '黏上去流下來', '劃弧線', '往上噴'],
    look: { glow: 0, line: 0, rough: 0.35 },
    seed: 37,
    act: splash,
    forms: ['point', 'cut', 'zigzag', 'arch', 'clash', 'snake', 'drop'],
    moves: ['fly', 'fork', 'arcfall', 'petal', 'spring', 'swirl'],
    free: true,
    still: 0.36,
  },
  dash: {
    name: '奔跑煙塵',
    frames: 32,
    palettes: ['dust', 'dusk', 'ink', 'pastel', 'water', 'coral'],
    variants: ['跑過去', '往上跳', '緊急煞車', '繞一圈'],
    look: { glow: 0, rough: 0.28, line: 0.3 },
    seed: 41,
    act: dash,
    forms: ['run', 'snake', 'bounce', 'arch', 'split', 'zigzag', 'arms'],
    moves: ['fly', 'slam', 'stream', 'umbrella', 'swirl', 'helix'],
    still: 0.36,
  },
  lines: {
    name: '集中線',
    frames: 12,
    loop: true,
    palettes: ['ink', 'azure', 'ember', 'thunder', 'charm'],
    variants: ['集中線', '流線', '往外衝', '稀疏的流線', '鋸齒框'],
    look: { glow: 0, line: 0 },
    seed: 43,
    act: lines,
    forms: ['inward', 'point', 'run', 'arms', 'wall', 'cut', 'snake'],
    moves: ['fly', 'swirl', 'stream', 'petal', 'orbit', 'twin'],
    free: true,
    still: 0.3,
  },
  sparkle: {
    name: '閃亮',
    frames: 36,
    loop: true,
    palettes: ['pastel', 'thunder', 'charm', 'azure', 'leaf', 'ice'],
    variants: ['一閃一閃', '往上飛', '打轉', '落下'],
    look: { glow: 0.7, line: 0 },
    seed: 47,
    act: sparkle,
    forms: ['geyser', 'ring', 'arms', 'snake', 'wall', 'inward', 'arch'],
    moves: ['umbrella', 'helix', 'orbit', 'petal', 'twin', 'stream'],
    still: 0.3,
  },
  magic: {
    name: '魔法陣',
    frames: 48,
    peak: 0.72,
    palettes: ['charm', 'azure', 'thunder', 'ember', 'venom', 'abyss'],
    variants: ['正面', '出現在腳下', '疊三層', '立體轉動'],
    look: { glow: 0.8, line: 0 },
    seed: 53,
    act: magic,
    forms: ['ring', 'arms', 'tiers', 'split', 'point', 'clash', 'zigzag'],
    moves: ['orbit', 'swirl', 'petal', 'recoil', 'pulse', 'twin'],
    still: 0.55,
  },
} as const satisfies Record<string, KindInfo>;
export type KindId = keyof typeof KINDS;
export const KIND_IDS = Object.keys(KINDS) as KindId[];

export interface WipeInfo {
  name: string;
  palettes: readonly PaletteId[];
  look: Partial<Look>;
  seed: number;
  frames?: number;
  /** 預設從哪裡來、怎麼退（WipePath 的 enter、leave） */
  path?: readonly [number, number];
}
/** 手繪風的火焰轉場（flame.ts）。順序就是著色程式裡的 uForm */
const FLAME: Pick<WipeInfo, 'palettes' | 'frames' | 'look'> = {
  palettes: ['flare', 'ember', 'azure', 'charm', 'venom', 'abyss', 'blood'],
  frames: 40,
  look: { glow: 0.35, line: 0, snap: 0.5 },
};
export const FLAMES = {
  'flame-vortex': { name: '火焰漩渦', ...FLAME, seed: 103, path: [2, 0] },
  'flame-roll': { name: '火浪捲過', ...FLAME, seed: 110, path: [5, 0] },
  'flame-jet': { name: '火焰噴射', ...FLAME, seed: 117, path: [0, 2] },
  'flame-blast': { name: '爆炎吞沒', ...FLAME, seed: 124, path: [0, 0] },
  'flame-streak': { name: '火光疾走', ...FLAME, seed: 131, path: [4, 3] },
  'flame-flow': { name: '烈焰奔流', ...FLAME, seed: 138, path: [0, 1] },
} as const satisfies Record<string, WipeInfo>;
export type FlameId = keyof typeof FLAMES;
export const FLAME_IDS = Object.keys(FLAMES) as FlameId[];

/** 前六個的順序就是著色程式裡的 uSkin */
export const WIPES = {
  'wipe-fire': {
    name: '火焰蓋過',
    palettes: ['ember', 'azure', 'charm', 'venom', 'abyss'],
    look: { glow: 0.35 },
    seed: 61,
  },
  'wipe-water': {
    name: '水淹過',
    palettes: ['water', 'azure', 'venom', 'coral'],
    look: {},
    seed: 68,
  },
  'wipe-ink': {
    name: '墨染開',
    palettes: ['ink', 'blood', 'charm', 'leaf', 'coral'],
    look: { line: 0 },
    seed: 75,
  },
  'wipe-bolt': {
    name: '閃電劈開',
    palettes: ['thunder', 'azure', 'charm', 'ember'],
    look: { glow: 0.4, line: 0 },
    seed: 82,
  },
  'wipe-slash': {
    name: '刀光掃過',
    palettes: ['azure', 'charm', 'ember', 'thunder', 'ink'],
    look: { line: 0, snap: 0.6 },
    seed: 89,
  },
  'wipe-smoke': {
    name: '煙霧籠罩',
    palettes: ['dust', 'dusk', 'ink', 'pastel', 'water'],
    look: { line: 0 },
    seed: 96,
  },
  ...FLAMES,
} as const satisfies Record<string, WipeInfo>;
export type WipeId = keyof typeof WIPES;
export const WIPE_IDS = Object.keys(WIPES) as WipeId[];
export const isFlame = (id: EffectId): id is FlameId => id in FLAMES;
export const WIPE_LOOK: Partial<Look> = { snap: 0.3, rough: 0.35, glow: 0 };
export const WIPE_FRAMES = 32;

export type EffectId = KindId | WipeId;
export const isWipe = (id: EffectId): id is WipeId => id in WIPES;
export const effectName = (id: EffectId): string => (isWipe(id) ? WIPES[id].name : KINDS[id].name);
export const isLoop = (id: EffectId): boolean =>
  !isWipe(id) && Boolean((KINDS[id] as KindInfo).loop);
