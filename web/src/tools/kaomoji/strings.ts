import type { DecoGroup, EyeGroup, Genre, Mood, PoseGroup } from './parts';
import type { Change, LookPart } from './rules';

export const GENRE_LABEL: Record<Genre, string> = {
  plain: '簡單',
  bare: '只有五官',
  tiny: '小小的',
  soft: '臉紅紅',
  sweet: '甜甜的',
  bunny: '兔子',
  cat: '貓',
  dog: '狗狗',
  bear: '熊',
  retro: '懷舊',
  tall: '有耳朵',
  duo: '兩個人',
  trpg: '跑團',
};
export const MOOD_LABEL: Record<Mood | 'all', string> = {
  all: '都可以',
  happy: '開心',
  love: '喜歡',
  shy: '害羞',
  cry: '想哭',
  angry: '生氣',
  shock: '嚇到',
  sleepy: '想睡',
  smug: '得意',
  blank: '沒表情',
};
export const EYE_GROUP_LABEL: Record<EyeGroup, string> = {
  dot: '圓圓的',
  smile: '瞇瞇眼',
  tear: '含淚',
  mad: '不高興',
  odd: '特別的',
  retro: '全形',
};
export const POSE_GROUP_LABEL: Record<PoseGroup, string> = {
  hand: '手勢',
  move: '動作',
  trpg: '跑團',
  body: '多一行身體',
  duo: '兩個人',
};
export const DECO_GROUP_LABEL: Record<DecoGroup, string> = {
  spot: '小點綴',
  heart: '愛心',
  star: '星星',
  flower: '花',
  music: '音符',
  feel: '情緒',
  trpg: '跑團',
};
export const CHANGE_LABEL: Record<Change, string> = {
  look: '表情',
  animal: '動物',
  pose: '動作',
  deco: '裝飾',
  like: '很像的',
};
export const LOOK_LABEL: Record<LookPart, string> = {
  both: '眼睛和嘴巴',
  eyes: '只換眼睛',
  mouth: '只換嘴巴',
};
export const PARTS = ['eyes', 'mouth', 'cheeks', 'ears', 'shell', 'pose', 'deco', 'text'] as const;
export type PartTab = (typeof PARTS)[number];
export const PART_LABEL: Record<PartTab, string> = {
  eyes: '眼睛',
  mouth: '嘴巴',
  cheeks: '臉頰',
  ears: '耳朵',
  shell: '輪廓',
  pose: '動作',
  deco: '裝飾',
  text: '改字',
};
export const S = {
  name: '顏文字製作器',
  usage: [
    '在「找一個」選種類和心情，點喜歡的顏文字；旁邊的按鈕可以直接複製。',
    '「只有五官」沒有輪廓，像 °꒳°；可以整批用同一雙眼睛，只換嘴巴。',
    '右邊「換個樣子」每次給六個建議：換表情、換成動物、加動作、加裝飾，點了就套用；不喜歡就按「換一批」。',
    '「部位」可以一個一個挑眼睛、嘴巴、臉頰、耳朵、輪廓、動作與裝飾，也可以直接改字，或貼上別處看到的顏文字繼續改。',
    '「兩個人」的動作可以分別改左邊和右邊的臉。',
    '按愛心收藏；收藏與最近複製的 40 個在「收藏」，可以存成文字檔，換裝置時讀回來。',
    '同一個符號在不同裝置、不同軟體的字型裡長得不一樣，有的還會變成方框。要貼給很多人看時，打開「只用常見的符號」。',
  ],
} as const;
