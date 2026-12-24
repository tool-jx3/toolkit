import { iconName } from '@/core/pixelicon/catalog';
import type { LayerDoc } from './doc';

/** 清單與選取提示上的名字 */
export const layerName = (l: LayerDoc): string =>
  l.kind === 'text'
    ? l.text.trim() || '（空白）'
    : l.shape === 'icon'
      ? iconName(l.icon)
      : l.shape === 'slab'
        ? '板子'
        : '圖片';
