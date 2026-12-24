import { EARLIER, type Item } from './types';

export const COMM: readonly Item[] = [
  {
    id: 'telegram',
    name: '電報',
    topic: 'comm',
    words: ['拍電報', '發電報', '電報局', '電報員'],
    what: '到電報局打的公眾電報。',
    instead: '寄信、託人帶口信、派人騎馬送急件。',
    after: '打電話、傳真；更晚是電子郵件和簡訊。',
    first: 'uk',
    at: {
      tw: [
        [1877, 'rare', '台灣第一條電報線建在南部。', 'ithometel'],
        [1888, 'seen', '淡水到福州的海底電纜接通，可以和島外通電報。', 'twcable'],
      ],
      jp: [[1870, 'seen', '東京和橫濱之間開辦公眾電報。', 'nttglance']],
      cn: [
        EARLIER,
        [1879, 'rare', '天津到大沽、北塘砲臺的軍用電報線。', 'ithometel'],
        [1881, 'seen', '天津到上海的線路完工，年底開放一般人使用。', 'ithometel'],
      ],
      uk: [
        [1839, 'rare', '帕丁頓到西德雷頓的鐵路電報啟用（也有資料寫 1838 年）。', 'ukteleg smtele'],
        [1845, 'seen', '警方靠鐵路電報通知終點站，逮到搭火車逃走的兇手。', 'ukteleg'],
      ],
      us: [
        [1844, 'rare', '摩斯在華盛頓和巴爾的摩之間發出第一封電報。', 'sitelegraph'],
        [2006, 'gone', '西聯公司送出最後一封電報。', 'wulast'],
      ],
    },
  },
  {
    id: 'telephone',
    name: '家裡的電話',
    topic: 'comm',
    words: [
      '電話',
      '市內電話',
      '室內電話',
      '話筒',
      '聽筒',
      '打電話',
      '接電話',
      '電話鈴',
      '掛斷電話',
      '轉盤電話',
    ],
    what: '接線的電話。「有但少見」時通常只有公家機關、商行和有錢人家才有。',
    instead: '寫信、打電報，或是派人跑一趟。',
    first: 'us',
    at: {
      tw: [
        [
          1897,
          'rare',
          '澎湖裝了第一部軍用電話；1900 年才開放一般人申請，全臺 431 戶。',
          'twphone2 twphone1',
        ],
        [
          1980,
          'common',
          '1941 年普及率約 2.4%；1981 年約六成家庭有電話。',
          'taipower100 twstatcn',
          'about',
        ],
      ],
      jp: [
        [1890, 'rare', '東京、橫濱開始電話交換業務。', 'ntteasttel'],
        [1974, 'common', '這一年度末，住宅電話的家庭普及率 56.4%。', 'soumu50'],
      ],
      cn: [
        EARLIER,
        [1995, 'seen', '都市家庭裝電話的風潮大約在 1990 年代。', 'cnstat2004', 'guess'],
      ],
      uk: [
        [1879, 'rare', '倫敦第一座公共電話交換所開張，8 個用戶。', 'gracetel'],
        [
          1975,
          'common',
          '1969 年約 530 萬戶裝了電話，還不到三成；1970 年代才過半。',
          'hansard70b hansard95',
          'guess',
        ],
      ],
      us: [
        [
          1878,
          'rare',
          '紐哈芬開了第一座商用電話交換所，21 個用戶；1903 年約一成家庭有電話。',
          'connphone owidus',
        ],
        [1946, 'common', '過半數家庭有電話。在這之前常借用雜貨店、鄰居的電話。', 'owidus'],
      ],
    },
  },
  {
    id: 'phone-booth',
    name: '公共電話',
    topic: 'comm',
    words: ['電話亭', '公用電話', '投幣電話'],
    what: '街上投幣或刷卡的電話。',
    instead: '到旅館、藥房、商店借電話；更早就打電報。',
    after: '手機。車站、醫院通常還留著幾部。',
    at: {
      tw: [[1900, 'rare', '第一部公用電話，只能在高雄和台南之間互打。', 'twphone1']],
      jp: [
        [1900, 'rare', '上野和新橋車站裝了「自動電話」，是日本最早的公共電話。', 'precisephone'],
      ],
      uk: [
        EARLIER,
        [1921, 'rare', '郵局設計的第一種標準電話亭（K1，水泥造、不是全紅的）。', 'hebox clbox'],
        [1936, 'common', '紅色的 K6 鋪到幾乎每個城鎮。', 'clbox hebox'],
      ],
    },
  },
  {
    id: 'mobile',
    name: '手機',
    topic: 'comm',
    words: ['行動電話', '大哥大', '手機訊號', '簡訊'],
    what: '拿在手上的行動電話（不能上網的也算）。',
    instead: '找公共電話、打室內電話留言、用呼叫器。',
    first: 'us',
    at: {
      tw: [
        [1989, 'rare', '開放類比式行動電話，俗稱大哥大。', 'twmobile'],
        [
          2000,
          'common',
          '1998 年民營業者加入，1999 年普及率約三分之一，2002 年門號數超過人口數。',
          'twmobile',
          'about',
        ],
      ],
      jp: [
        [
          1987,
          'rare',
          '1979 年先有車上的電話，1985 年有 3 公斤的肩背式，這一年才有拿在手上的。',
          'soumumobile',
        ],
        [2000, 'common', '2002 年將近八成家庭有手機。', 'jpdurable', 'about'],
      ],
      cn: [
        [1987, 'rare', '廣州開通第一個行動電話網，手機一支兩萬元。', 'cnmobile'],
        [2002, 'common', '都市每百戶 2000 年約 20 支，2002 年約 63 支。', 'cnstat2004'],
      ],
      uk: [
        [1985, 'rare', '1 月開通第一個行動電話網，電話機約 5 公斤。', 'vodafone85'],
        [
          2000,
          'common',
          '1998 年約兩成的人有手機，過半數成年人有是 2000 年前後。',
          'computingmob',
          'about',
        ],
      ],
      us: [
        [1983, 'rare', '第一支上市的手持行動電話 DynaTAC，3,995 美元。', 'guinnessmobile'],
        [2002, 'common', '過半數家庭有手機；1998 年約四分之一。', 'owidus'],
      ],
    },
  },
  {
    id: 'smartphone',
    name: '智慧型手機',
    topic: 'comm',
    words: ['智慧手機', 'iPhone', '滑手機', '手機上網', 'LINE', 'App'],
    what: '觸控螢幕、可以裝 App 的手機。',
    instead: '按鍵手機、傳簡訊；查資料用電腦或問人。',
    first: 'us',
    at: {
      uk: [[2007, 'rare', 'iPhone 11 月 9 日上市，一支 269 英鎊。', 'iphoneuk']],
      us: [
        [2007, 'rare', '第一代 iPhone 6 月底上市。', 'iphonehist'],
        [2013, 'common', '過半數成年人用智慧型手機；2011 年是 35%。', 'owidus'],
      ],
      jp: [[2008, 'rare', 'iPhone 3G 7 月 11 日在日本上市。', 'iphonejp']],
      tw: [
        [2008, 'rare', '中華電信取得 iPhone 3G 的銷售權，預定 12 月上市。', 'iphonetw', 'about'],
      ],
    },
  },
  {
    id: 'pager',
    name: '呼叫器',
    topic: 'comm',
    words: ['BB Call', 'BB扣', 'B.B. Call', '扣機', '傳呼機'],
    what: '掛在腰上、收到號碼就去回電話的機器。',
    instead: '打電話到對方可能在的地方留話。',
    after: '手機。',
    since: [1950, '紐約的醫院開始給醫生用。', 'bmjpager'],
    at: {
      tw: [
        EARLIER,
        [1992, 'common', '用戶超過一百萬。', 'technewspager2'],
        [
          2003,
          'gone',
          '1999 年最多時有 432 萬用戶，被手機取代，2011 年底全部停止服務。',
          'ptsbbcall',
          'guess',
        ],
      ],
      jp: [
        [1968, 'rare', '電電公社在東京開辦，先是業務員在用。', 'soumupager'],
        [
          1987,
          'common',
          '可以顯示數字以後，年輕人也開始用；1996 年用戶最多。',
          'soumupager jtpager',
        ],
        [2002, 'gone', '被手機取代，2004 年只剩高峰時的十四分之一。', 'jtpager', 'guess'],
      ],
    },
  },
  {
    id: 'stamp',
    name: '郵票',
    topic: 'comm',
    words: ['貼郵票', '郵筒', '郵局', '郵差', '明信片'],
    what: '貼在信封上、預先付郵資的郵票，和收信送信的現代郵局。',
    instead: '託商隊、船家、驛站或民間信局帶信，郵資多半由收信人付。',
    first: 'uk',
    at: {
      tw: [
        [1888, 'rare', '劉銘傳設台灣郵政總局，發行郵票。', 'cnamail twmail'],
        [1896, 'seen', '日本人開辦普通郵便局。', 'twmail'],
      ],
      jp: [[1871, 'seen', '近代郵政開辦，同時發行第一批郵票。', 'jpmail precious1871']],
      cn: [
        EARLIER,
        [1878, 'rare', '海關試辦郵政，發行大龍郵票。', 'cnmail'],
        [1896, 'seen', '大清郵政開辦。', 'cnamail'],
      ],
      uk: [[1840, 'common', '世界第一枚郵票黑便士，全國寄信一律一便士。', 'smithstamp']],
      us: [EARLIER, [1847, 'seen', '7 月 1 日發行第一批全國通用的郵票。', 'usstamp']],
    },
  },
  {
    id: 'typewriter',
    name: '打字機',
    topic: 'comm',
    words: ['打字員', '敲打字機'],
    what: '按鍵打英文字母的打字機。日文的打字機是從兩千多個字的字盤裡挑鉛字，打得很慢。',
    instead: '手寫，或請抄寫員謄寫；大量的用鉛字印刷。',
    after: '電腦和印表機。',
    first: 'us',
    at: {
      us: [
        [1874, 'rare', '雷明頓的打字機 7 月上市，到年底賣出 400 臺。', 'cbstype'],
        [1901, 'common', '二十世紀初，許多公司已經少不了它。', 'princetontype', 'about'],
      ],
      jp: [
        EARLIER,
        [1915, 'rare', '杉本京太取得日文打字機的專利，字盤約 2,400 個字。', 'sugimototype smtype'],
      ],
    },
  },
  {
    id: 'internet',
    name: '網際網路',
    topic: 'comm',
    words: [
      '上網',
      '網路',
      '電子郵件',
      'email',
      '網站',
      '部落格',
      '搜尋引擎',
      '網咖',
      'Google',
      'Wi-Fi',
    ],
    what: '一般人用電腦連上的網路。',
    instead: '圖書館、報社的資料室、電話簿、百科全書；聯絡用電話、傳真和信。',
    since: [1989, '11 月，美國第一家給一般人連線的公司有了第一個客戶。', 'mitworld'],
    at: {
      cn: [
        EARLIER,
        [
          1995,
          'rare',
          '5 月有了第一家提供上網的公司；1997 年 10 月全國 62 萬人上網。',
          'chinadailynet sohunet',
        ],
      ],
      tw: [
        EARLIER,
        [1995, 'rare', 'HiNet 4 月開始商業服務，九〇年代中期用戶超過十萬。', 'twhinet cwnet'],
      ],
      jp: [
        EARLIER,
        [1997, 'rare', '約一成的人上網（9.2%）。', 'soumunet'],
        [2002, 'common', '過半數的人上網（54.5%）；1999 年約兩成。', 'soumunet'],
      ],
      uk: [
        EARLIER,
        [1998, 'rare', '約一成家庭能上網。', 'hansardnet'],
        [2003, 'common', '接近一半的家庭能上網。', 'hansardnet'],
      ],
      us: [
        EARLIER,
        [1993, 'rare', '約一成家庭能上網。', 'owidus'],
        [2002, 'common', '過半數家庭能上網；1998 年約四分之一。', 'owidus'],
      ],
    },
  },
  {
    id: 'fax',
    name: '傳真機',
    topic: 'comm',
    words: ['傳真'],
    what: '用電話線傳文件的機器。',
    instead: '寄信、派人送文件；急的時候打電報。',
    at: {
      jp: [EARLIER, [1995, 'seen', '辦公室早已普遍；家庭約一成，2000 年約三成。', 'jpdurable']],
    },
  },
];
