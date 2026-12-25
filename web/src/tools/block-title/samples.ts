/** 範本。文字、配色、排法都是自己做的。 */
import { baseDoc, cameraOf, type LayerSeed, layerFrom, type TitleDoc } from './doc';

export const SAMPLE_TAGS = ['奇幻冒險', '恐怖懸疑', '科幻現代', '可愛日常'] as const;
export interface Sample {
  id: string;
  name: string;
  description: string;
  tag: (typeof SAMPLE_TAGS)[number];
  data: () => TitleDoc;
}
type Rest = Partial<Omit<TitleDoc, 'layers'>>;
const make =
  (layers: LayerSeed[], rest: Rest = {}) =>
  (): TitleDoc => ({
    ...baseDoc(),
    ...rest,
    layers: layers.map((l, i) => layerFrom({ id: `l${i + 1}`, ...l })),
  });
const icon = (
  name: string,
  x: number,
  y: number,
  size: number,
  more: LayerSeed = {},
): LayerSeed => ({
  kind: 'shape',
  shape: 'icon',
  icon: name,
  x,
  y,
  z: 12,
  size,
  depth: 20,
  outline: 4,
  outlineColor: '#120c12',
  ...more,
});

export const SAMPLES: readonly Sample[] = [
  {
    id: 'stone',
    name: '石板遺跡',
    description: '石頭大標題，下面接兩種顏色的副標',
    tag: '奇幻冒險',
    data: make([
      { text: '地城遠征', tex: 'stone', finish: ['bevel'] },
      { text: 'DUNGEON', place: 'sub', tex: 'gradient' },
      { text: ' RAID', place: 'sub', tex: 'ice', join: true },
    ]),
  },
  {
    id: 'gold',
    name: '黃金王國',
    description: '兩端往下長的金色大字，上面放皇冠',
    tag: '奇幻冒險',
    data: make([
      { text: 'KINGDOM', tex: 'gold', arcBottom: 70 },
      { text: '失落王國的繼承人', place: 'small', tex: 'marble', size: 125 },
      icon('crown', 0, 105, 62),
    ]),
  },
  {
    id: 'forest',
    name: '林間小屋',
    description: '長青苔的樹皮，配骨頭色的副標',
    tag: '奇幻冒險',
    data: make([
      { text: '森之守人', tex: 'bark', finish: [{ kind: 'moss', power: 95 }] },
      { text: 'KEEPER OF THE WOODS', place: 'sub', tex: 'bone', size: 70 },
    ]),
  },
  {
    id: 'dragon',
    name: '熔岩巨龍',
    description: '熔岩大標、黑曜石副標，加發光',
    tag: '奇幻冒險',
    data: make(
      [
        { text: '赤龍之巢', tex: 'lava', arcTop: 50 },
        { text: 'DRAGON NEST', place: 'sub', tex: 'obsidian', size: 85 },
      ],
      { glow: 35, glowColor: '#ff6a1f' },
    ),
  },
  {
    id: 'frost',
    name: '永凍冰原',
    description: '冰與雪，頭尾翹起來',
    tag: '奇幻冒險',
    data: make([
      { text: 'FROZEN', tex: 'ice', arcTop: 70, finish: ['snow', 'shine'] },
      { text: '永凍冰原', place: 'sub', tex: 'frost' },
    ]),
  },
  {
    id: 'banner',
    name: '冒險者公會',
    description: '木頭板子當底，字放在板子上',
    tag: '奇幻冒險',
    data: make([
      {
        kind: 'shape',
        shape: 'slab',
        slabW: 560,
        slabH: 165,
        tex: 'wood',
        depth: 30,
        z: -45,
        y: 0,
        finish: ['bevel', 'worn'],
      },
      { text: '冒險者公會', tex: 'gold', size: 90, depth: 30 },
      { text: '酒水半價', place: 'small', tex: 'paper', size: 130 },
    ]),
  },
  {
    id: 'cemetery',
    name: '墓園',
    description: '骨頭白字配暗紅副標',
    tag: '恐怖懸疑',
    data: make(
      [
        { text: '第十三號墓', tex: 'bone', finish: ['crack', 'dusk'], jitter: 45 },
        { text: 'CEMETERY', place: 'sub', tex: 'flesh' },
        icon('tombstone', -262, -30, 80),
        icon('ghost', 262, 25, 80),
      ],
      { cam: cameraOf('low') },
    ),
  },
  {
    id: 'blood',
    name: '血字',
    description: '往下滴的紅色，字高高低低',
    tag: '恐怖懸疑',
    data: make(
      [
        {
          text: '不要回頭',
          tex: 'cobble',
          finish: [{ kind: 'drip', color: '#c3122a', power: 100, size: 4 }],
          jitter: 35,
        },
        { text: "DON'T LOOK BACK", place: 'sub', tex: 'flesh', size: 78 },
      ],
      { cam: cameraOf('left') },
    ),
  },
  {
    id: 'deep',
    name: '深海的呼喚',
    description: '深藍的水，字排成拱形',
    tag: '恐怖懸疑',
    data: make(
      [
        { text: '深海的呼喚', tex: 'water', bow: 45 },
        { text: 'CALL FROM BELOW', place: 'sub', tex: 'scale', size: 80 },
      ],
      { glow: 28, glowColor: '#1fb8ff' },
    ),
  },
  {
    id: 'ritual',
    name: '禁忌儀式',
    description: '刻著符文的石頭，紫色的光',
    tag: '恐怖懸疑',
    data: make(
      [
        { text: 'RITUAL', tex: 'rune' },
        { text: '禁忌的第七夜', place: 'sub', tex: 'crystal', size: 90 },
      ],
      { glow: 40, glowColor: '#9b4dff' },
    ),
  },
  {
    id: 'mansion',
    name: '洋館殺人事件',
    description: '紅磚大標分兩行，配米白色小字',
    tag: '恐怖懸疑',
    data: make(
      [
        { text: '洋館', tex: 'brick', finish: ['dusk'] },
        { text: '殺人事件', tex: 'brick', finish: ['dusk'] },
        { text: 'WHO KILLED THE BUTLER?', place: 'small', tex: 'bone', size: 85 },
      ],
      { cam: cameraOf('low') },
    ),
  },
  {
    id: 'cyber',
    name: '霓虹都市',
    description: '電路板大標，外面一圈青綠色的光',
    tag: '科幻現代',
    data: make(
      [
        { text: 'NEON-7', tex: 'circuit', finish: ['aura'] },
        {
          text: '霓虹都市',
          place: 'sub',
          tex: 'gradient',
          colors: ['#7df9ff', '#ff4fd8', '#5a1bd6', '#ffffff'],
          outlineColor: '#12062e',
          finish: ['scan'],
        },
      ],
      { cam: cameraOf('right'), glow: 45, glowColor: '#19e3c3' },
    ),
  },
  {
    id: 'space',
    name: '星際航路',
    description: '星雲大標、鐵板副標',
    tag: '科幻現代',
    data: make(
      [
        {
          text: '星際航路',
          tex: 'nebula',
          colors: ['#f0c8ff', '#a86bff', '#4a2ab0', '#ffffff'],
          finish: ['glint'],
        },
        { text: 'STARLINE', place: 'sub', tex: 'iron' },
        { text: ' 2199', place: 'sub', tex: 'hazard', join: true },
      ],
      { back: true, backColor: '#0b0d1f' },
    ),
  },
  {
    id: 'hazard',
    name: '封鎖區',
    description: '鐵板大標，配警戒斜紋的副標',
    tag: '科幻現代',
    data: make([
      { text: '封鎖區', tex: 'iron', finish: ['worn', 'dusk'] },
      { text: 'KEEP OUT', place: 'sub', tex: 'hazard' },
    ]),
  },
  {
    id: 'toxic',
    name: '實驗體外洩',
    description: '往下流的螢光綠',
    tag: '科幻現代',
    data: make(
      [
        { text: 'SPECIMEN', tex: 'toxic', arcBottom: 45 },
        { text: '實驗體外洩', place: 'sub', tex: 'slime' },
      ],
      { glow: 30, glowColor: '#a6ff1f' },
    ),
  },
  {
    id: 'candy',
    name: '糖果派對',
    description: '條紋糖果字，外面一圈白邊',
    tag: '可愛日常',
    data: make(
      [
        { text: 'SWEET', tex: 'candy', jitter: 40 },
        {
          text: 'PARTY',
          tex: 'gradient',
          colors: ['#fff2a8', '#ff9ecb', '#ff5f9e', '#ffffff'],
          outlineColor: '#7b1f55',
          jitter: 40,
        },
        icon('heart', 238, 60, 55),
      ],
      { ring: 10, ringColor: '#ffffff' },
    ),
  },
  {
    id: 'farm',
    name: '農場日記',
    description: '草皮大標與木板小字',
    tag: '可愛日常',
    data: make([
      { text: '農場日記', tex: 'turf' },
      { text: 'FARM DIARY', place: 'sub', tex: 'wood' },
    ]),
  },
  {
    id: 'slime',
    name: '史萊姆物語',
    description: '軟軟的綠色字，排成波浪一樣高低',
    tag: '可愛日常',
    data: make([
      { text: '史萊姆', tex: 'slime', bow: 25, jitter: 25, finish: ['glint', 'rim'] },
      { text: 'STORY', place: 'sub', tex: 'gold' },
    ]),
  },
  {
    id: 'school',
    name: '放課後',
    description: '兩行大字配格子布，外面一圈米色',
    tag: '可愛日常',
    data: make(
      [
        { text: '放課後', tex: 'gradient' },
        {
          text: '冒險部',
          tex: 'gradient',
          colors: ['#cfe6ff', '#4f8fe0', '#2a4f9c', '#ffffff'],
          outlineColor: '#13244d',
        },
        { text: 'SCHOOL CLUB', place: 'sub', tex: 'plaid' },
      ],
      { cam: cameraOf('low'), ring: 8, ringColor: '#fff7e0' },
    ),
  },
  {
    id: 'retro',
    name: '街機開始畫面',
    description: '彩虹漸層與棋盤，繞著中間彎一圈',
    tag: '可愛日常',
    data: make(
      [
        {
          text: 'BLOCK HERO',
          tex: 'gradient',
          colors: ['#fff36b', '#ff7a2e', '#d4145a', '#ffffff'],
          outlineColor: '#2a0a3c',
          wrap: 45,
          finish: ['split'],
        },
        { text: 'PRESS START', place: 'sub', tex: 'check', size: 70 },
      ],
      { back: true, backColor: '#231942' },
    ),
  },
];
