import type { Flesh } from '@/core/doll/doc';
import type { HandShape } from '@/core/doll/hands';
import type { Body, Fingers, Joint, V3 } from '@/core/doll/skeleton';
import type { End } from '@/core/doll/tween';
import type { Source } from './film';
import type { Detail, Shade } from './model';
import type { PromptKind } from './prompt';

export * from '@/core/doll/labels';

export const SHADE_LABEL: Record<Shade, string> = {
  clay: '立體',
  flat: '平塗',
  paper: '白紙',
};
export const DETAIL_LABEL: Record<Detail, string> = {
  all: '全部',
  body: '大的分段',
  outline: '只有外框',
};
export const PROMPT_LABEL: Record<PromptKind, string> = {
  swap: '換姿勢',
  draw: '從頭畫',
  tags: '標籤',
};
export const PROMPT_HINT: Record<PromptKind, string> = {
  swap: '已經有角色的圖，要讓他擺這個姿勢。',
  draw: '還沒有角色的圖，照這個姿勢畫一張新的。',
  tags: '一個一個英文標籤，給 Stable Diffusion 這類用標籤的模型。',
};

/* ---------- 關節 ---------- */

export const JOINT_GROUP: readonly { label: string; joints: readonly Joint[] }[] = [
  { label: '身體', joints: ['hips', 'waist', 'chest', 'neck', 'head'] },
  { label: '右手', joints: ['clavR', 'armR', 'foreR', 'handR'] },
  { label: '左手', joints: ['clavL', 'armL', 'foreL', 'handL'] },
  { label: '右腳', joints: ['thighR', 'shinR', 'footR', 'toeR'] },
  { label: '左腳', joints: ['thighL', 'shinL', 'footL', 'toeL'] },
];
const LIMB_LABEL: Record<string, string> = {
  hips: '骨盆',
  waist: '腰',
  chest: '胸口',
  neck: '脖子',
  head: '頭',
  clav: '肩膀',
  arm: '上臂',
  fore: '手肘',
  hand: '手腕',
  thigh: '大腿',
  shin: '膝蓋',
  foot: '腳踝',
  toe: '腳趾',
};
export const limbLabel = (limb: string): string => LIMB_LABEL[limb]!;
/** 每個關節能轉的方向：第幾個角度、正負反過來、範圍 */
export interface Axis {
  label: string;
  axis: keyof V3 & (0 | 1 | 2);
  sign: 1 | -1;
  min: number;
  max: number;
}
const ax = (label: string, axis: 0 | 1 | 2, sign: 1 | -1, min: number, max: number): Axis => ({
  label,
  axis,
  sign,
  min,
  max,
});
const trunk = (b: number, t: number, s: number) => [
  ax('往前彎', 0, 1, -b, b),
  ax('往自己的左邊轉', 1, 1, -t, t),
  ax('往自己的右邊倒', 2, 1, -s, s),
];
export const AXES: Record<string, readonly Axis[]> = {
  hips: trunk(120, 180, 120),
  waist: trunk(60, 50, 40),
  chest: trunk(60, 50, 40),
  neck: trunk(60, 80, 45),
  head: trunk(60, 80, 45),
  clav: [ax('聳肩', 2, 1, -25, 50), ax('往前收', 1, -1, -40, 40)],
  arm: [
    ax('往前舉', 0, -1, -90, 190),
    ax('往旁邊張開', 2, 1, -60, 190),
    ax('往外轉', 1, 1, -150, 150),
  ],
  fore: [ax('彎曲', 0, -1, 0, 155), ax('前臂轉動', 1, 1, -120, 120)],
  hand: [
    ax('往掌心彎', 2, -1, -90, 90),
    ax('往大拇指那邊彎', 0, -1, -60, 60),
    ax('轉動', 1, 1, -90, 90),
  ],
  thigh: [
    ax('往前抬', 0, -1, -60, 160),
    ax('往旁邊張開', 2, 1, -50, 120),
    ax('往外轉', 1, 1, -100, 100),
  ],
  shin: [ax('彎曲', 0, 1, 0, 160), ax('小腿轉動', 1, 1, -60, 60)],
  foot: [
    ax('腳尖往下壓', 0, 1, -50, 80),
    ax('腳尖往外轉', 1, 1, -70, 70),
    ax('腳掌往外翻', 2, 1, -60, 60),
  ],
  toe: [ax('往上翹', 0, -1, -40, 70)],
};

export const HAND_LABEL: Record<HandShape, string> = {
  relax: '放鬆',
  open: '張開',
  flat: '併攏',
  fist: '握拳',
  grip: '握住東西',
  loose: '輕輕握著',
  cup: '手心微彎',
  claw: '爪子',
  point: '伸食指',
  trigger: '扣扳機',
  one: '比一',
  peace: '比 V',
  three: '比三',
  four: '比四',
  thumb: '大拇指',
  gun: '手槍手勢',
  ok: 'OK',
  rock: '搖滾',
  call: '打電話',
  heart: '手指愛心',
  pinch: '捏著',
  seal: '結印',
  snap: '彈手指',
};
export const FINGER_LABEL: Record<keyof Fingers, string> = {
  thumb: '大拇指',
  index: '食指',
  middle: '中指',
  ring: '無名指',
  pinky: '小指',
  spread: '指縫張開',
  hook: '只彎指節',
};

export const BODY_LABEL: Record<keyof Body, string> = {
  height: '身高',
  head: '頭的大小',
  shoulder: '肩寬',
  chest: '胸圍',
  waist: '腰圍',
  hip: '臀圍',
  arm: '手臂長度',
  leg: '腿長',
  limb: '手腳粗細',
  hand: '手掌大小',
  muscle: '肌肉',
  fat: '脂肪',
  bust: '胸部',
};
/** 只有人體看得出來的 */
export const SOFT: ReadonlySet<keyof Body> = new Set(['muscle', 'fat', 'bust']);
export const FLESH_LABEL: Record<Flesh, string> = {
  wood: '木頭人偶',
  human: '人體',
};

export const SOURCE_LABEL: Record<Source, string> = {
  ready: '現成的動作',
  steps: '接自己的姿勢',
};
export const END_LABEL: Record<End, string> = {
  loop: '接回第一個',
  back: '倒著播回去',
  stop: '停住',
};
export const END_HINT: Record<End, string> = {
  loop: '一直循環，看不出接縫。',
  back: '一來一回，例如揮手、點頭。',
  stop: '播一次就停在最後的姿勢。',
};

export const S = {
  file: '人物姿勢',
  canvas: '人偶的預覽',
  noCanvas: '這個瀏覽器沒辦法建立畫布。',
  noWebgl: '這個瀏覽器沒辦法顯示 3D 畫面。請更新瀏覽器，或在設定裡打開硬體加速。',
  usage: [
    '在「姿勢」挑一個最接近的，預覽就會換上。',
    '拖預覽上的圓點改姿勢；拖空白的地方轉鏡頭，滾輪縮放。按著 Shift 拖圓點，可以往前後移。',
    '要自己畫：在「匯出」選幾個角度，排成一張印出來或放在旁邊看。',
    '要用 AI 畫：在「匯出」的「提示詞」複製圖片，和角色的圖一起貼給 AI，再貼上提示詞。',
  ],
} as const;
