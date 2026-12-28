/** 縮圖大圖（thumbs.webp）的排法：順序同 EFFECTS，改了要重拍（scripts/game-vfx-thumbs.mjs） */
import { EFFECTS } from './catalog';

export const THUMB = { width: 192, height: 108 };
export const SHEET_COLUMNS = 10;
export const SHEET_ROWS = Math.ceil(EFFECTS.length / SHEET_COLUMNS);
