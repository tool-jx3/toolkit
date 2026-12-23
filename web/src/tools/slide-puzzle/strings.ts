import type { SlideDoc, Theme } from './model';
import type { LevelId } from './rules';

export const THEME_LABEL: Record<Theme, string> = { stone: '石塊', crate: '木箱', car: '停車場' };
export const LEVEL_LABEL: Record<LevelId, string> = {
  easy: '簡單',
  normal: '普通',
  hard: '困難',
  expert: '很難',
};
/** 要推出去的、其他的、不會動的叫什麼 */
export const NAMES: Record<Theme, readonly [string, string, string]> = {
  stone: ['琥珀石', '石塊', '石柱'],
  crate: ['寶箱', '木箱', '柱子'],
  car: ['我們的車', '車', '柱子'],
};
export const THEME_TEXT: Record<Theme, Pick<SlideDoc, 'title' | 'intro' | 'win' | 'lose'>> = {
  stone: {
    title: '崩塌的石廊',
    intro: '石塊把走道塞得死死的。把嵌著琥珀的那一塊從右邊的缺口推出去，後面的門才打得開。',
    win: '最後一塊石頭滑了出去，風從門縫裡吹進來。',
    lose: '頭頂傳來碎裂聲，石塊又全部滑回原位。',
  },
  crate: {
    title: '走私船的貨艙',
    intro: '貨艙堆滿了木箱，每一箱都只能沿著地上的軌道推。把寶箱從右邊的艙門推出去。',
    win: '寶箱卡進了艙門外的吊鉤，上面的人開始往上拉。',
    lose: '甲板上有腳步聲靠近，只好先把箱子推回去。',
  },
  car: {
    title: '地下二樓的停車場',
    intro: '所有的車都沒拉手煞車，只能前後推。快把我們的車從右邊的出口開出去。',
    win: '引擎發動了，後照鏡裡有什麼東西正追上來。',
    lose: '燈一盞一盞熄掉，來不及了。',
  },
};
export const S = {
  name: '滑塊機關',
  usage: [
    '橫的只能左右滑，直的只能上下滑。把關鍵的那一塊從右邊的缺口推出去就過關。',
    '難度看的是最少要滑幾次，滑一次不管幾格都算一步。最少步數寫在預覽的下面。',
    '「能多走幾步」設 5，最少 9 步的題目就只能滑 14 次；設 0 不限制。',
    '「解答」的圖把每一塊編上字母，一步一步寫出來；只給主持人看。',
    '沒有要用 HTML 時，把「題目」的圖給玩家看，請他們說「C 往上兩格」也可以。',
  ],
  player: {
    start: '開始',
    again: '再試一次',
    board: '滑塊盤面',
    piece: '{name}，第 {y} 排第 {x} 格，{way}',
    h: '可以左右滑',
    v: '可以上下滑',
    exit: '出口',
    moves: '滑了 {n} 次',
    left: '還能滑 {n} 次',
    time: '剩下 {t}',
    undo: '退一步',
    reset: '全部回到原位',
    how: '拖著滑，或選一塊之後按方向鍵。',
  },
} as const;
export const letter = (i: number): string => (i ? String.fromCharCode(64 + i) : '★');
export const stepText = (dir: 'h' | 'v', by: number): string =>
  `往${dir === 'h' ? (by > 0 ? '右' : '左') : by > 0 ? '下' : '上'} ${Math.abs(by)} 格`;
