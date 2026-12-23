/** 範例：每一種圖表一個，都是跑團會用到的場合（數字與文字是本站編的） */
import { type ChartDoc, initialDoc, type Kind } from './model';

type Nums = readonly (number | null)[];
type Change = Partial<Omit<ChartDoc, 'rows' | 'cols' | 'mark' | 'twist' | 'limit'>>;
export interface Sample {
  id: string;
  name: string;
  about: string;
  doc: ChartDoc;
}
function make(
  kind: Kind,
  rows: readonly string[],
  cols: readonly (readonly [name: string, values: Nums, after?: Nums | null, line?: boolean])[],
  change: Change & {
    mark?: readonly [row: number, text: string];
    twist?: readonly [title: string, note: string];
    limit?: readonly [value: number, text: string];
    colors?: Readonly<Record<number, string>>;
  },
): ChartDoc {
  const { mark, twist, limit, colors, ...rest } = change;
  const base = initialDoc();
  return {
    ...base,
    fill: 'solid',
    glow: false,
    labels: true,
    dots: 'dot',
    ...rest,
    kind,
    rows: rows.map((name, i) => ({ id: `r${i + 1}`, name, color: colors?.[i] ?? '' })),
    cols: cols.map(([name, values, after, line], i) => ({
      id: `c${i + 1}`,
      name,
      color: '',
      line: !!line,
      values: [...values],
      after: after ? [...after] : values.map(() => null),
    })),
    col: 'c1',
    limit: { on: !!limit, value: limit?.[0] ?? 10, text: limit?.[1] ?? '警戒線' },
    mark: { row: mark ? `r${mark[0] + 1}` : '', text: mark?.[1] ?? '' },
    twist: { on: !!twist, wait: 2, title: twist?.[0] ?? '', note: twist?.[1] ?? '' },
  };
}
const list = (n: number, f: (i: number) => number): number[] =>
  Array.from({ length: n }, (_, i) => f(i));

export const SAMPLES: readonly Sample[] = [
  {
    id: 'missing',
    name: '失蹤人口',
    about: '新聞畫面：先播官方的數字，再換成被蓋住的真相。',
    doc: initialDoc(),
  },
  {
    id: 'factions',
    name: '勢力消長',
    about: '長條競賽：六個勢力一年一年搶地盤。',
    doc: make(
      'race',
      ['赤鴉幫', '白港商會', '灰燼教團', '城衛隊', '舊王黨', '河口漁民'],
      [
        ['王曆 301 年', [12, 34, 3, 40, 28, 18]],
        ['王曆 302 年', [18, 38, 5, 39, 24, 17]],
        ['王曆 303 年', [27, 41, 9, 35, 19, 17]],
        ['王曆 304 年', [36, 40, 17, 31, 15, 16]],
        ['王曆 305 年', [41, 37, 31, 26, 12, 14]],
        ['王曆 306 年', [38, 33, 52, 20, 10, 11]],
        ['王曆 307 年', [30, 26, 78, 13, 8, 6]],
      ],
      {
        look: 'parchment',
        title: '白港城各勢力的地盤',
        sub: '每年冬至統計的街區數',
        source: '城務廳檔案',
        intro: 9,
        fill: 'gradient',
        colors: { 2: '#6b2f7a' },
      },
    ),
  },
  {
    id: 'election',
    name: '鎮長選舉',
    about: '橫條加名次，開票結果和真正的票數不一樣。',
    doc: make(
      'hbar',
      ['岡田 誠一', '林 秀蘭', '神父 馬修', '無效票', '（沒有登記的名字）'],
      [['票數', [1284, 1107, 652, 48, 0], [311, 402, 178, 95, 2105]]],
      {
        look: 'slide',
        title: '霧港鎮長選舉開票結果',
        sub: '開票率 100%',
        source: '霧港鎮選舉管理委員會',
        unit: ' 票',
        sort: true,
        legend: false,
        fill: 'duotone',
        twist: ['重新計票的結果', '選票上寫的是一個沒有人登記過的名字'],
      },
    ),
  },
  {
    id: 'sanity',
    name: '理智值走勢',
    about: '折線加警戒線，有一段紀錄不見了。',
    doc: make(
      'line',
      ['抵達', '宅邸', '晚餐', '停電', '地下室', '儀式', '黎明'],
      [
        ['記者 小野', [65, 63, 61, 52, 41, 28, 24]],
        ['醫師 陳', [70, 70, 66, 60, null, 45, 44]],
        ['神父 馬修', [80, 74, 73, 58, 33, 12, 3]],
      ],
      {
        look: 'blood',
        title: '那一晚，每個人剩下多少理智',
        sub: '醫師在地下室的紀錄不見了',
        source: '',
        limit: [30, '不定性瘋狂'],
        mark: [5, '儀式開始'],
        dots: 'ring',
        glow: true,
      },
    ),
  },
  {
    id: 'population',
    name: '居民的組成',
    about: '面積疊成百分比，人類越來越少。',
    doc: make(
      'area',
      list(9, (i) => 1950 + i * 10).map(String),
      [
        ['人類', [98, 95, 91, 84, 72, 58, 40, 21, 6]],
        ['看起來像人類', [2, 4, 7, 12, 20, 29, 41, 53, 61]],
        ['不再偽裝的', [0, 1, 2, 4, 8, 13, 19, 26, 33]],
      ],
      {
        look: 'occult',
        title: '深谷村的居民',
        sub: '每十年一次的戶口調查',
        source: '戶政事務所，禁止外借',
        stack: 'percent',
        fill: 'gradient',
        dots: 'none',
        labels: false,
      },
    ),
  },
  {
    id: 'reward',
    name: '委託收入',
    about: '圓餅圖，看錢從哪裡來。',
    doc: make(
      'pie',
      ['討伐魔物', '護送商隊', '尋人', '遺跡探勘', '不能說的委託'],
      [['金幣', [420, 310, 95, 260, 515]]],
      {
        look: 'parchment',
        title: '冒險者公會・本季收入',
        sub: '會計說最後一項不要問',
        source: '公會帳本第 14 冊',
        unit: ' 金',
        fill: 'hatch',
        mark: [4, '沒有收據'],
        sort: true,
      },
    ),
  },
  {
    id: 'ability',
    name: '隊員的能力',
    about: '雷達圖比兩個人的長處。',
    doc: make(
      'radar',
      ['力量', '體質', '敏捷', '外貌', '意志', '教育'],
      [
        ['偵探 三浦', [55, 60, 75, 50, 65, 70]],
        ['拳擊手 阿德', [85, 80, 60, 45, 40, 35]],
      ],
      {
        look: 'neon',
        title: '誰去撞門，誰去撬鎖',
        sub: '調查員能力比較',
        source: '',
        auto: false,
        min: 0,
        max: 100,
        glow: true,
        dots: 'ring',
      },
    ),
  },
  {
    id: 'ship',
    name: '艦艇狀態',
    about: '環狀圖當儀表板，數字會一起掉下去。',
    doc: make(
      'radial',
      ['氧氣', '電力', '船殼', '通訊'],
      [['剩下', [92, 81, 97, 88], [23, 9, 64, 0]]],
      {
        look: 'terminal',
        title: '> 船務系統：一切正常',
        sub: '自動檢查完成，沒有異常',
        source: 'ORPHEUS-7 / DECK 3',
        unit: '%',
        glow: true,
        twist: ['> 警告：上一份報告不是我寫的', '重新讀取感測器'],
      },
    ),
  },
  {
    id: 'humans',
    name: '這班車上的乘客',
    about: '一百個小人，看清楚之後顏色會變。',
    doc: make('waffle', ['人類', '不確定', '不是人類'], [['乘客', [94, 6, 0], [11, 7, 82]]], {
      look: 'chalk',
      title: '末班車上有幾個人',
      sub: '車長數到的',
      source: '',
      cell: 'person',
      colors: { 0: '#8fd6ff', 1: '#ffe27a', 2: '#ff8f86' },
      twist: ['末班車上有幾個「人」', '看了車窗的倒影之後，重新數一次'],
    }),
  },
  {
    id: 'budget',
    name: '組織的預算',
    about: '區塊圖，一眼看出錢都花在哪裡。',
    doc: make(
      'treemap',
      ['收容設施', '人事費', '記憶處理', '外勤裝備', '掩蓋事件', '研究', '員工餐廳', '心理諮商'],
      [['預算', [340, 210, 165, 120, 185, 90, 14, 3]]],
      {
        look: 'blueprint',
        title: '年度預算分配',
        sub: '機密等級三，看完請銷毀',
        source: '財務處',
        prefix: '$',
        unit: 'M',
        fill: 'gradient',
        round: 4,
        mark: [7, '心理諮商只有這些'],
      },
    ),
  },
  {
    id: 'trust',
    name: '投票前後的懷疑',
    about: '只比前後兩次，看誰突然變可疑。',
    doc: make(
      'slope',
      ['管家', '千金', '醫師', '畫家', '偵探'],
      [
        ['第一次投票', [38, 12, 25, 18, 7]],
        ['第二次投票', [15, 10, 17, 6, 52]],
      ],
      {
        look: 'paper',
        title: '大家最懷疑誰？',
        sub: '洋館事件的兩次投票',
        source: '霧港日報特派員',
        unit: '%',
        mark: [4, '他說溜了嘴'],
      },
    ),
  },
  {
    id: 'sightings',
    name: '目擊的時間',
    about: '熱度圖，找出那個東西什麼時候出來。',
    doc: make(
      'heatmap',
      ['車站', '小學', '神社', '醫院', '碼頭'],
      ['18 時', '20 時', '22 時', '0 時', '2 時', '4 時'].map((name, k) => [
        name,
        [
          [2, 0, 1, 1, 0],
          [3, 1, 2, 2, 1],
          [2, 2, 5, 4, 3],
          [1, 4, 9, 6, 7],
          [0, 6, 14, 5, 12],
          [0, 1, 4, 2, 5],
        ][k]!,
      ]),
      {
        look: 'terminal',
        title: '目擊通報：地點與時間',
        sub: '近三個月，共 105 件',
        source: '報案中心',
        round: 4,
        mark: [2, '今晚去這裡'],
      },
    ),
  },
  {
    id: 'supplies',
    name: '剩下的物資',
    about: '長條一天一天變短，算得出撐到哪天。',
    doc: make(
      'bar',
      ['第 1 天', '第 2 天', '第 3 天', '第 4 天', '第 5 天', '第 6 天', '第 7 天'],
      [
        ['水', [40, 34, 29, 22, 16, 9, 2]],
        ['食物', [36, 33, 28, 26, 19, 15, 11]],
      ],
      {
        look: 'chalk',
        title: '避難所還剩多少',
        sub: '九個人，每天公布一次',
        source: '',
        unit: ' 份',
        limit: [9, '一天要用的'],
        fill: 'hatch',
        mark: [6, '水不夠了'],
      },
    ),
  },
];
