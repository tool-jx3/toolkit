import type { BalanceDoc, Mode, Thing } from './model';
import type { Fake } from './rules';

export const THING_LABEL: Record<Thing, string> = {
  coin: '金幣',
  gem: '寶石',
  egg: '蛋',
  vial: '藥瓶',
};
export const UNIT: Record<Thing, string> = { coin: '枚', gem: '顆', egg: '顆', vial: '瓶' };
export const FAKE_LABEL: Record<Fake, string> = {
  heavy: '比較重',
  light: '比較輕',
  unknown: '不知道輕重',
};
export const MODE_LABEL: Record<Mode, string> = { random: '隨機一枚', worst: '不能靠運氣' };
const NUM = [
  '零',
  '一',
  '兩',
  '三',
  '四',
  '五',
  '六',
  '七',
  '八',
  '九',
  '十',
  '十一',
  '十二',
  '十三',
];
export const fakeText = (f: Fake): string =>
  f === 'heavy'
    ? '比真的重一點點'
    : f === 'light'
      ? '比真的輕一點點'
      : '重量和真的不一樣，但不知道是輕還是重';
/** 照設定寫的開場白 */
export const introText = (d: Pick<BalanceDoc, 'thing' | 'count' | 'fake'>, times: number): string =>
  `桌上有${NUM[d.count]}${UNIT[d.thing]}一模一樣的${THING_LABEL[d.thing]}，其中一${UNIT[d.thing]}是假的，${fakeText(d.fake)}。\n「只能秤${NUM[times] ?? times}次。」守門人說，「把假的給我，門就為你打開。」`;
export const S = {
  name: '天平謎題',
  usage: [
    '選幾枚、假的比較重還是比較輕，工具會算出保證找得到的最少次數。',
    '九枚、知道比較重，秤兩次；十二枚、不知道輕重，秤三次——這是最有名的兩題。',
    '「不能靠運氣」時，天平每次都給最不利的結果，只有真的想對秤法才過得了關；「隨機一枚」時有機會矇對。',
    '改了枚數或次數，開場白不會自己變；按「照設定重寫開場白」就會換上。',
    '「秤法」是主持人看的：每一種結果接下來怎麼秤都寫好了，玩家卡住時照著給提示。',
  ],
  player: {
    start: '走到桌前',
    again: '再試一次',
    left: '左盤',
    right: '右盤',
    pool: '桌上',
    coin: '{n} 號{thing}，{where}',
    toLeft: '放左盤',
    toRight: '放右盤',
    toPool: '全部拿下來',
    weigh: '秤秤看',
    rest: '還能秤 {n} 次',
    heavyLeft: '左邊重',
    heavyRight: '右邊重',
    even: '一樣重',
    empty: '兩邊都要放東西。',
    log: '第 {n} 次：{a} 和 {b}，{r}。',
    accuse: '這{unit}是假的',
    pick: '點一{unit}{thing}，選要放哪一邊。',
    chosen: '選了 {n} 號。',
    over: '不能再秤了。選一{unit}，說它是假的。',
  },
} as const;
