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

/**
 * 新部件放在哪裡：[左, 上, 寬, 高, 堆疊順序]（格；數值照原作）。
 * 霧面卡片與細線框同一個位置。
 */
const SPOTS: Record<PartKind, readonly [number, number, number, number, number]> = {
  titleH: [-20, -18, 40, 7, 4],
  titleV: [-34, -18, 8, 32, 4],
  rules: [-24, 16, 48, 3, 5],
  memo: [-14, 12, 28, 3, 5],
  glass: [-14, -6, 28, 12, 3],
  hairline: [-14, -6, 28, 12, 3],
  standee: [-6, -12, 12, 26, 2],
  mapSlot: [10, -12, 24, 24, 3],
  polaroid: [13, 0, 10, 12, 4],
};

/** id 的開頭字母 */
const ID_PREFIX: Record<PartKind, string> = {
  titleH: 't',
  titleV: 't',
  rules: 'r',
  memo: 'm',
  glass: 'c',
  hairline: 'c',
  standee: 's',
  mapSlot: 'a',
  polaroid: 'o',
};

/** 共通的欄位＋位置 */
function placed(kind: PartKind, name: string) {
  const [x, y, width, height, z] = SPOTS[kind];
  return { ...common, id: newId(ID_PREFIX[kind]), name, x, y, width, height, z };
}

/** 卡片兩種的樣子：[樣式, 不透明度, 圓角] */
const CARD_LOOKS = { glass: ['glass', 0.85, 10], hairline: ['hairline', 0.8, 4] } as const;

/** 新的內建部件 */
export function createPart(kind: PartKind, theme: ThemeId): Item {
  const T = S.parts.defaults;
  const names = S.parts.names;
  switch (kind) {
    case 'titleH':
    case 'titleV': {
      const upright = kind === 'titleV';
      return {
        ...placed(kind, upright ? names.titleV : names.title),
        kind: 'title',
        text: upright ? T.titleV : T.title,
        sub: upright ? T.titleVSub : T.titleSub,
        /* 字距：直書 6、橫書 5 */
        tracking: upright ? 6 : 5,
        vertical: upright,
        font: 'serif',
        stroke: false,
        shadow: true,
        align: 'center',
      };
    }
    case 'rules':
      return {
        ...placed(kind, names.rules),
        kind: 'rules',
        rules: defaultRules(),
        style: 'serif',
        lang: 'en',
        vertical: false,
      };
    case 'memo':
      return { ...placed(kind, names.memo), kind: 'memo', memo: T.memo, guide: T.memoGuide };
    case 'glass':
    case 'hairline': {
      const [style, opacity, radius] = CARD_LOOKS[kind];
      return {
        ...placed(kind, names[kind]),
        kind: 'card',
        label: kind === 'glass' ? T.glassLabel : T.hairlineLabel,
        sub: kind === 'glass' ? T.glassSub : '',
        style,
        radius,
        opacity,
      };
    }
    case 'standee':
      return {
        ...placed(kind, names.standee),
        kind: 'standee',
        memo: names.standee,
        lock: 'moveOnly',
        style: 'bracket',
        tag: 'PC',
        sub: T.standeeSub,
      };
    case 'mapSlot':
      return {
        ...placed(kind, names.mapSlot(24, 24)),
        kind: 'mapSlot',
        image: null,
        label: S.samples.map.label,
        memo: S.samples.map.memo,
      };
    case 'polaroid':
      return {
        ...placed(kind, names.polaroid),
        kind: 'polaroid',
        image: null,
        lock: 'moveOnly',
        tone: polaroidToneFor(theme),
        tilt: -2,
        caption: T.polaroidCaption,
        date: T.polaroidDate,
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

/** 檔名去掉副檔名（最多 60 字） */
const stem = (file: string): string => {
  const dot = file.lastIndexOf('.');
  return (dot > 0 ? file.slice(0, dot) : file).slice(0, 60);
};

/** 加入的圖片：放在 at（格；沒給時盤面中央），左上角＝中心 − floor(寬高 ÷ 2) */
export function createImageItem(image: ImageRef, at?: { x: number; y: number }): ImageItem {
  const cells = imageCells(image.width, image.height);
  const cx = at ? Math.round(at.x) : 0;
  const cy = at ? Math.round(at.y) : 0;
  return {
    ...common,
    id: newId('i'),
    kind: 'image',
    name: stem(image.name) || S.parts.names.image,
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
