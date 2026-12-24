import { EARLIER, type Item } from './types';

export const HOME: readonly Item[] = [
  {
    id: 'refrigerator',
    name: '電冰箱',
    topic: 'home',
    words: ['冰箱', '冷凍庫', '冷藏'],
    what: '插電的冰箱。',
    instead: '放大冰塊的木製冰箱、水井、地窖、陰涼的櫃子；每天買菜。',
    since: [1913, '美國開始賣裝在冰櫃上的家用電冷藏機。', 'ashraefridge snacfridge'],
    at: {
      tw: [
        [1925, 'rare', '1920 年代報紙上有美國電冰箱的廣告。', 'taipower100', 'about'],
        [1975, 'common', '民國六十到七十年間進入一般家庭。', 'eyhouse', 'about'],
      ],
      jp: [
        EARLIER,
        [1930, 'rare', '第一臺國產品賣 720 圓。', 'toshibafirst'],
        [1965, 'common', '過半數家庭有冰箱；1960 年才一成。', 'jpdurable'],
      ],
      cn: [
        EARLIER,
        [1985, 'rare', '都市每百戶約 7 臺。', 'cnstat2001'],
        [1993, 'common', '都市每百戶 1990 年約 42 臺，1995 年約 66 臺。', 'cnstat2001', 'guess'],
      ],
      uk: [
        EARLIER,
        [1948, 'rare', '只有約 2% 的家庭有。', 'bmthtimeline'],
        [1969, 'common', '約 1,120 萬戶有冰箱；1964 年只有 630 萬戶。', 'hansard70a'],
      ],
      us: [
        EARLIER,
        [1930, 'rare', '約一成家庭有。', 'owidus'],
        [1938, 'common', '過半數家庭有冰箱。', 'owidus'],
      ],
    },
  },
  {
    id: 'washing-machine',
    name: '洗衣機',
    topic: 'home',
    words: ['脫水機', '烘衣機', '自助洗衣店'],
    what: '插電的洗衣機。',
    instead: '洗衣板和木盆、河邊、送洗衣店。',
    since: [1907, '美國的 Thor 洗衣機，是最早的插電洗衣機之一。', 'henrythor', 'about'],
    at: {
      tw: [
        EARLIER,
        [1971, 'seen', '這幾年開始普及，1981 年約三分之二的家庭有。', 'eyhouse twstatcn', 'guess'],
        [1981, 'common', '約 69% 的家庭有。', 'twstatcn', 'about'],
      ],
      jp: [
        EARLIER,
        [1930, 'rare', '第一臺國產品「Solar」賣 370 圓。', 'toshibawash'],
        [1961, 'common', '過半數家庭有。', 'jpdurable'],
      ],
      cn: [EARLIER, [1985, 'common', '都市每百戶約 48 臺。', 'cnstat2001']],
      uk: [EARLIER, [1964, 'common', '約 900 萬戶有，大約一半的家庭。', 'hansard70a', 'about']],
      us: [
        EARLIER,
        [1930, 'rare', '約一成家庭有。', 'owidus'],
        [1960, 'common', '1939 年四分之一；八成要到 1965 年前後。', 'owidus', 'guess'],
      ],
    },
  },
  {
    id: 'air-conditioner',
    name: '冷氣',
    topic: 'home',
    words: ['冷氣機', '空調', '冷氣房', '冷氣遙控器'],
    what: '家裡的冷氣機。',
    instead: '電風扇、扇子、灑水、放一大塊冰；更早就到樹蔭下乘涼。',
    since: [1902, '紐約的印刷廠裝了第一套冷氣，給機器用的；家裡的更晚。', 'carrierhist'],
    at: {
      tw: [
        EARLIER,
        [1981, 'rare', '約 16% 的家庭有。', 'twstatcn', 'about'],
        [1991, 'common', '過半數家庭有，1996 年約七成。', 'twstatcn eyhouse', 'about'],
      ],
      jp: [
        EARLIER,
        [1961, 'rare', '只有 0.4% 的家庭有。', 'jpdurable'],
        [1985, 'common', '過半數家庭有；1973 年才一成。', 'jpdurable'],
      ],
      cn: [
        EARLIER,
        [1990, 'rare', '都市每百戶 0.3 臺。', 'cnstat2001'],
        [2002, 'common', '都市每百戶約 51 臺。', 'cnstat2004'],
      ],
      us: [
        EARLIER,
        [1957, 'rare', '約一成家庭有。', 'owidus'],
        [1974, 'common', '過半數家庭有。', 'owidus'],
      ],
    },
  },
  {
    id: 'electric-fan',
    name: '電風扇',
    topic: 'home',
    words: ['電扇', '風扇', '吊扇', '扇風機'],
    what: '插電的風扇。',
    instead: '扇子、請人拉的布風扇。',
    since: [1882, '美國的惠勒把兩片扇葉裝在馬達上。', 'asmefan csmfan'],
    at: {
      tw: [EARLIER, [1935, 'rare', '日治後期只有約 2～3% 的家庭有。', 'taipower100', 'about']],
      jp: [
        [1894, 'rare', '第一臺國產電風扇，一般人買不起。', 'tetsudofan enechangefan'],
        [
          1916,
          'seen',
          '芝浦推出比較便宜的款式，1918 年前後好幾家一起量產。',
          'tetsudofan enechangefan',
        ],
      ],
      cn: [EARLIER, [1985, 'common', '都市每百戶約 74 臺。', 'cnstat2001']],
    },
  },
  {
    id: 'rice-cooker',
    name: '電鍋',
    topic: 'home',
    words: ['電子鍋', '大同電鍋', '電飯鍋'],
    what: '按下開關、煮好自己跳起來的電鍋。',
    instead: '灶上的大鐵鍋、炭爐，要有人顧火。',
    first: 'jp',
    at: {
      tw: [[1960, 'seen', '大同電鍋上市。', 'mplustatung mirrortatung']],
      jp: [
        [1955, 'rare', '東芝推出第一臺自動電鍋。', 'bunkakama'],
        [1959, 'common', '上市四年後，大約一半的家庭有。', 'bunkakama'],
      ],
    },
  },
  {
    id: 'microwave',
    name: '微波爐',
    topic: 'home',
    words: ['微波食品'],
    what: '家用的微波爐。',
    instead: '電鍋蒸、瓦斯爐加熱、放在火爐邊。',
    since: [
      1947,
      '美國上市第一臺，和人一樣高，賣給餐廳；放得上桌的 1967 年才有。',
      'ieeemicro nprmicro',
    ],
    at: {
      uk: [EARLIER, [1994, 'common', '67% 的家庭有。', 'statistamicro']],
      jp: [
        EARLIER,
        [1970, 'rare', '約 2% 的家庭有。', 'jpdurable'],
        [1987, 'common', '過半數家庭有。', 'jpdurable'],
      ],
      cn: [EARLIER, [1999, 'rare', '都市每百戶約 12 臺。', 'cnstat2004']],
      us: [
        EARLIER,
        [1975, 'rare', '約 3% 的家庭有。', 'owidus'],
        [1986, 'common', '過半數家庭有。', 'owidus'],
      ],
    },
  },
  {
    id: 'vacuum',
    name: '吸塵器',
    topic: 'home',
    words: ['吸塵'],
    what: '插電的吸塵器。',
    instead: '掃把、撣子，把地毯拿到外面拍打。',
    first: 'uk',
    at: {
      uk: [
        [
          1901,
          'rare',
          '機器大到要用馬車載來，停在門口，用長管子伸進屋裡吸，吸一次很貴。',
          'cbsvacuum cencvacuum',
        ],
      ],
      jp: [
        EARLIER,
        [1961, 'rare', '約一成家庭有。', 'jpdurable'],
        [1968, 'common', '過半數家庭有。', 'jpdurable'],
      ],
      us: [EARLIER, [1948, 'common', '過半數家庭有。', 'owidus']],
    },
  },
  {
    id: 'tap-water',
    name: '自來水',
    topic: 'home',
    words: ['水龍頭', '自來水管', '洗手台', '蓮蓬頭'],
    what: '接到家裡、打開就有水的管線。',
    instead: '水井、河水、公用水龍頭、向挑水的人買水。',
    at: {
      tw: [
        [1896, 'rare', '淡水先有，台北 1909 年動工、1911 年前後完成。', 'tnlwater'],
        [
          1975,
          'common',
          '1945 年普及率只有兩成不到，五、六〇年代約三成；1974 年成立自來水公司。',
          'tnlwater eyhouse',
          'guess',
        ],
      ],
      cn: [[1883, 'rare', '上海楊樹浦水廠開始供水。', 'paperwater']],
    },
  },
  {
    id: 'flush-toilet',
    name: '抽水馬桶',
    topic: 'home',
    words: ['沖馬桶', '沖水馬桶', '坐式馬桶', '馬桶水箱'],
    what: '用水沖掉的馬桶。',
    instead: '茅房、夜壺、糞桶；每天有人來收。',
    at: {
      tw: [EARLIER, [1927, 'rare', '台北的近藤商會裡裝了一座。', 'gvmflush']],
      jp: [
        EARLIER,
        [
          1955,
          'rare',
          '五〇年代只有百分之幾的家庭有沖水的廁所。',
          'toyoflush nagoyaflush',
          'about',
        ],
        [1977, 'common', '坐式馬桶的銷量第一次超過蹲式。', 'toyoflush'],
      ],
      uk: [
        [1775, 'rare', '取得專利；最早的一座是 1596 年做給女王的。', 'smflush naflush'],
        [
          1851,
          'seen',
          '萬國博覽會有付費的公共廁所；維多利亞時代後期，撒土的馬桶還是比較多。',
          'smflush naflush',
        ],
      ],
      us: [
        EARLIER,
        [1890, 'rare', '約一成家庭有。', 'owidus'],
        [1931, 'common', '過半數家庭有。', 'owidus'],
      ],
    },
  },
  {
    id: 'toilet-paper',
    name: '衛生紙',
    topic: 'home',
    words: ['捲筒衛生紙', '廁紙', '面紙'],
    what: '專門做來擦的紙。',
    instead: '舊報紙、草紙、玉米芯、破布、竹片，看地方。',
    at: {
      uk: [[1880, 'rare', '開始有人賣，一張一張的。', 'itotdtp']],
      us: [
        [1857, 'rare', '有人賣一張一張的。', 'itotdtp'],
        [1890, 'seen', '捲筒式的開始流行。', 'itotdtp', 'about'],
      ],
    },
  },
  {
    id: 'toothbrush',
    name: '牙刷牙膏',
    topic: 'home',
    words: ['牙刷', '牙膏', '牙粉', '刷牙'],
    what: '有刷毛的牙刷，和裝在軟管裡的牙膏。',
    instead: '嚼樹枝、用手指或布沾鹽擦牙，漱口。',
    at: {
      uk: [
        EARLIER,
        [1780, 'rare', '倫敦的艾迪斯開始生產牙刷，用動物毛。', 'colgatebrush', 'about'],
      ],
      us: [
        EARLIER,
        [1873, 'seen', '有人賣罐裝的牙膏，1892 年才裝進軟管。', 'colgatebrush'],
        [1938, 'common', '有了尼龍刷毛的牙刷。', 'colgatebrush', 'about'],
      ],
      jp: [
        EARLIER,
        [1896, 'rare', '「獅子」牙粉上市。', 'lionhist'],
        [1914, 'seen', '1911 年有軟管牙膏，這一年推出牙刷。', 'lionhist'],
      ],
    },
  },
  {
    id: 'soap',
    name: '肥皂',
    topic: 'home',
    words: ['香皂', '雪文', '石鹼'],
    what: '塊狀的西式肥皂。',
    instead: '皂角、無患子、米糠、草木灰。',
    at: {
      jp: [
        EARLIER,
        [
          1873,
          'rare',
          '第一家民間的肥皂工廠開張；起初當藥賣，說能防皮膚病和霍亂。',
          'kahakusoap wasedasoap',
        ],
        [1890, 'seen', '「花王」肥皂上市，一塊 12 錢；一般國產的 3、4 錢。', 'shashikao'],
      ],
    },
  },
  {
    id: 'plastic-bag',
    name: '塑膠袋',
    topic: 'home',
    words: ['塑料袋', '購物袋', '垃圾袋'],
    what: '有提把的薄塑膠袋。',
    instead: '紙袋、布包巾、菜籃、草繩綁起來。',
    first: 'eu',
    at: {
      eu: [[1965, 'rare', '瑞典的公司取得專利。', 'unricbag']],
      us: [EARLIER, [1982, 'common', '兩家大型超市開始用塑膠袋代替紙袋。', 'unricbag', 'about']],
    },
  },
  {
    id: 'sewing-machine',
    name: '縫紉機',
    topic: 'home',
    words: ['裁縫車', '針車'],
    what: '家裡踩踏板的或插電的縫紉機。',
    instead: '手縫，或請裁縫。',
    since: [1830, '法國裁縫取得專利，做軍服用；給家裡用的要到 1850 年代。', 'encsewing'],
    at: {
      jp: [EARLIER, [1957, 'common', '約 62% 的家庭有。', 'jpdurable']],
      cn: [EARLIER, [1985, 'common', '都市每百戶約 71 臺。', 'cnstat2001']],
    },
  },
  {
    id: 'washlet',
    name: '免治馬桶',
    topic: 'home',
    words: ['溫水洗淨便座', '溫水馬桶'],
    what: '會噴溫水的馬桶座。',
    instead: '一般的馬桶和衛生紙。',
    at: {
      jp: [
        EARLIER,
        [1992, 'rare', '約 14% 的家庭有。', 'jpdurable'],
        [2003, 'common', '過半數家庭有。', 'jpdurable'],
      ],
    },
  },
  {
    id: 'central-heating',
    name: '中央暖氣',
    topic: 'home',
    words: ['暖氣', '暖氣片'],
    what: '整棟房子一起暖的暖氣。',
    instead: '壁爐、煤爐、火盆、熱水袋。英國的老房子只有生火的那一間暖。',
    at: {
      uk: [
        EARLIER,
        [1972, 'seen', '約 37% 的家庭有。', 'onsglf'],
        [1981, 'common', '約 59% 的家庭有。', 'onsglf'],
      ],
    },
  },
];
