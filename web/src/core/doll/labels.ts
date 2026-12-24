/** 立體人偶用到的名稱：姿勢的分類、圖的種類、鏡頭、手上的東西、家具（人物姿勢參考、角色提示詞共用） */
import type { AngleId } from './angles';
import type { Aspect } from './doc';
import type { Category } from './poses/kit';
import type { Held, Scenery } from './props';
import type { Crop, MapKind } from './stage';

export const CATEGORY_LABEL: Record<Category, string> = {
  stand: '站姿',
  sit: '坐與蹲',
  lie: '躺與趴',
  fight: '戰鬥',
  magic: '施法',
  search: '調查',
  move: '行動',
  sport: '運動與瑜伽',
  dance: '舞蹈',
  hero: '英雄與電影感',
  fashion: '時尚',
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
export const ASPECT_LABEL: Record<Aspect, string> = {
  '1:1': '1:1',
  '3:4': '3:4',
  '2:3': '2:3',
  '9:16': '9:16',
  '4:3': '4:3',
  '3:2': '3:2',
  '16:9': '16:9',
};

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
