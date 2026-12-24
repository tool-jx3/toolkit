import { EARLIER, type Item } from './types';

export const TOWN: readonly Item[] = [
  {
    id: 'department-store',
    name: '百貨公司',
    topic: 'town',
    words: ['百貨', '百貨店', '逛百貨'],
    what: '一棟樓裡什麼都賣、明碼標價的店。',
    instead: '布莊、雜貨店、市場；進店要跟掌櫃說要什麼、再談價錢。',
    at: {
      cn: [
        EARLIER,
        [1917, 'seen', '先施公司 10 月在上海南京路開幕，隔年對面開了永安公司。', 'thepaperdept'],
      ],
      tw: [
        [1932, 'rare', '台北的菊元百貨 12 月 3 日開幕，兩天後台南的林百貨開幕。', 'gvmkikumoto'],
      ],
      jp: [
        [1904, 'rare', '三越宣告要做百貨公司；之前是和服店。', 'mistore120 chuomitsukoshi'],
        [1914, 'seen', '三越日本橋新館落成，有電梯、手扶梯和暖氣。', 'chuomitsukoshi'],
      ],
      uk: [
        EARLIER,
        [1909, 'seen', '塞爾福里奇百貨在倫敦開幕；它不是英國第一家。', 'loveexplorestore'],
      ],
      eu: [
        [1852, 'rare', '巴黎的樂蓬馬歇改成標價不還價、可以退換貨。', 'lovetoknowstore', 'about'],
      ],
    },
  },
  {
    id: 'convenience-store',
    name: '便利商店',
    topic: 'town',
    words: ['超商', '便利店', '7-11', '二十四小時營業'],
    what: '半夜也開的連鎖便利商店。',
    instead: '柑仔店、雜貨店，晚上就關了；半夜只有夜市或派出所亮著。',
    at: {
      tw: [[1980, 'rare', '7-ELEVEN 2 月在台北長安東路開了第一家。', 'foodnext711 taipeitimes711']],
      jp: [
        [
          1974,
          'rare',
          '7-Eleven 5 月在東京豐洲開了第一家，隔年有了 24 小時的店。',
          'jpconbini jpconbini2',
        ],
        [1983, 'common', '八〇年代初大多數都改成 24 小時營業。', 'jpconbini jpconbini2', 'about'],
      ],
    },
  },
  {
    id: 'credit-card',
    name: '信用卡',
    topic: 'town',
    words: ['刷卡', '簽帳卡', '附卡'],
    what: '到處都能刷的卡片。',
    instead: '現金、支票、在熟店記帳。',
    first: 'us',
    at: {
      tw: [[1974, 'rare', '中國信託發行台灣第一張信用卡。', 'ctbccard']],
      jp: [[1961, 'rare', '大來卡和 JCB 在這一年前後開始發卡。', 'saisoncard', 'about']],
      uk: [
        [1966, 'rare', '巴克萊卡 6 月推出，一年內超過一百萬人申請。', 'barclaycard finextracard'],
      ],
      us: [
        [1950, 'rare', '大來卡一開始只有 27 家餐廳能用。', 'karmacard'],
        [1958, 'seen', '美國銀行直接寄了六萬張卡給加州弗雷斯諾的居民。', 'karmacard'],
      ],
    },
  },
  {
    id: 'atm',
    name: '提款機',
    topic: 'town',
    words: ['ATM', '自動提款機', '自動櫃員機'],
    what: '不用找行員就能領錢的機器。',
    instead: '在銀行營業時間內拿存摺和印章去櫃檯，週末領不到錢。',
    first: 'uk',
    at: {
      cn: [[1987, 'rare', '中國銀行在珠海裝了第一臺，主要是展示用。', 'ifengatm bocatm']],
      jp: [[1970, 'rare', '這前後有了只能領錢的機器，1977 年才有能存能領的。', 'ipsjatm', 'about']],
      uk: [[1967, 'rare', '巴克萊銀行 6 月在恩菲爾德裝了世界第一臺，用打孔的紙券。', 'hebarclays']],
      us: [[1969, 'rare', '化學銀行 9 月在長島裝了第一臺。', 'ieeeatm']],
    },
  },
  {
    id: 'zoo',
    name: '動物園',
    topic: 'town',
    words: ['熊貓', '貓熊'],
    what: '買票就能進去看的動物園。',
    instead: '巡迴馬戲團、廟會的奇獸展、貴族自己養的動物。',
    at: {
      tw: [
        [
          1914,
          'rare',
          '馬戲團團長在台北圓山開設，隔年由政府接手。1986 年搬到木柵。',
          'tvbszoo cuhkzoo',
        ],
      ],
      jp: [[1882, 'rare', '東京的上野動物園 3 月開園；貓熊 1972 年才來。', 'gendaizoo kotozoo']],
      uk: [
        [1828, 'rare', '倫敦動物園開幕，只給學會的會員看。', 'londonmuseumzoo'],
        [1847, 'seen', '開放一般人買票。', 'londonmuseumzoo'],
      ],
    },
  },
  {
    id: 'spirit-board',
    name: '通靈板',
    topic: 'town',
    words: ['碟仙', '筆仙', '錢仙', '降靈會', '靈應板', '狐狗狸'],
    what: '寫著字母、大家把手放在小木板上問問題的板子。碟仙、狐狗狸是東亞類似的玩法，年份沒查到。',
    instead: '請靈媒、扶乩、擲筊。',
    at: {
      us: [
        [1886, 'rare', '報紙報導俄亥俄州的通靈圈子流行「說話板」。', 'smithouija'],
        [1891, 'common', '取得專利當玩具賣，隔年在美國和倫敦有七家工廠。', 'smithouija'],
      ],
      uk: [[1892, 'seen', '美國公司在倫敦設了工廠。', 'smithouija']],
    },
  },
  {
    id: 'tarot',
    name: '塔羅占卜',
    topic: 'town',
    words: ['塔羅牌', '塔羅', '占卜師', '大阿爾卡那'],
    what: '用塔羅牌算命。塔羅牌本身更早，是拿來玩牌的。',
    instead: '看手相、占星、解夢、求籤。',
    at: {
      eu: [
        [1450, 'rare', '義大利有了塔羅牌，但只是紙牌遊戲。', 'mftarot vamtarot', 'about'],
        [1785, 'seen', '法國的艾特拉出版專門占卜用的塔羅牌。', 'mftarot psytarot', 'about'],
      ],
      uk: [
        EARLIER,
        [1910, 'seen', '倫敦出版偉特塔羅，就是現在最常看到的那一套圖。', 'vamtarot', 'about'],
      ],
    },
  },
  {
    id: 'playing-cards',
    name: '撲克牌',
    topic: 'town',
    words: ['紙牌', '打牌', '洗牌', '梭哈', '花札'],
    what: '四種花色的西式紙牌。',
    instead: '骰子、棋類；中國有馬吊、葉子牌，日本有歌留多。',
    at: {
      eu: [
        [
          1377,
          'rare',
          '文獻上開始出現，有的城市馬上就禁止。',
          'countrylifecards coolmathcards',
          'about',
        ],
      ],
      uk: [
        [1420, 'rare', '從法國傳進來。', 'countrylifecards', 'about'],
        [1463, 'common', '英格蘭的製牌匠已經多到讓國王禁止進口。', 'countrylifecards'],
      ],
      jp: [
        [
          1550,
          'rare',
          '葡萄牙人帶來，1633 年被禁，後來改成花札一類的牌。',
          'wopcjapan wfuhanafuda',
          'about',
        ],
        [1902, 'seen', '任天堂開始生產西式撲克牌。', 'wopcnintendo', 'about'],
      ],
    },
  },
  {
    id: 'crossword',
    name: '填字遊戲',
    topic: 'town',
    words: ['填字', '縱橫字謎'],
    what: '報紙上的填字格子。',
    instead: '謎語、字母重組、離合詩。',
    first: 'us',
    at: {
      uk: [
        EARLIER,
        [
          1924,
          'seen',
          '11 月《星期日快報》開始登；隔年《每日電訊報》天天都有。',
          'prospectcross telegraphcross',
        ],
      ],
      us: [[1913, 'rare', '12 月 21 日刊在《紐約世界報》，形狀是菱形。', 'guinnesscross mfcross']],
    },
  },
];
