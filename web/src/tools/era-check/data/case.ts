import { EARLIER, type Item } from './types';

export const CASE: readonly Item[] = [
  {
    id: 'fingerprint',
    name: '指紋鑑定',
    topic: 'case',
    words: ['指紋', '採指紋', '指紋比對'],
    what: '警方用指紋認出嫌犯。',
    instead: '目擊者指認、筆跡、腳印、量身體尺寸的紀錄卡。',
    at: {
      cn: [EARLIER, [1923, 'seen', '北京的警官學校有指紋課，成立了指紋學會。', 'asenfinger']],
      tw: [EARLIER, [1912, 'seen', '1910 年台北監獄先試行，這一年公布指紋規程。', 'twfinger']],
      jp: [
        [1908, 'rare', '監獄開始替受刑人留指紋。', 'jpfinger jpfinger2'],
        [1911, 'seen', '東京的警視廳開始使用。', 'jpfinger jpfinger2'],
      ],
      uk: [
        [1901, 'rare', '蘇格蘭警場 7 月成立指紋局，1902 年第一次靠指紋定罪。', 'stratton'],
        [1905, 'seen', '第一次有殺人案靠指紋定罪。', 'stratton'],
      ],
    },
  },
  {
    id: 'dna',
    name: 'DNA 鑑定',
    topic: 'case',
    words: ['DNA', '基因鑑定', '親子鑑定', '驗DNA', '唾液採樣'],
    what: '用血跡、毛髮、唾液認出是誰。',
    instead: '血型比對只能排除人，不能確定是誰；加上指紋、齒模、目擊者。',
    first: 'uk',
    at: {
      tw: [[1992, 'rare', '4 月第一次用在刑案；1993 年刑事警察局成立實驗室。', 'twdna1 twdna2']],
      uk: [
        [
          1986,
          'rare',
          '1984 年發明，第一次用在刑案，兇手在 1988 年定罪。',
          'nlmjeffreys thetechdna',
        ],
      ],
      us: [[1987, 'rare', '第一次有被告因為 DNA 證據定罪。', 'usdna']],
    },
  },
  {
    id: 'luminol',
    name: '血跡螢光反應',
    topic: 'case',
    words: ['魯米諾', '魯米諾反應', '發光胺', '螢光反應'],
    what: '噴了藥劑，血跡在黑暗中會發藍光。',
    instead: '放大鏡找殘留的血點，用化學藥劑讓斑點變色；仔細看地板縫、衣服縫線。',
    first: 'eu',
    at: { eu: [[1937, 'rare', '德國的施佩希特發表用在鑑識上的報告。', 'spechtluminol ojpspecht']] },
  },
  {
    id: 'arsenic-test',
    name: '驗砒霜',
    topic: 'case',
    words: ['驗毒', '毒物檢驗', '驗出砒霜', '毒物反應'],
    what: '化驗遺體或食物裡有沒有砒霜。',
    instead: '醫生只能看症狀猜；陪審團常常不相信。',
    first: 'uk',
    at: { uk: [[1836, 'seen', '化學家馬什發表靈敏的砷檢驗法。在這之前常查不出來。', 'nlmmarsh']] },
  },
  {
    id: 'polygraph',
    name: '測謊機',
    topic: 'case',
    words: ['測謊', '測謊器'],
    what: '同時記錄血壓、脈搏、呼吸的機器。',
    instead: '反覆盤問、對質、設圈套套話。',
    first: 'us',
    at: {
      us: [
        [
          1921,
          'rare',
          '柏克萊的警員拉森做出第一臺，兩年後法院拒絕採用這種證據。',
          'naspolygraph mfpolygraph',
        ],
        [1935, 'seen', '第一次有陪審團審判採用測謊結果。', 'mfpolygraph'],
      ],
    },
  },
  {
    id: 'emergency-number',
    name: '報案專線',
    topic: 'case',
    words: ['110', '119', '911', '999', '報案電話', '打電話報警'],
    what: '撥三個數字就接到警察或消防隊。',
    instead: '跑去派出所；有電話的話請接線生轉接警察局。',
    at: {
      cn: [
        EARLIER,
        [1986, 'rare', '1 月 10 日廣州啟用第一個 110，隔年要求各大中城市跟進。', 'xinhua110'],
      ],
      jp: [
        [1927, 'rare', '先有消防的 119；警察的 110 還沒有。', 'koriyama119'],
        [1948, 'rare', '10 月在八個大都市開辦，各地號碼不一樣。', 'npa110'],
        [1954, 'common', '全國統一成 110。', 'npa110'],
      ],
      uk: [
        [1937, 'rare', '倫敦 6 月啟用 999，只有市中心一帶能撥。', 'atlas999'],
        [1976, 'common', '全國都能撥 999。', 'atlas999'],
      ],
      us: [
        [
          1968,
          'rare',
          '2 月在阿拉巴馬州的小鎮打出第一通 911，全國要很久才普及。',
          'westmoreland911',
        ],
      ],
    },
  },
  {
    id: 'detective-police',
    name: '便衣刑警',
    topic: 'case',
    words: ['刑警', '警探', '蘇格蘭警場', '偵查隊', '私家偵探', '偵探社'],
    what: '專門查案、不穿制服的警察，和受人委託的偵探。',
    instead: '地方官、更夫、守夜人；事主自己懸賞找人。',
    at: {
      uk: [
        [
          1842,
          'rare',
          '倫敦警察廳成立偵探部門，只有八個人左右；1829 年起先有制服警察。',
          'pbsyard',
        ],
      ],
      us: [[1850, 'rare', '平克頓在芝加哥開設私家偵探社。', 'encpinkerton']],
    },
  },
  {
    id: 'ambulance',
    name: '救護車',
    topic: 'case',
    words: ['叫救護車', '救護員', '救護人員'],
    what: '打電話就會來的救護車。',
    instead: '用門板、擔架、人力車把人抬到醫院，或請醫生來家裡。',
    at: {
      jp: [
        [
          1931,
          'rare',
          '大阪的紅十字會先有；1933 年橫濱的消防隊才有第一輛。',
          'tfdambulance soumuambulance',
        ],
        [1963, 'seen', '法律規定救護是消防的工作。', 'soumuambulance'],
      ],
      uk: [
        [1879, 'rare', '倫敦有馬拉的救護車，只載傳染病人。', 'wellcomeamb'],
        [1915, 'seen', '倫敦市議會 2 月開辦汽車救護車。', 'wellcomeamb'],
      ],
      us: [[1869, 'rare', '紐約貝爾維尤醫院 6 月有了馬拉的救護車，車上帶著白蘭地。', 'jemsamb']],
    },
  },
  {
    id: 'xray',
    name: 'X 光片',
    topic: 'case',
    words: ['X光', '照X光', '愛克斯光'],
    what: '醫院拍骨頭、肺部的片子。',
    instead: '用手摸、用聽診器聽；子彈用探針找。',
    first: 'eu',
    at: {
      tw: [[1911, 'rare', '台北醫院有了第一部 X 光機。', 'ntuhxray']],
      eu: [[1895, 'rare', '11 月在德國發現，隔年醫院就開始用。', 'smithxray']],
      us: [
        [1896, 'rare', '消息傳到後幾個月內就有人拿來找子彈、看骨折。', 'smithxray neworleansxray'],
        [1912, 'common', '1910 年代初成為醫院固定的檢查。', 'xray30', 'about'],
      ],
    },
  },
  {
    id: 'stethoscope',
    name: '聽診器',
    topic: 'case',
    words: ['聽筒檢查'],
    what: '醫生聽心臟和肺的工具。最早是一根木管，後來才有接兩耳的。',
    instead: '把耳朵貼在胸口聽、把脈。',
    first: 'eu',
    at: {
      eu: [[1816, 'rare', '法國醫生雷奈克發明，1819 年出書介紹。', 'kotostetho phcstetho']],
      jp: [[1848, 'rare', '從長崎傳進來，幕末才有接兩耳的樣式。', 'kotostetho phcstetho', 'about']],
    },
  },
  {
    id: 'syringe',
    name: '注射針筒',
    topic: 'case',
    words: ['針筒', '打針', '注射', '皮下注射'],
    what: '有空心針頭的針筒。用完就丟的要到 1950 年代。',
    instead: '吃藥、抹藥、放血。下毒要放進飲食裡。',
    first: 'uk',
    at: {
      uk: [[1853, 'rare', '愛丁堡的伍德用針筒打嗎啡；差不多同時，法國也有人做出來。', 'uqsyringe']],
      us: [
        EARLIER,
        [
          1950,
          'common',
          '用完就丟的針筒開始上市，之前是玻璃的、要煮沸消毒。',
          'tmcsyringe',
          'about',
        ],
      ],
    },
  },
  {
    id: 'anesthesia',
    name: '全身麻醉',
    topic: 'case',
    words: ['麻醉', '乙醚', '哥羅芳', '氯仿', '麻藥'],
    what: '開刀時讓人睡著的藥。用手帕摀一下就立刻昏倒是小說的寫法。',
    instead: '灌酒、鴉片，找幾個人壓住。',
    first: 'jp',
    at: {
      jp: [[1804, 'rare', '華岡青洲用自己配的麻藥動乳癌手術，但沒有傳開。', 'hanaoka']],
      us: [[1846, 'rare', '10 月在波士頓公開示範用乙醚開刀。', 'ether']],
      uk: [[1847, 'seen', '愛丁堡的辛普森 11 月開始用氯仿，幾週內就很流行。', 'edinchloro']],
    },
  },
  {
    id: 'transfusion',
    name: '輸血',
    topic: 'case',
    words: ['血庫', '捐血', '血型', '血袋', 'O型', 'AB型'],
    what: '醫院替傷患輸血。',
    instead: '只能止血、綁緊傷口。早年勉強輸血常常死人。',
    at: {
      eu: [
        EARLIER,
        [
          1901,
          'rare',
          '發現血型；1914 年能讓血不凝固，才可以先存起來。',
          'stanfordblood maltablood',
        ],
      ],
      uk: [EARLIER, [1926, 'seen', '紅十字會開辦捐血服務。', 'maltablood']],
      us: [EARLIER, [1937, 'seen', '芝加哥開了醫院血庫。', 'aabb stanfordblood']],
    },
  },
  {
    id: 'penicillin',
    name: '盤尼西林',
    topic: 'case',
    words: ['青黴素', '抗生素', '消炎藥'],
    what: '治細菌感染的藥。',
    instead: '清洗傷口、截肢、磺胺藥；之前更只能聽天由命。',
    first: 'uk',
    at: {
      uk: [
        [1941, 'rare', '2 月在牛津第一次用在病人身上，藥不夠，病人最後還是死了。', 'oxfordpen'],
        [
          1944,
          'rare',
          '優先給軍隊，少量開始給一般醫院。1945 年有兩百多家醫院能用。',
          'hansardpen44 hansardpen45',
        ],
      ],
      us: [[1944, 'rare', '5 月開始配給一般醫院。', 'rarepen']],
    },
  },
  {
    id: 'aspirin',
    name: '阿斯匹靈',
    topic: 'case',
    words: ['阿司匹林', '止痛藥', '頭痛藥', '退燒藥'],
    what: '止痛退燒的藥片。',
    instead: '柳樹皮、鴉片酊、草藥。',
    first: 'eu',
    at: {
      eu: [
        [
          1899,
          'rare',
          '德國拜耳公司 3 月登記商標，起初是藥粉、要醫生開。',
          'aspirinhist aspirinshi',
        ],
        [1915, 'seen', '改成不用處方就能買的藥片。', 'aspirinhist aspirinshi'],
      ],
    },
  },
  {
    id: 'sleeping-pill',
    name: '安眠藥',
    topic: 'case',
    words: ['巴比妥', '安眠藥片'],
    what: '巴比妥類的安眠藥片，吃太多會死。更早的助眠藥不在這裡。',
    instead: '鴉片酊、嗎啡、烈酒。',
    first: 'eu',
    at: {
      eu: [
        [1903, 'rare', '拜耳推出巴比妥「佛羅那」，同一年就有人中毒。', 'unodcbarbit pubmedbarbit'],
      ],
    },
  },
  {
    id: 'band-aid',
    name: 'OK 繃',
    topic: 'case',
    words: ['OK繃', '創可貼', '繃帶貼布'],
    what: '撕開就能貼的小貼布。',
    instead: '紗布加膠布，或撕一條乾淨的布綁起來。',
    first: 'us',
    at: {
      us: [
        [
          1921,
          'rare',
          '嬌生公司上市，起初是手工做的，1924 年才用機器大量生產。',
          'jnjbandaid lemelsondickson',
        ],
      ],
    },
  },
];
