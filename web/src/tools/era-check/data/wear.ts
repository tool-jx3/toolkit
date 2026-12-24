import { EARLIER, type Item } from './types';

export const WEAR: readonly Item[] = [
  {
    id: 'glasses',
    name: '眼鏡',
    topic: 'wear',
    words: ['老花眼鏡', '近視眼鏡', '鏡片', '眼鏡框'],
    what: '戴在鼻樑上的眼鏡。掛在耳朵上的鏡腳更晚才有。',
    instead: '瞇著眼看、請別人念；有錢人用放大鏡。',
    first: 'eu',
    at: {
      eu: [[1286, 'rare', '在義大利發明。', 'encglasses jpglasses', 'about']],
      jp: [
        [1551, 'rare', '傳教士沙勿略送給諸侯大內義隆，是有紀錄最早的一副。', 'jpglasses'],
        [1700, 'seen', '江戶時代有專門賣眼鏡的店。', 'wasedaglasses', 'guess'],
      ],
    },
  },
  {
    id: 'umbrella',
    name: '洋傘',
    topic: 'wear',
    words: ['雨傘', '折傘', '陽傘', '長柄傘'],
    what: '金屬骨架、布面的傘。油紙傘不算。',
    instead: '油紙傘、斗笠、蓑衣。',
    at: {
      uk: [
        EARLIER,
        [1750, 'rare', '漢威在倫敦撐傘，被路人嘲笑；之前只有女人用。', 'atlasumbrella', 'about'],
      ],
      jp: [
        EARLIER,
        [
          1854,
          'rare',
          '培里的船隊帶來洋傘，大家才注意到。1804 年長崎有過一把。',
          'jpokasa zatsukasa',
        ],
        [1880, 'seen', '明治初年是配和服的高級品，後來東京的工匠開始自己做。', 'jpokasa', 'guess'],
      ],
    },
  },
  {
    id: 'western-dress',
    name: '女性穿洋裝',
    topic: 'wear',
    words: ['洋裝', '連身裙', '摩登女郎'],
    what: '街上一般女性平常穿的西式衣服。男性早很多。',
    instead: '和服；1920 年代的「摩登女郎」其實多半是和服配西式的小東西。',
    at: {
      jp: [
        EARLIER,
        [1883, 'rare', '鹿鳴館時代，上流社會的女性在舞會上穿。', 'mejirodress', 'about'],
        [
          1930,
          'seen',
          '1920、30 年代在都市慢慢傳開，但多數女性還是穿和服。',
          'telemaildress',
          'about',
        ],
      ],
    },
  },
  {
    id: 'qipao',
    name: '旗袍',
    topic: 'wear',
    words: ['長衫', '改良旗袍'],
    what: '貼身、開衩的旗袍。清代旗人的長袍是寬鬆的。',
    instead: '上衣下裙或上衣下褲的襖裙。',
    at: {
      cn: [
        [1921, 'rare', '女學生先開始穿，報紙上出現這個名稱。', 'polyuqipao', 'about'],
        [1929, 'common', '政府定為女子禮服，三〇年代變得貼身。', 'polyuqipao rudnqipao'],
      ],
    },
  },
  {
    id: 'zipper',
    name: '拉鍊',
    topic: 'wear',
    words: ['拉開拉鍊', '拉上拉鍊'],
    what: '衣服和包包上的拉鍊。',
    instead: '鈕釦、鉤子、綁帶。',
    first: 'us',
    at: {
      us: [
        [1893, 'rare', '「鎖扣」取得專利，用在靴子上，不好用。', 'lemelsonjudson'],
        [
          1913,
          'rare',
          '改良成現在的樣子，1923 年膠鞋公司把它叫 zipper。',
          'hagleyzip lemelsonjudson',
        ],
        [1935, 'common', '三〇年代中期連時裝也用拉鍊。', 'lemelsonjudson', 'about'],
      ],
    },
  },
  {
    id: 'jeans',
    name: '牛仔褲',
    topic: 'wear',
    words: ['丹寧褲', '牛仔外套'],
    what: '口袋打鉚釘的藍色丹寧褲。',
    instead: '棉布或羊毛的工作褲、西裝褲、工裝。',
    first: 'us',
    at: {
      us: [[1873, 'rare', '5 月取得鉚釘專利，是工人穿的褲子。', 'historyjeans']],
      jp: [
        EARLIER,
        [1965, 'seen', '4 月岡山兒島做出第一批國產牛仔褲；之前只有進口貨。', 'nipponjeans'],
      ],
    },
  },
  {
    id: 'nylon',
    name: '尼龍絲襪',
    topic: 'wear',
    words: ['絲襪', '尼龍襪', '玻璃絲襪', '褲襪'],
    what: '尼龍做的透明長襪。',
    instead: '真絲、棉、羊毛的長襪；戰時買不到，有人在腿上畫線假裝。',
    first: 'us',
    at: {
      uk: [EARLIER, [1946, 'rare', '工廠已經開始做，到 10 月都還沒鋪到店裡。', 'hansardnylon']],
      us: [
        [1939, 'rare', '10 月在德拉瓦州試賣，四千雙三小時賣完。', 'smithnylon'],
        [
          1940,
          'common',
          '5 月全國開賣，四百萬雙幾天就賣完；1942 年起因為戰爭停產。',
          'smithnylon',
          'about',
        ],
      ],
    },
  },
  {
    id: 'bra',
    name: '胸罩',
    topic: 'wear',
    words: ['內衣肩帶', '文胸'],
    what: '分開托住的現代胸罩。',
    instead: '束腹、襯裙；東亞是肚兜或裹布。',
    first: 'us',
    at: {
      us: [
        [1914, 'rare', '11 月取得專利，用兩條手帕和緞帶做的。', 'timebra lemelsonjacob'],
        [1918, 'seen', '第一次世界大戰期間，束腹愈來愈少人穿。', 'doughboybra', 'about'],
      ],
    },
  },
  {
    id: 'miniskirt',
    name: '迷你裙',
    topic: 'wear',
    words: ['短裙', '超短裙'],
    what: '裙襬在膝蓋以上一大截的裙子。',
    instead: '蓋過膝蓋的裙子。',
    first: 'uk',
    at: {
      uk: [
        [1966, 'common', '裙子從 1960 年前後慢慢變短，這時才真的很短。', 'strandquant', 'about'],
      ],
    },
  },
  {
    id: 'wristwatch',
    name: '手錶',
    topic: 'wear',
    words: ['腕錶', '看錶', '錶帶'],
    what: '戴在手腕上的錶。',
    instead: '懷錶（用鍊子掛在背心上）、教堂或寺廟的鐘聲。',
    at: {
      jp: [EARLIER, [1913, 'rare', '精工做出第一支國產手錶「Laurel」。', 'seikolaurel']],
      uk: [
        EARLIER,
        [
          1916,
          'seen',
          '第一次世界大戰的壕溝裡掏懷錶不方便，士兵改戴手錶。',
          'warhistorywatch',
          'about',
        ],
      ],
      us: [
        EARLIER,
        [1916, 'seen', '戰爭期間好幾家錶廠替軍隊生產手錶。', 'warhistorywatch', 'about'],
      ],
    },
  },
];
