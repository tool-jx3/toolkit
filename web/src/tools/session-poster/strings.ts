export const S = {
  name: '跑團海報',
  usage: [
    '先填劇本名、時間、規則這些字，再到「風格」挑一種：27 種縮圖都是你的海報套上那種風格的樣子。',
    '放一張圖進去，會自動處理成那種風格的顏色與印刷感，例如像素、網點、版畫線條；沒有圖可以從素材庫選，或用內建的圖案。',
    '每種風格有三組配色，也可以自己換每一個顏色。「換一種排法」會重新安排散落的星星、紙片和刮痕。',
    '預覽上面可以切換三種尺寸：海報（A4 比例）、貼文（4:5）、限時動態（9:16），匯出時可以三張一起打包。',
  ],
} as const;
export const GROUP_LABEL = {
  modern: '現代',
  retro: '復古',
  classic: '古典',
  fantasy: '奇幻',
  subculture: '次文化',
  handmade: '手作',
} as const;
export const COLOR_LABEL = ['底色', '文字', '主色', '配色', '點綴'] as const;
export const PALETTE_LABEL = ['原本', '換色一', '換色二'] as const;
