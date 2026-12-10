/**
 * 範例（本站自己寫的一場追逐，規格 F08）：夜市巷弄。兩位調查員被黑衣信徒與巷子裡的東西追。
 * 地點同時寫了標準規則的險境與障礙、簡易規則的挑戰，兩種規則都能直接試。
 */
import {
  blankChase,
  blankProfile,
  type Card,
  type ChaseData,
  type Member,
  makeId,
  memberFrom,
  type Profile,
  type Spot,
} from './model';

type SpotDef = Omit<Spot, 'id'>;

const SPOTS: readonly SpotDef[] = [
  {
    name: '廟口廣場',
    text: '香爐的煙還沒散，廣場上的人被一聲尖叫驚得四散。',
    obstacle: {
      kind: 'hazard',
      name: '翻倒的攤車',
      skill: '跳躍或 DEX',
      level: 'regular',
      notes: '',
      hp: null,
      hpMax: null,
    },
    check: '閃避',
    alt: '',
    level: 'regular',
  },
  {
    name: '夜市攤販街',
    text: '烤香腸的油煙混著霓虹燈，走道只容得下兩個人並肩。',
    obstacle: {
      kind: 'hazard',
      name: '擁擠的人潮',
      skill: '閃避',
      level: 'hard',
      notes: '失敗時撞翻一攤飲料，被老闆揪住一下。',
      hp: null,
      hpMax: null,
    },
    check: '閃避',
    alt: '',
    level: 'hard',
  },
  {
    name: '防火巷',
    text: '窄得要側身才過得去，兩邊堆滿紙箱與冷氣室外機。',
    obstacle: null,
    check: 'DEX',
    alt: '',
    level: 'regular',
  },
  {
    name: '騎樓下的機車格',
    text: '一整排機車擠在騎樓下，有人正要發動。',
    obstacle: {
      kind: 'barrier',
      name: '拉下一半的鐵捲門',
      skill: '攀爬',
      level: 'regular',
      notes: '鑽過去或爬過去；硬撞也行。',
      hp: 10,
      hpMax: 10,
    },
    check: '攀爬',
    alt: '潛行',
    level: 'regular',
  },
  {
    name: '舊公寓樓梯間',
    text: '日光燈管一閃一閃，樓梯一路通往頂樓加蓋。',
    obstacle: {
      kind: 'hazard',
      name: '濕滑的樓梯',
      skill: 'DEX',
      level: 'regular',
      notes: '',
      hp: null,
      hpMax: null,
    },
    check: 'CON',
    alt: '',
    level: 'regular',
  },
  {
    name: '頂樓加蓋',
    text: '鐵皮屋頂連著隔壁棟，跳過去就能甩開他們。',
    obstacle: null,
    check: '跳躍',
    alt: '',
    level: 'hard',
  },
];

const profileWith = (p: Partial<Profile>): Profile => ({ ...blankProfile(), ...p });

/** 兩位調查員（範例、卡庫共用） */
const YATING = profileWith({
  name: '林雅婷',
  pc: true,
  dex: 65,
  mov: 8,
  movAuto: true,
  speed: 60,
  chars: { STR: 45, CON: 60, SIZ: 55 },
  age: 27,
  hp: 11,
  hpMax: 11,
  luck: 55,
  skills: [
    { name: '閃避', value: 52 },
    { name: '攀爬', value: 40 },
    { name: '跳躍', value: 35 },
    { name: '潛行', value: 45 },
  ],
  notes: '記者，跑得快',
});

const ZHIMING = profileWith({
  name: '陳志明',
  pc: true,
  dex: 50,
  mov: 6,
  movAuto: true,
  speed: 65,
  chars: { STR: 70, CON: 65, SIZ: 75 },
  age: 42,
  hp: 14,
  hpMax: 14,
  luck: 40,
  skills: [
    { name: '閃避', value: 25 },
    { name: '攀爬', value: 50 },
    { name: '跳躍', value: 30 },
    { name: '汽車駕駛', value: 45 },
  ],
  notes: '退休刑警，膝蓋不好',
});

const NPCS: readonly [Profile, Member['side']][] = [
  [
    profileWith({
      name: '黑衣信徒 甲',
      dex: 55,
      mov: 8,
      speed: 55,
      hp: 12,
      hpMax: 12,
      skills: [{ name: '閃避', value: 27 }],
      notes: '小刀 45%',
    }),
    'pursuer',
  ],
  [
    profileWith({
      name: '黑衣信徒 乙',
      dex: 55,
      mov: 8,
      speed: 50,
      hp: 11,
      hpMax: 11,
      notes: '棍棒 40%',
    }),
    'pursuer',
  ],
  [
    profileWith({
      name: '巷子裡的東西',
      dex: 70,
      mov: 9,
      speed: 60,
      hp: 15,
      hpMax: 15,
      tier: 'full',
      notes: '爪 50%，傷害 1D6＋DB；怕光',
    }),
    'pursuer',
  ],
];

const TAXI = profileWith({
  name: '計程車',
  dex: 50,
  mov: 14,
  speed: 45,
  build: 4,
  buildMax: 4,
  notes: '黃色的老計程車；駕駛的 DEX 與汽車駕駛',
});

/** 範例的卡庫：兩位調查員與一輛計程車 */
export function exampleLibrary(): Card[] {
  return [YATING, ZHIMING, TAXI].map((p, i) => ({
    ...profileWith(p),
    skills: p.skills.map((s) => ({ ...s })),
    chars: { ...p.chars },
    id: `c-example-${i + 1}`,
  }));
}

/** 範例的追逐（準備中，標準規則） */
export function exampleChase(library: Card[] = exampleLibrary()): ChaseData {
  const d = blankChase(library);
  d.title = '夜市巷弄的追逐';
  d.spots = SPOTS.map((s) => ({
    ...s,
    obstacle: s.obstacle ? { ...s.obstacle } : null,
    id: makeId('s'),
  }));
  d.members = [
    memberFrom(YATING, 'fleeing'),
    memberFrom(ZHIMING, 'fleeing'),
    ...NPCS.map(([p, side]) => memberFrom(p, side)),
  ];
  return d;
}
