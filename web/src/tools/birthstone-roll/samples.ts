/** 範本：十二個月各一個、幾顆一起、配合跑團情境的 */
import {
  type Aspect,
  arrange,
  FONT,
  type GemDoc,
  gemFrom,
  lightFrom,
  type RollDoc,
  type SpinId,
} from './doc';
import { paperOf } from './papers';
import { entryOf } from './roll';
import { MONTH_EN, MONTH_STONES, stoneOf } from './stones';

export const SAMPLE_TAGS = ['十二個月', '幾顆一起', '角色與隊伍', '魔法與幻想'] as const;
export interface Sample {
  id: string;
  name: string;
  tag: (typeof SAMPLE_TAGS)[number];
  description: string;
  data: () => RollDoc;
}
type Gem = Partial<GemDoc> & { stone: string };
interface Seed {
  title: string;
  gems: Gem[];
  paper: string;
  light: string;
  main?: string;
  sub?: string;
  text?: Partial<RollDoc['text']>;
  enter?: number;
  after?: number;
  spin?: SpinId;
  tilt?: number;
  lift?: number;
  zoom?: number;
  aspect?: Aspect;
  paperLook?: Partial<RollDoc['paper']>;
  sun?: Partial<RollDoc['light']>;
  look?: Partial<RollDoc['look']>;
}
export const LOOK: RollDoc['look'] = {
  sparkle: 42,
  bloom: 42,
  contrast: 20,
  vivid: 108,
  vignette: 16,
};
/** 紙上的字用什麼顏色才看得到：深色的紙用淺的 */
export const inkFor = (kind: string): string => {
  const { color, ink } = paperOf(kind);
  const n = Number.parseInt(color.slice(1), 16);
  const lum = ((n >> 16) & 255) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11;
  if (lum > 120) return '#4a3d3a';
  return ['velvet', 'damask'].includes(kind) ? '#ecdcc6' : ink;
};
export function docFrom(v: Seed): RollDoc {
  const p = paperOf(v.paper);
  return {
    title: v.title,
    gems: v.gems.map((g, i) => gemFrom({ id: `g${i + 1}`, ...g })),
    enter: v.enter ?? entryOf(v.gems[0]?.entry ?? 'fluster').seconds,
    after: v.after ?? 10,
    spin: v.spin ?? 'flip',
    lift: v.lift ?? 12,
    tilt: v.tilt ?? 24,
    zoom: v.zoom ?? 100,
    paper: {
      kind: p.id,
      color: p.color,
      ink: p.ink,
      strength: 85,
      grain: 55,
      seed: 3,
      image: null,
      ...v.paperLook,
    },
    light: { ...lightFrom(v.light), ...v.sun },
    look: { ...LOOK, ...v.look },
    text: {
      on: !!v.main,
      main: v.main ?? '',
      sub: v.sub ?? '',
      font: FONT,
      color: inkFor(v.paper),
      size: 100,
      place: 'bottom',
      line: true,
      ...v.text,
    },
    aspect: v.aspect ?? '3:4',
  };
}

const MONTH_WORD = [
  '一月',
  '二月',
  '三月',
  '四月',
  '五月',
  '六月',
  '七月',
  '八月',
  '九月',
  '十月',
  '十一月',
  '十二月',
] as const;
/** 每個月的紙、光、怎麼進來 */
const MONTH_LOOK: readonly [
  paper: string,
  light: string,
  entry: string,
  from: number,
  turn: number,
][] = [
  ['snow', 'window', 'fluster', 160, 34],
  ['wave', 'studio', 'sleepy', 175, 28],
  ['petal', 'noon', 'stroll', 200, 40],
  ['velvet', 'stage', 'twirl', 90, 0],
  ['fern', 'window', 'peek', 150, 62],
  ['moons', 'moon', 'slide', 210, 30],
  ['rose', 'noon', 'dash', 170, 24],
  ['herb', 'noon', 'hop', 190, 36],
  ['chart', 'moon', 'orbit', 180, 30],
  ['facet', 'studio', 'steps', 165, 90],
  ['maple', 'dusk', 'toss', 135, 30],
  ['night', 'neon', 'drop', 100, 26],
];
/** 某個月的字 */
export const monthWords = (m: number, stone: string): { main: string; sub: string } => {
  const s = stoneOf(stone);
  return {
    main: `${MONTH_WORD[m - 1] ?? ''}・${s.name}`,
    sub: `${MONTH_EN[m - 1] ?? ''} · ${s.en}`.toUpperCase(),
  };
};
export const monthDoc = (m: number, stone = MONTH_STONES[m - 1] as string): RollDoc => {
  const [paper, light, entry, from, turn] = MONTH_LOOK[m - 1] ?? MONTH_LOOK[0]!;
  const s = stoneOf(stone);
  return docFrom({
    title: `${MONTH_WORD[m - 1]}的誕生石`,
    gems: [{ stone: s.id, entry, from, turn, y: 7, seed: m * 5 + 2 }],
    paper,
    light,
    ...monthWords(m, s.id),
  });
};
const MONTH_NOTE = [
  '慌慌張張翻著跟斗滾進雪花裡。',
  '半夢半醒，中途還打了個瞌睡。',
  '在櫻花之間走一個大大的 S 形。',
  '像陀螺一樣轉進聚光燈底下。',
  '先在森林的邊邊探頭看一下。',
  '月光下安安靜靜滑進來。',
  '一路衝刺，剎車後搖幾下。',
  '蹦蹦跳跳地跳過押花。',
  '繞著星座圖轉一大圈才停。',
  '走走停停的西瓜碧璽。',
  '從畫面外拋進落葉裡。',
  '從夜空掉下來，彈幾下站穩。',
] as const;

/** 幾顆排開，每一顆的方向、性格、出發的時間都不一樣 */
const row = (stones: readonly string[], aspect: Aspect, more: Partial<GemDoc> = {}): Gem[] => {
  const ways = ['fluster', 'hop', 'steps', 'stroll', 'twirl', 'dash', 'peek', 'slide', 'toss'];
  return arrange(stones.length, aspect).map((p, i) => ({
    ...p,
    stone: stones[i] as string,
    entry: ways[i % ways.length] as string,
    from: Math.round((Math.atan2(p.y || 6, p.x || -9) * 180) / Math.PI),
    delay: Math.round(i * 14) / 100,
    turn: (i * 47) % 180,
    seed: 11 + i * 3,
    ...more,
  }));
};

export const SAMPLES: readonly Sample[] = [
  ...MONTH_NOTE.map(
    (description, i): Sample => ({
      id: `month-${i + 1}`,
      name: `${MONTH_WORD[i]} ${stoneOf(MONTH_STONES[i] as string).name}`,
      tag: '十二個月',
      description,
      data: () => monthDoc(i + 1),
    }),
  ),
  {
    id: 'twelve',
    name: '十二個月一起來',
    tag: '幾顆一起',
    description: '十二顆從四面八方滾進來，排成三排。',
    data: () =>
      docFrom({
        title: '十二顆誕生石',
        gems: row(MONTH_STONES, '4:3'),
        enter: 5,
        paper: 'wave',
        light: 'studio',
        aspect: '4:3',
        spin: 'skew',
        look: { sparkle: 30 },
      }),
  },
  {
    id: 'pair',
    name: '兩個人的誕生石',
    tag: '幾顆一起',
    description: '一左一右滾到中間，靠在一起。',
    data: () =>
      docFrom({
        title: '兩個人的誕生石',
        gems: [
          {
            stone: 'aquamarine',
            x: -19,
            y: 6,
            size: 78,
            from: 178,
            turn: 62,
            entry: 'sleepy',
            seed: 4,
          },
          {
            stone: 'garnet',
            x: 19,
            y: 6,
            size: 78,
            from: 4,
            turn: 116,
            entry: 'fluster',
            delay: 0.5,
            seed: 9,
          },
        ],
        enter: 4.4,
        paper: 'lace',
        light: 'window',
        main: '三月與一月',
        sub: 'AQUAMARINE & GARNET',
        text: { color: '#7a4650' },
        aspect: '4:3',
        spin: 'sway',
      }),
  },
  {
    id: 'pebbles',
    name: '撒一把小石頭',
    tag: '幾顆一起',
    description: '九顆滾磨石嘩啦嘩啦拋進來。',
    data: () =>
      docFrom({
        title: '撒一把小石頭',
        gems: row(
          [
            'rose-quartz',
            'amethyst',
            'citrine',
            'turquoise',
            'crystal',
            'coral',
            'peridot',
            'lapis',
            'amber',
          ],
          '1:1',
          { cut: 'pebble', entry: 'toss', from: 150 },
        ),
        enter: 3.6,
        paper: 'kraft',
        light: 'noon',
        aspect: '1:1',
        spin: 'still',
        lift: 0,
        look: { sparkle: 24 },
      }),
  },
  {
    id: 'party',
    name: '五人隊伍',
    tag: '角色與隊伍',
    description: '每個隊員一顆代表的寶石，一個一個就定位。',
    data: () =>
      docFrom({
        title: '五人隊伍',
        gems: [
          { stone: 'ruby', cut: 'trillion', entry: 'dash' },
          { stone: 'sapphire', cut: 'emerald', entry: 'slide' },
          { stone: 'emerald', cut: 'marquise', entry: 'hop' },
          { stone: 'citrine', cut: 'cushion', entry: 'twirl' },
          { stone: 'amethyst', cut: 'pear', entry: 'peek' },
        ].map((g, i) => ({
          ...g,
          x: (i - 2) * 18.5,
          y: 7,
          size: 80,
          from: i < 2 ? 180 : i > 2 ? 0 : 90,
          delay: i * 0.3,
          turn: [90, 0, 90, 45, 90][i],
          seed: 5 + i,
        })),
        enter: 4.4,
        paper: 'compass',
        light: 'window',
        main: '第一次集合',
        sub: 'THE PARTY',
        aspect: '16:9',
        spin: 'sway',
      }),
  },
  {
    id: 'debut',
    name: '角色登場卡',
    tag: '角色與隊伍',
    description: '直的手機畫面，右邊直書角色的名字。',
    data: () =>
      docFrom({
        title: '角色登場卡',
        gems: [
          {
            stone: 'diamond',
            cut: 'round',
            entry: 'orbit',
            from: 200,
            size: 140,
            x: -7,
            y: 2,
            turn: 0,
            seed: 21,
          },
        ],
        paper: 'damask',
        light: 'stage',
        main: '夜鶯公爵',
        sub: 'DUKE NIGHTINGALE',
        text: { place: 'right', color: '#f0d9b8', size: 118 },
        aspect: '9:16',
        spin: 'skew',
      }),
  },
  {
    id: 'birthday',
    name: '生日快樂',
    tag: '角色與隊伍',
    description: '慶生彩紙上蹦進來的粉紅鑽。',
    data: () =>
      docFrom({
        title: '生日快樂',
        gems: [{ stone: 'pink-diamond', entry: 'hop', from: 170, y: 7, turn: 0, seed: 3 }],
        paper: 'confetti',
        light: 'noon',
        main: '生日快樂',
        sub: 'HAPPY BIRTHDAY',
        text: { color: '#b8466a' },
        aspect: '1:1',
      }),
  },
  {
    id: 'd20',
    name: '命運的二十面骰',
    tag: '角色與隊伍',
    description: '火蛋白石做的骰子，從天上掉下來。',
    data: () =>
      docFrom({
        title: '命運的二十面骰',
        gems: [{ stone: 'fire-opal', cut: 'd20', entry: 'drop', from: 120, y: 5, seed: 20 }],
        paper: 'tarot',
        light: 'candle',
        main: '擲骰吧',
        sub: 'ROLL FOR FATE',
        aspect: '1:1',
        spin: 'skew',
      }),
  },
  {
    id: 'dice',
    name: '一整組寶石骰子',
    tag: '角色與隊伍',
    description: '四面到二十面，六顆不同的寶石。',
    data: () =>
      docFrom({
        title: '一整組寶石骰子',
        gems: row(['emerald', 'sapphire', 'citrine', 'amethyst', 'aquamarine', 'ruby'], '4:3').map(
          (g, i) => ({
            ...g,
            cut: ['d4', 'd6', 'd8', 'd10', 'd12', 'd20'][i],
            entry: i % 2 ? 'fluster' : 'toss',
            from: 165,
          }),
        ),
        enter: 4,
        paper: 'velvet',
        light: 'studio',
        aspect: '4:3',
        spin: 'skew',
      }),
  },
  {
    id: 'mana',
    name: '召喚魔力結晶',
    tag: '魔法與幻想',
    description: '結晶在魔法陣中央浮起來。',
    data: () =>
      docFrom({
        title: '召喚魔力結晶',
        gems: [{ stone: 'mana', entry: 'twirl', from: 90, turn: 90, seed: 8 }],
        paper: 'circle',
        light: 'neon',
        aspect: '1:1',
        spin: 'flat',
        lift: 45,
        look: { bloom: 60, sparkle: 55 },
      }),
  },
  {
    id: 'philosopher',
    name: '賢者之石',
    tag: '魔法與幻想',
    description: '羊皮紙、燭光，和一顆會發光的紅石頭。',
    data: () =>
      docFrom({
        title: '賢者之石',
        gems: [{ stone: 'philosopher', size: 125, entry: 'steps', from: 185, y: 6, seed: 6 }],
        paper: 'parchment',
        light: 'candle',
        main: '賢者之石',
        sub: 'LAPIS PHILOSOPHORUM',
        text: { color: '#5b2f1a' },
        aspect: '4:3',
      }),
  },
  {
    id: 'star',
    name: '星光藍寶',
    tag: '魔法與幻想',
    description: '六道星光跟著慢慢擺。',
    data: () =>
      docFrom({
        title: '星光藍寶',
        gems: [{ stone: 'star-sapphire', entry: 'orbit', from: 160, seed: 12 }],
        paper: 'zodiac',
        light: 'moon',
        aspect: '1:1',
        spin: 'sway',
      }),
  },
  {
    id: 'aurora',
    name: '極光水晶',
    tag: '魔法與幻想',
    description: '雙尖水晶，轉起來會換顏色。',
    data: () =>
      docFrom({
        title: '極光水晶',
        gems: [{ stone: 'aurora', cut: 'point', entry: 'slide', from: 150, turn: 60, seed: 14 }],
        paper: 'dawn',
        light: 'window',
        main: '北方的極光',
        sub: 'AURORA',
        text: { place: 'left', color: '#55507c' },
        aspect: '3:4',
      }),
  },
  {
    id: 'soul',
    name: '漸漸混濁的靈魂',
    tag: '魔法與幻想',
    description: '黑絲絨上半夢半醒地滾過來。',
    data: () =>
      docFrom({
        title: '漸漸混濁的靈魂',
        gems: [{ stone: 'soul', size: 125, entry: 'sleepy', from: 200, seed: 15, turn: 50 }],
        paper: 'velvet',
        light: 'moon',
        aspect: '16:9',
        spin: 'flip',
        look: { bloom: 58 },
      }),
  },
];
