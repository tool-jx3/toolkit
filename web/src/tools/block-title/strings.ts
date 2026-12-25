import type { Aspect, Move, Place, ShapeKind, SideMode } from './doc';

export const ASPECT_LABEL: Record<Aspect, string> = {
  fit: '貼齊標題',
  '1:1': '1:1',
  '16:9': '16:9',
  '4:3': '4:3',
  '3:1': '3:1',
  '9:16': '9:16',
};
export const MOVE_LABEL: Record<Move, string> = {
  shine: '反光掃過',
  swing: '左右擺',
  float: '一個字一個字浮動',
  drop: '一個字一個字掉下來',
  slam: '一段一段砸下來',
  spin: '轉一圈',
};
export const PLACE_LABEL: Record<Place, string> = {
  main: '主標題',
  sub: '副標',
  small: '小字',
  free: '自由放',
};
export const SHAPE_LABEL: Record<ShapeKind, string> = {
  icon: '圖示',
  image: '自己的圖',
  slab: '板子',
};
export const SIDE_LABEL: Record<SideMode, string> = {
  same: '和正面一樣',
  color: '一個顏色',
  fade: '往後漸變',
};
export const S = {
  name: '方塊立體標題',
  canvas: '立體標題的畫面',
  noWebgl: '這個瀏覽器不能顯示立體畫面（WebGL），請換一個瀏覽器或打開硬體加速。',
  hint: '拖曳轉鏡頭；點一下選一段字；按住 Shift 拖曳搬位置。方向鍵也可以。',
  usage: [
    '在「範本」選一個最接近的，再到「字與圖案」改成自己的字。中文、日文、英文都可以，會自動切成一格一格的方塊。',
    '標題可以有好幾段：主標題、朝下傾斜的副標、疊在下緣的小字；同一行也能接兩段不同的材質。',
    '「材質」有 35 種，每一種都能換顏色、調色相；再疊反光、積雪、血滴、裂痕這類光澤，也可以放自己的圖當材質。',
    '「立體與彎曲」調厚度，把兩端往上或往下拉長、排成拱形或扇形、讓字高高低低，也能單獨移動、旋轉一段。',
    '在預覽上拖曳就能轉鏡頭；點一下選一段字，按住 Shift 拖曳可以搬它。',
    '覺得哪個字糊在一起，把「切成幾格高」調多，或在「改字形」一格一格修。',
    '匯出最大到 8K 的透明 PNG，也可以存 SVG、每一段分開的圖、會動的圖、影片，或 Blender 打得開的 3D 模型。',
  ],
} as const;
