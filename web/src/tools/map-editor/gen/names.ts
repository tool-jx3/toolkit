/**
 * 產生器用的名字（繁中，本站自己寫；部分意譯 eugea-map-maker 的法文名字）。
 */
import type { BuildingKind } from './types';

/** 建築的名稱（村鎮的標籤；同一種建築從清單抽一個） */
export const HOUSE_TITLES: Readonly<Record<BuildingKind, readonly string[]>> = {
  house: ['民宅'],
  tavern: [
    '野豬亭',
    '吊人樹旅店',
    '裂鍋酒館',
    '獨角獸酒館',
    '灰鵝亭',
    '醉龍亭',
    '銀杯旅店',
    '老橡樹酒館',
  ],
  smithy: ['鐵匠鋪'],
  shop: ['雜貨店', '草藥店', '商行', '藥鋪', '裁縫店'],
  chapel: ['禮拜堂', '神殿'],
  barn: ['穀倉', '馬廄'],
  warehouse: ['倉庫'],
};

/** 城市的區名（產生時依種子洗牌、依序用；區比清單多時從頭再用並加序號） */
export const QUARTER_NAMES: readonly string[] = [
  '鞣皮匠區',
  '市集大廳',
  '新鎮',
  '神殿區',
  '下院',
  '鍛造街',
  '商人區',
  '舊港',
  '花園區',
  '高崗',
  '比武場區',
  '書生原',
  '織工巷',
  '漁夫灣',
  '銀幣街',
  '鐘樓區',
  '磨坊區',
  '酒窖巷',
  '石匠區',
  '燈籠街',
  '學士院區',
  '羊毛市',
  '城門前',
  '柳岸',
  '玫瑰坊',
  '舊城牆',
  '香料街',
  '馬市',
  '藥草巷',
  '貴族坡',
  '乞丐窟',
  '水車區',
];

/** 城市名（抽一個） */
export const TOWN_TITLES: readonly string[] = [
  '辛斯特石堡',
  '影谷城',
  '高岩城',
  '望花城',
  '烈焰港',
  '鴉湖城',
  '曙土城',
  '褐岩城',
  '銀溪城',
  '白鷺城',
];

/** 地標的名稱 */
export const LANDMARK_TITLES = {
  cathedral: '大教堂',
  chapel: '禮拜堂',
  castle: '城堡',
} as const;

/** 「換一個種子」用的詞 */
export const SEED_WORDS: readonly string[] = [
  '暗影',
  '餘燼',
  '寒霜',
  '墓穴',
  '符文',
  '匕首',
  '渡鴉',
  '深淵',
  '荊棘',
  '灰燼',
  '幽魂',
  '哥布林',
  '巨龍',
  '巫妖',
  '青苔',
  '黑鐵',
];
