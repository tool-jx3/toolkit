import { EARLIER, type Item } from './types';

export const FOOD: readonly Item[] = [
  {
    id: 'potato',
    name: '馬鈴薯',
    topic: 'food',
    words: ['洋芋', '土豆', '薯條', '洋芋片', '馬鈴薯泥'],
    what: '原產南美洲的馬鈴薯。中世紀歐洲風的故事常寫錯。',
    instead: '麵包、燕麥粥、豆子、蕪菁。',
    at: {
      eu: [
        [1570, 'rare', '從南美洲帶到西班牙。', 'potatofao', 'about'],
        [
          1780,
          'common',
          '十八世紀到十九世紀中成為許多地方的主食。',
          'potatofao potatoenv',
          'about',
        ],
      ],
      uk: [
        [1590, 'rare', '傳到英倫三島，十七世紀初愛爾蘭開始種。', 'potatofao', 'about'],
        [
          1780,
          'common',
          '十八、十九世紀成為主食，愛爾蘭尤其依賴它。',
          'potatofao potatoenv',
          'about',
        ],
      ],
    },
  },
  {
    id: 'tomato',
    name: '番茄',
    topic: 'food',
    words: ['蕃茄', '西紅柿', '番茄醬', '番茄汁'],
    what: '原產美洲的番茄。',
    instead: '醋、柑橘、梅子，看料理要酸味還是紅色。',
    at: {
      eu: [[1548, 'rare', '義大利最早的紀錄，起初當觀賞植物。', 'ittomato uvmtomato', 'about']],
      us: [
        EARLIER,
        [1850, 'common', '十九世紀中以前很多人以為有毒。', 'uvmtomato babbeltomato', 'about'],
      ],
      jp: [
        [1650, 'rare', '江戶時代前期傳入，種來看的。', 'jptomato jptomato2', 'about'],
        [1910, 'seen', '明治後期開始當蔬菜吃，戰後才成為主流。', 'jptomato jptomato2', 'about'],
      ],
      tw: [
        [1650, 'rare', '荷蘭時代傳入，種來看的。', 'twtomato', 'about'],
        [1910, 'seen', '日治時期才開始當食物。', 'twtomato', 'guess'],
      ],
    },
  },
  {
    id: 'cabbage',
    name: '高麗菜',
    topic: 'food',
    words: ['甘藍', '包心菜', '捲心菜'],
    what: '葉子包成球的高麗菜。',
    instead: '芥菜、蘿蔔、白菜一類的青菜。',
    at: {
      tw: [
        EARLIER,
        [1764, 'seen', '清代方志上已經有記載。', 'twcabbage'],
        [1933, 'common', '日本時代引進改良品種。', 'twcabbage', 'about'],
      ],
      jp: [
        [1750, 'rare', '江戶時代種來觀賞。', 'jpcabbage', 'about'],
        [1920, 'common', '明治後期到昭和初年成為常吃的蔬菜。', 'jpcabbage', 'about'],
      ],
    },
  },
  {
    id: 'corn-sweet-potato',
    name: '玉米和地瓜',
    topic: 'food',
    words: ['玉米', '玉蜀黍', '番薯', '地瓜', '甘薯', '烤地瓜'],
    what: '原產美洲的雜糧，明代後期才傳到中國。古裝劇常寫錯。',
    instead: '小米、高粱、芋頭、山藥。',
    at: {
      cn: [
        [1576, 'rare', '萬曆年間由雲南、廣東、福建幾條路線傳入。', 'cncrop cncrop2', 'about'],
        [1740, 'common', '清代 1730、40 年代起推廣到各地。', 'cncrop cncrop2', 'about'],
      ],
    },
  },
  {
    id: 'chili',
    name: '辣椒',
    topic: 'food',
    words: ['辣油', '辣椒醬', '唐辛子', '七味粉'],
    what: '原產美洲的辣椒。胡椒、花椒、薑、芥末是另外的東西。',
    instead: '胡椒、花椒、薑、山葵、芥末。',
    at: {
      jp: [
        [1560, 'rare', '十六世紀中後期傳入。', 'jpchili', 'about'],
        [1625, 'seen', '江戶開始賣七味粉。', 'jpchili'],
      ],
    },
  },
  {
    id: 'tea-uk',
    name: '英式紅茶',
    topic: 'food',
    words: ['紅茶', '下午茶', '奶茶'],
    what: '歐洲人喝的茶。日本、中國、台灣自己的茶不在這裡。',
    instead: '淡啤酒、麥酒、葡萄酒。',
    at: {
      uk: [
        [1657, 'rare', '倫敦的咖啡館開始賣茶，貴得只有有錢人喝得起。', 'fitztea londontea'],
        [1784, 'common', '茶稅從 119% 降到 12.5%，連鄉下農人一天也喝兩次。', 'bostontea', 'about'],
      ],
    },
  },
  {
    id: 'coffee',
    name: '咖啡店',
    topic: 'food',
    words: ['咖啡', '咖啡館', '咖啡廳', '喫茶店', '手沖咖啡'],
    what: '坐下來喝咖啡的店。',
    instead: '茶館、茶屋、酒館。',
    at: {
      tw: [
        EARLIER,
        [1908, 'rare', '西門紅樓裡的咖啡店，是有紀錄最早的幾家之一。', 'twcoffee twcoffee2'],
        [
          1931,
          'seen',
          '1920 年代後期到三〇年代台北出現咖啡店風潮，這一年「維特」開幕。',
          'twcoffee twcoffee2',
        ],
      ],
      jp: [
        [
          1888,
          'rare',
          '東京上野開了「可否茶館」；1640 年代長崎出島的荷蘭人就在喝。',
          'jpcoffee jpcoffee2',
        ],
        [1911, 'common', '銀座開了好幾家咖啡館。', 'jpcoffee jpcoffee2', 'about'],
      ],
      uk: [
        [1652, 'rare', '倫敦第一家咖啡館開張。', 'coffeelon'],
        [1663, 'common', '倫敦有 83 家，1708 年有五、六百家。', 'coffeelon'],
      ],
      eu: [EARLIER, [1686, 'seen', '巴黎的「普羅可布」開張。', 'coffeedel coffeelon']],
    },
  },
  {
    id: 'cola',
    name: '可樂',
    topic: 'food',
    words: ['可口可樂', '汽水罐'],
    what: '瓶裝或罐裝的可樂。',
    instead: '檸檬水、彈珠汽水、沙士、薑汁汽水，看地方挑一種。',
    first: 'us',
    at: {
      cn: [
        [1927, 'rare', '開始在上海賣。', 'huxiucoke'],
        [1949, 'gone', '公司撤離，三個裝瓶廠改做國產汽水。', 'huxiucoke'],
        [1979, 'rare', '1 月，第一批瓶裝可樂從香港運到北京。', 'huxiucoke toutiaocoke'],
      ],
      tw: [EARLIER, [1968, 'seen', '可口可樂 7 月在台灣上市。', 'coketw']],
      jp: [EARLIER, [1957, 'seen', '這一年開始在日本生產販賣。', 'cokejp cokejp2']],
      uk: [[1900, 'rare', '有人帶了一罐糖漿到倫敦。', 'cokeintl']],
      us: [[1886, 'rare', '亞特蘭大的藥房開始賣，是現場調的一杯飲料。', 'cokejp cokeintl']],
    },
  },
  {
    id: 'instant-noodles',
    name: '泡麵',
    topic: 'food',
    words: ['速食麵', '方便麵', '杯麵', '即食麵', '生力麵'],
    what: '泡熱水就能吃的麵。',
    instead: '麵攤的切仔麵、飯糰、乾糧、罐頭。',
    first: 'jp',
    at: {
      cn: [EARLIER, [1970, 'rare', '上海益民四廠開始生產。', 'qianzhannoodle kr36noodle']],
      tw: [[1967, 'seen', '「生力麵」上市。', 'noodletw']],
      jp: [[1958, 'seen', '第一種袋裝泡麵上市。', 'noodletw']],
    },
  },
  {
    id: 'bubble-tea',
    name: '珍珠奶茶',
    topic: 'food',
    words: ['珍奶', '波霸奶茶', '手搖飲', '泡沫紅茶'],
    what: '加粉圓的奶茶。',
    instead: '青草茶、冬瓜茶、紅茶冰。',
    first: 'tw',
    at: {
      tw: [
        [
          1987,
          'rare',
          '1986 到 1988 年之間，台南和台中的店各自說是自己發明的。',
          'bubbletea bubbletea2',
          'about',
        ],
      ],
    },
  },
  {
    id: 'canned-food',
    name: '罐頭',
    topic: 'food',
    words: ['罐頭食品', '開罐器'],
    what: '金屬罐裝的食物。早期的罐子要用鑿子敲開。',
    instead: '醃肉、鹹魚、乾糧、硬餅乾。',
    first: 'uk',
    at: {
      uk: [[1813, 'rare', '供應海軍。', 'cancan canenc', 'about']],
      us: [
        EARLIER,
        [1858, 'rare', '這一年前後才有人發明開罐器。', 'canopener', 'about'],
        [1865, 'common', '南北戰爭的士兵吃慣了，戰後開始流行。', 'canenc canopener', 'about'],
      ],
      jp: [
        [1877, 'rare', '北海道石狩設了工廠；1871 年長崎先試做過。', 'jpcan jpcan2'],
        [1905, 'seen', '日俄戰爭的軍需讓產量大增。', 'jpcan jpcan2', 'about'],
      ],
    },
  },
  {
    id: 'chocolate',
    name: '巧克力',
    topic: 'food',
    words: ['朱古力', '巧克力棒', '熱可可'],
    what: '一開始是喝的，塊狀、可以直接吃的在十九世紀中才有。',
    instead: '糖果、蜜餞、羊羹；歐洲人喝熱巧克力。',
    at: {
      uk: [
        [1657, 'rare', '倫敦開始賣喝的巧克力。', 'bristolchoc'],
        [1847, 'seen', '布里斯托的公司做出能吃的巧克力塊。', 'bristolchoc chochist'],
        [1905, 'common', '牛奶巧克力上市。', 'chochist', 'about'],
      ],
      jp: [
        [1878, 'rare', '東京的點心店風月堂開始賣。', 'jpchoc jpchoc2'],
        [1918, 'seen', '森永從可可豆開始自己生產。', 'jpchoc jpchoc2'],
      ],
    },
  },
  {
    id: 'ice-cream',
    name: '冰淇淋',
    topic: 'food',
    words: ['霜淇淋', '冰棒', '雪糕'],
    what: '加了乳品的冰淇淋。',
    instead: '刨冰、冰鎮的水果和飲料；沒有冰箱時，夏天的冰很貴。',
    at: {
      uk: [
        [1671, 'rare', '國王的宴席上出現，1718 年有人把做法寫進食譜。', 'icelondon'],
        [
          1860,
          'common',
          '1850 年以後街上有人叫賣，賣的多半是義大利人。',
          'icelondon icegene',
          'about',
        ],
      ],
      jp: [[1869, 'rare', '橫濱開始賣。', 'jpice']],
    },
  },
  {
    id: 'yoshoku',
    name: '咖哩飯和炸豬排',
    topic: 'food',
    words: ['咖哩飯', '咖哩', '炸豬排', '豬排飯', '蛋包飯', '洋食', '紅豆麵包'],
    what: '日本化的西式料理。',
    instead: '烤魚、天婦羅、蕎麥麵、味噌湯配飯。',
    at: {
      jp: [
        [1872, 'rare', '食譜書上有了咖哩的做法；紅豆麵包 1874 年上市。', 'jpcurry jpanpan'],
        [1899, 'seen', '銀座的洋食店做出炸豬排。', 'jptonkatsu'],
      ],
    },
  },
  {
    id: 'beer',
    name: '啤酒',
    topic: 'food',
    words: ['生啤酒', '啤酒屋', '啤酒瓶'],
    what: '東亞的西式啤酒。歐洲人從古代就在喝。',
    instead: '米酒、清酒、燒酎、黃酒。',
    at: {
      cn: [EARLIER, [1900, 'rare', '俄國商人在哈爾濱開了第一家啤酒廠。', 'yicaibeer']],
      tw: [
        EARLIER,
        [1920, 'rare', '台北的高砂麥酒開始出產，是當時唯一的啤酒廠。', 'ptsbeer spectralbeer'],
      ],
      jp: [
        EARLIER,
        [1870, 'rare', '美國人在橫濱開了釀酒廠。', 'kahakubeer'],
        [
          1900,
          'common',
          '前一年銀座開了第一家啤酒屋，這一年國產品牌超過一百種。',
          'kahakubeer gendaibeer',
          'about',
        ],
      ],
    },
  },
  {
    id: 'msg',
    name: '味精',
    topic: 'food',
    words: ['味素', '味之素', '鮮味粉'],
    what: '白色粉末的鮮味調味料。',
    instead: '昆布、柴魚、香菇、豬骨熬高湯。',
    first: 'jp',
    at: {
      cn: [
        EARLIER,
        [1923, 'seen', '吳蘊初在上海開廠做「佛手牌」；之前賣的是從日本來的味之素。', 'jiemianmsg'],
      ],
      jp: [[1909, 'rare', '「味之素」5 月上市，前一年取得專利。', 'ajinomoto ndlumami']],
    },
  },
  {
    id: 'fast-food',
    name: '麥當勞',
    topic: 'food',
    words: ['速食店', '漢堡店', '漢堡', '得來速', '得來速車道'],
    what: '連鎖的漢堡速食店。',
    instead: '小吃攤、食堂、冰果室。',
    first: 'us',
    at: {
      us: [
        [
          1940,
          'rare',
          '麥當勞兄弟在加州聖伯納迪諾開店，1948 年改成自己到窗口點餐、很快就好的樣子。',
          'pbsmcd',
        ],
      ],
      cn: [[1990, 'rare', '10 月 8 日在深圳開了第一家。', 'szmcd']],
      tw: [[1984, 'rare', '1 月 28 日在台北民生東路開了第一家。', 'mcdtw']],
      jp: [[1971, 'rare', '7 月 20 日在銀座三越一樓開了第一家。', 'mcdjp']],
      uk: [[1974, 'rare', '10 月在倫敦的伍利奇開了第一家。', 'mcduk']],
    },
  },
  {
    id: 'cigarette',
    name: '紙菸',
    topic: 'food',
    words: ['香菸', '香煙', '菸蒂', '煙蒂', '捲菸', '菸盒'],
    what: '用紙捲好、整包賣的菸。',
    instead: '菸斗、水菸、嚼菸、鼻菸、雪茄；日本是用細長的菸管抽菸絲。',
    at: {
      cn: [EARLIER, [1902, 'seen', '英美菸公司開始大量推銷機器做的紙菸。', 'wsucig']],
      uk: [
        [
          1856,
          'rare',
          '士兵在克里米亞戰爭中學會，回國後有人開工廠。',
          'histcoopcig enccig',
          'about',
        ],
      ],
      us: [EARLIER, [1881, 'seen', '捲菸機取得專利，後來一天能捲十二萬根。', 'histcoopcig enccig']],
      jp: [
        EARLIER,
        [1894, 'seen', '國內已經有好幾家在做紙菸，1904 年改成政府專賣。', 'tabashio', 'about'],
      ],
    },
  },
];
