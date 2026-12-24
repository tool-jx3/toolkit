/** 史萊姆捏捏樂的資料：規格 docs/refactor/specs/slime-squish.md */
import { type AssetImageRef, createAssetStore } from '@/core/assets';
import {
  asArray,
  asBool,
  asHex,
  asInt,
  asNumber,
  asOneOf,
  asRecord,
  asText,
  createDocTool,
} from '@/core/storage';
import { asImageRef } from '@/ui/DocImage';
import { CHEEKS, EYES, type FaceLook, MOUTHS } from './face';
import type { Feel } from './jelly';
import { BACKDROPS, LIGHTS, PATTERNS, type SlimeLook } from './look';
import { MOVES, type MoveKind, type Take, TOOLS, type ToolKind } from './play';
import { SAMPLES, type SampleData } from './samples';
import { BODIES, CORES, HATS } from './shapes';

export const TOOL_ID = 'slime-squish';
export const ASPECTS = ['1:1', '4:3', '16:9', '3:4'] as const;
export type Aspect = (typeof ASPECTS)[number];
export const aspectOf = (a: Aspect): number => {
  const [w, h] = a.split(':').map(Number);
  return w / h;
};
export const ORDERS = ['order', 'random'] as const;
export interface PlayDoc {
  /** 每戳一下說一句，一行一句 */
  lines: string;
  order: (typeof ORDERS)[number];
  /** 戳幾下之後發生的事；0 是沒有 */
  goal: number;
  goalText: string;
  tools: ToolKind[];
  moves: boolean;
  sound: boolean;
  accent: string;
}
export interface SlimeDoc {
  title: string;
  look: SlimeLook;
  picture: AssetImageRef | null;
  feel: Feel;
  /** 手的力氣與範圍 */
  power: number;
  radius: number;
  move: MoveKind;
  /** 動作的幅度 */
  amount: number;
  /** 碰到時換表情 */
  react: boolean;
  take: Take | null;
  /** 動畫存哪一個：動作，或錄下來的 */
  from: 'move' | 'take';
  aspect: Aspect;
  /** 動畫自動留邊 */
  fit: boolean;
  laps: number;
  play: PlayDoc;
}
export const MAX_TAKE = 15 * 60;
const FACE: FaceLook = {
  eyes: 'shine',
  mouth: 'smile',
  cheek: 'soft',
  color: '#1d2a24',
  iris: '#e8a33a',
  cheekColor: '#ff8fa3',
  gap: 50,
  size: 50,
  height: 50,
};
const LOOK: SlimeLook = {
  body: 'dome',
  wide: 1,
  tall: 1,
  colorA: '#5fd36a',
  colorB: '#f5e36b',
  pattern: 'plain',
  amount: 50,
  clear: 72,
  gloss: 82,
  metal: 0,
  pearl: 0,
  glow: 0,
  sparkle: 0,
  bubbles: 22,
  face: FACE,
  core: 'none',
  coreColor: '#ffd34d',
  coreSize: 100,
  hat: 'none',
  hatColor: '#f2bd3d',
  hatSize: 100,
  light: 'studio',
  shadow: 60,
  backdrop: 'none',
  backA: '#eef3ea',
  backB: '#c6dcb8',
};
const FEEL: Feel = { firm: 38, damp: 24, sag: 22, sticky: false };

const lookOf = (raw: unknown): SlimeLook => {
  const r = asRecord(raw);
  const f = asRecord(r.face);
  const n = (k: keyof SlimeLook) => asNumber(r[k], LOOK[k] as number, 0, 100);
  const c = (k: keyof SlimeLook) => asHex(r[k], LOOK[k] as string);
  return {
    body: asOneOf(r.body, BODIES, LOOK.body),
    wide: asNumber(r.wide, 1, 0.6, 1.5),
    tall: asNumber(r.tall, 1, 0.6, 1.5),
    colorA: c('colorA'),
    colorB: c('colorB'),
    pattern: asOneOf(r.pattern, PATTERNS, LOOK.pattern),
    amount: n('amount'),
    clear: n('clear'),
    gloss: n('gloss'),
    metal: n('metal'),
    pearl: n('pearl'),
    glow: n('glow'),
    sparkle: n('sparkle'),
    bubbles: n('bubbles'),
    face: {
      eyes: asOneOf(f.eyes, EYES, FACE.eyes),
      mouth: asOneOf(f.mouth, MOUTHS, FACE.mouth),
      cheek: asOneOf(f.cheek, CHEEKS, FACE.cheek),
      color: asHex(f.color, FACE.color),
      iris: asHex(f.iris, FACE.iris),
      cheekColor: asHex(f.cheekColor, FACE.cheekColor),
      gap: asNumber(f.gap, 50, 0, 100),
      size: asNumber(f.size, 50, 0, 100),
      height: asNumber(f.height, 50, 0, 100),
    },
    core: asOneOf(r.core, CORES, LOOK.core),
    coreColor: c('coreColor'),
    coreSize: asNumber(r.coreSize, 100, 40, 160),
    hat: asOneOf(r.hat, HATS, LOOK.hat),
    hatColor: c('hatColor'),
    hatSize: asNumber(r.hatSize, 100, 40, 180),
    light: asOneOf(r.light, LIGHTS, LOOK.light),
    shadow: n('shadow'),
    backdrop: asOneOf(r.backdrop, BACKDROPS, LOOK.backdrop),
    backA: c('backA'),
    backB: c('backB'),
  };
};
const feelOf = (raw: unknown): Feel => {
  const r = asRecord(raw);
  return {
    firm: asNumber(r.firm, FEEL.firm, 0, 100),
    damp: asNumber(r.damp, FEEL.damp, 0, 100),
    sag: asNumber(r.sag, FEEL.sag, 0, 100),
    sticky: asBool(r.sticky, false),
  };
};
/** 錄下來的操作：每一步的數字個數要對，不然會把身體算壞 */
const SIZES = [15, 6, 3, 4];
const takeOf = (raw: unknown): Take | null => {
  if (!raw || typeof raw !== 'object') return null;
  const r = asRecord(raw);
  const steps = asArray(r.steps)
    .slice(0, 8000)
    .filter(
      (s): s is number[] =>
        Array.isArray(s) && s.length === SIZES[s[1]] && s.every((v) => Number.isFinite(v)),
    )
    .map((s) => s.map((v) => Math.max(-1e4, Math.min(1e4, v))))
    .sort((a, b) => a[0] - b[0]);
  return steps.length ? { ticks: asInt(r.ticks, 300, 30, MAX_TAKE), steps } : null;
};
const LINES = ['噗啾。', '……好癢。', '再戳就要生氣了。', '（它好像很享受）'].join('\n');

export function normalizeDoc(raw: unknown): SlimeDoc {
  const r = asRecord(raw);
  const p = asRecord(r.play);
  const tools = asArray(p.tools).filter((t): t is ToolKind => TOOLS.includes(t as ToolKind));
  return {
    title: asText(r.title, SAMPLES[0].data.title, 40),
    look: lookOf(r.look),
    picture: asImageRef(r.picture),
    feel: feelOf(r.feel),
    power: asNumber(r.power, 55, 0, 100),
    radius: asNumber(r.radius, 35, 0, 100),
    move: asOneOf(r.move, MOVES, 'bounce'),
    amount: asNumber(r.amount, 55, 0, 100),
    react: asBool(r.react, true),
    take: takeOf(r.take),
    from: asOneOf(r.from, ['move', 'take'] as const, 'move'),
    aspect: asOneOf(r.aspect, ASPECTS, '1:1'),
    fit: asBool(r.fit, true),
    laps: asInt(r.laps, 1, 1, 6),
    play: {
      lines: asText(p.lines, LINES, 2000),
      order: asOneOf(p.order, ORDERS, 'order'),
      goal: asInt(p.goal, 0, 0, 999),
      goalText: asText(p.goalText, '史萊姆吐出了一把生鏽的鑰匙。', 300),
      tools: tools.length ? TOOLS.filter((t) => tools.includes(t)) : [...TOOLS],
      moves: asBool(p.moves, true),
      sound: asBool(p.sound, true),
      accent: asHex(p.accent, '#2f7d4a'),
    },
  };
}
/** 套用範本：沒寫到的用預設值；背景開關、匯出與玩家網頁的設定留著 */
export function withSample(now: SlimeDoc, s: SampleData): SlimeDoc {
  return normalizeDoc({
    ...now,
    title: s.title,
    look: {
      ...LOOK,
      ...s.look,
      face: { ...FACE, ...s.look.face },
      backdrop: now.look.backdrop,
    },
    picture: null,
    feel: { ...FEEL, ...s.feel },
    move: s.move ?? 'breathe',
    take: null,
    from: 'move',
  });
}
export const initialDoc = (): SlimeDoc => withSample(normalizeDoc(null), SAMPLES[0].data);

export const tool = createDocTool<SlimeDoc>({
  id: TOOL_ID,
  initial: initialDoc,
  normalize: normalizeDoc,
});
export const assets = createAssetStore(TOOL_ID);
export const pictureIds = (d: SlimeDoc): string[] => (d.picture ? [d.picture.id] : []);
