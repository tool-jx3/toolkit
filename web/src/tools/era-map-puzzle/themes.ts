/**
 * 紙的配色（規格 3.7）：3 組，每組 A（深色紙）與 B（淺色紙）各一套。名稱與顏色都是本站自己配的。
 * 「對調 A、B 的紙」時 A 用淺色、B 用深色。
 */
import { type Doc, type Side, THEME_COUNT } from './model';

export interface SheetColors {
  /** 紙的底色 */
  bg: string;
  /** 牌面、規則框 */
  panel: string;
  /** 主要的字 */
  ink: string;
  /** 線條、次要的字 */
  line: string;
  /** 強調（紋章、數字、時代名） */
  accent: string;
  /** 淡的線、家具 */
  muted: string;
  /** 最深的底（地圖的地面、數字框） */
  deep: string;
}

/** [A, B] × 3 組 */
const THEMES: readonly [SheetColors, SheetColors][] = [
  /* 炭灰與象牙 */
  [
    {
      bg: '#23262b',
      panel: '#30343b',
      ink: '#f1ede4',
      line: '#97a1ad',
      accent: '#e4b65c',
      muted: '#5b636e',
      deep: '#17191d',
    },
    {
      bg: '#f3eee2',
      panel: '#fffaf0',
      ink: '#2d2620',
      line: '#8a7863',
      accent: '#9b3b2e',
      muted: '#cdbfaa',
      deep: '#e4d9c3',
    },
  ],
  /* 酒紅與月白 */
  [
    {
      bg: '#3a1c25',
      panel: '#4a2733',
      ink: '#fbeef0',
      line: '#cf9fac',
      accent: '#f2c47e',
      muted: '#7b4b59',
      deep: '#291219',
    },
    {
      bg: '#ecf0f5',
      panel: '#fbfcfe',
      ink: '#1f2a3a',
      line: '#7a889d',
      accent: '#2d5a8e',
      muted: '#c2cbd7',
      deep: '#dbe2ea',
    },
  ],
  /* 鐵鏽與雲灰 */
  [
    {
      bg: '#3a2318',
      panel: '#4a2e21',
      ink: '#fbe9da',
      line: '#cc9a7e',
      accent: '#ffb76a',
      muted: '#7b4d38',
      deep: '#29170e',
    },
    {
      bg: '#e8e8e3',
      panel: '#f7f7f3',
      ink: '#2a2f33',
      line: '#7d888e',
      accent: '#b0512a',
      muted: '#c5c8c2',
      deep: '#d7d9d3',
    },
  ],
];

/** 某一組的 A、B（給配色卡片的色票） */
export function themePair(theme: number): [SheetColors, SheetColors] {
  return THEMES[Math.min(THEME_COUNT - 1, Math.max(0, theme))];
}

/** 這份題目某一邊的紙 */
export function sheetColors(d: Doc, side: Side): SheetColors {
  const pair = themePair(d.paper.theme);
  return pair[d.paper.swapped ? 1 - side : side];
}

/** 深色的紙（每一組的深色那一張；跨時代的痕跡在深色紙上用淡色畫） */
export function darkPaper(d: Doc, side: Side): boolean {
  return (d.paper.swapped ? 1 - side : side) === 0;
}
