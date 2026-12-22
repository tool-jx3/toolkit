/** 紙與墨的配色（規格 F61；本站自己配的 8 組）。墨對紙、對格子底都 ≥ 7:1、次要的字 ≥ 4.5:1（單元測試檢查） */
import type { ThemeId } from './model';

export interface SheetTheme {
  /** 紙 */
  paper: string;
  /** 格子的底 */
  cell: string;
  /** 主要的字、粗線 */
  ink: string;
  /** 細的格線 */
  line: string;
  /** 次要的字（說明、詞表的字數） */
  soft: string;
  /** 解答與記號 */
  accent: string;
  /** 圈起來、走過的底 */
  tint: string;
  dark: boolean;
}

const colors = (
  paper: string,
  cell: string,
  ink: string,
  line: string,
  soft: string,
  accent: string,
  tint: string,
  dark = false,
): SheetTheme => ({ paper, cell, ink, line, soft, accent, tint, dark });

export const THEMES: Readonly<Record<ThemeId, SheetTheme>> = {
  white: colors('#ffffff', '#ffffff', '#1c1d22', '#a9acb8', '#5b5e6b', '#b3272d', '#f8d9d5'),
  ivory: colors('#fbf7ec', '#fffdf6', '#2b2622', '#b9ac97', '#6b5f50', '#8f3a1f', '#f3dcc4'),
  parchment: colors('#ecdcb6', '#f4e8ca', '#33230f', '#a98c5b', '#654b26', '#8a1f16', '#e6bf93'),
  kraft: colors('#d3b48c', '#dfc5a2', '#2a1a0c', '#946f45', '#533a1f', '#7a1712', '#eab98f'),
  mint: colors('#eaf3ee', '#f8fcf9', '#173029', '#94b5a8', '#456359', '#0f6b52', '#bfe3d3'),
  blueprint: colors(
    '#17386b',
    '#1d4279',
    '#f2f7ff',
    '#7fa3d8',
    '#c3d7f5',
    '#ffd166',
    '#3a63a3',
    true,
  ),
  night: colors('#1a1b22', '#23252e', '#f0eee8', '#666a7c', '#b7b9c6', '#e9b95c', '#4a4334', true),
  crimson: colors(
    '#2a0f14',
    '#37171d',
    '#fbeee9',
    '#95555e',
    '#dfb9b6',
    '#ffb454',
    '#652b2f',
    true,
  ),
};
