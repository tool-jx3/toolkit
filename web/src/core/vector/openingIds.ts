/** 開場圖的代號與名字（圖在 `openings`；分開放，工具的 model 不會帶進畫圖的程式） */
export const OPENINGS = [
  'door',
  'stairs',
  'pipes',
  'tunnel',
  'rubble',
  'runes',
  'archive',
  'scales',
  'elevator',
  'lab',
  'piano',
  'letters',
  'study',
  'fountain',
  'platform',
  'alley',
  'ward',
  'bar',
  'ship',
  'hold',
  'garage',
] as const;
export type OpeningId = (typeof OPENINGS)[number];
export const OPENING_LABEL: Readonly<Record<OpeningId, string>> = {
  door: '上鎖的鐵門',
  stairs: '火把與石階',
  pipes: '水管與閥門',
  tunnel: '隧道裡的箱子',
  rubble: '崩塌的石廊',
  runes: '發光的石板',
  archive: '檔案室',
  scales: '燭光與天平',
  elevator: '亮著的電梯',
  lab: '煉金工作室',
  piano: '月光與鋼琴',
  letters: '封蠟的信',
  study: '雷雨的書房',
  fountain: '夜裡的泉水',
  platform: '深夜的月台',
  alley: '霓虹巷子',
  ward: '廢棄的病院',
  bar: '打烊前的酒吧',
  ship: '太空船走道',
  hold: '船上的貨艙',
  garage: '地下停車場',
};
/** 工具存在文件裡的值：none＝不放圖 */
export const OPENING_PICKS = ['none', ...OPENINGS] as const;
export type OpeningPick = OpeningId | 'none';
export const OPENING_OPTIONS = OPENING_PICKS.map((value) => ({
  value,
  label: value === 'none' ? '不放圖' : OPENING_LABEL[value],
}));
