import type { MoodId } from './compose';
import type {
  AspectId,
  BackId,
  FigureId,
  LidId,
  MetalId,
  MusicBoxDoc,
  ShapeId,
  StarId,
  WoodId,
} from './model';
import type { CombId } from './music';
import type { BoxKind, RoomKind } from './sound';

export const S = {
  name: '音樂盒',
  usage: [
    '「範本」有做好的整套音樂盒。「曲子」挑一首老曲子、隨機作一首，或貼簡譜、放 MIDI 檔；下面的紙帶按一下打洞、再按一下補起來，洞可以拖著搬。',
    '「彈彈看」可以用滑鼠、電腦鍵盤或 MIDI 鍵盤彈，按「錄音」就會變成紙帶上的洞。',
    '「聲音」換四種音色、房間與殘響，也可以弄斷幾根齒；「外觀」換盒子、小人偶、背景與鏡頭，在畫面上拖曳可以轉。',
    '「匯出」存成 MP3、影片、動圖、打洞紙帶，或一個玩家可以自己轉的網頁。',
  ],
  player: {
    name: '音樂盒',
    open: '打開音樂盒',
    crank: '按住轉動',
    mute: '關掉聲音',
    unmute: '打開聲音',
    again: '再聽一次',
  },
  share: {
    title: '分享連結',
    lead: '打開連結的人會看到這個音樂盒，按一下就能聽。',
    note: '曲子和樣子都在連結裡，不會上傳到任何地方；拿到連結的人都看得到。',
    generating: '正在產生…',
    tooLong: '曲子太長，放不進連結。請縮短一點，或改用玩家的 HTML。',
    link: '連結',
    copy: '複製連結',
    copied: '已複製分享連結',
    open: '開啟連結',
    count: (n: number, max: number) =>
      `內容 ${n.toLocaleString('en-US')} 字（上限 ${max.toLocaleString('en-US')} 字）`,
  },
} as const;
export const KIND_INFO: Record<BoxKind, [name: string, note: string]> = {
  modern: ['新的', '清脆、乾淨，像剛買回來的音樂盒'],
  vintage: ['舊的', '悶一點、有一點走音，擺了幾十年'],
  antique: ['古董', '低沉、餘音長，大型圓盤音樂盒的感覺'],
  eternal: ['倒著轉', '聲音反過來，從安靜裡慢慢浮現'],
};
export const ROOM_LABEL: Record<RoomKind, string> = { none: '沒有', small: '小房間', hall: '大廳' };
export const COMB_LABEL: Record<CombId, [name: string, note: string]> = {
  full: ['48 音', '每個半音都有，F3～E7，什麼曲子都能彈'],
  n30: ['30 音', '手搖紙帶音樂盒的排法，低音少幾個'],
  n15: ['15 音', '最小的手搖紙帶音樂盒，只有 C 大調的音'],
};
export const END_LABEL: Record<MusicBoxDoc['end'], string> = {
  slow: '發條轉完，越來越慢',
  stop: '播完就停',
  loop: '一直重複',
};
export const SHAPE_LABEL: Record<ShapeId, string> = {
  rect: '長方形',
  octagon: '八角形',
  round: '圓形',
  heart: '心形',
};
export const WOOD_LABEL: Record<WoodId, string> = {
  walnut: '胡桃木',
  cherry: '櫻桃木',
  ebony: '黑檀',
  white: '白漆',
  navy: '深藍星空',
  red: '紅漆',
  mint: '薄荷綠',
  silver: '銀盒',
  glass: '透明',
  burnt: '燒過的木頭',
};
export const METAL_LABEL: Record<MetalId, string> = {
  gold: '金',
  silver: '銀',
  rose: '玫瑰金',
  bronze: '古銅',
};
export const LID_LABEL: Record<LidId, string> = {
  velvet: '絨布',
  mirror: '鏡子',
  stars: '星座',
  roses: '玫瑰',
  own: '自己的圖',
};
export const FIGURE_LABEL: Record<FigureId, string> = {
  none: '沒有',
  dancer: '芭蕾舞者',
  rabbit: '兔子',
  cat: '黑貓',
  swan: '天鵝',
  tree: '聖誕樹',
  castle: '城堡',
  moon: '月亮',
  rose: '玫瑰',
  skull: '骷髏與蠟燭',
  own: '自己的圖',
};
export const BACK_LABEL: Record<BackId, string> = {
  night: '星空',
  snow: '雪夜',
  dusk: '黃昏',
  forest: '森林',
  room: '暖房間',
  attic: '閣樓',
  plain: '單色',
  clear: '透明',
};
export const STAR_LABEL: Record<StarId, string> = {
  meteor: '流星',
  note: '音符',
  firefly: '螢火蟲',
  petal: '花瓣',
  none: '不要',
};
export const ASPECT_LABEL: Record<AspectId, string> = {
  '16:9': '16:9 橫',
  '4:3': '4:3 橫',
  '1:1': '1:1 方',
  '3:4': '3:4 直',
  '9:16': '9:16 直',
};
export const MOOD_LABEL: Record<MoodId, string> = {
  sweet: '甜美',
  lonely: '寂寞',
  fairy: '童話',
  night: '夜晚',
  eerie: '詭異',
  festive: '節慶',
};
export const SNAPS = [
  { value: 12, label: '一拍' },
  { value: 6, label: '半拍' },
  { value: 3, label: '四分之一拍' },
  { value: 4, label: '三連音' },
  { value: 1, label: '不對齊（十二分之一拍）' },
] as const;
