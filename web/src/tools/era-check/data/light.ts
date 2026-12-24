import { EARLIER, type Item } from './types';

export const LIGHT: readonly Item[] = [
  {
    id: 'match',
    name: '火柴',
    topic: 'light',
    words: ['番仔火', '洋火', '自來火', '柴盒', '擦亮火柴'],
    what: '摩擦就會點著的火柴。',
    instead: '打火石和火鐮：火花落在火絨上，再用沾硫磺的薄木片引火。平常會留著火種。',
    first: 'uk',
    at: {
      tw: [
        EARLIER,
        [
          1938,
          'common',
          '台中開了第一家火柴廠；之前用的幾乎都是日本貨，1942 年改成專賣。',
          'tcmatch twmatchthesis',
          'about',
        ],
        [1991, 'gone', '民國八十年代被打火機取代。', 'tcmatch', 'about'],
      ],
      jp: [
        EARLIER,
        [
          1875,
          'rare',
          '清水誠在東京試做出第一批國產火柴，在這之前只有舶來品。',
          'matchjp kanazawa',
        ],
        [
          1880,
          'common',
          '明治十年代各地開了許多火柴工廠，也開始外銷中國。',
          'kanazawa matchjp',
          'about',
        ],
      ],
      cn: [[1865, 'seen', '第一批進口火柴，叫「洋火」。', 'hkustmatch']],
      uk: [
        [1827, 'rare', '英國藥劑師沃克賣出第一盒摩擦火柴。', 'naturewalker tfdmatch'],
        [1830, 'common', '別家仿做的「路西法」火柴開始流行。', 'techreviewmatch', 'about'],
      ],
    },
  },
  {
    id: 'lighter',
    name: '打火機',
    topic: 'light',
    words: ['點菸器'],
    what: '放得進口袋的打火機。',
    instead: '火柴；更早用打火石和火鐮。',
    first: 'eu',
    at: {
      eu: [
        [1823, 'rare', '德國化學家做出靠氫氣點火的桌上型點火器，體積大又危險。', 'holtslighter'],
        [
          1903,
          'seen',
          '打火石合金取得專利，之後才有口袋大小的打火機，二、三十年間愈來愈流行。',
          'holtslighter lovelighter',
        ],
      ],
      us: [
        EARLIER,
        [1913, 'rare', '早期的口袋打火機上市。', 'lovelighter', 'about'],
        [
          1932,
          'seen',
          'Zippo 上市；第二次世界大戰時美軍人手一個，名氣更大。',
          'iconzippo lovelighter',
        ],
      ],
    },
  },
  {
    id: 'oil-lamp',
    name: '煤油燈',
    topic: 'light',
    words: ['石油燈', '番仔油燈', '洋油燈', '洋燈'],
    what: '燒煤油、有玻璃燈罩的燈，不是燒菜油、花生油的油燈。',
    instead: '油燈（菜油、花生油、鯨油）、蠟燭、燈籠；日本用行燈。',
    after: '電燈。',
    at: {
      tw: [
        [
          1860,
          'seen',
          '開港通商後煤油大量進口，俗稱番仔油，壓縮了點燈用的花生油市場。',
          'nccuoil dalamp',
          'about',
        ],
      ],
      jp: [
        [1859, 'rare', '開港後從外國進口。', 'shinagawalight keiholamp', 'about'],
        [1873, 'common', '明治五、六年起一般家庭也開始用。', 'shinagawalight keiholamp', 'about'],
        [
          1920,
          'gone',
          '大正時期電燈普及，日常很少再用；沒牽電線的鄉下用到昭和初年。',
          'keiholamp tottorilamp',
          'about',
        ],
      ],
      us: [
        [1850, 'rare', '玻璃和陶瓷廠開始生產煤油燈。', 'londonlamps', 'about'],
        [1860, 'common', '1850 年代末以後走進一般家庭。', 'canencylight londonlamps', 'about'],
        [
          1925,
          'gone',
          '都市改用電燈；鄉下一直點到 1920、30 年代牽電線為止。',
          'londonlamps owidus',
          'about',
        ],
      ],
    },
  },
  {
    id: 'gas-lamp',
    name: '煤氣路燈',
    topic: 'light',
    words: ['瓦斯燈', '煤氣燈', '點燈人', '點燈夫'],
    what: '街上靠煤氣管線供氣的路燈。',
    instead: '提燈籠或火把走夜路；街上只有店家和住戶門口掛的油燈。',
    after: '電燈做的路燈。',
    first: 'uk',
    at: {
      jp: [[1872, 'rare', '橫濱馬車道點亮第一批煤氣燈。', 'enechomeiji yokohamagas']],
      cn: [
        [1865, 'rare', '上海煤氣廠 11 月供氣，南京路和外灘的煤氣路燈取代油燈。', 'ifenggas'],
        [1882, 'seen', '公共租界開始有電燈，煤氣燈和電燈並行。', 'sinicalight', 'about'],
      ],
      uk: [[1807, 'rare', '倫敦帕爾摩街示範點亮煤氣路燈。', 'criticgas']],
      eu: [
        EARLIER,
        [1840, 'common', '巴黎到 1840 年代才普遍接受煤氣燈。', 'pursuitpower', 'about'],
      ],
      us: [[1816, 'rare', '巴爾的摩先在博物館展示，接著成立美國第一家煤氣燈公司。', 'criticgas']],
    },
  },
  {
    id: 'electric-light',
    name: '電燈',
    topic: 'light',
    words: ['燈泡', '電燈泡', '日光燈', '開燈', '關燈', '電燈開關'],
    what: '家裡、店裡的電燈。',
    instead: '煤油燈、蠟燭、油燈；大城市的街上和有錢人家可能是煤氣燈。',
    at: {
      tw: [
        [1888, 'rare', '劉銘傳在台北城內點燈，因為燒煤太貴，一個多月就停了。', 'xindianhydro'],
        [1905, 'rare', '龜山發電所完工，開始供應台北市街用電。', 'xindianhydro'],
        [
          1960,
          'common',
          '日治後期約三成半到四成的家庭有電燈，戰後才逐漸家家都有。',
          'taipower100',
          'guess',
        ],
      ],
      jp: [
        [1887, 'rare', '東京開始供電給一般用戶。', 'enechomeiji'],
        [
          1912,
          'common',
          '明治四十年前後開始普及，大正時期多數都市家庭有電燈，1935 年十戶有九戶。',
          'shinagawalight tcmitlight jaslight',
          'about',
        ],
      ],
      cn: [[1882, 'rare', '上海公共租界有了電氣公司和電燈照明。', 'sinicalight', 'about']],
      uk: [
        EARLIER,
        [1919, 'rare', '只有不到 6% 的家庭牽了電線。', 'smgelec modaelec'],
        [
          1938,
          'common',
          '大約三分之二的家庭有電；1932 年約三成。',
          'smgelec modaelec bmthtimeline',
          'about',
        ],
      ],
      us: [
        [1882, 'rare', '愛迪生的電廠在紐約開始供電。', 'edison1882'],
        [1925, 'common', '過半數家庭有電；1908 年只有一成。', 'owidus'],
      ],
    },
  },
  {
    id: 'flashlight',
    name: '手電筒',
    topic: 'light',
    words: ['手電', '懷中電燈', '電筒'],
    what: '裝乾電池的手持電燈。',
    instead: '提煤油燈、馬燈或燈籠；近處用蠟燭、火柴。',
    first: 'us',
    at: {
      jp: [
        EARLIER,
        [
          1923,
          'seen',
          '松下做出電池能用 30 小時以上的腳踏車燈，當時一般只能用兩三個小時。',
          'panabullet',
        ],
        [
          1927,
          'common',
          '「National」角型燈大賣，1931 年前後一年賣出 600 萬個以上。',
          'panabullet',
          'about',
        ],
      ],
      us: [
        [
          1899,
          'rare',
          '第一批手電筒，光一閃就沒了，所以叫 flashlight。',
          'cooperflash energizerflash',
        ],
        [
          1910,
          'common',
          '換成鎢絲燈泡和比較好的電池，成了家家用得到的工具。',
          'cooperflash energizerflash',
          'about',
        ],
      ],
    },
  },
];
