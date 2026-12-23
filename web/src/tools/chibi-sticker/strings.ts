export const S = {
  name: 'Q 版貼圖',
  usage: [
    '「角色」抽一個或挑一個範例，再到「頭髮」「穿戴」「顏色」換成自己的角色；整組貼圖會一起換。',
    '「整組」從表情範本加貼圖；預覽下面的縮圖點一下就能切換要改哪一張。',
    '「表情」改眼睛、嘴巴、手勢和動作；「字」放台詞和汗、愛心、骰子這類小東西。',
    '人物、字和小東西都能在預覽上拖曳；選起來之後也能用方向鍵移動。',
    '「匯出」可以存這一張、整組 ZIP，或直接打包成 Discord 貼圖的大小（320 × 320）。',
    '整組存成 ZIP 就是 CCFOLIA 角色的表情差分，檔名是「角色_表情」。',
  ],
} as const;

export const SCENE = {
  none: '透明',
  solid: '單色',
  circle: '圓形',
  rays: '放射線',
  dots: '圓點',
  check: '格子',
  stripes: '斜紋',
  stars: '星星',
} as const;
export const FRAME = { close: '近拍', head: '頭', bust: '半身', full: '全身' } as const;
