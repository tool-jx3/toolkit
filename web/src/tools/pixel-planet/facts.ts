/** 自動寫的行星資料：同一個編號永遠一樣。內容是本站自己寫的 */

import { KIND, type Kind } from './kinds';
import { hasRing, type PlanetDoc } from './model';
import { hash } from './noise';

const HEAD = [
  '艾',
  '瑟',
  '卡',
  '諾',
  '塔',
  '米',
  '歐',
  '薇',
  '洛',
  '伊',
  '拉',
  '赫',
  '索',
  '菲',
  '尼',
  '貝',
];
const MID = ['斯', '蘭', '菈', '爾', '倫', '迪', '里', '奈', '穆', '恩', '莎', '特'];
const TAIL = ['亞', '斯', '恩', '拉', '特', '洛', '絲', '姆', '翁', '提'];
const LINE: Readonly<Record<Kind, readonly string[]>> = {
  terran: [
    '夜裡的燈火比登記的人口多出三倍。',
    '殖民船降落過兩次，第二次的船員說這裡從來沒有人。',
    '每隔九天，所有的鳥會同時往北飛一個小時。',
  ],
  ocean: [
    '海底有一條筆直的路，兩端都還沒有找到。',
    '島嶼的位置和上一次測繪對不起來。',
    '當地人不在漲潮時叫對方的名字。',
  ],
  dry: [
    '沙暴過後，地上的腳印比出門的人多一組。',
    '峽谷裡的回音會慢半天才回來。',
    '水井挖到第七層就會聽見水聲，但是沒有水。',
  ],
  ice: [
    '冰層底下的光源正在緩慢移動。',
    '採集隊帶回來的冰，融化之後少了一半的重量。',
    '第一座研究站每天早上都要重新找位置。',
  ],
  lava: [
    '熔岩流動的方向和地形不合。',
    '唯一的居民是一座還在運作的鑄造廠。',
    '岩殼的裂縫每年拼成同一個圖案。',
  ],
  moon: [
    '背面有一扇門，尺寸不是給人用的。',
    '最大的坑裡停著十七艘不同年代的船。',
    '地震儀記錄到規律的敲擊聲，間隔正好是一分鐘。',
  ],
  gas: [
    '風暴的中心有訊號，內容是一份菜單。',
    '採氣站的工作人員不肯說為什麼要關燈睡覺。',
    '雲層裡的影子比任何已知的船都長。',
  ],
  ringed: [
    '環上有一段缺口，每次經過都比上次寬一點。',
    '環的主要成分是冰、岩石，和整理得很整齊的家具。',
    '從這裡看出去的星座，和星圖差了一顆。',
  ],
  star: [
    '表面的黑子排成一列，正在往下數。',
    '光譜裡有一條線不屬於任何元素。',
    '附近的船隻回報，溫度計顯示的數字很客氣。',
  ],
  asteroid: [
    '礦工公會已經買下它四次。',
    '自轉的速度在有人看的時候會變慢。',
    '內部是空的，敲起來有回音。',
  ],
  galaxy: [
    '旋臂上有一塊特別安靜的地方，航線都繞過去。',
    '最古老的星圖把它畫成一隻眼睛。',
    '中心每一千年亮一次，下一次是明年。',
  ],
  hole: [
    '掉進去的探測器仍然準時回報，只是日期在往前。',
    '吸積盤的雜音放慢之後，聽起來像很多人在排隊。',
    '最靠近它的燈塔，守燈人的薪水以百年計算。',
  ],
};
const AIR: Readonly<Partial<Record<Kind, readonly string[]>>> = {
  terran: ['氮、氧，可以呼吸', '氮、氧，需要過濾花粉', '氧氣稀薄'],
  ocean: ['潮濕，可以呼吸', '氮、氧、大量水氣'],
  dry: ['二氧化碳，稀薄', '乾燥，要戴面罩', '沙塵濃，可以呼吸'],
  ice: ['氮、甲烷', '極稀薄', '可以呼吸，會凍傷'],
  lava: ['二氧化硫，有毒', '一氧化碳，有毒'],
  moon: ['沒有'],
  gas: ['氫、氦', '氫、氦、氨'],
  ringed: ['氫、氦', '氫、甲烷'],
};
export interface Facts {
  name: string;
  rows: [string, string][];
  note: string;
}
export function autoFacts(d: PlanetDoc): Facts {
  const r = (n: number) => hash(n, 3, 3, d.seed * 7 + 1);
  const pick = <T>(list: readonly T[], n: number) => list[Math.floor(r(n) * list.length)]!;
  const between = (n: number, a: number, b: number) => a + r(n) * (b - a);
  const code = `${pick(['KX', 'TR', 'HD', 'NV', 'OR', 'LM'], 1)}-${Math.floor(between(2, 100, 9999))}`;
  const name = `${pick(HEAD, 3)}${r(4) > 0.45 ? pick(MID, 5) : ''}${pick(TAIL, 6)}`;
  const k = d.kind;
  const { label } = KIND[k];
  const rows: [string, string][] = [
    ['編號', code],
    ['種類', label],
  ];
  const n = (v: number) => Math.round(v).toLocaleString('en-US');
  if (k === 'star')
    rows.push(
      ['表面溫度', `${n(between(7, 27, 240) * 100)} K`],
      ['大小', `太陽的 ${between(8, 0.3, 9).toFixed(1)} 倍`],
      ['行星', `${Math.floor(between(9, 0, 12))} 顆`],
    );
  else if (k === 'galaxy')
    rows.push(
      ['直徑', `${n(between(7, 20, 180) * 1000)} 光年`],
      ['恆星', `約 ${n(between(8, 200, 4000))} 億顆`],
    );
  else if (k === 'hole')
    rows.push(
      ['質量', `太陽的 ${n(between(7, 5, 90))} 倍`],
      ['安全距離', `${n(between(8, 3, 60) * 1000)} 公里`],
    );
  else if (k === 'asteroid')
    rows.push(
      ['長度', `${n(between(7, 2, 480))} 公里`],
      ['自轉一圈', `${between(8, 1.5, 20).toFixed(1)} 小時`],
      ['成分', pick(['鐵、鎳', '碳、冰', '矽酸鹽', '大量的金'], 9)],
    );
  else {
    const big = k === 'gas' || k === 'ringed';
    const heat: Record<string, [number, number]> = {
      terran: [-18, 31],
      ocean: [14, 38],
      dry: [-20, 74],
      ice: [-190, -24],
      lava: [420, 1450],
      moon: [-170, 90],
      gas: [-160, -40],
      ringed: [-200, -90],
    };
    const [a, b] = heat[k]!;
    rows.push(
      ['直徑', `${n(big ? between(7, 40, 160) * 1000 : between(7, 24, 180) * 100)} 公里`],
      ['重力', `${(big ? between(8, 0.8, 2.9) : between(8, 0.12, 1.6)).toFixed(2)} G`],
      ['一天', `${between(9, 8, 60).toFixed(1)} 小時`],
      ['平均溫度', `${n(between(10, a, b))} °C`],
      ['大氣', pick(AIR[k] ?? ['沒有'], 11)],
      [
        '衛星',
        `${d.moons + Math.floor(between(12, 0, big ? 30 : 1.4))} 顆${hasRing(d) ? '，有環' : ''}`,
      ],
    );
  }
  return { name, rows, note: pick(LINE[k], 13) };
}
/** 自己改過的蓋在自動寫的上面；「項目：內容」一行一個 */
export function factsOf(d: PlanetDoc): Facts {
  const auto = autoFacts(d);
  const own = d.facts
    .split('\n')
    .map((x) => x.trim())
    .filter(Boolean)
    .slice(0, 9)
    .map((x): [string, string] => {
      const i = x.search(/[：:]/);
      return i < 0 ? ['', x] : [x.slice(0, i).trim(), x.slice(i + 1).trim()];
    });
  return {
    name: d.name.trim() || auto.name,
    rows: own.length ? own : auto.rows,
    note: d.note.trim() || auto.note,
  };
}
export const factsText = (f: Facts): string =>
  [f.name, ...f.rows.map(([a, b]) => (a ? `${a}：${b}` : b)), f.note].join('\n');
