/** 寫實人體的現成樣子、滑桿的分組與名稱，以及隨機一張臉。 */
import {
  DETAIL_KEYS,
  type DetailKey,
  type FaceShape,
  type MainKey,
  plainReal,
  type RealSizes,
} from './sizes';

export const MAIN_LABEL: Record<MainKey, string> = {
  gender: '性別',
  age: '年齡',
  height: '身高',
  weight: '體重',
  muscle: '肌肉',
  ideal: '身材比例',
  bust: '胸部大小',
  firm: '胸部堅挺',
  asian: '亞洲',
  european: '歐洲',
  african: '非洲',
};
export const SHAPE_LABEL: Record<FaceShape, string> = {
  none: '一般',
  oval: '鵝蛋臉',
  round: '圓臉',
  square: '方臉',
  rectangular: '長臉',
  triangular: '下寬上窄',
  invertedtriangular: '尖下巴',
  diamond: '菱形臉',
};
export const DETAIL_LABEL: Record<DetailKey, string> = {
  neckWidth: '脖子粗細',
  neckLength: '脖子長短',
  shoulder: '肩膀寬度',
  chestDepth: '胸膛厚度',
  vshape: '倒三角',
  belly: '肚子',
  waistline: '腰的高低',
  hip: '骨盆寬度',
  buttocks: '臀部',
  upperArm: '上手臂粗細',
  lowerArm: '前臂粗細',
  thigh: '大腿粗細',
  calf: '小腿粗細',
  thighLength: '大腿長短',
  calfLength: '小腿長短',
  hand: '手的大小',
  foot: '腳的大小',
  headWidth: '頭的寬度',
  headHeight: '頭的高度',
  headDepth: '頭的前後',
  faceFat: '臉上的肉',
  faceAge: '臉的老成',
  forehead: '額頭高低',
  temple: '太陽穴',
  cheekBone: '顴骨',
  cheek: '臉頰',
  jaw: '下顎角',
  jawDrop: '下顎長短',
  chinWidth: '下巴寬窄',
  chinHeight: '下巴長短',
  chinForward: '下巴前後',
  chinCleft: '下巴的凹痕',
  browHeight: '眉毛高低',
  browTilt: '眉尾上揚',
  browForward: '眉骨',
  eyeSize: '眼睛大小',
  eyeOpen: '眼睛張開',
  eyeSpacing: '兩眼距離',
  eyeHeight: '眼睛高低',
  eyeInner: '眼頭高低',
  eyeOuter: '眼尾高低',
  eyeFold: '上眼皮厚薄',
  epicanthus: '內眥贅皮',
  eyeBag: '眼袋',
  noseLength: '鼻子長短',
  noseWidth: '鼻子寬窄',
  noseForward: '鼻子高挺',
  noseHeight: '鼻子高低',
  noseBridge: '鼻梁上端',
  noseCurve: '鼻梁弧度',
  noseHump: '鼻梁隆起',
  noseTip: '鼻尖上翹',
  noseTipWidth: '鼻尖寬窄',
  nostrils: '鼻翼寬窄',
  mouthWidth: '嘴巴寬度',
  mouthHeight: '嘴巴高低',
  mouthForward: '嘴巴前後',
  upperLip: '上唇厚薄',
  lowerLip: '下唇厚薄',
  lipVolume: '嘴唇豐滿',
  cupidsBow: '唇峰',
  mouthCorner: '嘴角高低',
  earSize: '耳朵大小',
  earWing: '招風耳',
  earLobe: '耳垂',
  earHeight: '耳朵高低',
  earPoint: '尖耳朵',
};
const between = (a: DetailKey, b: DetailKey) =>
  DETAIL_KEYS.slice(DETAIL_KEYS.indexOf(a), DETAIL_KEYS.indexOf(b) + 1);
export const BODY_DETAILS = [
  { title: '軀幹', keys: between('neckWidth', 'buttocks') },
  { title: '手腳', keys: between('upperArm', 'foot') },
];
export const FACE_DETAILS = [
  { title: '頭與臉頰', keys: between('headWidth', 'cheek') },
  { title: '下巴', keys: between('jaw', 'chinCleft') },
  { title: '眉眼', keys: between('browHeight', 'eyeBag') },
  { title: '鼻子', keys: between('noseLength', 'nostrils') },
  { title: '嘴巴', keys: between('mouthWidth', 'mouthCorner') },
  { title: '耳朵', keys: between('earSize', 'earPoint') },
];
export const FACE_KEYS = FACE_DETAILS.flatMap((g) => g.keys);

type Look = Partial<Omit<RealSizes, 'more'>> & { more?: RealSizes['more'] };
const LOOKS = {
  woman: ['年輕女性', {}],
  man: ['年輕男性', { gender: 100, height: 175, weight: 45, muscle: 55 }],
  tall: ['高挑女性', { height: 176, weight: 35, ideal: 100, asian: 40, european: 60 }],
  athlete: ['運動員', { gender: 15, height: 170, muscle: 88, weight: 42, bust: 35, ideal: 90 }],
  strong: ['壯漢', { gender: 100, height: 186, muscle: 100, weight: 72, european: 100, asian: 0 }],
  slim: ['瘦高男性', { gender: 100, height: 184, muscle: 30, weight: 15, ideal: 90 }],
  office: [
    '中年男性',
    { gender: 100, age: 50, height: 170, weight: 72, muscle: 40, more: { belly: 45 } },
  ],
  aunt: ['中年女性', { age: 52, height: 158, weight: 65, ideal: 40, bust: 60, firm: 25 }],
  grandpa: ['老先生', { gender: 100, age: 80, height: 165, weight: 35, muscle: 25, ideal: 40 }],
  grandma: ['老太太', { age: 80, height: 152, weight: 50, muscle: 25, ideal: 35, firm: 10 }],
  african: ['非洲女性', { asian: 0, african: 100, height: 170, muscle: 60, ideal: 90 }],
  european: ['歐洲男性', { gender: 100, asian: 0, european: 100, height: 180, muscle: 58 }],
} as const satisfies Record<string, readonly [string, Look]>;
export const PEOPLE = Object.entries(LOOKS).map(([id, [name, look]]) => ({
  id,
  name: name as string,
  sizes: { ...plainReal(), ...(look as Look) } as RealSizes,
}));

/** 隨機一張臉：身體不動，每一項都不會太誇張 */
export function randomFace(s: RealSizes, random: () => number = Math.random): RealSizes {
  const more = { ...s.more };
  for (const k of FACE_KEYS) {
    /* 中間的比較常見 */
    const v = Math.round((random() + random() + random() - 1.5) * 70);
    more[k] = k === 'earPoint' || k === 'faceAge' ? 0 : v;
  }
  const shapes = Object.keys(SHAPE_LABEL) as FaceShape[];
  return { ...s, more, shape: shapes[Math.floor(random() * shapes.length)] ?? 'none' };
}
