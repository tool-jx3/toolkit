import type { IDLES, LOUDS, MOUTH_MODES, PicKey, SampleId, StageId, TALKS } from './model';
import type { MouthId } from './mouth';

export const S = {
  name: '說話立繪',
  usage: [
    '在「圖」放閉嘴和張嘴兩張去背的圖；有閉眼的圖就會眨眼。只有一張圖時，打開「畫上嘴巴」，在圖上拖到嘴巴的位置。',
    '右邊的「試用」按「麥克風」說話，或按住「按住說話」，看嘴巴和動作。',
    '「反應」調多大聲才算在說話、說話時怎麼動、大聲時換成哪個表情。',
    '「匯出」下載 HTML，放進 OBS 就能直播；也可以存成會動的圖，或照你放的聲音檔存成有聲音的影片。',
  ],
  obsSteps: [
    'OBS 上面的選單「工具 → WebSocket 伺服器設定」，勾「啟用 WebSocket 伺服器」，按「確定」。',
    '按「顯示連線資訊」，把密碼貼到下面的「WebSocket 密碼」。沒有開啟驗證就空著。',
    '下載「OBS 用的 HTML」。',
    'OBS 的「來源」按＋，選「瀏覽器」，勾「本機檔案」，選下載的 HTML，寬和高照下面寫的填。',
    '對著麥克風說話，角色就會動。聽的是 OBS 混音器裡的音量，不用再給麥克風的權限。',
  ],
  passwordNote: '密碼會寫在下載的 HTML 裡，不要把這個檔傳給別人。它不會存在專案檔或這個瀏覽器裡。',
  faceNote:
    '直播中要換表情：用瀏覽器打開同一個 HTML，按「OBS 的音量」接上，再按表情的按鈕或數字鍵，OBS 裡的角色會一起換。',
} as const;
export const PIC_LABEL: Record<PicKey, string> = {
  closed: '閉嘴',
  half: '嘴巴半開',
  open: '張嘴',
  shut: '閉眼、閉嘴',
  shutOpen: '閉眼、張嘴',
};
export const SAMPLE_LABEL: Record<SampleId, string> = {
  calm: '平常',
  happy: '開心',
  angry: '生氣',
  shock: '嚇到',
  sad: '難過',
  sly: '壞笑',
};
export const MOUTH_LABEL: Record<MouthId, string> = {
  round: '圓的',
  anime: '微笑張開',
  cat: '貓嘴',
  grin: '露出牙齒',
  fang: '小虎牙',
  line: '一條線',
  square: '方的',
  beak: '尖尖的',
};
export const STAGE_LABEL: Record<StageId, string> = {
  square: '方形',
  tall: '直的',
  wide: '橫的',
};
export const MODE_LABEL: Record<(typeof MOUTH_MODES)[number], string> = {
  volume: '跟著音量',
  flap: '一直開合',
};
export const TALK_LABEL: Record<(typeof TALKS)[number], string> = {
  bounce: '彈跳',
  hop: '開口時跳一下',
  nod: '搖晃',
  shake: '發抖',
  grow: '變大',
  none: '不動',
};
export const IDLE_LABEL: Record<(typeof IDLES)[number], string> = {
  breathe: '呼吸',
  sway: '慢慢搖晃',
  float: '飄浮',
  none: '不動',
};
export const LOUD_LABEL: Record<(typeof LOUDS)[number], string> = {
  jump: '跳起來',
  shake: '震動',
  zoom: '突然變大',
  none: '不動',
};
