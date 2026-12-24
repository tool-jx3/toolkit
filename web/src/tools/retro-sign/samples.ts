/** 範本：店名與文字都是本站自己寫的（沒有真的店、商標、電話；電話用「二三四番」這種舊式寫法）。 */
import { type Colors, type Doc, type FontRef, type Kind, type Looks, newDoc } from './model';

const g = (family: string, weight = 400): FontRef => ({ source: 'google', family, weight });
const ink = (ground: string, letter: string, trim: string): Colors => ({
  ground,
  ink: letter,
  trim,
});

/** 只寫和預設不同的地方；look 是這種招牌自己的樣子 */
function doc<K extends Kind>(kind: K, look: Partial<Looks[K]>, rest: Partial<Doc>): Doc {
  const d = newDoc();
  return {
    ...d,
    sub: '',
    notes: '',
    icon: 'none',
    ...rest,
    kind,
    looks: { ...d.looks, [kind]: { ...d.looks[kind], ...look } },
  };
}

export interface Sample {
  id: string;
  name: string;
  description: string;
  doc: Doc;
}

export const SAMPLES: readonly Sample[] = [
  {
    id: 'coffee',
    name: '喫茶店',
    description: '發黃的燈箱，黃昏剛點亮',
    doc: doc(
      'lightbox',
      { font: g('RocknRoll One'), colors: ink('#f2ead2', '#a5281f', '#1f4a80') },
      {
        name: '喫茶夜長',
        sub: '純喫茶',
        notes: '咖啡・三明治・冰淇淋蘇打',
        icon: 'cup',
        age: 33,
        seed: 12,
        time: 'dusk',
        wall: 'tile',
      },
    ),
  },
  {
    id: 'kissa',
    name: '純喫茶',
    description: '米色琺瑯板，磚紅粗字中間挖一條線',
    doc: doc(
      'enamel',
      {
        font: g('M PLUS 1p'),
        lettering: 'inline',
        wide: 115,
        colors: ink('#f3e7cf', '#b04a35', '#b04a35'),
        edge: 'single',
      },
      {
        name: '喫茶ゆうなぎ',
        sub: '純喫茶',
        notes: '珈琲・紅茶・熱三明治',
        icon: 'cup',
        age: 24,
        seed: 31,
        wall: 'plaster',
      },
    ),
  },
  {
    id: 'parlor',
    name: '冰果室',
    description: '深綠燈箱，米白的寬扁字',
    doc: doc(
      'lightbox',
      {
        font: g('M PLUS 1p'),
        lettering: 'inline',
        wide: 130,
        colors: ink('#2c6b62', '#f6ead2', '#e0a63c'),
      },
      {
        name: '南風冰果室',
        sub: 'フルーツパーラー',
        notes: '刨冰・果汁・水果聖代',
        icon: 'candy',
        age: 26,
        seed: 18,
        time: 'dusk',
        wall: 'tile',
      },
    ),
  },
  {
    id: 'bowling',
    name: '保齡球館',
    description: '鐵皮字中間一條霓虹管',
    doc: doc(
      'neon',
      {
        font: g('M PLUS 1p'),
        lettering: 'bold',
        wide: 110,
        colors: ink('#1d2b33', '#ff5a3c', '#ffd25a'),
      },
      {
        name: '流星保齡球',
        sub: 'BOWLING',
        icon: 'star',
        age: 28,
        seed: 11,
        time: 'night',
        wall: 'plaster',
      },
    ),
  },
  {
    id: 'bar',
    name: '小酒館',
    description: '霓虹管，有一個字忽明忽暗',
    doc: doc(
      'neon',
      { font: g('Huninn'), colors: ink('#1c2430', '#ff4a5c', '#4fd0ff') },
      {
        name: '星屑酒場',
        sub: '小酒館',
        notes: '夜 六時開',
        icon: 'tokkuri',
        age: 32,
        seed: 3,
        time: 'night',
        wall: 'brick',
        lamps: { 1: 'flicker' },
      },
    ),
  },
  {
    id: 'bath',
    name: '澡堂',
    description: '門口的深藍布簾',
    doc: doc(
      'noren',
      { font: g('Yuji Syuku'), colors: ink('#23406b', '#f3ecda', '#f3ecda') },
      {
        name: '雲間湯',
        sub: '天然藥湯',
        notes: '晝三時起',
        icon: 'onsen',
        age: 26,
        seed: 21,
        wall: 'tile',
      },
    ),
  },
  {
    id: 'drug',
    name: '藥局',
    description: '直的琺瑯板，從釘孔生鏽',
    doc: doc(
      'enamel',
      {
        font: g('Dela Gothic One'),
        colors: ink('#17548a', '#f4ecd8', '#d8402f'),
        vertical: true,
      },
      {
        name: '百歲堂藥舖',
        sub: '和漢藥',
        notes: '感冒・腸胃\n電話 二三四番',
        icon: 'medicine',
        age: 62,
        seed: 5,
        wall: 'boards',
      },
    ),
  },
  {
    id: 'barber',
    name: '理髮廳',
    description: '側掛的燈箱，晚上亮著',
    doc: doc(
      'side',
      {
        font: g('RocknRoll One'),
        colors: ink('#f1ead6', '#1d4577', '#c1302a'),
        face: 'light',
        toward: 'right',
      },
      {
        name: '三日月理髮',
        sub: '理容',
        notes: '剪髮・修面',
        icon: 'scissors',
        age: 34,
        seed: 14,
        time: 'night',
        wall: 'plaster',
      },
    ),
  },
  {
    id: 'inn',
    name: '旅館',
    description: '刻字貼金箔的木扁額，上面一盞燈',
    doc: doc(
      'wood',
      {
        font: g('Yuji Boku'),
        colors: ink('#5c3b21', '#1c1410', '#cfa54a'),
        cut: 'carved',
        gold: true,
        frame: true,
      },
      {
        name: '望潮旅館',
        sub: '御宿泊',
        age: 40,
        seed: 9,
        time: 'night',
        spot: true,
        wall: 'plaster',
      },
    ),
  },
  {
    id: 'diner',
    name: '食堂',
    description: '綠白條紋的遮雨棚',
    doc: doc(
      'awning',
      { font: g('Mochiy Pop One'), colors: ink('#2f6a4d', '#23211c', '#efe6cf'), wave: true },
      {
        name: '滿腹食堂',
        sub: '定食',
        notes: '朝七時起\n夜八時止',
        icon: 'bowl',
        age: 30,
        seed: 17,
        wall: 'boards',
      },
    ),
  },
  {
    id: 'noodle',
    name: '麵店',
    description: '原色的布簾，用久了有補丁',
    doc: doc(
      'noren',
      { font: g('Yuji Boku'), colors: ink('#d9ccb0', '#2a2320', '#2a2320') },
      { name: '手打蕎麥', age: 58, seed: 33, wall: 'boards' },
    ),
  },
  {
    id: 'books',
    name: '書店',
    description: '綠色的琺瑯招牌',
    doc: doc(
      'enamel',
      {
        font: g('Reggae One'),
        colors: ink('#2c5b45', '#f3ead3', '#e3b13c'),
        mount: 'rivet',
        edge: 'single',
      },
      {
        name: '星紙書房',
        sub: '新書・古書',
        notes: '收購舊書 出張估價',
        icon: 'book',
        age: 44,
        seed: 8,
        wall: 'plaster',
        angle: 18,
      },
    ),
  },
  {
    id: 'photo',
    name: '照相館',
    description: '側掛的鐵板，黃昏的天空',
    doc: doc(
      'side',
      {
        font: g('Dela Gothic One'),
        colors: ink('#7a2430', '#f4ecd8', '#e6bd55'),
        face: 'plate',
        toward: 'left',
      },
      {
        name: '光影寫真館',
        sub: '寫真',
        notes: '證件・婚禮',
        icon: 'camera',
        age: 48,
        seed: 19,
        time: 'dusk',
        wall: 'brick',
      },
    ),
  },
  {
    id: 'mahjong',
    name: '麻將館',
    description: '燈管壞了一條的直式燈箱',
    doc: doc(
      'lightbox',
      {
        font: g('Reggae One'),
        colors: ink('#efe5c6', '#1d5a3c', '#b02a22'),
        vertical: true,
      },
      {
        name: '雀莊東風',
        sub: '麻將',
        notes: '通宵營業',
        icon: 'tile',
        age: 64,
        seed: 27,
        time: 'night',
        wall: 'shutter',
        lamps: { 2: 'dead' },
      },
    ),
  },
  {
    id: 'cinema',
    name: '電影院',
    description: '鐵架上的大霓虹，沿著字的邊走',
    doc: doc(
      'neon',
      {
        font: g('Dela Gothic One'),
        colors: ink('#1c2430', '#ff9a3c', '#6cf0c8'),
        back: 'frame',
      },
      {
        name: '夕日キネマ',
        sub: '電影院',
        notes: '本日上映 二本立',
        icon: 'film',
        age: 36,
        seed: 6,
        time: 'night',
        wall: 'plaster',
      },
    ),
  },
  {
    id: 'corner',
    name: '雜貨店',
    description: '紅白條紋、曬到褪色的棚子',
    doc: doc(
      'awning',
      { font: g('RocknRoll One'), colors: ink('#b03229', '#2a2320', '#f2ead6'), wave: false },
      {
        name: '轉角商店',
        sub: '糖果・文具',
        icon: 'candy',
        age: 60,
        seed: 41,
        wall: 'corrugated',
      },
    ),
  },
  {
    id: 'pawn',
    name: '當鋪',
    description: '深藍的側掛鐵板，很舊了',
    doc: doc(
      'side',
      {
        font: g('Shippori Mincho B1', 800),
        colors: ink('#20364f', '#f3ead3', '#d8a93a'),
        face: 'plate',
        toward: 'right',
      },
      { name: '鶴龜當鋪', sub: '質', icon: 'gem', age: 72, seed: 23, wall: 'boards' },
    ),
  },
  {
    id: 'clock',
    name: '鐘錶行',
    description: '墨字的直木牌，裂了幾道',
    doc: doc(
      'wood',
      {
        font: g('Yuji Syuku'),
        colors: ink('#b48a58', '#17110d', '#7a5a2a'),
        vertical: true,
        cut: 'painted',
        gold: false,
        frame: false,
      },
      { name: '永時堂鐘錶', icon: 'clock', notes: '修理', age: 56, seed: 13, wall: 'boards' },
    ),
  },
  {
    id: 'izakaya',
    name: '路邊攤',
    description: '亮著的紅燈籠',
    doc: doc(
      'lantern',
      {
        font: g('Yuji Boku'),
        colors: ink('#c23a26', '#17110e', '#1a1512'),
        shape: 'tube',
        each: false,
      },
      { name: '關東煮', sub: '熱酒', age: 28, seed: 7, time: 'night', wall: 'boards' },
    ),
  },
  {
    id: 'festival',
    name: '夏日祭典',
    description: '一個字一個燈籠，透明背景',
    doc: doc(
      'lantern',
      {
        font: g('Yuji Boku'),
        colors: ink('#f1e7cf', '#b3261f', '#b3261f'),
        shape: 'round',
        each: true,
      },
      { name: '納涼大會', age: 10, seed: 2, time: 'night', wall: 'none' },
    ),
  },
  {
    id: 'ruin',
    name: '廢棄的旅館',
    description: '恐怖場景：不亮的字、忽明忽暗的字',
    doc: doc(
      'lightbox',
      {
        font: g('Noto Serif TC', 900),
        colors: ink('#ece2c4', '#8c1f1b', '#2f3f3a'),
        band: false,
      },
      {
        name: '忘歸旅館',
        sub: '御宿泊',
        age: 96,
        seed: 66,
        angle: -16,
        time: 'night',
        wall: 'plaster',
        lamps: { 0: 'dead', 2: 'flicker' },
      },
    ),
  },
];
