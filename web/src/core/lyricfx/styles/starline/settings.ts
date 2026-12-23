/** 「星線連字」的設定與面板 */
import type { LyricControlSection, LyricFont } from '../../types';
import { asAmount, asColor, asFlag, asFont } from '../common';
import { STARLINE_TEXT as T } from './strings';

export interface StarlineSettings {
  font: LyricFont;
  /** 一般字的大小（基準畫面的 px） */
  fontSize: number;
  /** 最大的字是一般字的幾 % */
  contrast: number;
  /** 直向拉長（%） */
  tall: number;
  /** 散開的範圍（畫面的 %） */
  spread: number;
  textColor: string;
  shadeA: string;
  shadeB: string;
  /** 色影錯開的距離 */
  shade: number;
  lineColor: string;
  lineWidth: number;
  /** 每個字隔多久（毫秒） */
  pace: number;
  /** 鏡頭跟著字移動的程度（%） */
  camera: number;
  stars: boolean;
  /** 散在周圍的小星屑 */
  sparks: number;
  /** 換句時整個甩出去 */
  whip: boolean;
}
const R = {
  fontSize: { min: 30, max: 160, step: 1 },
  contrast: { min: 100, max: 400, step: 5 },
  tall: { min: 100, max: 220, step: 5 },
  spread: { min: 30, max: 100, step: 1 },
  shade: { min: 0, max: 30, step: 1 },
  lineWidth: { min: 0, max: 8, step: 1 },
  pace: { min: 80, max: 600, step: 10 },
  camera: { min: 0, max: 100, step: 1 },
  sparks: { min: 0, max: 100, step: 1 },
} as const;
export const STARLINE_FONT: LyricFont = { source: 'google', family: 'Noto Serif TC', weight: 900 };
export const starlineDefaults = (): StarlineSettings => ({
  font: { ...STARLINE_FONT },
  fontSize: 92,
  contrast: 250,
  tall: 145,
  spread: 82,
  textColor: '#ffffff',
  shadeA: '#3a55c8',
  shadeB: '#a04fd6',
  shade: 9,
  lineColor: '#e8ecff',
  lineWidth: 2,
  pace: 230,
  camera: 55,
  stars: true,
  sparks: 45,
  whip: true,
});
export function normalizeStarline(raw: unknown): StarlineSettings {
  const d = starlineDefaults();
  if (!raw || typeof raw !== 'object') return d;
  const o = raw as Record<string, unknown>;
  const n = (k: keyof typeof R) => asAmount(o[k], R[k], d[k]);
  return {
    font: asFont(o.font, d.font),
    fontSize: n('fontSize'),
    contrast: n('contrast'),
    tall: n('tall'),
    spread: n('spread'),
    textColor: asColor(o.textColor, d.textColor),
    shadeA: asColor(o.shadeA, d.shadeA),
    shadeB: asColor(o.shadeB, d.shadeB),
    shade: n('shade'),
    lineColor: asColor(o.lineColor, d.lineColor),
    lineWidth: n('lineWidth'),
    pace: n('pace'),
    camera: n('camera'),
    stars: asFlag(o.stars, d.stars),
    sparks: n('sparks'),
    whip: asFlag(o.whip, d.whip),
  };
}
const palette = (
  name: string,
  textColor: string,
  shadeA: string,
  shadeB: string,
  lineColor: string,
) => ({
  name,
  values: { textColor, shadeA, shadeB, lineColor },
});
export const STARLINE_CONTROLS: readonly LyricControlSection[] = [
  {
    id: 'text',
    title: T.sections.text,
    controls: [
      { kind: 'font', key: 'font', label: T.font, previewText: '連成星座的字' },
      {
        kind: 'slider',
        key: 'fontSize',
        label: T.fontSize,
        hint: T.fontSizeHint,
        unit: 'px',
        ...R.fontSize,
      },
      {
        kind: 'slider',
        key: 'contrast',
        label: T.contrast,
        hint: T.contrastHint,
        unit: '%',
        ...R.contrast,
      },
      { kind: 'slider', key: 'tall', label: T.tall, unit: '%', ...R.tall },
      { kind: 'slider', key: 'spread', label: T.spread, unit: '%', ...R.spread },
    ],
  },
  {
    id: 'colors',
    title: T.sections.colors,
    controls: [
      {
        kind: 'presets',
        key: 'textColor',
        label: T.presets,
        keys: ['textColor', 'shadeA', 'shadeB', 'lineColor'],
        builtins: [
          palette(T.presetNames.night, '#ffffff', '#3a55c8', '#a04fd6', '#e8ecff'),
          palette(T.presetNames.gold, '#fff8e6', '#b8791f', '#d6503a', '#ffe2a0'),
          palette(T.presetNames.sea, '#f2ffff', '#0f8fb0', '#2f5fe0', '#b8f4ff'),
          palette(T.presetNames.blood, '#fff2f0', '#b01228', '#5a1040', '#ff9a96'),
          palette(T.presetNames.ink, '#1b1d2a', '#8fb4e8', '#e8a0c0', '#4a5070'),
        ],
      },
      { kind: 'color', key: 'textColor', label: T.textColor },
      { kind: 'color', key: 'shadeA', label: T.shadeA },
      { kind: 'color', key: 'shadeB', label: T.shadeB },
      { kind: 'slider', key: 'shade', label: T.shade, hint: T.shadeHint, unit: 'px', ...R.shade },
      { kind: 'color', key: 'lineColor', label: T.lineColor },
      { kind: 'slider', key: 'lineWidth', label: T.lineWidth, unit: 'px', ...R.lineWidth },
    ],
  },
  {
    id: 'motion',
    title: T.sections.motion,
    controls: [
      { kind: 'slider', key: 'pace', label: T.pace, hint: T.paceHint, unit: 'ms', ...R.pace },
      {
        kind: 'slider',
        key: 'camera',
        label: T.camera,
        hint: T.cameraHint,
        unit: '%',
        ...R.camera,
      },
      { kind: 'toggle', key: 'stars', label: T.stars },
      { kind: 'slider', key: 'sparks', label: T.sparks, unit: '%', ...R.sparks },
      { kind: 'toggle', key: 'whip', label: T.whip },
    ],
  },
  {
    id: 'position',
    title: T.sections.position,
    controls: [{ kind: 'region', key: 'region', label: T.region, hint: T.regionHint }],
  },
];
