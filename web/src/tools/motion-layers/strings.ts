import type { FlowId } from './flow';
import type { Align, Blend, PaintKind, Unit } from './model';
import type { Arrange, EntryId, MoveId, Order, StepKey } from './rules';

export const S = {
  name: '動態圖形編排',
  usage: [
    '在「範例」挑一個最接近的，到「圖層」改字、換圖形；也可以把圖層全部拿掉，自己一層一層加。',
    '每一層各自設定什麼時候出現、怎麼出場、一直做什麼動作、什麼時候離開。清單最上面的在最前面。',
    '預覽下面的時間表：一條是一層，拖中間是整段移動，拖兩端是改出現與離開的時間；點上面的刻度可以跳到那一刻。',
    '「中途變化」可以在某一刻換位置、大小、角度、顏色，或把圖形變成另一個圖形。暫停時在預覽上拖曳，改的是那一刻的位置。',
    '「只在下面那層裡顯示」可以做出流光大字、徽章反光。下面那層關掉眼睛也照樣有作用。',
    'Lottie 是 After Effects 等軟體存出來的動畫檔（.json、.lottie），LottieFiles 這類網站有很多免費的；使用前先看那個檔案的授權。',
    '想要循環播放看不出接縫：每一層都有退場，或者出場和退場都選「直接出現」。',
    '閃爍很快的動畫可能讓光敏感的人不舒服，放進團裡之前先提醒。',
  ],
};
/** 進場、退場共用（四欄的格子最多五個字） */
export const ENTRY_LABEL: Record<EntryId, string> = {
  none: '直接出現',
  fade: '淡入淡出',
  up: '往上',
  down: '往下',
  left: '往左',
  right: '往右',
  pop: '彈出來',
  zoom: '由大變小',
  stretch: '左右拉開',
  tall: '上下拉開',
  flip: '翻面',
  spin: '轉出來',
  swing: '甩出來',
  roll: '滾過來',
  skew: '斜著衝',
  scatter: '四處飛來',
  burst: '炸開',
  blur: '模糊',
  wipe: '擦出來',
  iris: '圓洞打開',
  draw: '描線',
  glitch: '故障',
};
export const OUT_LABEL: Record<EntryId, string> = {
  ...ENTRY_LABEL,
  none: '直接消失',
  pop: '縮進去',
  zoom: '由小變大',
  stretch: '左右收起',
  tall: '上下收起',
  spin: '轉進去',
  swing: '甩出去',
  roll: '滾出去',
  scatter: '四處飛走',
  wipe: '擦掉',
  iris: '圓洞關上',
  draw: '線收回去',
};
export const MOVE_LABEL: Record<MoveId, string> = {
  updown: '上下漂',
  leftright: '左右漂',
  circle: '繞圈',
  swing: '鐘擺',
  spin: '旋轉',
  coin: '硬幣翻轉',
  pulse: '呼吸',
  heartbeat: '心跳',
  jelly: '果凍',
  shake: '抖動',
  blink: '明滅',
  march: '虛線流動',
  trace: '光點繞線',
};
export const ORDER_LABEL: Record<Order, string> = {
  first: '從第一個',
  last: '從最後一個',
  center: '從中間往外',
  edges: '從兩邊往內',
  random: '不照順序',
};
export const ARRANGE_LABEL: Record<Arrange, string> = {
  row: '橫排',
  column: '直排',
  ring: '圍一圈',
  grid: '方陣',
  nest: '一圈包一圈',
  random: '散開',
};
export const UNIT_LABEL: Record<Unit, string> = { char: '一個字', line: '一行', all: '整段' };
export const ALIGN_LABEL: Record<Align, string> = { left: '靠左', center: '置中', right: '靠右' };
export const PAINT_LABEL: Record<PaintKind, string> = {
  fill: '填滿',
  line: '只有線',
  both: '填滿加框',
};
export const BLEND_LABEL: Record<Blend, string> = {
  normal: '一般',
  add: '發亮（相加）',
  screen: '變亮（濾色）',
  multiply: '變暗（色彩增值）',
  erase: '挖洞（下面的變透明）',
};
export const FLOW_LABEL: Record<FlowId, string> = {
  glass: '玻璃條',
  silk: '絲綢',
  aurora: '極光',
  mist: '雲霧',
  water: '水光',
  blobs: '色團',
};
export const STEP_LABEL: Record<StepKey, string> = {
  place: '位置',
  size: '大小',
  turn: '角度',
  alpha: '濃度',
  color: '顏色',
  shape: '圖形',
};
