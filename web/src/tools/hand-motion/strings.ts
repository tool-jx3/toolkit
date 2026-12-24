/** 介面文字 */
import type { MapKind } from '@/core/doll/stage';
import type { AngleId } from './angles';
import type { HandType } from './hands';
import type { FamilyId } from './props';
import type { FINGERS } from './rig';

export { ASPECT_LABEL } from '@/core/doll/labels';

export const KINDS: readonly MapKind[] = ['doll', 'line', 'depth', 'bones'];
export const KIND_LABEL: Record<MapKind, string> = {
  doll: '立體',
  line: '線稿',
  depth: '深度圖',
  bones: '骨架',
};
export const KIND_HINT: Record<MapKind, string> = {
  doll: '有光影的樣子，照著畫，或給 ChatGPT、Gemini 這類看得懂圖的 AI。',
  line: '外框、指甲與皺褶。可以印出來描，也可以給 ControlNet 的 Lineart、Canny。',
  depth: '越白越近。給 ControlNet 的 Depth。',
  bones: 'OpenPose 的手，一隻手 21 個點。給 ControlNet 的 OpenPose，預處理器選「無」。',
};
export const ANGLE_LABEL: Record<AngleId, string> = {
  now: '現在的角度',
  best: '最清楚',
  back: '手背',
  palm: '掌心',
  thumb: '拇指側',
  little: '小指側',
  tips: '指尖正面',
  slant: '斜上方',
};
export const TYPE_LABEL: Record<HandType, string> = { human: '人手', robot: '機械手' };
export const FINGER_LABEL: Record<(typeof FINGERS)[number], string> = {
  thumb: '拇指',
  index: '食指',
  middle: '中指',
  ring: '無名指',
  pinky: '小指',
};
/** 可以換的東西 */
export const FAMILY_LABEL: Record<FamilyId, string> = {
  rail: '握著的東西',
  grip: '握著的東西',
  rope: '繩子',
  line: '繩子',
  rim: '圓環',
  ball: '球',
  bead: '小東西',
  card: '卡片',
  token: '硬幣',
  knob: '旋鈕',
  case: '提著的東西',
  stylus: '筆',
  paper: '紙',
  pad: '碰到的面',
  button: '碰到的面',
  track: '碰到的面',
  spread: '碰到的面',
  keys: '敲的東西',
  slider: '滑桿的底',
  jug: '抓住的邊',
  crimp: '抓住的邊',
  slab: '岩面',
  pocket: '岩洞',
  lever: '煞車',
  bar: '桿子',
  tube: '筒子',
  cap: '蓋子',
};
export const S = {
  file: '手部動作',
  canvas: '手的預覽',
  noCanvas: '這個瀏覽器沒辦法建立畫布。',
  noWebgl: '這個瀏覽器沒辦法顯示 3D 畫面。請更新瀏覽器，或在設定裡打開硬體加速。',
  failed: '手的模型沒有下載成功。請檢查網路，再按「再試一次」。',
  usage: [
    '在「動作」挑一個：畫面會停在最清楚的一刻，按播放可以看整段，拖時間軸可以停在任何一格。',
    '拖預覽轉到想畫的角度，或按「手背」「掌心」這些按鈕。',
    '到「彎手指」拖預覽上的藍點，手指會跟著彎；整段動作都會照著改。',
    '在「手與道具」換左手或右手、人手或機械手，也可以換手上拿的東西、膚色與指甲的顏色。',
    '在「匯出」存透明背景的圖、線稿、深度圖、骨架、動圖或 3D 檔，也可以複製給 AI 的提示詞。',
  ],
} as const;
