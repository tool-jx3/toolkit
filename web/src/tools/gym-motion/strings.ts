/** 介面文字 */
import { ANGLE_LABEL as PLAIN } from '@/core/doll/labels';
import type { MapKind } from '@/core/doll/stage';
import type { Sex } from './library';
import type { AngleId } from './session';

export { ASPECT_LABEL } from '@/core/doll/labels';

export const KINDS: readonly MapKind[] = ['doll', 'line', 'depth', 'bones'];
export const KIND_LABEL: Record<MapKind, string> = {
  doll: '立體',
  line: '線稿',
  depth: '深度圖',
  bones: '骨架',
};
export const KIND_HINT: Record<MapKind, string> = {
  doll: '有光影和肌肉的樣子，照著畫，或給 ChatGPT、Gemini 這類看得懂圖的 AI。',
  line: '外框與肌肉的線條。可以印出來描，也可以給 ControlNet 的 Lineart、Canny。',
  depth: '越白越近。給 ControlNet 的 Depth。',
  bones: 'OpenPose 的 18 個點，沒有手指。給 ControlNet 的 OpenPose，預處理器選「無」。',
};
export const ANGLE_LABEL: Record<AngleId, string> = {
  ...PLAIN,
  best: '最清楚',
  guide: '看錯誤的角度',
};
export const ANGLES: readonly AngleId[] = [
  'now',
  'best',
  'front',
  'quarter',
  'side',
  'rear',
  'back',
  'high',
  'low',
];
export const SEX_LABEL: Record<Sex, string> = { male: '男性', female: '女性' };
export const S = {
  file: '健身動作',
  canvas: '動作的預覽',
  noCanvas: '這個瀏覽器沒辦法建立畫布。',
  noWebgl: '這個瀏覽器沒辦法顯示 3D 畫面。請更新瀏覽器，或在設定裡打開硬體加速。',
  failed: '動作沒有下載成功。請檢查網路，再按「再試一次」。',
  notReady: '動作還沒下載好，請等一下再試。',
  care: '畫畫與認識動作用的參考，不是教練或醫師的建議。身體受過傷、有不舒服，或要練很重的重量，先請教專業的人。',
  usage: [
    '點一下身體上的肌肉，「動作」就只列出練那裡的動作；也可以用分類、器材或文字找。按一下動作就會播放，拖時間軸可以停在任何一格。',
    '「什麼時候做」切到暖身或收操伸展，會換成適合練之前、練完做的動作和份量。拖預覽轉鏡頭，或按「正面」「背面」這些按鈕。',
    '到「做法與錯誤」看要準備什麼、一步一步怎麼做、用到哪些肌肉；按一種常見的錯誤，再切換「正確」和「錯誤」比較。',
    '在「畫面」換男性或女性的身體、腿的粗細、左右相反、拿掉器材，或改顏色與光。',
    '按「加到訓練表」或「記一組」，會送到上面的「訓練表與紀錄」。',
    '在「匯出」存圖片、線稿、深度圖、骨架、動圖、影片或 3D 檔，也可以把姿勢送到人物姿勢參考。',
  ],
} as const;
