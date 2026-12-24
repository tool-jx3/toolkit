/** 範本：每一個都是可以直接存圖的完整場景。 */
import { frameAll, spread } from './build';
import { baseDoc, type GlassDoc, type PropSeed, propFrom, setLight, setTable } from './doc';
import type { LampId, LightId, StudioId, TableId } from './rooms';

export const SAMPLE_TAGS = ['杯瓶', '飲料', '藥水', '寶石與光'] as const;
export interface Sample {
  id: string;
  name: string;
  tag: (typeof SAMPLE_TAGS)[number];
  description: string;
  data: () => GlassDoc;
}
interface Room {
  table?: TableId;
  studio?: StudioId;
  light?: LightId;
  shade?: LampId;
  sun?: Partial<GlassDoc['sun']>;
  cam?: Partial<GlassDoc['cam']>;
  look?: Partial<GlassDoc['look']>;
  close?: number;
  more?: (d: GlassDoc) => void;
}
const s = (
  id: string,
  name: string,
  tag: Sample['tag'],
  description: string,
  room: Room,
  props: PropSeed[],
): Sample => ({
  id,
  name,
  tag,
  description,
  data: () => {
    const d = baseDoc();
    d.title = name;
    d.props = props.map((p, i) => propFrom({ id: `g${i + 1}`, ...p }));
    spread(d.props);
    if (room.table) setTable(d, room.table);
    if (room.studio) d.studio.kind = room.studio;
    if (room.light) setLight(d, room.light);
    d.sun = { ...d.sun, shade: room.shade ?? 'none', ...room.sun };
    d.look = { ...d.look, ...room.look };
    d.cam = { ...d.cam, ...room.cam };
    room.more?.(d);
    d.cam = { ...frameAll(d, room.close), ...room.cam };
    return d;
  },
});

export const SAMPLES: readonly Sample[] = [
  s(
    'table',
    '午後的石桌',
    '杯瓶',
    '五個有顏色的杯瓶，影子和光紋拖得長長的',
    { cam: { yaw: 0, pitch: 24 } },
    [
      { shape: 'carafe', glass: { from: 'blue', depth: 190 }, x: -14, z: -5 },
      { shape: 'rocks', glass: 'honey', cut: 'flute', x: -6.5, z: 3 },
      { shape: 'wine', x: 1, z: -3 },
      { shape: 'tumbler', glass: { from: 'green', depth: 170 }, x: 8, z: 2 },
      { shape: 'flask', glass: 'amber', x: 15.5, z: -4, turn: -20 },
    ],
  ),
  s(
    'tavern',
    '酒館的吧台',
    '飲料',
    '啤酒、蜂蜜酒和一杯加冰球的威士忌',
    {
      table: 'plank',
      studio: 'tavern',
      light: 'lamp',
      cam: { yaw: 0, pitch: 11, lens: 22 },
      look: { exposure: 118 },
    },
    [
      { shape: 'mug', drink: 'lager', x: -11, z: 0, turn: 30, fill: 82 },
      {
        shape: 'rocks',
        cut: 'diamond',
        glass: 'crystal',
        drink: 'whisky',
        extras: ['ice-ball'],
        x: 1,
        z: 5,
        fill: 55,
      },
      { shape: 'tankard', glass: 'm-pewter', drink: 'ale', x: 9, z: -4, turn: -30 },
      {
        shape: 'whisky',
        glass: 'honey',
        drink: 'whisky',
        cap: 'cork',
        x: -1.5,
        z: -8,
        label: { style: 'spirit', title: '老矮人', sub: '十二年橡木桶', mark: 'axe' },
      },
    ],
  ),
  s(
    'drinks',
    '一排飲料',
    '飲料',
    '七杯顏色不同的調酒，後面是傍晚的天空',
    {
      table: 'marble',
      studio: 'dusk',
      light: 'sunset',
      sun: { alt: 24 },
      cam: { yaw: 0, pitch: 10, lens: 16 },
      look: { exposure: 74 },
    },
    [
      { shape: 'highball', drink: 'sunrise', extras: ['ice', 'orange'], x: -24, z: -3 },
      { shape: 'martini', drink: 'pink-lady', extras: ['cherry'], x: -15, z: 4 },
      { shape: 'hurricane', drink: 'blue-lagoon', extras: ['ice', 'lemon'], x: -6, z: -4 },
      { shape: 'highball', drink: 'mojito', extras: ['ice-small', 'mint', 'straw'], x: 2, z: 5 },
      { shape: 'coupe', drink: 'champagne', extras: ['berry'], x: 10, z: -4 },
      { shape: 'rocks', cut: 'flute', drink: 'campari', extras: ['ice', 'orange'], x: 18.5, z: 3 },
      { shape: 'flute', drink: 'violet-fizz', x: 26, z: -4 },
    ],
  ),
  s(
    'whisky',
    '深夜的威士忌',
    '飲料',
    '方形醒酒瓶和切花玻璃杯',
    { table: 'walnut', studio: 'dark', light: 'spot', cam: { yaw: 0, pitch: 14, lens: 25 } },
    [
      {
        shape: 'decanter',
        glass: 'crystal',
        cut: 'diamond',
        drink: 'whisky',
        cap: 'cut',
        x: -5.5,
        z: -3,
        turn: 18,
      },
      {
        shape: 'rocks',
        glass: 'crystal',
        cut: 'facet',
        drink: 'whisky',
        extras: ['ice-ball'],
        x: 5.5,
        z: 2.5,
        fill: 48,
      },
    ],
  ),
  s(
    'beer',
    '沁涼的啤酒',
    '飲料',
    '小麥啤酒和一大杯拉格，泡沫剛好滿出來一點',
    {
      table: 'oak',
      studio: 'garden',
      light: 'sun',
      cam: { yaw: 0, pitch: 9, lens: 24 },
      more: (d) => {
        d.aspect = '4:3';
      },
    },
    [
      { shape: 'weizen', drink: 'ale', x: -6, z: -2, fill: 80 },
      { shape: 'mug', drink: 'lager', x: 6, z: 2, turn: -25, fill: 82 },
    ],
  ),
  s(
    'tea',
    '午茶時間',
    '飲料',
    '玻璃茶杯裡的紅茶和一瓶牛奶，樹影落在桌上',
    {
      table: 'oak',
      studio: 'garden',
      light: 'sun',
      shade: 'leaves',
      cam: { yaw: 0, pitch: 26, lens: 12 },
      look: { exposure: 58 },
      more: (d) => {
        d.aspect = '4:3';
      },
    },
    [
      { shape: 'teacup', drink: 'black-tea', extras: ['lemon'], x: -6, z: 3, turn: -30 },
      {
        shape: 'teacup',
        glass: 'rose',
        drink: 'rose-wine',
        extras: ['petal'],
        x: 7,
        z: 4,
        turn: 25,
      },
      { shape: 'milk', drink: 'milk', x: 0.5, z: -6.5 },
    ],
  ),
  s(
    'cafe',
    '三層飲料',
    '飲料',
    '抹茶牛奶、拿鐵、加了粉圓的奶茶',
    {
      table: 'concrete',
      studio: 'window',
      light: 'sun',
      cam: { yaw: 0, pitch: 12, lens: 18 },
      more: (d) => {
        d.aspect = '4:3';
      },
    },
    [
      { shape: 'highball', drink: 'matcha-layer', extras: ['ice'], x: -9 },
      { shape: 'tumbler', drink: 'milk-tea', extras: ['boba', 'straw'], x: 0, z: 2.5 },
      { shape: 'highball', drink: 'latte', extras: ['ice'], x: 9 },
    ],
  ),
  s(
    'potions',
    '藥水架',
    '藥水',
    '紅、藍、黃、紫四瓶藥水和標籤，光從實驗室的窗格照進來',
    {
      table: 'oak',
      studio: 'lab',
      light: 'sun',
      shade: 'panes',
      cam: { yaw: 0, pitch: 15, lens: 12 },
    },
    [
      {
        shape: 'round-flask',
        drink: 'heal',
        cap: 'cork',
        x: -14,
        z: 0,
        label: {
          style: 'apothecary',
          title: '治療藥水',
          sub: '回復 2d4＋2',
          mark: 'heart',
          size: 135,
        },
      },
      {
        shape: 'erlenmeyer',
        drink: 'mana',
        cap: 'cork',
        x: -4.5,
        z: 2,
        label: { style: 'round', title: '魔力', mark: 'star5', size: 150 },
      },
      {
        shape: 'hex',
        drink: 'luck',
        cap: 'wax',
        x: 4.5,
        z: -1,
        label: { style: 'tag', title: '幸運', sub: '只有一口', size: 130 },
      },
      { shape: 'tear', glass: 'violet', drink: 'dream', cap: 'ball', x: 13, z: 1 },
    ],
  ),
  s(
    'poison',
    '桌上的毒藥',
    '藥水',
    '骷髏標籤的小瓶，旁邊倒著一支空試管',
    {
      table: 'marble-green',
      studio: 'dark',
      light: 'candle',
      cam: { yaw: 0, pitch: 17, lens: 20 },
      more: (d) => {
        d.aspect = '4:3';
      },
    },
    [
      {
        shape: 'octagon',
        glass: 'green',
        drink: 'poison',
        cap: 'wax',
        x: -4,
        z: -2,
        label: { style: 'poison', title: '劇毒', mark: 'skull' },
      },
      { shape: 'shot', drink: 'venom', x: 5, z: 1 },
      { shape: 'test-tube', x: 1, z: 7.5, lean: 90, turn: 35 },
    ],
  ),
  s(
    'skull',
    '骷髏瓶與眼珠罐',
    '藥水',
    '女巫櫃子裡拿出來的東西',
    { table: 'plank', studio: 'dungeon', light: 'candle', cam: { yaw: 0, pitch: 13, lens: 15 } },
    [
      { shape: 'skull-flask', drink: 'blood', cap: 'cork', x: -11, z: 1, turn: 14 },
      {
        shape: 'jar',
        drink: 'swamp',
        extras: ['eye'],
        cap: 'cork',
        x: 1,
        z: -2,
        label: { style: 'apothecary', title: '眼珠', sub: '新鮮的' },
      },
      { shape: 'erlenmeyer', drink: 'slime', extras: ['tentacle'], x: 12, z: 1 },
    ],
  ),
  s(
    'glow',
    '發光的藥水',
    '藥水',
    '黑色桌面上的星空、月光與火焰',
    {
      table: 'acrylic',
      studio: 'stars',
      light: 'magic',
      cam: { yaw: 0, pitch: 9, lens: 14 },
      look: { bloom: 45 },
    },
    [
      { shape: 'moon-flask', drink: 'moon', cap: 'ball', x: -14 },
      { shape: 'round-flask', drink: 'star', cap: 'cork', x: -4.5, z: 2 },
      { shape: 'star', drink: 'luck', cap: 'cork', x: 5.5 },
      { shape: 'tear', drink: 'fire', cap: 'cut', x: 15, z: 1 },
    ],
  ),
  s(
    'love',
    '戀愛藥水',
    '藥水',
    '愛心瓶、粉紅色的牆',
    {
      table: 'color',
      studio: 'plain',
      light: 'sun',
      shade: 'blinds',
      cam: { yaw: 0, pitch: 10 },
      more: (d) => {
        d.aspect = '3:4';
        d.wall = { on: true, color: '#efb7b0', far: 13 };
        d.studio.color = '#e8b9b2';
      },
      close: 0.86,
    },
    [
      {
        shape: 'heart',
        drink: 'love',
        cap: 'cork',
        extras: ['petal'],
        label: { style: 'ribbon', title: '只對你有效', size: 170 },
      },
    ],
  ),
  s(
    'perfume',
    '棕櫚影子裡的香水',
    '杯瓶',
    '粉色的牆、植物的影子和一瓶香水',
    {
      table: 'color',
      studio: 'plain',
      light: 'sun',
      shade: 'palm',
      cam: { yaw: 0, pitch: 8 },
      more: (d) => {
        d.aspect = '3:4';
        d.wall = { on: true, color: '#e9b0a2', far: 14 };
        d.studio.color = '#e4c0b4';
      },
      close: 0.78,
    },
    [
      {
        shape: 'perfume',
        glass: 'crystal',
        drink: 'rose-wine',
        cap: 'tall',
        turn: 12,
        label: { style: 'text', ink: 'gold', title: '晨霧', sub: 'eau de parfum', size: 150 },
      },
    ],
  ),
  s(
    'sea',
    '海邊的彈珠汽水',
    '杯瓶',
    '沙灘上的汽水瓶和玻璃珠',
    {
      table: 'sand',
      studio: 'sea',
      light: 'noon',
      cam: { yaw: 0, pitch: 12, lens: 14 },
      more: (d) => {
        d.aspect = '4:3';
      },
    },
    [
      { shape: 'ramune', glass: 'aqua', drink: 'sparkling', x: -4, z: -1 },
      { shape: 'marble', glass: 'lagoon', x: 4, z: 3 },
      { shape: 'marble', glass: 'sunset', x: 8.5, z: 0, size: 80 },
    ],
  ),
  s(
    'chapel',
    '教堂的聖杯',
    '杯瓶',
    '彩繪玻璃的顏色照在黑石板上',
    {
      table: 'slate',
      studio: 'church',
      light: 'sun',
      shade: 'stained',
      cam: { yaw: 0, pitch: 14 },
      more: (d) => {
        d.aspect = '3:4';
      },
    },
    [
      { shape: 'goblet', glass: 'm-gold', drink: 'red-wine', x: -4.5, z: -1 },
      {
        shape: 'amphora',
        glass: 'clear',
        drink: 'holy',
        cap: 'cork',
        x: 6,
        z: 1,
        label: { style: 'text', ink: 'etch', title: '聖水', mark: 'crossLatin' },
      },
    ],
  ),
  s(
    'metal',
    '寶庫裡的杯子',
    '杯瓶',
    '銀杯、紅寶色的玻璃杯和一個金碗',
    {
      table: 'velvet',
      studio: 'church',
      light: 'spot',
      sun: { power: 45 },
      cam: { yaw: 0, pitch: 15, lens: 14 },
    },
    [
      { shape: 'goblet', glass: 'm-silver', drink: 'red-wine', x: -13 },
      { shape: 'goblet', glass: 'ruby', cut: 'facet', gilt: 5, x: -3.5, z: 2 },
      { shape: 'bowl', glass: 'm-gold', drink: 'mercury', x: 9, z: -1 },
    ],
  ),
  s(
    'gems',
    '桌上的寶石',
    '寶石與光',
    '六顆切割好的寶石，每一顆都把光折成亮線',
    {
      table: 'concrete',
      studio: 'window',
      light: 'sun',
      cam: { yaw: 0, pitch: 34 },
      look: { exposure: 100 },
    },
    [
      { shape: 'diamond', glass: 'g-diamond', x: -9, z: -3 },
      { shape: 'diamond', glass: 'g-ruby', x: 0, z: -5 },
      { shape: 'diamond', glass: 'g-sapphire', x: 9, z: -3 },
      { shape: 'emerald', glass: 'g-emerald', x: -5, z: 4, turn: 20 },
      { shape: 'emerald', glass: 'g-topaz', x: 4, z: 4.5, turn: -15 },
      { shape: 'crystal', glass: 'g-amethyst', x: 13, z: 4 },
    ],
  ),
  s(
    'prism',
    '三稜鏡的彩虹',
    '寶石與光',
    '一道光穿過玻璃，在暗的桌面上拆成彩虹',
    {
      table: 'concrete',
      studio: 'dark',
      light: 'spot',
      shade: 'bars',
      sun: { alt: 26, az: 140, size: 1, shadeSize: 60, power: 170 },
      cam: { yaw: 0, pitch: 42, x: -4, z: 0 },
      look: { exposure: 96 },
      close: 0.62,
    },
    [{ shape: 'prism', glass: { from: 'crystal', rainbow: 100 }, turn: 78 }],
  ),
  s(
    'orb',
    '占卜桌',
    '寶石與光',
    '水晶球和一碗星空，魔法陣的光照在藍絨布上',
    {
      table: 'night',
      studio: 'library',
      light: 'candle',
      shade: 'circle',
      sun: { alt: 48, size: 10 },
      cam: { yaw: 0, pitch: 17, lens: 16 },
    },
    [
      { shape: 'orb', glass: { from: 'crystal', bend: 1.52 }, x: -4, z: -1 },
      { shape: 'crystal', glass: 'g-amethyst', x: 7.5, z: 2 },
      { shape: 'bowl', glass: 'c-black', drink: 'star', x: 17, z: -4 },
    ],
  ),
  s(
    'aurora',
    '虹彩玻璃',
    '寶石與光',
    '肥皂泡、油膜與雲紋',
    { table: 'marble-black', studio: 'city', light: 'spot', cam: { yaw: 0, pitch: 13, lens: 16 } },
    [
      { shape: 'orb', glass: 'soap', x: -13, z: 0, size: 90 },
      { shape: 'carafe', glass: 'carnival', cut: 'swirl', x: -1.5, z: -3 },
      { shape: 'egg', glass: 'marbled', x: 7.5, z: 3 },
      { shape: 'goblet', glass: 'oil', x: 16, z: -1 },
    ],
  ),
  s(
    'single',
    '一瓶治療藥水',
    '藥水',
    '只有一瓶、沒有桌面，適合存成透明背景的道具圖',
    {
      table: 'none',
      studio: 'bright',
      light: 'sun',
      cam: { yaw: 0, pitch: 10, lens: 0 },
      more: (d) => {
        d.aspect = '1:1';
      },
    },
    [
      {
        shape: 'round-flask',
        drink: 'heal',
        cap: 'cork',
        label: { style: 'apothecary', title: '治療藥水', sub: '回復 2d4＋2', mark: 'heart' },
      },
    ],
  ),
  s(
    'evidence',
    '現場的證物',
    '杯瓶',
    '倒下的酒杯和沾著東西的酒瓶，留給玩家自己看',
    {
      table: 'walnut',
      studio: 'library',
      light: 'moon',
      shade: 'panes',
      sun: { power: 220 },
      cam: { yaw: 0, pitch: 25, lens: 10 },
      look: { exposure: 125 },
    },
    [
      {
        shape: 'wine-bottle',
        glass: 'bottle',
        drink: 'red-wine',
        x: -10,
        z: -4,
        fill: 35,
        label: { style: 'crest', title: '1927', sub: '莊園自釀', mark: 'raven' },
      },
      { shape: 'wine', x: 5, z: 3, lean: 90, turn: 25 },
      {
        shape: 'vial',
        glass: 'brown',
        drink: 'venom',
        x: -1,
        z: 6,
        fill: 40,
        label: { style: 'modern', title: '第三號' },
      },
    ],
  ),
];
