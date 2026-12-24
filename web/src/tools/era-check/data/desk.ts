import { EARLIER, type Item } from './types';

export const DESK: readonly Item[] = [
  {
    id: 'pencil',
    name: '鉛筆',
    topic: 'desk',
    words: ['鉛筆芯', '削鉛筆'],
    what: '木頭包著石墨的鉛筆。',
    instead: '毛筆、鵝毛筆和墨水、炭筆、石板和石筆。',
    at: {
      uk: [
        [
          1565,
          'rare',
          '英格蘭湖區挖到大塊石墨，這前後有了夾石墨的木筆。',
          'mfpencil iowapencil',
          'about',
        ],
      ],
      eu: [
        EARLIER,
        [1795, 'seen', '法國的孔泰把石墨和黏土混合燒成筆芯，做法沿用到今天。', 'mfpencil'],
      ],
      us: [EARLIER, [1858, 'seen', '有人替尾端附橡皮擦的鉛筆申請專利。', 'mfpencil iowapencil']],
      jp: [
        EARLIER,
        [1887, 'rare', '真崎仁六在東京用水車動力開始生產。', 'shashipencil'],
        [1901, 'seen', '國產鉛筆獲得遞信省採用。', 'shashipencil'],
      ],
    },
  },
  {
    id: 'fountain-pen',
    name: '鋼筆',
    topic: 'desk',
    words: ['自來水筆', '萬年筆'],
    what: '墨水裝在筆桿裡的筆。沾水筆不算。',
    instead: '沾水筆、毛筆、鵝毛筆。',
    at: {
      jp: [
        [1895, 'rare', '東京的丸善開始賣美國的鋼筆，1902 年大量進口。', 'kotopen'],
        [1912, 'common', '明治末到大正初相當普及，也有了國產品。', 'rekihakupen', 'about'],
      ],
    },
  },
  {
    id: 'ballpoint',
    name: '原子筆',
    topic: 'desk',
    words: ['圓珠筆', '原珠筆'],
    what: '筆尖有滾珠的筆。',
    instead: '鋼筆、鉛筆、毛筆。',
    first: 'eu',
    at: {
      uk: [[1945, 'rare', '原子筆年底開始賣，一支 55 先令，是貴重的東西。', 'retrowowpen']],
      eu: [[1938, 'rare', '匈牙利記者比羅取得專利。', 'encballpoint']],
      us: [
        [
          1945,
          'rare',
          '10 月在紐約的百貨公司開賣，12.5 美元一支，第一週賣掉三萬支。',
          'timeballpoint encballpoint',
        ],
      ],
    },
  },
  {
    id: 'photocopier',
    name: '影印機',
    topic: 'desk',
    words: ['影印', '影本', '複印', '拷貝文件'],
    what: '用普通紙、按一下就印出來的影印機。',
    instead: '手抄、用複寫紙、油印；重要文件拍成照片。',
    first: 'us',
    at: {
      us: [[1959, 'rare', '全錄 914 公開亮相，將近 300 公斤重。', 'computinghistxerox smithxerox']],
    },
  },
  {
    id: 'clear-tape',
    name: '透明膠帶',
    topic: 'desk',
    words: ['膠帶', '膠布封口', '封箱膠帶'],
    what: '透明的黏膠帶。',
    instead: '漿糊、封蠟、繩子、紙條。',
    first: 'us',
    at: {
      us: [[1930, 'rare', '3M 上市，經濟大蕭條時大家拿來修東西。', 'lemelsondrew mnopediatape']],
    },
  },
  {
    id: 'calculator',
    name: '電子計算機',
    topic: 'desk',
    words: ['計算機', '電卓', '按計算機'],
    what: '按鍵、會顯示數字的電子計算機。',
    instead: '算盤、計算尺、手搖計算機。',
    since: [1961, '英國的 ANITA 上市，像收銀機那麼大。', 'chmanita'],
    at: {
      jp: [
        [
          1964,
          'rare',
          '早川電機的 CS-10A 賣 53 萬 5 千圓，和一輛汽車差不多。',
          'sharpcalc ipsjcalc',
        ],
        [1972, 'common', '「Casio mini」上市，一般家庭開始買。', 'kahakucasio'],
      ],
      uk: [
        EARLIER,
        [1972, 'rare', '辛克萊的口袋型計算機上市，價格是同類產品的一半。', 'smsinclair chsinclair'],
      ],
    },
  },
  {
    id: 'computer',
    name: '個人電腦',
    topic: 'desk',
    words: ['電腦', '筆電', '筆記型電腦', '滑鼠', '硬碟', '隨身碟', '印表機'],
    what: '放在家裡的電腦。更早的電腦是整個房間大小，只有政府、銀行、大學有。',
    instead: '打字機、卡片目錄、檔案櫃。',
    since: [1975, '美國的 Altair 8800 組裝套件上市，395 美元。', 'sialtair chmaltair'],
    at: {
      tw: [
        EARLIER,
        [1996, 'rare', '約 23% 的家庭有。', 'twstatcn'],
        [2001, 'common', '約 51% 的家庭有。', 'twstatcn'],
      ],
      jp: [
        EARLIER,
        [1987, 'rare', '約一成家庭有。', 'jpdurable'],
        [2001, 'common', '過半數家庭有。', 'jpdurable'],
      ],
      cn: [EARLIER, [1999, 'rare', '都市每百戶約 6 臺，2002 年約 21 臺。', 'cnstat2004']],
      uk: [EARLIER, [2001, 'common', '約 49% 的家庭有。', 'hansardpc']],
      us: [
        EARLIER,
        [1985, 'rare', '約一成家庭有。', 'owidus'],
        [2000, 'common', '過半數家庭有。', 'owidus'],
      ],
    },
  },
];
