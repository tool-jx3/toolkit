import type { SampleId } from '@/tools/motion-capture/samples';
import type { Shelf as DazShelf } from './daz/pack';
import type { LightId } from './model';

export {
  ANGLE_LABEL,
  ASPECT_LABEL,
  CATEGORY_LABEL,
  CROP_LABEL,
} from '@/core/doll/labels';
export { SAMPLE_LABEL } from '@/tools/motion-capture/strings';
export type { SampleId };

export const LIGHT_LABEL: Record<LightId, string> = {
  studio: '攝影棚',
  soft: '柔光',
  side: '側光',
  back: '逆光',
  dusk: '黃昏',
  night: '夜晚',
};
export const SHELF_LABEL: Record<DazShelf, string> = {
  figure: '角色',
  hair: '頭髮',
  wear: '衣服',
  prop: '道具',
  pose: '姿勢',
  look: '材質',
  shape: '體型',
};
export const S = {
  file: '角色',
  canvas: '角色的預覽：拖曳轉動，滾輪縮放',
  noWebgl: '這個瀏覽器沒辦法顯示 3D 畫面。請更新瀏覽器，或在設定裡打開硬體加速。',
  usage: [
    '在「角色」放自己的檔案：DAZ 商品的 ZIP 或素材庫資料夾，也可以放 VRM、GLB、FBX、OBJ、STL、PLY。檔案只在這台裝置上讀，不會傳出去。',
    '模型沒有骨架的話，按「裝上骨架」：會自動找出關節，你把點拖到對的位置，裝好就能走路、跳舞、擺姿勢。',
    'DAZ 的角色在清單裡點就會打開，再點衣服、頭髮就會穿上。角色的本體（例如 Genesis 8）也要一起放進來。',
    '在「動作」換走路、跳舞、姿勢，或放自己的動作檔（BVH、FBX、GLB、VRMA）。',
    '在「重力」打開「受重力影響」，把肌力往下拉，身體就會撐不住往下垂，拉到 0 會癱倒。在畫面上按住身體可以拉。',
    '在「匯出」存成透明的圖或動圖，放進 CCFOLIA、OBS。',
  ],
  dazAgain:
    'DAZ 的素材太大，不會存在瀏覽器裡。請把同一份 ZIP 或資料夾再放一次，穿的衣服和設定都還在。',
  noFile: '找不到這個檔案（瀏覽器的資料可能已經清掉），請重新放。',
  badFile:
    '讀不了這個檔案。可以放的有：DAZ 的 ZIP、資料夾、duf，還有 VRM、GLB、FBX、OBJ、STL、PLY。',
  noDuf:
    '裡面沒有找到可以打開的 DAZ 檔案（.duf）。請放完整的商品 ZIP，或素材庫裡有 People、data 這些資料夾的那一層。',
  noShape:
    '這個檔案裡沒有可以顯示的形狀。通常是角色的本體沒有放進來：請把本體（例如 Genesis 8 Starter Essentials）的 ZIP 或整個素材庫一起放。',
  onlyWear: '這是衣服或頭髮，要先打開一個角色才穿得上去。',
  noJoints: '找不到頭、手、腳在哪裡。先確定模型是站著、面對你，再按一次「裝上骨架」。',
  noBones: '要先裝上骨架才能存成 VRM。',
  noMotion: '這個檔案裡沒有動作，或是認不出人的骨架。可以放 BVH、FBX、GLB、VRMA。',
  licence: 'DAZ 的素材只能自己用：算好的圖和影片可以公開，但不能把模型檔給別人。',
} as const;
