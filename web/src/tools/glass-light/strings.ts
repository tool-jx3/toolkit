import type { Aspect, InkId, LabelId, Move } from './doc';

export const ASPECT_LABEL: Record<Aspect, string> = {
  '16:9': '16:9',
  '4:3': '4:3',
  '1:1': '1:1',
  '3:4': '3:4',
  '9:16': '9:16',
};
export const MOVE_LABEL: Record<Move, string> = {
  drink: '飲料在流動',
  sun: '光線移動',
  around: '鏡頭繞一圈',
  sway: '鏡頭左右擺',
};
export const LABEL_NAME: Record<LabelId, string> = {
  none: '沒有',
  apothecary: '藥房標籤',
  spirit: '酒標',
  crest: '盾形',
  round: '圓形',
  tag: '吊牌形',
  poison: '毒藥警告',
  modern: '簡單方形',
  ribbon: '緞帶',
  text: '只有字',
  image: '自己的圖',
};
export const INK_NAME: Record<InkId, string> = {
  paper: '貼紙',
  etch: '蝕刻',
  gold: '燙金',
  print: '印在玻璃上',
};
export const S = {
  name: '玻璃光影',
  canvas: '玻璃杯與飲料的畫面',
  noWebgl: '這個瀏覽器不能顯示這種畫面（WebGL 2 浮點貼圖），請換一個瀏覽器或打開硬體加速。',
  waiting: '正在準備畫面，第一次打開要等幾秒。',
  hint: '拖曳杯瓶搬位置；拖曳空的地方轉鏡頭，按右鍵拖曳平移，滾輪或兩指縮放。停下來畫面會越來越清楚。',
  usage: [
    '在「範本」選一個場景，再改成自己的。畫面上點一下杯子或瓶子就選到它，直接拖就能搬位置。',
    '「杯瓶」換形狀、大小、玻璃的材質與雕花，也可以加瓶塞、讓它躺下來。玻璃越厚的地方顏色越深。',
    '「內容物」倒飲料或藥水：份量、三層顏色、混濁、發光、氣泡、泡沫、流動；還可以放冰塊、檸檬、眼珠、鑰匙。',
    '「標籤」有十種版型，可以改字、圖案和顏色，也可以放自己的圖；除了貼紙，還能做成蝕刻或燙金。',
    '「場景」換桌面、背景、光線。桌上的光紋是照光線穿過玻璃的樣子算出來的：把光調低、調小，影子會變長、光紋更清楚。',
    '畫面一開始有雜點，停著不動幾秒就會變乾淨。存圖時會自己等到畫乾淨；「畫多細」越高越久。',
    '透明背景的圖可以疊在別的圖上，也可以選擇要不要連桌上的影子和光紋一起留著。',
  ],
} as const;
