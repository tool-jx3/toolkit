import { EARLIER, type Item } from './types';

export const ARMS: readonly Item[] = [
  {
    id: 'matchlock',
    name: '火繩槍',
    topic: 'arms',
    words: ['鐵炮', '鳥銃', '火槍', '種子島銃'],
    what: '用點著的火繩發射的槍，一次一發，下雨就不好用。',
    instead: '弓箭、弩、長槍。',
    after: '燧發槍，再來是用雷管的槍。',
    at: {
      jp: [
        [1543, 'rare', '葡萄牙人在種子島傳入。', 'jpgun jpgun2'],
        [1575, 'common', '長篠之戰大量使用；1550 年前後就在各地仿造。', 'jpgun jpgun2'],
      ],
      eu: [
        [1450, 'rare', '十五世紀出現。', 'matchlock', 'about'],
        [1680, 'gone', '十七世紀後半被燧發槍取代。', 'matchlock', 'about'],
      ],
    },
  },
  {
    id: 'revolver',
    name: '左輪手槍',
    topic: 'arms',
    words: ['左輪', '轉輪手槍'],
    what: '彈筒會轉、能連開五、六發的手槍。',
    instead: '一次一發的燧發手槍，或一把刀。',
    first: 'us',
    at: {
      uk: [[1836, 'rare', '柯爾在英國和美國取得專利。', 'colt']],
      us: [
        [1836, 'rare', '柯爾取得專利，起初賣得不好。', 'colt'],
        [1861, 'common', '1855 年開了大工廠，南北戰爭時大量供應軍隊。', 'colttimeline', 'about'],
      ],
    },
  },
  {
    id: 'semi-auto-pistol',
    name: '自動手槍',
    topic: 'arms',
    words: ['半自動手槍', '彈匣', '滑套', '毛瑟槍', '駁殼槍', '手槍上膛'],
    what: '子彈裝在彈匣裡、打一發自動上下一發的手槍。',
    instead: '左輪手槍。',
    first: 'eu',
    at: { eu: [[1893, 'rare', '德國的博查特手槍上市，1896 年有了毛瑟 C96。', 'semiauto pbsgun']] },
  },
  {
    id: 'submachine-gun',
    name: '衝鋒槍',
    topic: 'arms',
    words: ['湯普森衝鋒槍', '湯米槍', '芝加哥打字機', '機關槍掃射'],
    what: '一個人就能拿著連發的槍。',
    instead: '左輪手槍、霰彈槍。',
    since: [1918, '德國的 MP18 在第一次世界大戰末期開始使用。', 'simp18 ironcrossmp18'],
    at: {
      us: [
        [1921, 'rare', '湯普森衝鋒槍公開販賣，200 美元一把，買的人不多。', 'thompson'],
        [1929, 'seen', '情人節大屠殺讓它出名；1934 年起買賣要登記、繳重稅。', 'thompson thompson2'],
      ],
    },
  },
  {
    id: 'silencer',
    name: '滅音器',
    topic: 'arms',
    words: ['消音器', '消音手槍'],
    what: '裝在槍口降低聲音的管子。實際上還是聽得到，不會像電影那樣只有「咻」一聲。',
    instead: '用枕頭、厚布包住，或挑有鞭炮、雷聲的時候。',
    first: 'us',
    at: {
      us: [
        [1909, 'rare', '五金行就買得到，5 美元一個。', 'silencergd silencerga'],
        [1934, 'seen', '聯邦法律課 200 美元的稅；1930 年廠商已經停產。', 'silencergd'],
      ],
    },
  },
  {
    id: 'grenade',
    name: '手榴彈',
    topic: 'arms',
    words: ['手雷', '拔掉插銷'],
    what: '拔掉插銷、幾秒後爆炸的手榴彈。',
    instead: '點引信的火藥罐、炸藥棒。',
    at: {
      uk: [
        EARLIER,
        [1915, 'common', '米爾斯手榴彈大量配給軍隊；之前的常炸到自己人。', 'spartmills rmrmills'],
      ],
    },
  },
  {
    id: 'dynamite',
    name: '炸藥',
    topic: 'arms',
    words: ['炸彈', '定時炸彈', '雷管'],
    what: '諾貝爾的矽藻土炸藥，要用雷管引爆。',
    instead: '黑火藥，威力小很多、煙很大。',
    first: 'eu',
    at: { eu: [[1867, 'rare', '諾貝爾取得專利，礦場和工地很快就採用。', 'dynamite dynamitehall']] },
  },
  {
    id: 'tear-gas',
    name: '催淚瓦斯',
    topic: 'arms',
    words: ['催淚彈', '瓦斯彈'],
    what: '警察用來驅散人群的瓦斯。',
    instead: '警棍、騎警、消防水柱。',
    at: { us: [EARLIER, [1923, 'seen', '年底有六百多個城市的警察配備。', 'teargas teargas2']] },
  },
  {
    id: 'taser',
    name: '電擊槍',
    topic: 'arms',
    words: ['電擊棒', '泰瑟槍'],
    what: '射出電極讓人動不了的槍。',
    instead: '警棍、手銬、幾個人一起壓制。',
    first: 'us',
    at: { us: [[1974, 'rare', '第一代問世，1994 年才有警察常用的款式。', 'taser']] },
  },
  {
    id: 'bulletproof-vest',
    name: '防彈背心',
    topic: 'arms',
    words: ['防彈衣'],
    what: '穿在衣服裡面、用合成纖維織的輕便背心。',
    instead: '鐵板、厚重的尼龍背心，擋得住碎片，擋不住子彈。',
    first: 'us',
    at: {
      us: [
        [
          1975,
          'rare',
          '夏天發了 5,000 件給警察試穿，12 月第一次救了人命。',
          'policechiefvest ojpvest',
        ],
      ],
    },
  },
];
