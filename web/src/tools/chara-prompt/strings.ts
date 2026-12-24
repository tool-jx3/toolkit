/** 介面文字。選項本身的名稱在 catalog.ts（提示詞也用同一份）。 */
import type { Slot } from './figure/clothes';
import type { ExtraGroup } from './figure/extras';
import type { HAIRS } from './figure/head';
import type { AngleChoice, CropChoice, LockId, PartId } from './model';

export const SLOT_LABEL: Record<Slot, string> = {
  top: '上衣',
  dress: '連身',
  bottom: '下身',
  outer: '外套',
  legwear: '襪子',
  shoes: '鞋子',
};
export const GROUP_LABEL: Record<ExtraGroup, string> = {
  head: '頭上',
  face: '臉上',
  neck: '脖子',
  hand: '手',
  waist: '腰',
  carry: '背包與武器',
};
export const HAIR_GROUP: Record<(typeof HAIRS)[number]['group'], string> = {
  short: '短髮',
  medium: '中長髮',
  long: '長髮',
  tied: '綁起來',
  special: '特別的',
};
export const PART_LABEL: Record<PartId, string> = {
  all: '整個人',
  look: '頭髮與臉',
  wear: '衣服與配件',
  shot: '姿勢與場景',
};
export const LOCK_LABEL: Record<LockId, string> = {
  person: '身分',
  hair: '頭髮',
  face: '臉',
  wear: '衣服',
  extras: '配件',
  shot: '姿勢與場景',
};
export const ANGLE_LABEL: Record<AngleChoice, string> = {
  pose: '照姿勢',
  front: '正面',
  quarter: '斜前',
  side: '側面',
  rear: '斜後',
  back: '背面',
  high: '俯視',
  top: '正上方',
  low: '仰視',
};
export const CROP_LABEL: Record<CropChoice, string> = {
  auto: '自動',
  full: '全身',
  knee: '膝上',
  half: '半身',
  bust: '胸像',
  face: '臉',
};
export const S = {
  name: '角色提示詞',
  file: '角色提示詞',
  usage: [
    '在「現成」挑一個接近的，或按「隨機一個」。',
    '到「人物」「衣服」「配件」換成你要的；也可以用「點角色時拿」把別人的頭髮、衣服拿過來。',
    '在「畫面」挑姿勢、背景和畫風。',
    '選好「要畫什麼」，按「複製提示詞」，貼到畫圖的 AI。',
    '想讓 AI 照著衣服畫，就一起貼上設定圖。',
    '有自己的參考圖時，放進「參考」分類、挑幾張混搭，提示詞會寫清楚每張圖負責什麼。',
  ],
  noWebgl: '這個瀏覽器不能畫立體人偶，所以沒有姿勢的縮圖；提示詞照樣可以用。',
};
