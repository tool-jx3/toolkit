/** 復古花紋桌布的設定。長度的單位：畫面短邊＝720（手機桌布的寬），換尺寸時花紋一樣密 */
import { findArt } from '@/core/artlib/arts';
import { isBuiltin } from '@/core/artlib/sources';
import { type AssetImageRef, createAssetStore } from '@/core/assets';
import {
  asArray,
  asBool,
  asHex,
  asInt,
  asNumber,
  asOneOf,
  asRecord,
  asText,
  createDocTool,
} from '@/core/storage';
import { createRandom } from '@/core/vector/kit';
import { asImageRef } from '@/ui/DocImage';
import { DEFAULT_DROPS, partSet, rankOf, sorted } from './parts';

export const TOOL_ID = 'toile-maker';
export const assets = createAssetStore(TOOL_ID);

/** 寬高是匯出 1 倍的大小；預設匯出 2 倍 */
export const SIZES = {
  phone: ['手機桌布', 720, 1560],
  story: ['9:16 限時動態', 540, 960],
  tablet: ['平板桌布', 1024, 1366],
  desktop: ['電腦桌布', 1280, 720],
  room: ['CCFOLIA 房間', 960, 540],
  square: ['正方形', 800, 800],
  card: ['卡背 2:3', 600, 900],
  a4: ['A4 直式', 1240, 1754],
} as const;
export type SizeId = keyof typeof SIZES;
const keys = <K extends string>(o: Record<K, unknown>): K[] => Object.keys(o) as K[];
export const SIZE_IDS = keys(SIZES);
export const MIN_SIDE = 200;
export const MAX_SIDE = 2400;

export const LAYOUTS = {
  drop: '田園散點',
  medallion: '鏡框小景',
  stripe: '直條花綵',
  mirror: '對稱渦卷',
  damask: '大馬士革',
  lattice: '菱格',
  allover: '滿地花',
  none: '不鋪花紋',
} as const;
export type LayoutId = keyof typeof LAYOUTS;
export const LAYOUT_IDS = keys(LAYOUTS);

export const VINES = {
  leaf: '葉藤',
  scroll: '渦卷莨苕',
  thorn: '荊棘玫瑰',
  ribbon: '緞帶',
  beads: '珠鍊',
  none: '沒有',
} as const;
export type VineId = keyof typeof VINES;
export const VINE_IDS = keys(VINES);

export const UNDERS = {
  none: '沒有',
  stripes: '細直條',
  dots: '小點',
  check: '菱形細線',
  hatch: '橫刻線',
  stars: '小星點',
} as const;
export type UnderId = keyof typeof UNDERS;

export const FABRICS = {
  linen: '亞麻布',
  canvas: '帆布',
  satin: '緞面',
  velvet: '絲絨',
  rib: '織錦橫紋',
  plaster: '灰泥筆觸',
  paper: '舊紙',
  none: '素面',
} as const;
export type FabricId = keyof typeof FABRICS;
export const FABRIC_IDS = keys(FABRICS);

export const FADES = {
  none: '不淡掉',
  center: '中間淡掉',
  edges: '四周淡掉',
  top: '上面淡掉',
  bottom: '下面淡掉',
  patches: '一塊一塊',
} as const;
export type FadeId = keyof typeof FADES;

export const EDGES = {
  none: '沒有',
  line: '一條細線',
  double: '雙線圓角',
  beads: '珠串',
  arch: '拱窗',
} as const;
export type EdgeId = keyof typeof EDGES;

export const METALS = {
  gold: ['金', '#3c2408', '#9a6a1c', '#d9a83e', '#f7dc8c', '#fffbe2'],
  silver: ['銀', '#23262d', '#6d747f', '#a9b1bc', '#dfe5ec', '#ffffff'],
  rose: ['玫瑰金', '#421c17', '#a55c4c', '#d8937f', '#f6cdbb', '#fff3ec'],
  copper: ['銅', '#2c1209', '#7f3c1c', '#bd6b38', '#eca972', '#ffe6cd'],
  dark: ['黑鐵', '#07070a', '#24262e', '#4c505c', '#8f95a4', '#e4e8f2'],
  ice: ['冰晶', '#1c3b58', '#5f95bf', '#a5cfe6', '#dcf2fb', '#ffffff'],
  ruby: ['紅寶石', '#2c0410', '#8a1230', '#c92f4c', '#f27f8c', '#ffe4e4'],
  jade: ['翡翠', '#04281f', '#1c6b52', '#45a07d', '#9ad8b8', '#eefff5'],
} as const;
export type MetalId = keyof typeof METALS;
export const METAL_IDS = keys(METALS);

/** 主角的顏色：四階由暗到亮，加上另一組混進去的四階 */
export const PALETTES = {
  original: ['原色'],
  pattern: ['同花紋'],
  dragon: ['虹彩龍鱗', '#122c30 #3f6a68 #c9905c #ffe1ae', '#2a1c33 #8d5f86 #e6a38a #fff0dc'],
  gold: ['黃金', '#4a2806 #b0741a #efbd50 #fff6cf', '#5a3008 #c98a28 #f8d675 #fffbe0'],
  silver: ['白銀', '#1c2028 #69717e #b8c0cb #ffffff', '#20242f #7d8494 #cfd4e2 #ffffff'],
  bronze: ['青銅', '#0e211e #35695c #8fb08a #f0e3b0', '#26140a #7b4a22 #c08a4c #ffe2b0'],
  opal: ['蛋白石', '#2b3558 #7f93c4 #d3dcf3 #ffffff', '#4a2d58 #c08fbd #f6cfe0 #fff6ec'],
  ember: ['火焰', '#1c0505 #8a1c0e #ea6a24 #ffe08a', '#280a02 #b03c10 #f7a13c #fff3c4'],
  blood: ['暗紅', '#160306 #6d1020 #b83a42 #f6b9a6', '#1f0710 #7f1f3c #cc5a6a #ffd9cf'],
  rose: ['玫瑰', '#3a1020 #a8486a #e79aae #ffeef0', '#3d1a2c #b76a92 #f1b9c9 #fff6ef'],
  jade: ['翡翠', '#04201a #1f6a50 #6dbd94 #ecffe9', '#0b2a2f #2c7a80 #8bd0c4 #f4ffee'],
  sea: ['深海', '#031a2c #1b5f80 #67b7bf #eafff4', '#121a44 #4657a5 #92a8e0 #eef2ff'],
  amethyst: ['紫晶', '#1a0b34 #5b3a94 #a98bd8 #f7ecff', '#2a0c38 #8b3f94 #d594d0 #fff0f6'],
  porcelain: ['青花', '#0d1f52 #3a5fb0 #b9cdec #fdfdf8', '#102a63 #5a86c4 #d3e0f2 #ffffff'],
  parchment: ['羊皮紙', '#2e1d10 #8a6a45 #d9c29a #fbf2dc', '#33210f #96744a #e2cda6 #fff8e6'],
  night: ['夜空', '#05060f #20264c #5a6aa8 #dfe6ff', '#0c0618 #3a2458 #8a6ab4 #f3e6ff'],
  forest: ['森林', '#0d1a0c #3d5a2c #9aa85a #f6f0c0', '#23160a #6a4a24 #b89a58 #fbeecb'],
  ghost: ['白影', '#8f9aa2 #c6cfd4 #e8eef0 #ffffff', '#9a94a8 #cfcbd8 #efecf3 #ffffff'],
} as const satisfies Record<string, readonly [string, string?, string?]>;
export type PaletteId = keyof typeof PALETTES;
export const PALETTE_IDS = keys(PALETTES);

export const STAR_SHAPES = {
  eight: '八芒星',
  four: '四芒星',
  needle: '細針星',
  six: '六芒星',
  five: '五芒星',
  burst: '光芒星',
  moon: '月牙',
  sun: '太陽',
  bead: '圓珠',
  gem: '菱形寶石',
  drop: '水滴',
  heart: '愛心',
} as const;
export type StarShape = keyof typeof STAR_SHAPES;
export const STAR_SHAPE_IDS = keys(STAR_SHAPES);
export const STAR_MODES = {
  scatter: '散落',
  ring: '繞一圈',
  hang: '從上面垂下',
  line: '連成星座',
} as const;
export type StarMode = keyof typeof STAR_MODES;

export const FONTS = {
  serif: ['明體', 'Noto Serif TC', 700],
  hand: ['楷體', 'LXGW WenKai TC', 700],
  roman: ['羅馬大寫', 'Cinzel', 600],
  fell: ['古籍英文', 'IM Fell English', 400],
  black: ['哥德體', 'UnifrakturMaguntia', 400],
  script: ['英文花體', 'Great Vibes', 400],
} as const;
export type FontId = keyof typeof FONTS;

/** 座標 0～1000（畫面寬、高的千分之幾），大小是短邊的百分之幾 */
export interface Item {
  id: string;
  /** 素材庫的代號；自己的圖是空的 */
  art: string;
  image: AssetImageRef | null;
  x: number;
  y: number;
  size: number;
  angle: number;
  flip: boolean;
  palette: PaletteId;
  /** 亮片 0～100 */
  glitter: number;
}
export interface Star {
  shape: StarShape;
  x: number;
  y: number;
  size: number;
  angle: number;
}

/** 範本會換掉的部分：花紋、顏色、布料、星星的樣子 */
export interface Look {
  layout: LayoutId;
  parts: string[];
  /** 花紋的大小（%）、填空的密度 */
  scale: number;
  density: number;
  vine: VineId;
  paper: string;
  /** 底色裡一塊一塊的另一個顏色 */
  paper2: string;
  cloud: number;
  ink: string;
  twoInk: boolean;
  /** 枝葉的顏色 */
  ink2: string;
  strength: number;
  /** 主圖後面提亮 */
  lift: number;
  under: UnderId;
  fabric: FabricId;
  grain: number;
  wear: number;
  fade: FadeId;
  fadeAmount: number;
  vignette: number;
  edge: EdgeId;
  metal: MetalId;
  starMode: StarMode;
  starShapes: StarShape[];
  starCount: number;
  starSize: number;
}
export interface ToileDoc extends Look {
  name: string;
  size: SizeId | 'custom';
  width: number;
  height: number;
  seed: number;
  own: AssetImageRef[];
  /** 自己的圖變成刻線時的明暗 */
  ownTone: number;
  offX: number;
  offY: number;
  items: Item[];
  stars: Star[];
  starSeed: number;
  starsFront: boolean;
  shadow: number;
  text: string;
  font: FontId;
  textSize: number;
  textX: number;
  textY: number;
  /** 無縫拼貼只要花紋、底色透明 */
  clearTile: boolean;
}
export const MAX_ITEMS = 12;
export const MAX_OWN = 6;
export const MAX_STARS = 80;

const baseLook = (): Look => ({
  layout: 'drop',
  parts: partSet('pastoral'),
  scale: 100,
  density: 70,
  vine: 'leaf',
  paper: '#8c8a4a',
  paper2: '#6f7038',
  cloud: 45,
  ink: '#33381a',
  twoInk: false,
  ink2: '#5a6a2c',
  strength: 88,
  lift: 14,
  under: 'none',
  fabric: 'linen',
  grain: 55,
  wear: 18,
  fade: 'none',
  fadeAmount: 60,
  vignette: 25,
  edge: 'none',
  metal: 'gold',
  starMode: 'scatter',
  starShapes: ['eight', 'four', 'needle'],
  starCount: 16,
  starSize: 100,
});

type Hero = readonly [art: string, palette: PaletteId, size: number, x?: number, y?: number];
export interface Preset {
  id: string;
  name: string;
  look: Partial<Look>;
  heroes: readonly Hero[];
}
const P = (id: string, name: string, look: Partial<Look>, ...heroes: Hero[]): Preset => ({
  id,
  name,
  look,
  heroes,
});
export const PRESETS: readonly Preset[] = [
  P('olive', '橄欖綠田園與龍', { parts: partSet('forest'), scale: 105 }, [
    'print:wyvern',
    'dragon',
    78,
  ]),
  P(
    'moss',
    '苔綠渦卷',
    {
      layout: 'mirror',
      parts: partSet('rococo'),
      vine: 'scroll',
      paper: '#66785a',
      paper2: '#4c5c42',
      lift: 16,
      ink: '#1b2817',
      fabric: 'plaster',
      grain: 70,
      cloud: 70,
      wear: 22,
      fade: 'patches',
      fadeAmount: 40,
      strength: 100,
      vignette: 45,
    },
    ['print:dragon', 'bronze', 80],
  ),
  P(
    'sage',
    '鼠尾草素布',
    {
      layout: 'none',
      paper: '#8fae9b',
      paper2: '#789a87',
      ink: '#3f5d4e',
      fabric: 'linen',
      grain: 75,
      cloud: 60,
      vignette: 12,
      starCount: 18,
    },
    ['print:solo-owl2', 'dragon', 66],
  ),
  P(
    'bluechina',
    '藍白中國風',
    {
      parts: partSet('chinois'),
      paper: '#f1ece0',
      paper2: '#e3dccb',
      ink: '#24457f',
      cloud: 25,
      lift: 0,
      vignette: 8,
      strength: 95,
      starCount: 12,
    },
    ['print:qilin', 'porcelain', 70],
  ),
  P(
    'redtoile',
    '紅線田園',
    {
      parts: partSet('pastoral'),
      paper: '#f6eee0',
      paper2: '#eadfc9',
      ink: '#a02a35',
      cloud: 22,
      lift: 0,
      vignette: 6,
      metal: 'rose',
      starShapes: ['heart', 'four', 'needle'],
      starCount: 12,
    },
    ['print:leaf-fly2', 'rose', 62],
  ),
  P(
    'blackrose',
    '黑底玫瑰',
    {
      layout: 'allover',
      parts: partSet('rose'),
      vine: 'thorn',
      paper: '#1d1a20',
      paper2: '#2d2230',
      ink: '#c99aa8',
      twoInk: true,
      ink2: '#8fa084',
      strength: 80,
      lift: 0,
      fabric: 'velvet',
      grain: 60,
      vignette: 50,
      metal: 'rose',
      starShapes: ['needle', 'bead', 'moon'],
    },
    ['print:solo-raven', 'blood', 70],
  ),
  P(
    'midnight',
    '午夜藍金線',
    {
      layout: 'damask',
      parts: partSet('beasts'),
      vine: 'scroll',
      paper: '#16223f',
      paper2: '#0e162c',
      ink: '#c6a35a',
      strength: 78,
      lift: 0,
      fabric: 'satin',
      grain: 55,
      cloud: 40,
      vignette: 45,
      starShapes: ['eight', 'moon', 'needle'],
    },
    ['print:hydra', 'gold', 84],
  ),
  P(
    'deep',
    '深海',
    {
      parts: partSet('sea'),
      layout: 'medallion',
      vine: 'beads',
      paper: '#3a7c84',
      paper2: '#235c68',
      lift: 18,
      ink: '#07222c',
      fabric: 'satin',
      grain: 50,
      cloud: 65,
      vignette: 45,
      metal: 'silver',
      starShapes: ['bead', 'drop', 'four'],
      starMode: 'hang',
    },
    ['print:mermaids', 'sea', 80],
  ),
  P(
    'danse',
    '死亡之舞',
    {
      layout: 'medallion',
      parts: partSet('death'),
      vine: 'thorn',
      paper: '#8a7466',
      paper2: '#66544a',
      lift: 16,
      ink: '#1f1512',
      fabric: 'paper',
      grain: 70,
      cloud: 65,
      wear: 32,
      vignette: 60,
      metal: 'dark',
      starShapes: ['needle', 'four', 'moon'],
    },
    ['print:coilserpent', 'blood', 78],
  ),
  P(
    'witch',
    '魔女庭園',
    {
      parts: partSet('witch'),
      vine: 'thorn',
      paper: '#75608a',
      paper2: '#54416a',
      lift: 16,
      ink: '#1a0f28',
      fabric: 'velvet',
      grain: 60,
      cloud: 60,
      vignette: 50,
      metal: 'silver',
      starShapes: ['moon', 'eight', 'needle'],
    },
    ['print:solo-cat', 'amethyst', 62],
  ),
  P(
    'chivalry',
    '酒紅騎士',
    {
      parts: partSet('romance'),
      layout: 'stripe',
      vine: 'ribbon',
      paper: '#a2424a',
      paper2: '#7e2a35',
      lift: 12,
      ink: '#33090f',
      fabric: 'rib',
      grain: 65,
      vignette: 40,
      starShapes: ['eight', 'burst', 'needle'],
    },
    ['print:griffin', 'gold', 74],
  ),
  P(
    'celadon',
    '青瓷鳥園',
    {
      parts: partSet('aviary'),
      paper: '#b8cdbf',
      paper2: '#a0bbac',
      ink: '#33594f',
      twoInk: true,
      ink2: '#5f8a6a',
      cloud: 30,
      lift: 22,
      vignette: 10,
      starShapes: ['four', 'needle', 'bead'],
      starCount: 12,
    },
    ['print:solo-pheasant', 'dragon', 80],
  ),
  P(
    'ember',
    '炭黑火龍',
    {
      parts: partSet('dragons'),
      layout: 'mirror',
      vine: 'scroll',
      paper: '#6a4c3a',
      paper2: '#4a3024',
      lift: 14,
      ink: '#150b07',
      fabric: 'plaster',
      grain: 75,
      cloud: 75,
      wear: 25,
      vignette: 55,
      metal: 'copper',
      starShapes: ['burst', 'needle', 'four'],
    },
    ['print:dragon', 'ember', 84],
  ),
  P(
    'mustard',
    '芥末黃寓言',
    {
      layout: 'lattice',
      parts: partSet('fable'),
      vine: 'leaf',
      paper: '#c79a3c',
      paper2: '#ab7d2a',
      ink: '#4b2f10',
      fabric: 'canvas',
      grain: 60,
      vignette: 25,
      metal: 'copper',
      starShapes: ['sun', 'eight', 'needle'],
      starCount: 12,
    },
    ['print:solo-stag', 'parchment', 74],
  ),
  P(
    'pearl',
    '珍珠粉洛可可',
    {
      layout: 'stripe',
      parts: partSet('rococo'),
      vine: 'ribbon',
      paper: '#ecd8d2',
      paper2: '#dfc3bd',
      ink: '#a0646a',
      fabric: 'satin',
      grain: 45,
      cloud: 30,
      lift: 25,
      vignette: 10,
      metal: 'rose',
      starShapes: ['heart', 'bead', 'four'],
      starMode: 'hang',
      starCount: 14,
    },
    ['print:solo-swan', 'opal', 72],
  ),
  P(
    'ruins',
    '灰石廢墟',
    {
      parts: partSet('ruins'),
      paper: '#a9a69b',
      paper2: '#8b887e',
      ink: '#3b3a38',
      fabric: 'plaster',
      grain: 70,
      cloud: 55,
      wear: 30,
      fade: 'center',
      vignette: 30,
      metal: 'silver',
      starShapes: ['four', 'needle', 'six'],
    },
    ['print:solo-falcon', 'silver', 74],
  ),
  P(
    'farm',
    '亞麻色農莊',
    {
      parts: partSet('farm'),
      paper: '#ddd0b4',
      paper2: '#cbb995',
      ink: '#5c4a34',
      fabric: 'canvas',
      cloud: 30,
      lift: 10,
      vignette: 12,
      metal: 'copper',
      starShapes: ['five', 'needle', 'sun'],
      starCount: 12,
    },
    ['print:solo-rooster', 'ember', 68],
  ),
  P(
    'voyage',
    '航海灰藍',
    {
      parts: partSet('voyage'),
      paper: '#7d95a3',
      paper2: '#617b8b',
      ink: '#23333f',
      fabric: 'canvas',
      cloud: 60,
      vignette: 30,
      metal: 'gold',
      starMode: 'line',
      starShapes: ['eight', 'four', 'needle'],
      starCount: 14,
    },
    ['print:snakedragon', 'bronze', 82],
  ),
  P(
    'arch',
    '拱窗聖獸',
    {
      layout: 'damask',
      parts: partSet('beasts'),
      vine: 'scroll',
      strength: 100,
      paper: '#547a62',
      paper2: '#3a5a47',
      lift: 16,
      ink: '#10251a',
      fabric: 'velvet',
      grain: 60,
      vignette: 45,
      edge: 'arch',
      starMode: 'ring',
      starShapes: ['eight', 'needle', 'four'],
      starCount: 14,
    },
    ['print:qilin2', 'gold', 74],
  ),
  P(
    'snow',
    '雪白獨角獸',
    {
      layout: 'allover',
      parts: partSet('aviary'),
      vine: 'leaf',
      paper: '#eef1f3',
      paper2: '#dbe2e8',
      ink: '#93a5b6',
      fabric: 'linen',
      grain: 50,
      cloud: 30,
      lift: 30,
      vignette: 8,
      metal: 'silver',
      starShapes: ['moon', 'eight', 'needle'],
    },
    ['print:unicorn', 'opal', 76],
  ),
];

export const sizeOf = (d: Pick<ToileDoc, 'size' | 'width' | 'height'>): [number, number] => {
  if (d.size === 'custom') return [d.width, d.height];
  const s = SIZES[d.size];
  return [s[1], s[2]];
};
/** 現成的顏色：底、底的另一色、墨、枝葉的墨 */
export const INKS: readonly (readonly [
  name: string,
  ...colors: [string, string, string, string],
])[] = [
  ['橄欖綠', '#8c8a4a', '#6f7038', '#33381a', '#5a6a2c'],
  ['苔綠', '#66785a', '#4c5c42', '#1b2817', '#2e4230'],
  ['鼠尾草', '#8fae9b', '#789a87', '#3f5d4e', '#5a7a5a'],
  ['米白與藍', '#f1ece0', '#e3dccb', '#24457f', '#4c7a8c'],
  ['米白與紅', '#f6eee0', '#eadfc9', '#a02a35', '#7a7a3c'],
  ['米白與黑', '#efe8d8', '#ddd2bc', '#2b2623', '#5a5040'],
  ['午夜藍與金', '#16223f', '#0e162c', '#c6a35a', '#7f93b8'],
  ['黑與玫瑰', '#1d1a20', '#2d2230', '#c99aa8', '#8fa084'],
  ['酒紅', '#a2424a', '#7e2a35', '#33090f', '#4a1f16'],
  ['紫夜', '#75608a', '#54416a', '#1a0f28', '#2a2440'],
  ['深海', '#3a7c84', '#235c68', '#07222c', '#0f3a3a'],
  ['灰藍', '#7d95a3', '#617b8b', '#23333f', '#3a5560'],
  ['芥末黃', '#c79a3c', '#ab7d2a', '#4b2f10', '#5f5a1c'],
  ['珍珠粉', '#ecd8d2', '#dfc3bd', '#a0646a', '#9a8a6a'],
  ['炭黑', '#6a4c3a', '#4a3024', '#150b07', '#1a130c'],
  ['灰石', '#a9a69b', '#8b887e', '#3b3a38', '#55604c'],
  ['雪白', '#eef1f3', '#dbe2e8', '#93a5b6', '#a3b8a8'],
  ['巧克力', '#8a7466', '#66544a', '#1f1512', '#2f2a18'],
];
type Colors = Pick<Look, 'paper' | 'paper2' | 'ink' | 'ink2'>;
export const inksOf = (d: Colors): string =>
  INKS.find(([, a, b, c]) => a === d.paper && b === d.paper2 && c === d.ink)?.[0] ?? 'custom';
export function applyInks(d: Colors, name: string): void {
  const p = INKS.find(([n]) => n === name);
  if (p) [, d.paper, d.paper2, d.ink, d.ink2] = p;
}

/* ---------- 星星 ---------- */
type StarDoc = Pick<
  ToileDoc,
  | 'size'
  | 'width'
  | 'height'
  | 'starMode'
  | 'starShapes'
  | 'starCount'
  | 'starSize'
  | 'starSeed'
  | 'items'
>;
const starScale = (r: number): number => (r < 0.24 ? 1.25 : r < 0.6 ? 0.86 : 0.6);
/** 照設定撒一次。散落時避開主角的中間，彼此隔開 */
export function scatterStars(d: StarDoc): Star[] {
  const r = createRandom(`stars-${d.starSeed}`);
  const [w, h] = sizeOf(d);
  const s = Math.min(w, h);
  const shapes = d.starShapes.length ? d.starShapes : (['eight'] as const);
  const n = d.starCount;
  const make = (x: number, y: number, i: number): Star => {
    const shape = shapes[i % shapes.length]!;
    return {
      shape,
      x: Math.round(Math.min(985, Math.max(15, x))),
      y: Math.round(Math.min(990, Math.max(10, y))),
      size: Math.round(
        (d.starSize / 100) * 12 * starScale(r.next()) * (shape === 'bead' ? 0.42 : 1),
      ),
      angle: Math.round(r.signed() * (shape === 'moon' ? 24 : 5)) + 0,
    };
  };
  const out: Star[] = [];
  if (d.starMode === 'ring') {
    const it = d.items[0];
    const cx = it?.x ?? 500;
    const cy = it?.y ?? 500;
    const rad = ((it?.size ?? 70) / 100) * s * 0.6 + s * 0.06;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 - Math.PI / 2;
      const q = 1 + (i % 2) * 0.12;
      out.push(
        make(
          cx + ((Math.cos(a) * Math.min(rad * q, w * 0.43)) / w) * 1000,
          cy + ((Math.sin(a) * rad * q) / h) * 1000,
          i,
        ),
      );
    }
    return out;
  }
  if (d.starMode === 'hang') {
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) / n) * 1000 + (r.signed() * 160) / n;
      out.push(make(x, 60 + r.range(0, 1) ** 1.5 * 480, r.int(0, 99)));
    }
    return out;
  }
  const blocks = d.items.map((i) => [i.x, i.y, (i.size / 100) * s * 0.3] as const);
  let gap = Math.sqrt((w * h) / Math.max(1, n)) * 0.8;
  for (let i = 0, tries = 0; i < n && tries < 6000; tries++) {
    const x = r.range(50, 950);
    const y = r.range(50, 950);
    const px = (x * w) / 1000;
    const py = (y * h) / 1000;
    if (
      out.some((q) => Math.hypot((q.x * w) / 1000 - px, (q.y * h) / 1000 - py) < gap) ||
      blocks.some(([bx, by, br]) => Math.hypot((bx * w) / 1000 - px, (by * h) / 1000 - py) < br)
    ) {
      if (tries % 60 === 59) gap *= 0.93;
      continue;
    }
    out.push(make(x, y, i++));
  }
  return out;
}
export function restar(d: ToileDoc): void {
  d.stars = scatterStars(d);
}

/* ---------- 主角 ---------- */
const newId = (d: Pick<ToileDoc, 'items'>): string => {
  let n = 1;
  while (d.items.some((i) => i.id === `i${n}`)) n++;
  return `i${n}`;
};
export function addItem(
  d: Pick<ToileDoc, 'items'>,
  from: {
    art?: string;
    image?: AssetImageRef;
    palette?: PaletteId;
    size?: number;
    x?: number;
    y?: number;
  },
): string | null {
  if (d.items.length >= MAX_ITEMS) return null;
  const id = newId(d);
  const n = d.items.length;
  d.items.push({
    id,
    art: from.art ?? '',
    image: from.image ?? null,
    x: from.x ?? (n ? 500 + ((n * 137) % 300) - 150 : 500),
    y: from.y ?? (n ? 560 + ((n * 211) % 400) - 200 : 560),
    size: from.size ?? (n ? 40 : 74),
    angle: 0,
    flip: false,
    palette: from.palette ?? (from.image ? 'original' : 'dragon'),
    glitter: from.image ? 0 : 30,
  });
  return id;
}

/* ---------- 整份 ---------- */
export function lookOf(p: Preset): Look {
  const l = { ...baseLook(), ...p.look };
  return {
    ...l,
    parts: [...l.parts],
    starShapes: STAR_SHAPE_IDS.filter((v) => l.starShapes.includes(v)),
  };
}
const LOOK_KEYS = Object.keys(baseLook()) as (keyof Look)[];
export const presetOf = (d: Look): string =>
  PRESETS.find((p) => {
    const l = lookOf(p);
    return LOOK_KEYS.every((k) => JSON.stringify(l[k]) === JSON.stringify(d[k]));
  })?.id ?? 'custom';
/** 換範本：尺寸、文字、自己的圖不動；只放過範本主角（或沒有主角）時連主角一起換 */
export function applyPreset(d: ToileDoc, id: string): void {
  const p = PRESETS.find((v) => v.id === id);
  if (!p) return;
  const own = d.parts.filter((v) => v.startsWith('own:'));
  /* 每個範本的星星不要都撒在同樣的位置 */
  d.starSeed = PRESETS.indexOf(p) + 1;
  Object.assign(d, lookOf(p));
  d.parts.push(...own);
  if (!d.items.some((i) => i.image)) {
    d.items = [];
    for (const [art, palette, size, x, y] of p.heroes) addItem(d, { art, palette, size, x, y });
  }
  restar(d);
}
export function initialDoc(): ToileDoc {
  const d: ToileDoc = {
    ...baseLook(),
    name: '',
    size: 'phone',
    width: 720,
    height: 1560,
    seed: 1,
    own: [],
    ownTone: 50,
    offX: 0,
    offY: 0,
    items: [],
    stars: [],
    starSeed: 1,
    starsFront: false,
    shadow: 60,
    text: '',
    font: 'fell',
    textSize: 90,
    textX: 500,
    textY: 880,
    clearTile: false,
  };
  applyPreset(d, PRESETS[0]!.id);
  return d;
}
/** 圖案、顏色、布料、星星隨機配一套；尺寸、文字、自己的圖、主角的位置不動 */
export function shuffle(d: ToileDoc): void {
  const next = (d.seed % 99999) + 1;
  const r = createRandom(`shuffle-${next}`);
  const a = lookOf(r.pick(PRESETS));
  const b = lookOf(r.pick(PRESETS));
  const own = d.parts.filter((v) => v.startsWith('own:'));
  Object.assign(d, a, {
    parts: [...(r.pick(PRESETS).look.parts ?? a.parts), ...own],
    layout: r.pick(LAYOUT_IDS.filter((l) => l !== 'none')),
    vine: r.pick(VINE_IDS.filter((v) => v !== 'none')),
    fabric: b.fabric,
    grain: b.grain,
    metal: b.metal,
    starShapes: b.starShapes,
    starMode: r.pick(['scatter', 'scatter', 'ring', 'hang', 'line'] as const),
  });
  applyInks(d, r.pick(INKS)[0]);
  d.seed = next;
  d.starSeed = next;
  const palette = r.pick(PALETTE_IDS.filter((v) => v !== 'original' && v !== 'pattern'));
  for (const i of d.items) if (!i.image) i.palette = palette;
  restar(d);
}

function asItem(v: unknown, d: Pick<ToileDoc, 'items'>): Item | null {
  const o = asRecord(v);
  const image = asImageRef(o.image);
  const art = typeof o.art === 'string' && isBuiltin(o.art) ? o.art : '';
  if (!image && !art) return null;
  const id = typeof o.id === 'string' && /^i\d+$/.test(o.id) ? o.id : newId(d);
  return {
    id: d.items.some((i) => i.id === id) ? newId(d) : id,
    art: image ? '' : art,
    image,
    x: asInt(o.x, 500, -200, 1200),
    y: asInt(o.y, 500, -200, 1200),
    size: asInt(o.size, 60, 4, 300),
    angle: asInt(o.angle, 0, -180, 180),
    flip: asBool(o.flip, false),
    palette: asOneOf(o.palette, PALETTE_IDS, image ? 'original' : 'dragon'),
    glitter: asInt(o.glitter, 0, 0, 100),
  };
}
export function normalize(raw: unknown): ToileDoc {
  const o = asRecord(raw);
  const f = initialDoc();
  const own = asArray(o.own)
    .map(asImageRef)
    .filter((v): v is AssetImageRef => v !== null)
    .slice(0, MAX_OWN);
  const ownIds = own.map((v) => `own:${v.id}`);
  const parts = Array.isArray(o.parts)
    ? sorted(
        [...new Set(o.parts)].filter(
          (v): v is string =>
            typeof v === 'string' && (ownIds.includes(v) || findArt(v)?.kind === 'print'),
        ),
      )
    : f.parts;
  const d: ToileDoc = {
    name: asText(o.name, f.name, 30),
    size: asOneOf(o.size, [...SIZE_IDS, 'custom'] as const, f.size),
    width: asInt(o.width, f.width, MIN_SIDE, MAX_SIDE),
    height: asInt(o.height, f.height, MIN_SIDE, MAX_SIDE),
    seed: asInt(o.seed, f.seed, 1, 99999),
    own,
    ownTone: asInt(o.ownTone, f.ownTone, 0, 100),
    layout: asOneOf(o.layout, LAYOUT_IDS, f.layout),
    parts,
    scale: asInt(o.scale, f.scale, 40, 220),
    density: asInt(o.density, f.density, 0, 100),
    vine: asOneOf(o.vine, VINE_IDS, f.vine),
    offX: asInt(o.offX, f.offX, -50, 50),
    offY: asInt(o.offY, f.offY, -50, 50),
    paper: asHex(o.paper, f.paper),
    paper2: asHex(o.paper2, f.paper2),
    cloud: asInt(o.cloud, f.cloud, 0, 100),
    ink: asHex(o.ink, f.ink),
    twoInk: asBool(o.twoInk, f.twoInk),
    ink2: asHex(o.ink2, f.ink2),
    strength: asInt(o.strength, f.strength, 10, 100),
    lift: asInt(o.lift, f.lift, 0, 100),
    under: asOneOf(o.under, keys(UNDERS), f.under),
    fabric: asOneOf(o.fabric, FABRIC_IDS, f.fabric),
    grain: asInt(o.grain, f.grain, 0, 100),
    wear: asInt(o.wear, f.wear, 0, 100),
    fade: asOneOf(o.fade, keys(FADES), f.fade),
    fadeAmount: asInt(o.fadeAmount, f.fadeAmount, 0, 100),
    vignette: asInt(o.vignette, f.vignette, 0, 100),
    edge: asOneOf(o.edge, keys(EDGES), f.edge),
    metal: asOneOf(o.metal, METAL_IDS, f.metal),
    starMode: asOneOf(o.starMode, keys(STAR_MODES), f.starMode),
    starShapes: Array.isArray(o.starShapes)
      ? STAR_SHAPE_IDS.filter((v) => (o.starShapes as unknown[]).includes(v))
      : f.starShapes,
    starCount: asInt(o.starCount, f.starCount, 0, 40),
    starSize: asInt(o.starSize, f.starSize, 30, 250),
    starSeed: asInt(o.starSeed, f.starSeed, 1, 99999),
    starsFront: asBool(o.starsFront, f.starsFront),
    shadow: asInt(o.shadow, f.shadow, 0, 100),
    text: asText(o.text, f.text, 60),
    font: asOneOf(o.font, keys(FONTS), f.font),
    textSize: asInt(o.textSize, f.textSize, 20, 300),
    textX: asInt(o.textX, f.textX, 0, 1000),
    textY: asInt(o.textY, f.textY, 0, 1000),
    clearTile: asBool(o.clearTile, f.clearTile),
    items: [],
    stars: [],
  };
  if (Array.isArray(o.items))
    for (const v of o.items.slice(0, MAX_ITEMS)) {
      const i = asItem(v, d);
      if (i) d.items.push(i);
    }
  else d.items = f.items;
  d.stars = Array.isArray(o.stars)
    ? o.stars.slice(0, MAX_STARS).map((v) => {
        const s = asRecord(v);
        return {
          shape: asOneOf(s.shape, STAR_SHAPE_IDS, 'eight'),
          x: asInt(s.x, 500, 0, 1000),
          y: asInt(s.y, 500, 0, 1000),
          size: Math.round(asNumber(s.size, 10, 2, 60)),
          angle: asInt(s.angle, 0, -180, 180),
        };
      })
    : f.stars;
  return d;
}
/** 花紋真的會畫的東西 */
export const usedParts = (d: Pick<ToileDoc, 'layout' | 'parts'>): string[] => {
  if (d.layout === 'none') return [];
  const drops = d.layout === 'stripe' && !d.parts.some((v) => rankOf(v) === 'drop');
  return drops ? [...d.parts, ...DEFAULT_DROPS] : d.parts;
};
/** 花紋與主角用到的自己的圖 */
export const imageIds = (d: ToileDoc): string[] => [
  ...d.own.map((v) => v.id),
  ...d.items.flatMap((i) => (i.image ? [i.image.id] : [])),
];
/** 用到的素材庫的圖 */
export const artIds = (d: ToileDoc): string[] => [
  ...usedParts(d).filter((v) => !v.startsWith('own:')),
  ...d.items.map((i) => i.art).filter(Boolean),
];

export const tool = createDocTool<ToileDoc>({ id: TOOL_ID, initial: initialDoc, normalize });
