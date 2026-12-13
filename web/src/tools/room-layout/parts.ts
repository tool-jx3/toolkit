/**
 * 內建圖形部件 9 種與加入圖片（規格 F40～F49、3.4）：新部件的位置、大小、堆疊順序照原作；文字是本站自己寫的。
 */
import { GRID_PX } from '@/ccfolia';
import {
  type ImageItem,
  type ImageRef,
  type Item,
  newId,
  type PaperTone,
  type ThemeId,
} from './model';
import { defaultRules } from './skeletons';
import { S } from './strings';

export type PartKind =
  | 'titleH'
  | 'titleV'
  | 'rules'
  | 'memo'
  | 'glass'
  | 'hairline'
  | 'standee'
  | 'mapSlot'
  | 'polaroid';

export const PART_KINDS: readonly PartKind[] = [
  'titleH',
  'titleV',
  'rules',
  'memo',
  'glass',
  'hairline',
  'standee',
  'mapSlot',
  'polaroid',
];

const common = {
  lock: 'decor' as const,
  active: true,
  flipH: false,
  flipV: false,
  memo: '',
  sceneScope: 'auto' as const,
};

/** 拍立得的紙色照主題：羊皮紙→米色、默片→黑、其他白 */
export const polaroidToneFor = (theme: ThemeId): PaperTone =>
  theme === 'parchment' ? 'cream' : theme === 'noir' ? 'black' : 'white';

/** 新的內建部件 */
export function createPart(kind: PartKind, theme: ThemeId): Item {
  const T = S.parts.defaults;
  switch (kind) {
    case 'titleH':
      return {
        ...common,
        id: newId('t'),
        kind: 'title',
        name: S.parts.names.title,
        x: -20,
        y: -18,
        width: 40,
        height: 7,
        z: 4,
        text: T.title,
        sub: T.titleSub,
        font: 'serif',
        vertical: false,
        tracking: 5,
        align: 'center',
        shadow: true,
        stroke: false,
      };
    case 'titleV':
      return {
        ...common,
        id: newId('t'),
        kind: 'title',
        name: S.parts.names.titleV,
        x: -34,
        y: -18,
        width: 8,
        height: 32,
        z: 4,
        text: T.titleV,
        sub: T.titleVSub,
        font: 'serif',
        vertical: true,
        tracking: 6,
        align: 'center',
        shadow: true,
        stroke: false,
      };
    case 'rules':
      return {
        ...common,
        id: newId('r'),
        kind: 'rules',
        name: S.parts.names.rules,
        x: -24,
        y: 16,
        width: 48,
        height: 3,
        z: 5,
        lang: 'en',
        style: 'serif',
        vertical: false,
        rules: defaultRules(),
      };
    case 'memo':
      return {
        ...common,
        id: newId('m'),
        kind: 'memo',
        name: S.parts.names.memo,
        x: -14,
        y: 12,
        width: 28,
        height: 3,
        z: 5,
        guide: T.memoGuide,
        memo: T.memo,
      };
    case 'glass':
      return {
        ...common,
        id: newId('c'),
        kind: 'card',
        name: S.parts.names.glass,
        x: -14,
        y: -6,
        width: 28,
        height: 12,
        z: 3,
        style: 'glass',
        label: T.glassLabel,
        sub: T.glassSub,
        opacity: 0.85,
        radius: 10,
      };
    case 'hairline':
      return {
        ...common,
        id: newId('c'),
        kind: 'card',
        name: S.parts.names.hairline,
        x: -14,
        y: -6,
        width: 28,
        height: 12,
        z: 3,
        style: 'hairline',
        label: T.hairlineLabel,
        sub: '',
        opacity: 0.8,
        radius: 4,
      };
    case 'standee':
      return {
        ...common,
        id: newId('s'),
        kind: 'standee',
        name: S.parts.names.standee,
        x: -6,
        y: -12,
        width: 12,
        height: 26,
        z: 2,
        lock: 'moveOnly',
        tag: 'PC',
        sub: T.standeeSub,
        style: 'bracket',
        memo: S.parts.names.standee,
      };
    case 'mapSlot':
      return {
        ...common,
        id: newId('a'),
        kind: 'mapSlot',
        name: S.parts.names.mapSlot(24, 24),
        x: 10,
        y: -12,
        width: 24,
        height: 24,
        z: 3,
        label: S.samples.map.label,
        image: null,
        memo: S.samples.map.memo,
      };
    case 'polaroid':
      return {
        ...common,
        id: newId('o'),
        kind: 'polaroid',
        name: S.parts.names.polaroid,
        x: 13,
        y: 0,
        width: 10,
        height: 12,
        z: 4,
        lock: 'moveOnly',
        tone: polaroidToneFor(theme),
        caption: T.polaroidCaption,
        date: T.polaroidDate,
        tilt: -2,
        image: null,
        memo: T.polaroidMemo,
      };
  }
}

/** 圖片的格數：每邊 round(px ÷ 24)、至少 2 格；長邊超過 80 格時等比縮到 80 */
export function imageCells(width: number, height: number): { width: number; height: number } {
  let w = Math.max(2, Math.round(width / GRID_PX));
  let h = Math.max(2, Math.round(height / GRID_PX));
  const long = Math.max(w, h);
  if (long > 80) {
    const k = 80 / long;
    w = Math.max(2, Math.round(w * k));
    h = Math.max(2, Math.round(h * k));
  }
  return { width: w, height: h };
}

/** 加入的圖片：放在 at（格；沒給時盤面中央），左上角＝中心 − floor(寬高 ÷ 2) */
export function createImageItem(image: ImageRef, at?: { x: number; y: number }): ImageItem {
  const cells = imageCells(image.width, image.height);
  const cx = at ? Math.round(at.x) : 0;
  const cy = at ? Math.round(at.y) : 0;
  return {
    ...common,
    id: newId('i'),
    kind: 'image',
    name: image.name.replace(/\.[^.]+$/, '').slice(0, 60) || S.parts.names.image,
    x: cx - Math.floor(cells.width / 2),
    y: cy - Math.floor(cells.height / 2),
    ...cells,
    z: 3,
    lock: 'moveOnly',
    image,
    edited: null,
    opacity: 1,
  };
}
