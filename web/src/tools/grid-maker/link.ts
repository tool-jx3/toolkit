/** 三個部分共通的格子設定：形狀與大小設一次，切過去就是同一個（`@/core/parts` 的 linkParts） */
import type { HexOrientation } from '@/core/grid';
import { linkParts, type PartLink } from '@/core/parts';
import type { ToolStore } from '@/core/storage';

/** 方格與六角格的「大小」意思不同，分開帶 */
export interface Cells {
  shape: 'square' | 'hex';
  size: number;
  hexSize: number;
  orientation: HexOrientation;
}
interface Shaped {
  shape: 'square' | 'hex';
  square: { size: number };
  hex: { size: number; orientation: HexOrientation };
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, Math.round(v)));

/** 網格、距離量尺：設定都是「形狀＋方格一份＋六角格一份」 */
export function cellsLink<T extends Shaped>(store: ToolStore<T>, max: number): PartLink<Cells> {
  return {
    read: () => {
      const { shape, square, hex } = store.getState().data;
      return { shape, size: square.size, hexSize: hex.size, orientation: hex.orientation };
    },
    write: (c) =>
      store.getState().update((draft) => {
        const d = draft as Shaped;
        if (c.shape) d.shape = c.shape;
        if (c.size !== undefined) d.square.size = clamp(c.size, 10, max);
        if (c.hexSize !== undefined) d.hex.size = clamp(c.hexSize, 10, max);
        if (c.orientation) d.hex.orientation = c.orientation;
      }),
  };
}

export const LINKS = linkParts<Cells>({
  'grid-maker': async () => cellsLink((await import('./store')).useSettings, 500),
  'range-ruler': async () => cellsLink((await import('./range-ruler/store')).useSettings, 200),
  'area-marker': async () => {
    const { tool } = await import('./area-marker/model');
    return {
      read: () => ({ size: tool.now().cell }),
      write: ({ size }) => {
        if (size === undefined) return;
        tool.edit((d) => {
          d.cell = clamp(size, 20, 150);
        });
      },
    };
  },
});
