/**
 * 按鈕樣式的範本（規格 F21、3.5）：本站自己配的 8 組，只換樣式（大小、字、圖示、按鈕上的字不變；底圖保留）。
 */
import type { ButtonStyle } from './model';

export interface StylePreset {
  id: string;
  /** 換掉的樣式欄位 */
  style: Partial<ButtonStyle>;
}

const serif = { source: 'google', family: 'Noto Serif TC', weight: 700 } as const;
const sans = { source: 'google', family: 'Noto Sans TC', weight: 700 } as const;

export const STYLE_PRESETS: readonly StylePreset[] = [
  {
    id: 'plain',
    style: {
      font: { ...sans },
      textColor: '#2b2f36',
      outline: 0,
      bg: 'solid',
      bgColor: '#ffffff',
      border: 2,
      borderColor: '#9aa4b2',
      borderStyle: 'solid',
      radius: 10,
      padding: 8,
      iconPos: 'left',
      iconFollow: true,
    },
  },
  {
    id: 'parchment',
    style: {
      font: { ...serif },
      textColor: '#4a3520',
      outline: 0,
      bg: 'solid',
      bgColor: '#f1e4c8',
      border: 5,
      borderColor: '#8c6a3f',
      borderStyle: 'double',
      radius: 4,
      padding: 8,
      iconPos: 'left',
      iconFollow: true,
    },
  },
  {
    id: 'night',
    style: {
      font: { ...serif },
      textColor: '#f3e3a6',
      outline: 0,
      bg: 'gradient',
      gradient: {
        kind: 'linear',
        angle: 135,
        stops: [
          { offset: 0, color: '#1b2547' },
          { offset: 1, color: '#46306b' },
        ],
      },
      border: 2,
      borderColor: '#c9b36a',
      borderStyle: 'solid',
      radius: 14,
      padding: 8,
      iconPos: 'left',
      iconFollow: true,
    },
  },
  {
    id: 'blood',
    style: {
      font: { ...serif },
      textColor: '#f2dcd6',
      outline: 2,
      outlineColor: '#2a0606',
      bg: 'solid',
      bgColor: '#1c0c0c',
      border: 3,
      borderColor: '#8e1f1f',
      borderStyle: 'solid',
      radius: 3,
      padding: 8,
      iconPos: 'left',
      iconFollow: false,
      iconColor: '#c43a3a',
    },
  },
  {
    id: 'neon',
    style: {
      font: { ...sans },
      textColor: '#8ff4ff',
      outline: 0,
      bg: 'solid',
      bgColor: '#0c1124',
      border: 2,
      borderColor: '#ff5fd6',
      borderStyle: 'solid',
      radius: 20,
      padding: 8,
      iconPos: 'left',
      iconFollow: false,
      iconColor: '#ff5fd6',
    },
  },
  {
    id: 'stone',
    style: {
      font: { ...sans },
      textColor: '#f4f4f2',
      outline: 1,
      outlineColor: '#1f2226',
      bg: 'gradient',
      gradient: {
        kind: 'linear',
        angle: 180,
        stops: [
          { offset: 0, color: '#787d85' },
          { offset: 1, color: '#43474e' },
        ],
      },
      border: 4,
      borderColor: '#23262b',
      borderStyle: 'solid',
      radius: 2,
      padding: 8,
      iconPos: 'left',
      iconFollow: true,
    },
  },
  {
    id: 'wood',
    style: {
      font: { ...sans },
      textColor: '#fff6e6',
      outline: 1,
      outlineColor: '#3d2412',
      bg: 'gradient',
      gradient: {
        kind: 'linear',
        angle: 180,
        stops: [
          { offset: 0, color: '#a56d3f' },
          { offset: 1, color: '#7a4a26' },
        ],
      },
      border: 3,
      borderColor: '#4a2e18',
      borderStyle: 'solid',
      radius: 12,
      padding: 8,
      iconPos: 'left',
      iconFollow: true,
    },
  },
  {
    id: 'pill',
    style: {
      font: { ...sans },
      textColor: '#ffffff',
      outline: 0,
      bg: 'solid',
      bgColor: '#3d6bd8',
      border: 0,
      borderColor: '#2a4ea6',
      borderStyle: 'solid',
      radius: 120,
      padding: 6,
      iconPos: 'top',
      iconFollow: true,
    },
  },
];

/** 套用範本：大小、圖示大小、字級、副標大小、底圖不變 */
export function applyPreset(style: ButtonStyle, preset: StylePreset): ButtonStyle {
  return { ...style, ...structuredClone(preset.style) };
}
