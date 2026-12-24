import type { AssetImageRef } from '@/core/assets';
import type { FontValue } from '@/core/fonts';
import { asBool, asHex, asInt, asOneOf, asRecord, asText, createDocTool } from '@/core/storage';
import { asImageRef } from '@/ui/DocImage';

export const TOOL_ID = 'focus-zoom';
/** 畫面的形狀：照圖的比例，或固定的 */
export const RATIOS = ['image', '1:1', '4:5', '9:16', '4:3', '16:9'] as const;
export type Ratio = (typeof RATIOS)[number];
export const BACKS = ['color', 'glow', 'clear'] as const;
/** 一下一下拉近、慢慢拉近、不拉近 */
export const MOVES = ['hits', 'slow', 'still'] as const;
export const GROWS = ['even', 'last', 'first'] as const;
export const SNAPS = ['punch', 'bounce', 'cut'] as const;
export const FLASHES = ['none', 'white', 'black', 'negative'] as const;
export const ENDS = ['cut', 'back'] as const;
export const LINES = [
  'sharp',
  'bundle',
  'bold',
  'teeth',
  'needle',
  'beam',
  'side',
  'none',
] as const;
export type LineKind = (typeof LINES)[number];
/** 線每秒重畫幾次（0＝不動） */
export const REDRAWS = ['0', '8', '12', '24'] as const;
export const SPOTS = ['bottom', 'top', 'center', 'right', 'left'] as const;
export const WHENS = ['always', 'last', 'each'] as const;
export const SOUNDS = ['none', 'drum', 'crash', 'whoosh'] as const;
export type SoundKind = (typeof SOUNDS)[number];
export const MAX_HITS = 6;
export const MAX_TEXT = 60;
export const MAX_ROWS = 6;

export interface FocusZoomDoc {
  image: AssetImageRef | null;
  ratio: Ratio;
  /** 畫面的長邊，px */
  long: number;
  fit: 'cover' | 'contain';
  /** 圖的大小與位移，% */
  scale: number;
  shiftX: number;
  shiftY: number;
  back: (typeof BACKS)[number];
  backColor: string;
  /** 漸層外圈的顏色 */
  backEdge: string;
  /** 對準的地方，畫面的 % */
  aimX: number;
  aimY: number;

  move: (typeof MOVES)[number];
  hits: number;
  /** 最後放大到幾 % */
  zoom: number;
  grow: (typeof GROWS)[number];
  snap: (typeof SNAPS)[number];
  /** 最後歪幾度 */
  tilt: number;
  /** 一下往左、一下往右 */
  swing: boolean;
  /** % */
  shake: number;
  flash: (typeof FLASHES)[number];
  /** 最後一下變黑白 */
  gray: boolean;
  /** 1/100 秒：第一下之前、每一下之間、慢慢拉近要多久、最後停多久 */
  lead: number;
  gap: number;
  slow: number;
  hold: number;
  end: (typeof ENDS)[number];

  line: LineKind;
  lineColor: string;
  /** % */
  amount: number;
  width: number;
  /** 中間留空多大 */
  hole: number;
  alpha: number;
  redraw: (typeof REDRAWS)[number];
  /** 線畫在圖的後面（去背的圖才看得到） */
  behind: boolean;
  /** 還沒拉近時就有線 */
  early: boolean;
  seed: number;

  text: string;
  font: FontValue;
  textColor: string;
  rimColor: string;
  /** % */
  rim: number;
  textSize: number;
  spot: (typeof SPOTS)[number];
  textTilt: number;
  when: (typeof WHENS)[number];

  sound: SoundKind;
}
export const initialDoc = (): FocusZoomDoc => ({
  image: null,
  ratio: 'image',
  long: 720,
  fit: 'cover',
  scale: 100,
  shiftX: 0,
  shiftY: 0,
  back: 'color',
  backColor: '#ffffff',
  backEdge: '#ffd54a',
  /* 示範的人的臉 */
  aimX: 50,
  aimY: 54,
  move: 'hits',
  hits: 3,
  zoom: 230,
  grow: 'even',
  snap: 'punch',
  tilt: 0,
  swing: false,
  shake: 100,
  flash: 'none',
  gray: false,
  lead: 25,
  gap: 50,
  slow: 240,
  hold: 120,
  end: 'cut',
  line: 'sharp',
  lineColor: '#000000',
  amount: 100,
  width: 100,
  hole: 74,
  alpha: 100,
  redraw: '12',
  behind: false,
  early: false,
  seed: 1,
  text: '',
  font: { source: 'google', family: 'Noto Sans TC', weight: 900 },
  textColor: '#ffffff',
  rimColor: '#000000',
  rim: 100,
  textSize: 100,
  spot: 'bottom',
  textTilt: 0,
  when: 'always',
  sound: 'drum',
});
/** 換行最多 MAX_ROWS 行 */
const cleanText = (v: unknown): string =>
  asText(v, '', MAX_TEXT).split('\n').slice(0, MAX_ROWS).join('\n');
export function normalize(raw: unknown): FocusZoomDoc {
  const d = asRecord(raw);
  const f = initialDoc();
  const font = asRecord(d.font);
  return {
    image: asImageRef(d.image),
    ratio: asOneOf(d.ratio, RATIOS, f.ratio),
    long: asInt(d.long, f.long, 240, 1920),
    fit: asOneOf(d.fit, ['cover', 'contain'] as const, f.fit),
    scale: asInt(d.scale, 100, 30, 300),
    shiftX: asInt(d.shiftX, 0, -100, 100),
    shiftY: asInt(d.shiftY, 0, -100, 100),
    back: asOneOf(d.back, BACKS, f.back),
    backColor: asHex(d.backColor, f.backColor),
    backEdge: asHex(d.backEdge, f.backEdge),
    aimX: asInt(d.aimX, f.aimX, 0, 100),
    aimY: asInt(d.aimY, f.aimY, 0, 100),
    move: asOneOf(d.move, MOVES, f.move),
    hits: asInt(d.hits, f.hits, 1, MAX_HITS),
    zoom: asInt(d.zoom, f.zoom, 110, 800),
    grow: asOneOf(d.grow, GROWS, f.grow),
    snap: asOneOf(d.snap, SNAPS, f.snap),
    tilt: asInt(d.tilt, 0, -30, 30),
    swing: asBool(d.swing, f.swing),
    shake: asInt(d.shake, 100, 0, 300),
    flash: asOneOf(d.flash, FLASHES, f.flash),
    gray: asBool(d.gray, f.gray),
    lead: asInt(d.lead, f.lead, 0, 200),
    gap: asInt(d.gap, f.gap, 10, 200),
    slow: asInt(d.slow, f.slow, 50, 800),
    hold: asInt(d.hold, f.hold, 20, 500),
    end: asOneOf(d.end, ENDS, f.end),
    line: asOneOf(d.line, LINES, f.line),
    lineColor: asHex(d.lineColor, f.lineColor),
    amount: asInt(d.amount, 100, 20, 250),
    width: asInt(d.width, 100, 30, 300),
    hole: asInt(d.hole, f.hole, 20, 160),
    alpha: asInt(d.alpha, 100, 10, 100),
    redraw: asOneOf(d.redraw, REDRAWS, f.redraw),
    behind: asBool(d.behind, f.behind),
    early: asBool(d.early, f.early),
    seed: asInt(d.seed, 1, 1, 99999),
    text: cleanText(d.text),
    font: {
      source: asOneOf(font.source, ['google', 'local', 'upload'] as const, f.font.source),
      family: asText(font.family, f.font.family, 200).trim() || f.font.family,
      weight: asInt(font.weight, f.font.weight, 100, 900),
    },
    textColor: asHex(d.textColor, f.textColor),
    rimColor: asHex(d.rimColor, f.rimColor),
    rim: asInt(d.rim, 100, 0, 250),
    textSize: asInt(d.textSize, 100, 40, 250),
    spot: asOneOf(d.spot, SPOTS, f.spot),
    textTilt: asInt(d.textTilt, 0, -30, 30),
    when: asOneOf(d.when, WHENS, f.when),
    sound: asOneOf(d.sound, SOUNDS, f.sound),
  };
}
export const tool = createDocTool<FocusZoomDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
export const imageIds = (d: FocusZoomDoc): string[] => (d.image ? [d.image.id] : []);

/** 畫面多大：長邊固定，寬高都是偶數（影片要偶數） */
export function frameSize(d: Pick<FocusZoomDoc, 'ratio' | 'long' | 'image'>): {
  width: number;
  height: number;
} {
  const [a = 1, b = 1] =
    d.ratio === 'image'
      ? d.image
        ? [d.image.width, d.image.height]
        : [1, 1]
      : d.ratio.split(':').map(Number);
  /* 太細長的圖裁一點，不然線擠在一起 */
  const r = Math.min(2.6, Math.max(1 / 2.6, a / b));
  const even = (v: number) => 2 * Math.max(1, Math.round(v / 2));
  return r >= 1
    ? { width: even(d.long), height: even(d.long / r) }
    : { width: even(d.long * r), height: even(d.long) };
}
