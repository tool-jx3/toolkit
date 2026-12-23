import type { Cut } from './cuts';
import type { Cover, Fx, Mark, Order } from './model';

export const S = {
  name: '格子揭圖',
  usage: [
    '放一張插圖、立繪或真相圖，切成好幾塊全部蓋住，再一塊一塊打開。',
    '切法有八種；「自己畫線」可以在圖上拖曳線的兩端，每條線都會切過整張圖。',
    '去背的立繪打開「只切有圖的部分」，蓋子會照人物的形狀，看起來像剪影。',
    '每一塊可以寫條件（蓋住時看得到）與打開後的話；主持人的對照圖會列出全部。',
    '「現在」那張圖可以點來開關，適合一邊跑團一邊貼圖；玩家的 HTML 讓玩家自己點。',
    '玩家的 HTML 裡有完整的圖，懂電腦的人找得到；真的不能先看到時，用「現在」的圖一張一張貼。',
  ],
  player: {
    random: '隨機打開一塊',
    all: '全部打開',
    none: '全部蓋回去',
    nth: '第 {n} 塊',
    shut: '第 {n} 塊，蓋著',
    opened: '第 {n} 塊，打開了',
    left: '還有 {n} 塊蓋著',
    done: '全部打開了。',
  },
} as const;
export const CUT_LABEL: Record<Cut, string> = {
  grid: '格子',
  brick: '磚塊',
  triangle: '三角形',
  hex: '蜂巢',
  shard: '碎玻璃',
  strip: '斜條',
  radial: '放射狀',
  custom: '自己畫線',
};
export const COVER_LABEL: Record<Cover, string> = {
  card: '紙牌背面',
  stripe: '斜紋',
  metal: '金屬',
  paper: '紙',
  shade: '暗影（隱約看得到）',
  mosaic: '馬賽克（只看得到顏色）',
};
export const MARK_LABEL: Record<Mark, string> = { number: '編號', question: '？', none: '不寫' };
export const FX_LABEL: Record<Fx, string> = {
  flip: '翻開',
  fade: '淡掉',
  fall: '掉下去',
  fly: '飛過來',
  burst: '炸開',
};
export const ORDER_LABEL: Record<Order, string> = {
  number: '照編號',
  back: '倒過來',
  random: '隨機',
  centre: '由外往中間',
};
