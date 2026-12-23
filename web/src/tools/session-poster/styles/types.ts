import type { Shape } from '@/core/vector';
import type { Board, Colors } from '../kit';
import type { Treat } from '../treat';

export interface PosterStyle {
  id: string;
  name: string;
  group: 'modern' | 'retro' | 'classic' | 'fantasy' | 'subculture' | 'handmade';
  /** 適合哪種團 */
  note: string;
  /** 第一組是預設，其他是換配色 */
  palettes: readonly Colors[];
  /** Google 字型 */
  fonts: readonly (readonly [family: string, weight: number])[];
  treat: Treat;
  /** 圖的 暗、亮、中間色（用配色的第幾個） */
  ink: readonly [number, number, number?];
  /** 選這種風格時一起套上的後製 */
  polish?: string;
  draw: (b: Board) => Shape[];
}
