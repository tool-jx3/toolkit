import { EARLIER, type Item } from './types';

export const MEDIA: readonly Item[] = [
  {
    id: 'photo-studio',
    name: '照片（照相館）',
    topic: 'media',
    words: ['照片', '相片', '照相館', '寫真館', '合照', '遺照', '黑白照', '攝影師'],
    what: '到照相館拍的照片。早期要坐著不動好一陣子。',
    instead: '請畫師畫肖像、剪影；證物用素描。',
    first: 'eu',
    at: {
      tw: [
        EARLIER,
        [1871, 'rare', '英國攝影師湯姆生來台灣拍照。', 'yamphoto'],
        [1901, 'seen', '台中林寫真館開業；日治時期各地寫真館愈來愈多。', 'nownewsphoto twthomson'],
      ],
      jp: [
        [1848, 'rare', '銀版照相器材由荷蘭船運到長崎。', 'nagasakiphoto bunkaphoto'],
        [
          1862,
          'rare',
          '上野彥馬在長崎、下岡蓮杖在橫濱先後開設照相館。',
          'nagasakiphoto uenohikoma',
        ],
      ],
      uk: [
        [
          1841,
          'rare',
          '3 月倫敦開了第一家對外營業的照相館，設在屋頂的玻璃屋裡。',
          'ukstudio npgbeard',
        ],
      ],
      us: [
        [1839, 'rare', '銀版攝影在法國公布，同年傳到美國。', 'uvmphoto pbseastman'],
        [1850, 'common', '幾乎每個城鎮都有照相館，窮人富人都去拍。', 'uvmphoto', 'about'],
      ],
      eu: [[1839, 'rare', '達蓋爾在巴黎公布銀版攝影。', 'uvmphoto pbseastman']],
    },
  },
  {
    id: 'camera',
    name: '自己拍照的相機',
    topic: 'media',
    words: ['相機', '照相機', '底片', '膠捲', '按下快門', '拍照留念'],
    what: '一般人可以自己拿著拍的底片相機。',
    instead: '到照相館拍，或請攝影師扛著器材來。',
    after: '數位相機和手機。',
    first: 'us',
    at: {
      uk: [
        EARLIER,
        [1900, 'seen', '布朗尼相機一臺 5 先令，很多人都買得起。', 'brownieuk brownieblog'],
      ],
      jp: [EARLIER, [1957, 'common', '三分之一以上的家庭有相機，1962 年過半。', 'jpdurable']],
      cn: [EARLIER, [1985, 'rare', '都市每百戶約 8.5 臺，1990 年約 19 臺。', 'cnstat2001']],
      us: [
        [1888, 'rare', '柯達相機上市，拍完整臺寄回去沖洗。', 'pbseastman uvmphoto'],
        [1900, 'common', '布朗尼相機一臺一美元，拍照成了大家的嗜好。', 'pbseastman'],
      ],
    },
  },
  {
    id: 'polaroid',
    name: '拍立得',
    topic: 'media',
    words: ['拍立得相機', '立可拍'],
    what: '拍完馬上出照片的相機。',
    instead: '底片送沖印，最快也要等上一段時間。',
    first: 'us',
    at: { us: [[1948, 'rare', '寶麗來相機上市，拍完一分鐘看到照片。', 'uvmphoto']] },
  },
  {
    id: 'cinema',
    name: '電影',
    topic: 'media',
    words: ['電影院', '戲院', '活動寫真', '看電影', '影戲', '放映機'],
    what: '在戲院放映的電影。1930 年前後以前都沒有聲音，日本和台灣有辯士在旁邊講解。',
    instead: '看戲、聽說書、皮影戲、幻燈片放映會。',
    first: 'eu',
    at: {
      tw: [
        [1900, 'rare', '台北的十字館第一次公開放映。', 'twfilm'],
        [
          1911,
          'common',
          '1910 年代台北有芳乃亭、世界館兩家固定的電影院，電影成了日常娛樂。',
          'twfilm2 twfilm',
          'about',
        ],
      ],
      jp: [EARLIER, [1903, 'common', '淺草的電氣館成為第一家專門放電影的戲院。', 'jpfilm']],
      cn: [
        [1896, 'rare', '上海徐園放映「西洋影戲」（也有學者認為是 1897 年）。', 'cnfilm'],
        [1908, 'seen', '上海虹口開了中國第一家正式電影院。', 'cnfilm'],
      ],
      uk: [[1896, 'rare', '2 月，倫敦攝政街第一次公開售票放映。', 'regentcinema']],
      eu: [[1895, 'rare', '盧米埃兄弟 12 月在巴黎公開售票放映。', 'lumiere']],
      us: [
        [1896, 'rare', '愛迪生的放映機在紐約首映。', 'sagecinema', 'about'],
        [1905, 'common', '五分錢電影院在各地大量出現。', 'sagecinema'],
      ],
    },
  },
  {
    id: 'talkie',
    name: '有聲電影',
    topic: 'media',
    words: ['有聲片'],
    what: '聽得到演員說話的電影。',
    instead: '默片加字幕，現場有樂隊；日本、台灣有辯士講解。',
    first: 'us',
    at: {
      uk: [
        [
          1928,
          'rare',
          '倫敦的皮卡迪利戲院 9 月底開始放有聲片。',
          'piccadillytalkie spectatortalkie',
        ],
      ],
      jp: [
        EARLIER,
        [1931, 'rare', '第一部正式的有聲片《太太和老婆》上映。', 'jptalkie2'],
        [1936, 'common', '這一年大部分日本片才都有聲音。', 'jptalkie'],
      ],
      us: [
        [1927, 'rare', '《爵士歌手》10 月上映，當時只有幾十家戲院裝了音響。', 'talkie27'],
        [1930, 'common', '大多數主要的戲院都裝好音響設備。', 'indytalkie', 'about'],
      ],
    },
  },
  {
    id: 'phonograph',
    name: '留聲機',
    topic: 'media',
    words: ['唱片', '黑膠', '唱機', '蓄音機', '唱盤'],
    what: '放唱片或圓筒的機器。',
    instead: '現場演奏、唱歌、音樂盒。',
    after: '收音機和錄音帶；黑膠唱片後來又成了收藏品。',
    first: 'us',
    at: {
      uk: [
        EARLIER,
        [1898, 'seen', '留聲機公司在倫敦成立，還開了錄音室，找歌廳的歌手來錄。', 'londonrecords'],
      ],
      us: [
        [1877, 'rare', '愛迪生發明圓筒式的留聲機，1880 年代末才有圓盤唱片。', 'locphono'],
        [1910, 'seen', '唱片的銷量超過圓筒。', 'locphono', 'about'],
      ],
      tw: [
        EARLIER,
        [1900, 'rare', '台北有店家登廣告賣留聲機。', 'ntuphono', 'about'],
        [1931, 'seen', '開始有台灣人自己的流行歌唱片。', 'eslitephono', 'about'],
      ],
    },
  },
  {
    id: 'radio',
    name: '收音機',
    topic: 'media',
    words: ['廣播', '電臺', '廣播電臺', '拉吉歐', '收聽'],
    what: '家裡收聽廣播的收音機。',
    instead: '看報紙、聽人念報、街上的告示。',
    first: 'us',
    at: {
      eu: [
        EARLIER,
        [1923, 'rare', '德國 10 月開播，一開始只有幾百個聽眾。', 'srfradio'],
        [1932, 'seen', '德國有四百多萬付費的聽眾。', 'srfradio'],
      ],
      tw: [
        [
          1928,
          'rare',
          '台北放送局 11 月開始試播；1938 年每千人約有 8 臺收音機。',
          'taipower100 ntpcradio',
        ],
      ],
      jp: [
        [1925, 'rare', '東京 3 月開始廣播，最初約五千戶收聽。', 'jpradio kosho1925'],
        [
          1932,
          'seen',
          '收聽戶數超過一百萬；1938 年每千人約 57.5 臺，是台灣的七倍。',
          'kosho1925 taipower100',
        ],
      ],
      cn: [[1923, 'rare', '1 月，上海第一家廣播電臺開播，只撐了三個月。', 'cnradio']],
      uk: [[1922, 'rare', 'BBC 11 月開播，年底有三萬多張收聽執照。', 'bbclondon bbcenc']],
      us: [
        [1920, 'rare', '匹茲堡的 KDKA 11 月開播，第一天報總統選舉結果。', 'kdka'],
        [1931, 'common', '過半數家庭有收音機；1925 年只有一成。', 'owidus'],
      ],
    },
  },
  {
    id: 'tv',
    name: '電視',
    topic: 'media',
    words: ['電視機', '看電視', '電視新聞', '遙控器'],
    what: '家裡的電視機。彩色電視通常晚十年以上。',
    instead: '收音機、報紙、電影院正片前的新聞片。',
    first: 'uk',
    at: {
      eu: [
        EARLIER,
        [1952, 'rare', '西德 12 月開播，只有幾百個觀眾。', 'bpbtv planettv'],
        [1957, 'seen', '西德登記的用戶超過一百萬。', 'bpbtv'],
        [1970, 'common', '西德 68% 的家庭有。', 'bpbtv'],
      ],
      tw: [
        [1962, 'rare', '教育電視台 2 月試播，台視 10 月 10 日開播。', 'nccutv'],
        [
          1975,
          'common',
          '1971 年約四分之一家庭有彩色電視，1981 年近八成。',
          'twstatcn eyhouse',
          'guess',
        ],
      ],
      jp: [
        [1953, 'rare', '2 月開播，簽約的只有 866 戶，大家圍在街頭電視前看。', 'jptv'],
        [1961, 'common', '黑白電視過半；彩色電視到 1972 年才過半。', 'jpdurable'],
      ],
      cn: [
        [1958, 'rare', '北京電視臺 5 月試播，全北京只有三十多台電視機。', 'cntv58'],
        [1985, 'seen', '都市每百戶約 17 臺彩色電視。', 'cnstat2001'],
        [1990, 'common', '都市每百戶約 59 臺彩色電視。', 'cnstat2001'],
      ],
      uk: [
        [1936, 'rare', 'BBC 11 月開播，1939 年因為戰爭停播，1946 年恢復。', 'bbclondon bbcenc'],
        [
          1959,
          'common',
          '930 萬戶有電視執照；很多人是為了看 1953 年女王加冕買的。',
          'hansard70b bbclondon',
          'about',
        ],
      ],
      us: [
        EARLIER,
        [1939, 'rare', '紐約世界博覽會期間開播，只有紐約一帶看得到。', 'dplatv'],
        [1955, 'common', '約 65% 的家庭有電視；1950 年只有一成左右。', 'ustvstat'],
      ],
    },
  },
  {
    id: 'cassette',
    name: '錄音帶',
    topic: 'media',
    words: ['卡帶', '錄音機', '隨身聽'],
    what: '放得進口袋的卡式錄音帶。偵探劇裡更早的錄音是大盤帶或鋼絲錄音機。',
    instead: '大盤式錄音機、錄音圓筒；沒有的話就速記。',
    after: 'CD、MP3 和手機錄音。',
    first: 'eu',
    at: {
      jp: [EARLIER, [1979, 'seen', '隨身聽 7 月上市。卡式錄音帶本身是 1963 年的東西。', 'walkman']],
      eu: [[1963, 'rare', '飛利浦 8 月推出卡式錄音帶。', 'walkman']],
      cn: [EARLIER, [1985, 'common', '都市每百戶約 41 臺錄音機，1990 年約 70 臺。', 'cnstat2001']],
    },
  },
  {
    id: 'vcr',
    name: '錄影機',
    topic: 'media',
    words: ['錄影帶', '錄放影機', 'VHS', '出租店', '錄影帶出租店'],
    what: '家用的錄放影機。',
    instead: '只能在播出時間看電視；拍東西用 8 毫米膠卷。',
    after: 'DVD，再來是網路影片。',
    since: [
      1956,
      '美國電視臺開始用，一臺約五萬美元；1960 年代才有給一般人買的，很貴。',
      'hackadayvcr',
    ],
    at: {
      uk: [EARLIER, [1991, 'common', '連收入最低的一成人家裡，也有六成有錄影機。', 'hansardvcr']],
      tw: [EARLIER, [1985, 'common', '民國七十年代後期普及率漸漸增加。', 'eyhouse', 'about']],
      jp: [
        EARLIER,
        [1978, 'rare', '家庭普及率 1.3%。', 'jpdurable'],
        [1988, 'common', '過半數家庭有錄影機。', 'jpdurable'],
      ],
      cn: [EARLIER, [1995, 'rare', '都市每百戶約 18 臺。', 'cnstat2004']],
      us: [EARLIER, [1992, 'common', '七成以上家庭有錄影機。', 'owidus']],
    },
  },
  {
    id: 'cctv',
    name: '監視器',
    topic: 'media',
    words: ['監視錄影', '監控攝影機', '調監視器', '行車記錄器'],
    what: '店家、街頭的錄影監視器。',
    instead: '問目擊者、管理員、里長；店家的記帳本。',
    since: [1942, '德國在火箭發射場裝了攝影機，讓人在遠處看。', 'ethwbruch t13cctv', 'about'],
    at: {
      tw: [
        EARLIER,
        [
          1998,
          'seen',
          '政府推動社區治安計畫，1998、1999 年起在街頭巷弄裝監視器。',
          'ntucctv',
          'about',
        ],
      ],
      jp: [
        EARLIER,
        [
          2002,
          'seen',
          '警視廳 2 月在新宿歌舞伎町啟用 55 臺街頭監視器；店家自己裝的更早，年份沒查到。',
          'keishicho',
        ],
      ],
      uk: [
        [
          1960,
          'rare',
          '特拉法加廣場臨時架了兩臺；1969 年全國的警用攝影機只有 67 臺。',
          'norriscctv',
        ],
        [1996, 'common', '估計全國約 15 萬臺。', 'norriscctv', 'about'],
      ],
    },
  },
];
