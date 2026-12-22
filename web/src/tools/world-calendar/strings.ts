import type { CalDoc, PresetId } from './model';

export const PRESET_LABEL: Record<PresetId, [string, string]> = {
  dale: ['十個月＋三個節日', '每月 30 天，節日插在月份中間、不算星期；兩個月亮。'],
  earth: ['和地球一樣', '12 個月、7 天一週、四年一閏。'],
  fixed: ['十三個月', '每月 28 天、都從第一日開始，年底多一天。'],
  lunar: ['十個 36 天的月', '9 天一週，一大一小兩個月亮。'],
};
export const LOOK_LABEL: Record<CalDoc['look'], string> = {
  parchment: '羊皮紙',
  plain: '白紙',
  night: '夜空',
};
export const PHASES = ['新月', '眉月', '上弦月', '盈凸月', '滿月', '虧凸月', '下弦月', '殘月'];

export const S = {
  name: '架空曆法',
  usage: [
    '「曆法」分頁先套一種起點，再改月份、星期、閏年、月亮、紀元。',
    '「插在月份之間的節日」：把那個月的「算在星期裡」關掉，天數設 1。',
    '「事件」分頁加節日與劇情；可以每年、每月或只發生一次，也可以設成只給主持人看。',
    '點日曆上的一天會看到星期、月相、離今天幾天，可以設成今天或在那天加事件。',
    '「今天」跟著跑團往前走：按「過一天」「過一週」，圖上的標記會跟著移動。',
    '「匯出」存成月曆或年曆圖片；給玩家之前關掉「畫出只給主持人看的事件」。',
  ],
} as const;
