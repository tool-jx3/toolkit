/**
 * 外觀設定（Design）與算好的樣子（Look）。每一項不是固定的零件，就是 'auto'（交給主題與花樣編號決定）：
 * 編號 0 是主題的標準樣子，換編號只會換掉還是 'auto' 的那些。
 */
import {
  contrastRatio,
  formatHex,
  hsvToRgb,
  oklabDistance,
  parseColor,
  relativeLuminance,
  rgbToHsv,
  rgbToOklab,
} from '@/core/color';
import type { FontValue } from '@/core/fonts';
import { asBool, asHex, asInt, asOneOf, asRecord } from '@/core/storage';
import { createRandom, mix } from '@/core/vector/kit';
import { CENTRE_IDS, type CentreId } from './art/centres';
import { CORNER_IDS, type CornerId } from './art/corners';
import { FRAME_IDS, type FrameId } from './art/frames';
import { GROUND_IDS, type GroundId } from './art/grounds';
import { HEAD_IDS, type HeadId } from './art/heads';
import { ICON_IDS, type IconId } from './art/icons';
import { FINISHES, type Finish, TONE_KEYS, type ToneKey, type Tones } from './art/pen';
import { SCENE_IDS, type SceneId } from './art/scenes';
import {
  type FontKind,
  GRADIENTS,
  type GradientId,
  SCATTERS,
  type ScatterId,
  TEXTURES,
  type TextureId,
  THEME_IDS,
  THEMES,
  type Theme,
  themeOf,
} from './themes';

export const AUTO = 'auto';
export type Auto<T> = T | typeof AUTO;
/** 角落花飾放哪幾角 */
export const CORNER_SPOTS = ['four', 'top', 'bottom', 'slash', 'back'] as const;
export type CornerSpot = (typeof CORNER_SPOTS)[number];
/** 邊線中間的小圓徽 */
export const SIDES = ['none', 'x', 'y', 'four'] as const;
export type SideId = (typeof SIDES)[number];
/** 內文後面的底 */
export const PLATES = ['none', 'soft', 'panel'] as const;
export type PlateId = (typeof PLATES)[number];
export const LAYOUTS = ['top', 'centre', 'left'] as const;
export type LayoutId = (typeof LAYOUTS)[number];
export const TITLE_FX = ['none', 'outline', 'shadow', 'glow', 'emboss'] as const;
export type TitleFx = (typeof TITLE_FX)[number];
export const ALIGNS = ['left', 'center', 'right', 'justify'] as const;
export type AlignId = (typeof ALIGNS)[number];
export const VALIGNS = ['top', 'middle', 'bottom'] as const;
export type ValignId = (typeof VALIGNS)[number];

/** 卡片大小：設計時的 px 與印出來的 mm */
export const SIZES = {
  wide: ['橫式 4：3', 960, 720, 88, 66],
  tall: ['直式 3：4', 720, 960, 66, 88],
  poker: ['撲克牌', 750, 1050, 63, 88],
  pokerWide: ['撲克牌橫放', 1050, 750, 88, 63],
  tarot: ['塔羅牌', 700, 1200, 70, 120],
  square: ['正方形', 840, 840, 70, 70],
  name: ['名片', 1050, 630, 91, 55],
  banner: ['橫幅 16：9', 1120, 630, 112, 63],
  custom: ['自訂', 960, 720, 88, 66],
} as const satisfies Record<string, readonly [string, number, number, number, number]>;
export type SizeId = keyof typeof SIZES;
export const SIZE_IDS = Object.keys(SIZES) as SizeId[];
export const SIDE_MIN = 240;
export const SIDE_MAX = 2000;

/** 可以交給主題決定的零件 */
export const PARTS = {
  finish: FINISHES as readonly string[],
  frame: FRAME_IDS as readonly string[],
  corner: CORNER_IDS as readonly string[],
  cornerAt: CORNER_SPOTS as readonly string[],
  sides: SIDES as readonly string[],
  icon: ICON_IDS as readonly string[],
  ground: GROUND_IDS as readonly string[],
  centre: CENTRE_IDS as readonly string[],
  head: HEAD_IDS as readonly string[],
  scene: SCENE_IDS as readonly string[],
  gradient: GRADIENTS as readonly string[],
  texture: TEXTURES as readonly string[],
  scatter: SCATTERS as readonly string[],
  plate: PLATES as readonly string[],
} as const;
export type PartKey = keyof typeof PARTS;
export const PART_KEYS = Object.keys(PARTS) as PartKey[];
export interface Chosen {
  finish: Finish;
  frame: FrameId;
  corner: CornerId;
  cornerAt: CornerSpot;
  sides: SideId;
  icon: IconId;
  ground: GroundId;
  centre: CentreId;
  head: HeadId;
  scene: SceneId;
  gradient: GradientId;
  texture: TextureId;
  scatter: ScatterId;
  plate: PlateId;
}
/** 滑桿：[預設, 最小, 最大] */
export const SLIDES = {
  /** 花飾簡單～細緻、花飾密度、花飾大小、外框粗細 */
  fine: [50, 0, 100],
  rich: [60, 0, 100],
  orn: [100, 40, 180],
  band: [100, 50, 180],
  /** 底紋的深淺與大小 */
  groundPower: [50, 0, 100],
  groundSize: [100, 40, 260],
  centrePower: [50, 0, 100],
  centreSize: [100, 40, 180],
  scenePower: [80, 0, 100],
  texturePower: [50, 0, 100],
  gradientPower: [50, 0, 100],
  scatterPower: [40, 0, 100],
  vignette: [20, 0, 100],
  /** 圓角，短邊的 0.1% */
  radius: [0, 0, 120],
  titleSize: [100, 40, 220],
  bodySize: [100, 40, 220],
  leading: [165, 110, 260],
} as const satisfies Record<string, readonly [number, number, number]>;
export type SlideKey = keyof typeof SLIDES;
export const SLIDE_KEYS = Object.keys(SLIDES) as SlideKey[];

export type Design = { [K in PartKey]: Auto<Chosen[K]> } & Record<SlideKey, number> & {
    theme: string;
    /** 花樣編號 */
    seed: number;
    size: SizeId;
    w: number;
    h: number;
    /** 主色：空的就用主題的；有給就把整組顏色轉過去 */
    main: string;
    /** 個別改掉的顏色（空的＝跟著主題或主色） */
    tones: Record<ToneKey, string>;
    layout: LayoutId;
    align: AlignId;
    valign: ValignId;
    titleFont: FontValue | null;
    bodyFont: FontValue | null;
    titleFx: TitleFx;
    /** 標題的顏色，空的＝自動 */
    titleInk: string;
    /** 標題拉開字距 */
    spaced: boolean;
  };

const blankTones = (): Record<ToneKey, string> => ({
  ground: '',
  panel: '',
  metal: '',
  second: '',
  ink: '',
  accent: '',
});
export const makeDesign = (patch: Partial<Design> = {}): Design => ({
  ...(Object.fromEntries(PART_KEYS.map((k) => [k, AUTO])) as { [K in PartKey]: Auto<Chosen[K]> }),
  ...(Object.fromEntries(SLIDE_KEYS.map((k) => [k, SLIDES[k][0]])) as Record<SlideKey, number>),
  theme: 'casefile',
  seed: 0,
  size: 'wide',
  w: 960,
  h: 720,
  main: '',
  tones: blankTones(),
  layout: 'top',
  align: 'center',
  valign: 'middle',
  titleFont: null,
  bodyFont: null,
  titleFx: 'none',
  titleInk: '',
  spaced: false,
  ...patch,
});
const asColor = (v: unknown): string => asHex(v, '');
export function asFont(v: unknown): FontValue | null {
  const r = asRecord(v);
  if (typeof r.family !== 'string' || !r.family) return null;
  return {
    source: asOneOf(r.source, ['google', 'local', 'upload'] as const, 'google'),
    family: r.family.slice(0, 120),
    weight: asInt(r.weight, 400, 100, 900),
  };
}
export function asDesign(raw: unknown): Design {
  const r = asRecord(raw);
  const base = makeDesign();
  const tones = asRecord(r.tones);
  const out = {
    ...base,
    theme: asOneOf(r.theme, THEME_IDS, base.theme),
    seed: asInt(r.seed, 0, 0, 999999),
    size: asOneOf(r.size, SIZE_IDS, 'wide'),
    w: asInt(r.w, 960, SIDE_MIN, SIDE_MAX),
    h: asInt(r.h, 720, SIDE_MIN, SIDE_MAX),
    main: asColor(r.main),
    tones: Object.fromEntries(TONE_KEYS.map((k) => [k, asColor(tones[k])])) as Record<
      ToneKey,
      string
    >,
    layout: asOneOf(r.layout, LAYOUTS, 'top'),
    align: asOneOf(r.align, ALIGNS, 'center'),
    valign: asOneOf(r.valign, VALIGNS, 'middle'),
    titleFont: asFont(r.titleFont),
    bodyFont: asFont(r.bodyFont),
    titleFx: asOneOf(r.titleFx, TITLE_FX, 'none'),
    titleInk: asColor(r.titleInk),
    spaced: asBool(r.spaced, false),
  } as Design;
  const loose = out as unknown as Record<string, unknown>;
  for (const k of PART_KEYS) loose[k] = asOneOf(r[k] as string, [AUTO, ...PARTS[k]], AUTO);
  for (const k of SLIDE_KEYS) loose[k] = asInt(r[k], SLIDES[k][0], SLIDES[k][1], SLIDES[k][2]);
  return out;
}
export const sizeOf = (d: Pick<Design, 'size' | 'w' | 'h'>): readonly [number, number] =>
  d.size === 'custom' ? [d.w, d.h] : [SIZES[d.size][1], SIZES[d.size][2]];
/** 印出來多大（mm）；自訂的照長邊 88 mm */
export function printSize(d: Pick<Design, 'size' | 'w' | 'h'>): readonly [number, number] {
  if (d.size !== 'custom') return [SIZES[d.size][3], SIZES[d.size][4]];
  const k = 88 / Math.max(d.w, d.h);
  return [Math.round(d.w * k * 10) / 10, Math.round(d.h * k * 10) / 10];
}

/* ---------- 顏色 ---------- */

const rgb = (hex: string) => parseColor(hex) ?? { r: 0, g: 0, b: 0, a: 1 };
export const isDark = (hex: string): boolean => relativeLuminance(rgb(hex)) < 0.2;
/** 在底色上看得清楚：對比不夠時往黑或白推，哪一邊推到底比較清楚就往哪一邊 */
export function readable(color: string, under: string, min = 4.5): string {
  const to =
    contrastRatio('#ffffff', under) > contrastRatio('#000000', under) ? '#ffffff' : '#000000';
  let c = color;
  for (let i = 1; i <= 10 && contrastRatio(c, under) < min; i++) c = mix(color, to, i / 10);
  return c;
}
/** 轉色相：主題的花飾色轉到主色，其他顏色跟著轉同樣的角度；飽和度跟著主色的比例 */
export function shiftTones(t: Tones, main: string): Tones {
  const from = rgbToHsv(rgb(t.metal));
  const to = rgbToHsv(rgb(main));
  const turn = to.h - from.h;
  const k = from.s > 0.05 ? to.s / from.s : 1;
  const spin = (hex: string, own = false): string => {
    const c = rgbToHsv(rgb(hex));
    return formatHex(
      hsvToRgb({
        h: (((c.h + turn) % 360) + 360) % 360,
        s: Math.min(1, c.s * (own ? 1 : Math.min(1.6, k))),
        v: c.v,
      }),
      false,
    );
  };
  const ground = spin(t.ground);
  return {
    ground,
    panel: spin(t.panel),
    metal: contrastRatio(main, ground) < 1.7 ? readable(main, ground, 1.9) : main,
    second: spin(t.second, true),
    ink: readable(spin(t.ink), ground, 7),
    accent: readable(spin(t.accent, true), ground),
  };
}
export function tonesOf(d: Pick<Design, 'theme' | 'main' | 'tones'>): Tones {
  const base = themeOf(d.theme).tones;
  const t = d.main ? shiftTones(base, d.main) : { ...base };
  for (const k of TONE_KEYS) if (d.tones[k]) t[k] = d.tones[k];
  /* 只換了底色時，字還是要看得到 */
  if (d.tones.ground && !d.tones.ink) t.ink = readable(t.ink, t.ground, 7);
  if (d.tones.ground && !d.tones.accent) t.accent = readable(t.accent, t.ground);
  return t;
}
/** 由圖片的主要顏色（占比多的在前）配一組：最大的當底，最鮮豔的當花飾 */
export function tonesFromPalette(colors: readonly { hex: string; share: number }[]): Tones | null {
  if (!colors.length) return null;
  const vivid = (hex: string) => {
    const c = rgbToHsv(rgb(hex));
    return c.s * Math.min(1, c.v * 1.4);
  };
  const base = colors[0]!.hex;
  const dark = relativeLuminance(rgb(base)) < 0.24;
  const ground = dark
    ? mix(base, '#000000', 0.25)
    : mix(base, '#ffffff', relativeLuminance(rgb(base)) < 0.6 ? 0.72 : 0.35);
  const rest = [...colors].sort((a, b) => vivid(b.hex) - vivid(a.hex)).map((c) => c.hex);
  const metal = readable(rest[0] ?? base, ground, 2.6);
  const second = readable(rest[1] ?? metal, ground, 2.2);
  return {
    ground,
    panel: mix(ground, '#ffffff', dark ? 0.1 : 0.55),
    metal,
    second,
    ink: readable(mix(ground, dark ? '#ffffff' : '#000000', 0.8), ground, 8),
    accent: readable(mix(rest[0] ?? base, rest[1] ?? base, 0.2), ground),
  };
}
const FAR: Record<ToneKey, number> = {
  ground: 2.4,
  panel: 0.4,
  metal: 1.4,
  second: 0.7,
  ink: 0.4,
  accent: 0.6,
};
/** 顏色最接近的主題 */
export function nearThemes(t: Tones, n: number): Theme[] {
  const lab = (hex: string) => rgbToOklab(rgb(hex));
  const mine = TONE_KEYS.map((k) => [k, lab(t[k])] as const);
  return THEMES.map((theme) => ({
    theme,
    d: mine.reduce((s, [k, c]) => s + oklabDistance(c, lab(theme.tones[k])) * FAR[k], 0),
  }))
    .sort((a, b) => a.d - b.d)
    .slice(0, n)
    .map((v) => v.theme);
}

/* ---------- 字型 ---------- */

const KIND_FONT: Record<FontKind, readonly [string, number, number]> = {
  serif: ['Noto Serif TC', 700, 500],
  sans: ['Noto Sans TC', 700, 400],
  kai: ['LXGW WenKai TC', 700, 400],
  classic: ['Cactus Classical Serif', 400, 400],
  sung: ['Chiron Sung HK', 700, 400],
  hei: ['Chiron Hei HK', 800, 400],
  mono: ['LXGW WenKai Mono TC', 700, 400],
};
export const kindFont = (k: FontKind, title: boolean): FontValue => ({
  source: 'google',
  family: KIND_FONT[k][0],
  weight: KIND_FONT[k][title ? 1 : 2],
});

/* ---------- 算出樣子 ---------- */

export interface Look extends Chosen {
  tones: Tones;
  title: FontValue;
  body: FontValue;
}
export function lookOf(d: Design): Look {
  const theme = themeOf(d.theme);
  const pick = <T>(key: string, pool: readonly T[]): T =>
    d.seed === 0 ? pool[0]! : createRandom(`${d.theme}-${d.seed}-${key}`).pick(pool);
  const auto: Chosen = {
    finish: theme.finish,
    frame: pick('frame', theme.frames),
    corner: pick('corner', theme.corners),
    cornerAt: pick('at', ['four', 'four', 'four', 'slash', 'back']),
    sides: pick('sides', ['none', 'none', 'none', 'x']),
    icon: pick('icon', theme.icons),
    ground: pick('ground', theme.grounds),
    centre: pick('centre', theme.centres),
    head: pick('head', theme.heads),
    scene: pick('scene', theme.scenes),
    gradient: theme.gradient,
    texture: theme.texture,
    scatter: theme.scatter,
    plate: 'soft',
  };
  const out = { ...auto } as Record<PartKey, string>;
  for (const k of PART_KEYS) if (d[k] !== AUTO) out[k] = d[k];
  return {
    ...(out as unknown as Chosen),
    tones: tonesOf(d),
    title: d.titleFont ?? kindFont(theme.title, true),
    body: d.bodyFont ?? kindFont(theme.body, false),
  };
}
