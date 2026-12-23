import type { Motif } from './motifs';
import type { Kind, Letters } from './rules';

export const KIND_LABEL: Record<Kind, string> = {
  mark: '小裝飾',
  line: '分隔線',
  frame: '左右包住',
  banner: '上下包住',
  scene: '滿天散落',
};
export const MOTIF_LABEL: Record<Motif, string> = {
  heart: '愛心',
  star: '星星',
  moon: '月夜',
  ribbon: '蝴蝶結',
  flower: '花草',
  wing: '翅膀',
  music: '音樂',
  sweet: '甜點',
  cat: '貓',
  sea: '海',
  spring: '春天',
  summer: '夏天',
  autumn: '秋天',
  winter: '冬天',
  newyear: '新年',
  valentine: '情人節',
  birthday: '生日',
  halloween: '萬聖節',
  xmas: '聖誕節',
  trpg: '跑團',
  fantasy: '奇幻',
  horror: '恐怖',
  mystery: '推理',
  scifi: '科幻',
};
export const LETTERS_LABEL: Record<Letters, string> = {
  plain: '原本的樣子',
  bold: '粗體',
  italic: '斜體',
  script: '花體',
  gothic: '哥德體',
  double: '空心字',
  sans: '黑體',
  mono: '打字機',
  caps: '小型大寫',
  wide: '全形',
  circle: '圈起來',
};
export const S = {
  name: '文字裝飾產生器',
  usage: [
    '選種類：小裝飾放在名字旁邊，分隔線隔開場景，左右包住、上下包住用在標題與公告，滿天散落是好幾行的小圖。',
    '選主題，字填好，清單就是排好的樣子；旁邊的按鈕可以直接複製，點一個可以再細調。',
    '右邊的「換個樣子」用同一段字換主題、換種類或換排法。',
    '英文與數字可以換成花體、哥德體等；中文沒有這種字，會維持原樣。',
    '花體這些字是特殊符號，搜尋不到，也有人的裝置念不出來，重要的內容請另外寫一次。',
    '好幾行的裝飾在不同軟體的字型裡會歪一點，貼上之後可以在「細節」的「改字」加減空白。',
  ],
} as const;
