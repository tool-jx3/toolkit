import type { AngleId } from './angles';
import type { HandShape } from './hands';
import type { Aspect, Detail, Shade } from './model';
import type { Category } from './poses/kit';
import type { PromptKind } from './prompt';
import type { Held, Scenery } from './props';
import type { Body, Fingers, Joint, V3 } from './skeleton';
import type { Crop, MapKind } from './stage';

export const CATEGORY_LABEL: Record<Category, string> = {
  stand: '站姿',
  sit: '坐與蹲',
  fight: '戰鬥',
  magic: '施法',
  search: '調查',
  move: '行動',
  hurt: '受傷',
  mood: '情緒',
  daily: '日常',
  half: '半身與手勢',
  duo: '雙人',
  group: '多人',
};
export const KIND_LABEL: Record<MapKind, string> = {
  doll: '人偶',
  depth: '深度圖',
  bones: '骨架',
  line: '線稿',
};
export const KIND_HINT: Record<MapKind, string> = {
  doll: '照著畫，或直接給 ChatGPT、Gemini 這類看得懂圖的 AI。',
  depth: '越白越近。給 ControlNet 的 Depth。',
  bones: 'OpenPose 的 18 個點加手指。給 ControlNet 的 OpenPose，預處理器選「無」。',
  line: '給 ControlNet 的 Canny、Lineart；白底黑線的可以印出來描。',
};
export const CROP_LABEL: Record<Crop, string> = {
  full: '全身',
  knee: '膝上',
  half: '半身',
  bust: '胸像',
  face: '臉',
};
export const ANGLE_LABEL: Record<AngleId, string> = {
  now: '現在的角度',
  front: '正面',
  quarter: '斜前',
  side: '側面',
  rear: '斜後',
  back: '背面',
  high: '俯視',
  top: '正上方',
  low: '仰視',
};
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
export const ASPECT_LABEL: Record<Aspect, string> = {
  '1:1': '1:1',
  '3:4': '3:4',
  '2:3': '2:3',
  '9:16': '9:16',
  '4:3': '4:3',
  '3:2': '3:2',
  '16:9': '16:9',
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
};

/* ---------- 東西 ---------- */

const held: Record<Held, [string, string]> = {
  sword: ['長劍', 'a longsword'],
  katana: ['武士刀', 'a katana'],
  greatsword: ['大劍', 'a greatsword'],
  rapier: ['細劍', 'a rapier'],
  dagger: ['匕首', 'a dagger'],
  axe: ['斧頭', 'an axe'],
  hammer: ['戰錘', 'a war hammer'],
  mace: ['釘頭錘', 'a mace'],
  spear: ['長槍', 'a spear'],
  halberd: ['長戟', 'a halberd'],
  scythe: ['鐮刀', 'a scythe'],
  whip: ['鞭子', 'a whip'],
  shield: ['圓盾', 'a round shield'],
  towershield: ['大盾', 'a tower shield'],
  bow: ['弓', 'a bow'],
  arrow: ['箭', 'an arrow'],
  crossbow: ['弩', 'a crossbow'],
  pistol: ['手槍', 'a pistol'],
  rifle: ['步槍', 'a rifle'],
  staff: ['法杖', 'a magic staff'],
  wand: ['魔杖', 'a wand'],
  orb: ['水晶球', 'a crystal orb'],
  book: ['打開的書', 'an open book'],
  scroll: ['卷軸', 'a scroll'],
  potion: ['藥水瓶', 'a potion bottle'],
  torch: ['火把', 'a burning torch'],
  flashlight: ['手電筒', 'a flashlight'],
  lantern: ['提燈', 'a lantern'],
  magnifier: ['放大鏡', 'a magnifying glass'],
  pen: ['筆', 'a pen'],
  phone: ['手機', 'a smartphone'],
  camera: ['相機', 'a camera'],
  mic: ['麥克風', 'a microphone'],
  cup: ['茶杯', 'a cup'],
  glass: ['酒杯', 'a wine glass'],
  umbrella: ['撐開的傘', 'an open umbrella'],
  parasol: ['收起來的傘', 'a closed umbrella'],
  fan: ['扇子', 'a folding fan'],
  cane: ['手杖', 'a walking cane'],
  flag: ['旗子', 'a flag'],
  flower: ['花', 'a flower'],
  bag: ['提包', 'a bag'],
  mask: ['面具', 'a mask'],
  guitar: ['吉他', 'a guitar'],
  violin: ['小提琴', 'a violin'],
  flute: ['長笛', 'a flute'],
  tray: ['托盤', 'a tray'],
  broom: ['掃把', 'a broom'],
  ladle: ['湯勺', 'a ladle'],
};
const first = <K extends string>(r: Record<K, [string, string]>, i: 0 | 1) =>
  Object.fromEntries(
    (Object.entries(r) as [K, [string, string]][]).map(([k, v]) => [k, v[i]]),
  ) as Record<K, string>;
export const HELD_LABEL = first(held, 0);
export const HELD_EN = first(held, 1);
export const HELD_GROUP: readonly { label: string; kinds: readonly Held[] }[] = [
  {
    label: '刀劍與長兵器',
    kinds: [
      'sword',
      'katana',
      'greatsword',
      'rapier',
      'dagger',
      'axe',
      'hammer',
      'mace',
      'spear',
      'halberd',
      'scythe',
      'whip',
    ],
  },
  {
    label: '盾、弓與槍',
    kinds: ['shield', 'towershield', 'bow', 'arrow', 'crossbow', 'pistol', 'rifle'],
  },
  { label: '魔法', kinds: ['staff', 'wand', 'orb', 'book', 'scroll', 'potion'] },
  {
    label: '調查',
    kinds: ['flashlight', 'lantern', 'torch', 'magnifier', 'pen', 'phone', 'camera'],
  },
  {
    label: '日常',
    kinds: [
      'cup',
      'glass',
      'umbrella',
      'parasol',
      'cane',
      'fan',
      'flower',
      'bag',
      'mask',
      'flag',
      'tray',
      'broom',
      'ladle',
    ],
  },
  { label: '音樂', kinds: ['mic', 'guitar', 'violin', 'flute'] },
];
const scenery: Record<Scenery, [string, string]> = {
  chair: ['椅子', 'a chair'],
  stool: ['凳子', 'a stool'],
  throne: ['王座', 'a throne'],
  sofa: ['沙發', 'a sofa'],
  box: ['方塊', 'a block'],
  stairs: ['階梯', 'stairs'],
  table: ['圓桌', 'a round table'],
  desk: ['書桌', 'a desk'],
  bed: ['床', 'a bed'],
  wall: ['牆', 'a wall'],
  door: ['門', 'a door'],
  pillar: ['柱子', 'a pillar'],
  rail: ['欄杆', 'a railing'],
  rock: ['岩石', 'a rock'],
  barrel: ['木桶', 'a barrel'],
  crate: ['木箱', 'a crate'],
  grave: ['墓碑', 'a gravestone'],
  ladder: ['梯子', 'a ladder'],
};
export const SCENERY_LABEL = first(scenery, 0);
export const SCENERY_EN = first(scenery, 1);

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
