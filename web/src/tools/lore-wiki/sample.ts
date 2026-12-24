/** 內建的範例：一座每天退潮三公里的小鎮（世界觀、人物、關係都是自己寫的） */
import type { Doc, InfoRow, Page, WikiDoc } from './model';
import { artImg, doc, h, type Kind, newCover, newInfo, p, personImg, row } from './model';

const DAY = 86_400_000;
/** 固定的日子，範例每次打開都一樣 */
const LAST = Date.UTC(2026, 11, 24, 4);

const fixed = (rows: InfoRow[], id: string): InfoRow[] =>
  rows.map((r, i) => ({ ...r, id: `${id}-r${i}` }));
const sub = (label: string): InfoRow => ({ id: '', kind: 'head', label, value: '' });
const say = (...lines: string[]): Doc => ({ type: 'blockquote', content: lines.map(p) });
const list = (...items: string[]): Doc => ({
  type: 'bulletList',
  content: items.map((t) => ({ type: 'listItem', content: [p(t)] })),
});
const panel = (attrs: Record<string, unknown>, ...content: Doc[]): Doc => ({
  type: 'panel',
  attrs,
  content,
});
const time = (...rows: [string, string][]): Doc => ({
  type: 'timeline',
  attrs: { rows: rows.map(([when, what]) => ({ when, what })) },
});
const withNote = (before: string, note: string, after: string): Doc => ({
  type: 'paragraph',
  content: [
    { type: 'text', text: before },
    { type: 'note', attrs: { text: note } },
    { type: 'text', text: after },
  ],
});
const cell = (type: 'tableHeader' | 'tableCell') => (t: string) => ({ type, content: [p(t)] });
const table = (head: string[], ...rows: string[][]): Doc => ({
  type: 'table',
  content: [
    { type: 'tableRow', content: head.map(cell('tableHeader')) },
    ...rows.map((r) => ({ type: 'tableRow', content: r.map(cell('tableCell')) })),
  ],
});
const abilities = (...values: number[]): Doc => ({
  type: 'abilities',
  attrs: {
    title: '能力',
    style: 'radar',
    max: 5,
    labels: ['體力', '觀察', '交涉', '學識', '膽量'],
    sets: [{ name: '', color: '#1c6a7a', values }],
  },
});

function page(
  id: string,
  title: string,
  kind: Kind,
  ago: number,
  o: {
    tags?: string[];
    cover?: Partial<Page['cover']>;
    info?: Partial<Page['info']>;
    rows?: InfoRow[];
    body: Doc;
    secret?: boolean;
  },
): Page {
  return {
    id,
    title,
    kind,
    tags: o.tags ?? [],
    secret: !!o.secret,
    updated: LAST - ago * DAY,
    toc: true,
    cover: { ...newCover(), ...(o.cover ? { on: true, ...o.cover } : {}) },
    info: { ...newInfo(), on: !!o.rows, rows: fixed(o.rows ?? [], id), ...o.info },
    body: o.body,
  };
}

const world = page('world', '潮汐鎮的世界', 'world', 0, {
  tags: ['設定總覽'],
  cover: {
    image: artImg('sea', '海面的光', 1360, 1019),
    small: '海岸線每天搬家的地方',
    sub: '退潮三公里，漲潮三公里，中間是借來的陸地',
    dim: 55,
    height: 280,
    focus: 45,
  },
  body: doc(
    p(
      '這裡的海每天退潮三公里。退出來的泥地叫「借地」，人可以在上面走路、撿東西、辦市集，但是天黑之前一定要還給海。',
    ),
    h(1, '概要'),
    p(
      '故事的舞台是海邊的[[潮汐鎮]]。鎮上的人靠退潮後的借地過活，由[[守燈會]]決定每天幾點敲鐘、幾點收攤。七年前的[[大退潮]]之後，海第一次沒有準時回來，鎮上開始出現不該出現的東西。',
    ),
    h(1, '潮水的規則'),
    p('鎮上每個小孩都會背這三條。'),
    {
      type: 'orderedList',
      attrs: { start: 1 },
      content: [
        '鐘響第一次，把東西收好；響第二次，人要在堤防上。',
        '借地上撿到的東西可以帶走，但要留一樣東西在原地。',
        '看到不認識的燈，不要走過去。',
      ].map((t) => ({ type: 'listItem', content: [p(t)] })),
    },
    withNote(
      '第三條的來由沒有人說得清楚。鎮誌只寫「海上本來有十二座燈」',
      '現在站在堤防上數，常常會數到十三座。見 [[第十三座燈塔]]。',
      '，其他的部分被撕掉了。',
    ),
    h(1, '歷史'),
    time(
      ['曆 1 年', '第一批人在堤防後面住下來，蓋了第一座燈。'],
      ['曆 43 年', '十二座燈全部完工，[[守燈會]]成立。'],
      ['曆 88 年', '[[退潮圖書館]]搬到現在的位置，從此淹水再也沒有淹到三樓。'],
      ['曆 112 年', '[[大退潮]]。海退到看不見的地方，過了三天才回來。'],
      ['曆 119 年', '現在。[[沈未晴]]回到鎮上。'],
    ),
    h(1, '不是人的鄰居'),
    p(
      '[[借潮者]]長得和人一樣，差別只在影子會跟著潮水變長變短。大部分的鎮民知道他們存在，也知道不要在茶館問這件事。',
    ),
    h(1, '登場人物'),
    { type: 'pageList', attrs: { kind: 'chara', tag: '' } },
    panel(
      { kind: 'secret', title: '真相', sub: '', open: true, tint: 'none' },
      p('第十三座燈是借潮者點的。每亮一次，就有一個人被當成「留在原地的那樣東西」。'),
    ),
  ),
});

const qing = page('qing', '沈未晴', 'chara', 0, {
  tags: ['主角', '外地回來的人'],
  cover: {
    image: artImg('rail', '鐵軌', 1150, 917),
    small: '她是回來找一個名字的',
    sub: '前社會記者，現在什麼案子都接',
    dim: 60,
    height: 230,
    focus: 70,
  },
  info: {
    image: personImg('巷口的偵探'),
    sub: 'Shen Wei-Qing',
    faceX: 14,
    faceY: 14,
    faceZoom: 1.7,
    caption: '從來不離身的外套',
  },
  rows: [
    row('年齡', '27 歲'),
    row('生日', '11 月 3 日（大潮）'),
    row('職業', '調查員，以前是記者'),
    row('出身', '[[潮汐鎮]]'),
    row('同伴', '[[周以安]]'),
    sub('喜好'),
    row('喜歡', '冷掉的咖啡、別人的筆記本'),
    row('討厭', '鐘聲'),
    sub('不能說的'),
    row('回來的理由', '||找七年前失蹤的弟弟||'),
  ],
  body: doc(
    p('離開[[潮汐鎮]]九年的前記者。[[大退潮]]那天她不在鎮上，這件事她到現在還沒有原諒自己。'),
    h(1, '個性'),
    p(
      '問問題的時候看著對方的手，不看眼睛。記性很好，所以很少回頭看自己寫過的東西；只要她翻開舊的筆記本，就是出事了。',
    ),
    list(
      '第一人稱是「我」，生氣的時候反而會變得很有禮貌。',
      '欠人情會記帳，真的寫在本子上的那種。',
      '不會游泳。',
    ),
    h(1, '能力'),
    abilities(2, 5, 3, 3, 4),
    h(1, '經歷'),
    h(2, '離開之前'),
    p(
      '在[[退潮圖書館]]的三樓長大，和館員[[周以安]]從小認識。十八歲那年搭第一班車離開，沒有告訴任何人。',
    ),
    h(2, '回來之後'),
    p('收到一封沒有寄件人的信，裡面只有一張借書證，名字是||沈未央||。她隔天就買了車票。'),
    h(1, '台詞'),
    say('「你剛剛說『他們』。我問的是一個人。」', '「鐘響了，先走。真相又不會淹死，我會。」'),
    panel(
      { kind: 'fold', title: '結局之後', sub: '有劇透', open: false, tint: 'red' },
      p('她把那張借書證還回去了。借期欄上多了一行字，不是她的筆跡。'),
    ),
  ),
});

const an = page('an', '周以安', 'chara', 1, {
  tags: ['主角', '圖書館'],
  info: { image: personImg('大正的讀書人'), sub: 'Chou I-An', faceX: 82, faceY: 12, faceZoom: 1.7 },
  rows: [
    row('年齡', '28 歲'),
    row('職業', '[[退潮圖書館]]的夜班館員'),
    row('隨身物品', '[[第十三把鑰匙]]'),
    row('怕的東西', '沒有還的書'),
  ],
  body: doc(
    p('整座[[退潮圖書館]]只有她值夜班，因為別人值過一次就不肯再值。講話很慢，像在念一本很舊的書。'),
    h(1, '個性'),
    p(
      '她相信世界上每件事都有登記的地方，只是還沒有找到那一本。[[沈未晴]]離開鎮上的那天，她把那本沒還的書改成「續借」，一直續到現在。',
    ),
    h(1, '能力'),
    abilities(2, 3, 2, 5, 3),
    h(1, '在圖書館的工作'),
    table(
      ['時間', '做什麼'],
      ['20:00', '關掉一樓的燈，把地上的書往上搬'],
      ['23:00', '數一次書架。多一個就假裝沒看到'],
      ['04:30', '等[[聞潮]]的燈變色，開門'],
    ),
  ),
});

const wen = page('wen', '聞潮', 'chara', 2, {
  tags: ['守燈會'],
  info: { image: personImg('夜間的司祭'), sub: 'Wen Chao', faceX: 30, faceY: 12, faceZoom: 1.7 },
  rows: [
    row('年齡', '看起來 30 歲左右'),
    row('職業', '[[守燈會]]的第十二位守燈人'),
    row('住的地方', '最外面的那座燈塔'),
    row('影子', '||中午也有兩公尺長||'),
  ],
  body: doc(
    p('負責敲鐘的人。鎮上的每一天從他的鐘聲開始，也由他的鐘聲結束。沒有人記得他是什麼時候來的。'),
    h(1, '個性'),
    p(
      '溫和、準時、從不解釋。[[阿汐]]是他從借地上抱回來的，他說是撿到的，所以在原地留下了一樣東西。留了什麼，他沒有說。',
    ),
    h(1, '台詞'),
    say('「再不走，就要算成你留下來的了。」'),
  ),
});

const xi = page('xi', '阿汐', 'chara', 3, {
  tags: ['守燈會', '身分不明'],
  info: { image: personImg('迷路的小朋友'), sub: '本名不明', faceX: 93, faceY: 16, faceZoom: 1.5 },
  rows: [
    row('年齡', '大約 8 歲（七年前也是）'),
    row('監護人', '[[聞潮]]'),
    row('種族', '||[[借潮者]]||'),
    row('喜歡', '數燈'),
  ],
  body: doc(
    p('[[大退潮]]的第三天，坐在海底等人來接的小孩。會講每個人小時候的綽號，也包括已經不在的人。'),
    h(1, '習慣'),
    list('每天傍晚在堤防上數燈，數到十三就停。', '從來不在借地上撿東西，只會放東西。'),
  ),
});

const town = page('town', '潮汐鎮', 'place', 1, {
  tags: ['舞台'],
  info: {
    image: artImg('paris', '河岸城市', 1360, 1010),
    ratio: '4/3',
    faceX: 50,
    faceY: 50,
    faceZoom: 1.2,
    caption: '從第三座燈看過去的鎮上',
  },
  rows: [
    row('人口', '約 2,400 人'),
    row('產業', '借地市集、曬鹽、修船'),
    row('鐘聲', '一天四次'),
    row('交通', '每天一班火車'),
  ],
  body: doc(
    p('沿著堤防蓋起來的小鎮。房子的一樓都是空的，家具用繩子吊在天花板上。'),
    h(1, '主要的場所'),
    table(
      ['場所', '說明'],
      ['借地市集', '退潮之後在泥地上擺攤，鐘響就全部收走'],
      ['[[退潮圖書館]]', '鎮上最高的建築'],
      ['十二座燈', '由[[守燈會]]管理，一座一位守燈人'],
      ['茶館「第二聲」', '開到第二次鐘響為止'],
    ),
    h(1, '人們的關係'),
    { type: 'chartView', attrs: { chart: 'map' } },
  ),
});

const library = page('library', '退潮圖書館', 'place', 4, {
  info: {
    image: artImg('cloister', '修道院迴廊', 768, 1100),
    ratio: '1',
    faceX: 50,
    faceY: 40,
    faceZoom: 1,
  },
  rows: [
    row('位置', '[[潮汐鎮]]的正中央'),
    row('樓層', '五樓。地圖上只畫了四樓'),
    row('館員', '[[周以安]]（夜班）'),
  ],
  body: doc(
    p('漲潮的時候一樓會淹水，所以書是用高度分類的：越不能弄濕的放越高。'),
    h(1, '五樓'),
    p('只放一種東西：鎮民在借地上「留在原地」的物品清單。每天早上會多一頁。'),
  ),
});

const guild = page('guild', '守燈會', 'org', 5, {
  info: {
    image: artImg('lantern', '玻璃燈籠', 418, 760),
    ratio: '1',
    faceX: 50,
    faceY: 30,
    faceZoom: 1,
  },
  rows: [
    row('成立', '曆 43 年'),
    row('人數', '12 人'),
    row('據點', '十二座燈塔'),
    row('現在的代表', '[[聞潮]]'),
  ],
  body: doc(
    p('管理燈與鐘的組織。成員一輩子只換一次燈，換的時候不辦儀式，只在本子上改一個名字。'),
    h(1, '成員的規矩'),
    list('燈不可以滅，鐘不可以晚。', '不可以替別人留東西。', '不可以談第十三座。'),
  ),
});

const ebb = page('ebb', '大退潮', 'event', 2, {
  tags: ['重要事件'],
  cover: {
    image: artImg('greatwave', '巨浪', 1360, 1016),
    small: '曆 112 年 8 月',
    sub: '海退了三天，回來的時候多了一座燈',
    dim: 45,
    height: 250,
    focus: 40,
  },
  rows: [
    row('時間', '曆 112 年 8 月 14～17 日'),
    row('地點', '[[潮汐鎮]]外海'),
    row('失蹤', '11 人'),
    row('發現', '[[阿汐]]'),
  ],
  body: doc(
    p('海一口氣退到看不見的地方，三天之後才回來。那三天裡，鎮上的人走得比任何時候都遠。'),
    h(1, '經過'),
    time(
      ['第一天', '鐘沒有響。市集一直擺到半夜。'],
      ['第二天', '有人在海底看到街道，和鎮上的一模一樣。'],
      ['第三天', '[[聞潮]]抱著[[阿汐]]走回堤防。海在他身後回來。'],
    ),
    h(1, '之後的影響'),
    p('失蹤的十一個人裡，有十個人的名字被寫進鎮誌。第十一行只有一個||央||字。'),
  ),
});

const race = page('race', '借潮者', 'race', 6, {
  tags: ['設定總覽'],
  rows: [
    row('壽命', '不明'),
    row('特徵', '影子會跟著潮水變長變短'),
    row('弱點', '不能說出自己的名字'),
  ],
  body: doc(
    p('在退潮的時候出現，漲潮之後還留在岸上的人。他們什麼都用借的：時間、樣子、名字。'),
    h(1, '和人的差別'),
    list('拍照會對不到焦。', '不會說「再見」，只會說「明天還」。'),
  ),
});

const key = page('key', '第十三把鑰匙', 'item', 3, {
  info: {
    image: artImg('keyfancy', '雕花鑰匙', 760, 301),
    ratio: '4/3',
    faceX: 12,
    faceY: 50,
    faceZoom: 1,
  },
  rows: [
    row('持有者', '[[周以安]]'),
    row('材質', '銀，不會生鏽'),
    row('能開的門', '||圖書館的五樓||'),
  ],
  body: doc(
    p('夾在一本過期七年的書裡還回來的鑰匙。放在耳朵旁邊聽得到海浪的聲音。'),
    h(1, '使用的代價'),
    p('每開一次門，就會忘記一個人的名字。周以安把用過的次數記在借書證背面：||四次||。'),
  ),
});

export function sampleWiki(): WikiDoc {
  return {
    title: '潮汐鎮設定集',
    lead: '海岸線每天搬家的小鎮',
    about:
      '一座靠退潮過活的小鎮，和一座不該存在的燈。先看[[潮汐鎮的世界]]，再從[[沈未晴]]開始讀。\n\n被遮起來的字||像這樣||，按一下就會打開。',
    theme: 'chart',
    accent: '',
    font: 'theme',
    numbers: true,
    sample: true,
    pages: [qing, an, wen, xi, world, town, library, guild, ebb, race, key],
    charts: [
      {
        id: 'map',
        title: '潮汐鎮的人們',
        secret: false,
        size: 'wide',
        back: '#eef3ee',
        pattern: 'rings',
        nodes: [
          {
            id: 'n1',
            page: 'qing',
            name: '',
            sub: '調查員',
            image: null,
            x: 600,
            y: 180,
            size: 190,
            shape: 'circle',
            color: '#b5483f',
          },
          {
            id: 'n2',
            page: 'an',
            name: '',
            sub: '夜班館員',
            image: null,
            x: 200,
            y: 330,
            size: 160,
            shape: 'circle',
            color: '#2f6f9f',
          },
          {
            id: 'n3',
            page: 'wen',
            name: '',
            sub: '守燈人',
            image: null,
            x: 1000,
            y: 330,
            size: 160,
            shape: 'hexagon',
            color: '#5b6472',
          },
          {
            id: 'n4',
            page: 'xi',
            name: '',
            sub: '撿回來的小孩',
            image: null,
            x: 830,
            y: 640,
            size: 140,
            shape: 'rounded',
            color: '#a8742a',
          },
          {
            id: 'n5',
            page: '',
            name: '羅大海',
            sub: '借地市集的船長',
            image: personImg('喝醉的船長'),
            x: 370,
            y: 640,
            size: 140,
            shape: 'diamond',
            color: '#3f7d58',
          },
        ],
        edges: [
          {
            id: 'e1',
            from: 'n1',
            to: 'n2',
            label: '從小認識',
            style: 'solid',
            dir: 'both',
            color: '#2f6f9f',
            bend: 0,
            width: 5,
          },
          {
            id: 'e2',
            from: 'n1',
            to: 'n3',
            label: '懷疑',
            style: 'zigzag',
            dir: 'one',
            color: '#b5483f',
            bend: 0,
            width: 4,
          },
          {
            id: 'e3',
            from: 'n3',
            to: 'n4',
            label: '撫養',
            style: 'solid',
            dir: 'one',
            color: '#5b6472',
            bend: 0,
            width: 5,
          },
          {
            id: 'e4',
            from: 'n4',
            to: 'n1',
            label: '叫得出綽號',
            style: 'dotted',
            dir: 'one',
            color: '#a8742a',
            bend: 0,
            width: 5,
          },
          {
            id: 'e5',
            from: 'n5',
            to: 'n1',
            label: '提供消息',
            style: 'dashed',
            dir: 'one',
            color: '#3f7d58',
            bend: 0,
            width: 4,
          },
          {
            id: 'e6',
            from: 'n2',
            to: 'n5',
            label: '催還書',
            style: 'wavy',
            dir: 'one',
            color: '#2f6f9f',
            bend: 0,
            width: 4,
          },
        ],
      },
    ],
  };
}
