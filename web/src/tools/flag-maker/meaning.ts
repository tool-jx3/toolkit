/** 顏色與圖案的含意（本站自己寫的） */
import { type EmblemId, emblemName } from '@/core/vector/emblems';
import { colorCount, type FlagDoc } from './model';

const COLORS: [name: string, hex: string, meaning: string][] = [
  ['白色', '#f4f1e6', '和平與誓言的潔白'],
  ['黑色', '#201f24', '哀悼先人，也象徵不退讓'],
  ['灰色', '#8d9297', '鋼鐵與山岩'],
  ['紅色', '#b3261e', '為這片土地流過的血'],
  ['橙色', '#e07a26', '爐火與工匠的手'],
  ['金色', '#e3b23c', '豐收、財富與太陽'],
  ['綠色', '#1f7a45', '森林、田野與希望'],
  ['青色', '#0f7b7b', '港灣與淺海'],
  ['藍色', '#245ea8', '天空、大海與忠誠'],
  ['深藍色', '#1d3a5f', '夜空與遠洋'],
  ['紫色', '#5a2f7a', '王權與神祕'],
  ['粉紅色', '#e59bb0', '黎明與新生'],
  ['褐色', '#7a4a1e', '大地與勞動'],
  ['酒紅色', '#6b1a30', '古老的家族與盟約'],
];
const rgb = (h: string) => [1, 3, 5].map((i) => Number.parseInt(h.slice(i, i + 2), 16));
export function colorMeaning(hex: string): [string, string] {
  const a = rgb(hex);
  let best = COLORS[0]!;
  let min = Number.POSITIVE_INFINITY;
  for (const c of COLORS) {
    const b = rgb(c[1]);
    const d = 2 * (a[0]! - b[0]!) ** 2 + 4 * (a[1]! - b[1]!) ** 2 + 3 * (a[2]! - b[2]!) ** 2;
    if (d < min) {
      min = d;
      best = c;
    }
  }
  return [best[0], best[2]];
}
const EMBLEMS: Record<EmblemId, string> = {
  lion: '勇氣與王者',
  eagle: '看得遠、管得廣',
  wolf: '同伴之間的忠誠',
  stag: '守護森林的人',
  raven: '預言與記憶',
  snake: '智慧，也是警告',
  fish: '海的恩惠',
  octopus: '深海裡的古老力量',
  moth: '追著光走的人',
  spider: '耐心與看不見的網',
  sword: '守護正義',
  swords: '兩軍結盟，或世代的仇',
  axe: '開拓者',
  hammer: '工匠與建造',
  tower: '守得住的城',
  gate: '守著門的人',
  ship: '航海與貿易',
  anchor: '安定與歸處',
  crown: '主權',
  key: '通行與祕密的保管者',
  book: '知識與律法',
  scales: '公正',
  bell: '召集與警戒',
  hourglass: '時間有限',
  chalice: '信仰與盟誓',
  candle: '黑暗中的引導',
  gear: '工業與進步',
  horseshoe: '好運與騎兵',
  feather: '書寫歷史的人',
  fleur: '高貴的血統',
  rose: '愛與藏起來的刺',
  tree: '家族與生命',
  wheat: '豐收',
  eye: '有人正在看著',
  hand: '誓言與互助',
  heart: '仁慈',
  skull: '不怕死，也別靠近',
  sun: '希望與光明',
  crescent: '變化與夜晚',
  crescentUp: '月神的庇佑',
  star5: '理想與指引',
  star6: '兩個世界的結合',
  star8: '航海者的方向',
  comet: '改變時代的徵兆',
  lightning: '來得突然的力量',
  flame: '永不熄滅的意志',
  drop: '水源與眼淚',
  mountain: '不動搖的故鄉',
  crossPattee: '騎士團',
  crossLatin: '信仰與犧牲',
  lozenge: '礦藏',
  roundel: '圓滿',
  annulet: '永恆的約定',
  billet: '法律與磚石',
};
export function meaningText(d: FlagDoc): string {
  const n = colorCount(d.division);
  const used = d.colors.filter((_, i) => i < n || (i === 3 && d.layout !== 'none'));
  const seen = new Set<string>();
  const lines: string[] = [];
  for (const c of used) {
    const [name, mean] = colorMeaning(c);
    if (seen.has(name)) continue;
    seen.add(name);
    lines.push(`・${name}：${mean}`);
  }
  if (d.layout !== 'none') lines.push(`・${emblemName(d.emblem)}：${EMBLEMS[d.emblem]}`);
  if (d.layout === 'ring') lines.push('・圍成一圈：各地平等地聚在一起');
  if (d.layout === 'triangle' || d.layout === 'row') lines.push('・三個：三個創立的家族（或城市）');
  return [`${d.name.trim() || '這面旗子'}的旗幟`, ...lines].join('\n');
}
