/** 介面文字 */
import type { FabricId } from '@/core/cloth';
import type { Quality } from './model';
import type { Motion } from './play';
import type { ClothKind } from './stage';
import type { Slot } from './wardrobe';

export * from '@/core/doll/labels';

export const SLOT_LABEL: Record<Slot, string> = {
  top: '上身',
  bottom: '下身',
  outer: '外層',
  neck: '脖子',
};
export const FABRIC_LABEL: Record<FabricId, string> = {
  silk: '絲綢',
  chiffon: '薄紗',
  cotton: '棉布',
  linen: '麻布',
  knit: '針織',
  wool: '毛料',
  denim: '丹寧',
  velvet: '絲絨',
  leather: '皮革',
};
export const FABRIC_HINT: Record<FabricId, string> = {
  silk: '軟、滑，褶子細又多。',
  chiffon: '很輕，風一吹就飄。',
  cotton: '最常見的衣服，不軟不硬。',
  linen: '比棉布挺，褶子比較直。',
  knit: '會伸長，貼著身體。',
  wool: '厚，褶子少又圓。外套、斗篷。',
  denim: '又厚又硬，關節的地方堆出粗的褶子。',
  velvet: '重，垂得很直，褶子深。',
  leather: '最硬，幾乎只在關節的地方折。',
};
export const QUALITY_LABEL: Record<Quality, string> = { rough: '粗', normal: '普通', fine: '細' };
export const MOTION_LABEL: Record<Motion, string> = {
  none: '不動',
  spin: '轉圈',
  sway: '左右扭',
  walk: '走路',
  run: '跑步',
  squat: '蹲下站起',
  jump: '跳',
};
export const VIEW_LABEL: Record<ClothKind, string> = {
  doll: '立體',
  steps: '明暗分階',
  line: '線稿',
  normal: '法線圖',
  depth: '深度圖',
  strain: '拉扯圖',
};
export const VIEW_HINT: Record<ClothKind, string> = {
  doll: '有光影的樣子，照著畫或給 AI 看。',
  steps: '把光影簡化成幾塊，上色時照著分亮部和暗部。',
  line: '外框加上凹進去的皺褶線。可以印出來描，也可以給 ControlNet 的 Lineart。',
  normal: '顏色代表表面朝哪邊。給 ControlNet 的 Normal，或給繪圖軟體重新打光。',
  depth: '越白越近。給 ControlNet 的 Depth。',
  strain: '紅的地方被拉緊，褶子會從那裡放射出來；藍的地方是多出來的布，會堆在一起。',
};
export const S = {
  file: '布料皺褶',
  canvas: '衣服與布的預覽',
  noCanvas: '這個瀏覽器沒辦法建立畫布。',
  noWebgl: '這個瀏覽器沒辦法顯示 3D 畫面。請更新瀏覽器，或在設定裡打開硬體加速。',
  failed: '算布的時候出錯了。按「重新穿一次」再試；還是不行的話，換成「粗」的布。',
  usage: [
    '在「衣服」挑一套，或自己搭上身、下身、外層；衣服會在預覽裡穿上，自己垂出皺褶。',
    '在「姿勢」換動作：衣服不脫，跟著身體動過去。拖預覽上的布可以拉；放開會釘在那裡，點一下橘色的點就放掉。',
    '想看風吹或轉圈的樣子，到「風和動作」打開，再按預覽上的暫停，停在喜歡的那一刻。',
    '想練習畫皺褶，到「練習」看七種基本褶子怎麼來的。',
    '在「匯出」存圖：可以一次存立體、線稿、明暗分階和好幾個角度，也可以存會動的圖。',
  ],
} as const;
