import type { Shade } from './model';
import type { SampleId } from './samples';

export {
  ANGLE_LABEL,
  ASPECT_LABEL,
  CROP_LABEL,
  HELD_GROUP,
  HELD_LABEL,
  KIND_LABEL,
} from '@/core/doll/labels';

export const SAMPLE_LABEL: Record<SampleId, string> = {
  walk: '走路',
  wave: '揮手',
  idle: '站著',
  dance: '跳舞',
  jump: '跳起來',
  bow: '鞠躬',
  cast: '施法',
};
export const SHADE_LABEL: Record<Shade, string> = { clay: '立體', flat: '平塗', paper: '白紙' };

export const S = {
  file: '動作',
  canvas: '角色的預覽',
  noWebgl: '這個瀏覽器沒辦法顯示 3D 畫面。請更新瀏覽器，或在設定裡打開硬體加速。',
  usage: [
    '在「影片」放一段影片，或用鏡頭錄一段。一個人、全身都在畫面裡、鏡頭不動時抓得最準。',
    '選好從第幾秒到第幾秒，按「開始抓動作」。影片只在這台裝置上看，不會傳出去。',
    '在「動作」剪頭尾、調平滑，讓頭尾接起來。',
    '在「角色」換成自己的 VRM 角色，或調人偶的體型。',
    '在「匯出」存成透明的動圖放進 CCFOLIA、OBS，或存成動作檔給 Blender、Unity。',
  ],
  noPerson: '這一段影片裡沒有找到人。換一段看得到全身的，或把範圍拉到有人的地方。',
  noTake: '找不到抓下來的動作（瀏覽器的資料可能已經清掉）。請重新抓一次，或挑一段附的動作。',
  noVrm: '找不到這個角色的檔案（瀏覽器的資料可能已經清掉），請重新放。',
  badVrm: '讀不了這個檔案。請放 VRM 角色檔（.vrm），例如用 VRoid Studio 匯出的。',
  movieLost: '影片不會存起來，要對照或重抓時請再放一次。',
} as const;
