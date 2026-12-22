/**
 * 範例（規格 F70；本站自己寫的情境）：城市調查「第七盞燈」、大宅探索「白鷺館」。
 * id 是固定的短字，編號、清單、測試都看得懂。
 */
import {
  type Doc,
  defaultLook,
  type Mark,
  newPage,
  newPlace,
  newRoute,
  type Page,
  type Place,
  type Route,
} from './model';

export interface Sample {
  id: string;
  name: string;
  description: string;
  doc: () => Doc;
}

type PlaceInput = Partial<Place> & { id: string; name: string; at: [number, number] };

const place = ({ at, people, ...rest }: PlaceInput): Place =>
  newPlace({ x: at[0], y: at[1], people: people ?? [], ...rest });
const who = (id: string, name: string, stats: string) => ({ id, name, stats });
const page = (id: string, name: string, patch: Partial<Page>): Page =>
  newPage(name, { id, ...patch });
let serial = 0;
const route = (a: string, b: string, patch: Partial<Route> = {}): Route =>
  newRoute(a, b, { id: `r${++serial}`, ...patch });
const mark = (id: string, patch: Partial<Mark> & Pick<Mark, 'symbol' | 'x' | 'y'>): Mark => ({
  id,
  size: 64,
  turn: 0,
  ink: 'ink',
  secret: false,
  ...patch,
});

function lighthouse(): Doc {
  serial = 0;
  return {
    title: '第七盞燈',
    playerNo: 'renumber',
    look: { ...defaultLook(), style: 'metro' },
    pages: [
      page('town', '霧港市區', {
        w: 1400,
        h: 860,
        text: '濱海的老城。市電的末班車是晚上十點，之後只能走路。',
        memo: '每移動兩次，時間推進一個時段（上午、下午、傍晚、深夜）。',
        places: [
          place({
            id: 'station',
            name: '霧港車站',
            at: [600, 380],
            shape: 'round',
            tone: 0,
            text: '出了剪票口就是圓環。公布欄上貼著尋人啟事：燈塔看守人，失蹤第九天。',
            memo: '啟事的電話被人用黑筆塗掉。「偵查」成功看得出是漁會的號碼。',
            tags: ['起點'],
          }),
          place({
            id: 'paper',
            name: '霧港日報社',
            at: [180, 380],
            tone: 3,
            text: '二樓的資料室堆滿合訂本，窗戶對著港口。',
            memo: '三十年前也有一位看守人失蹤，同樣是第七盞燈熄掉的那一晚。',
            tags: ['要檢定', '有線索'],
            people: [who('n1', '夜班記者 陶', '說服 +10，討厭被催')],
          }),
          place({
            id: 'books',
            name: '舊書店「燈下」',
            at: [180, 140],
            tone: 4,
            text: '店主說看守人每個月都來買一樣的筆記本。',
            memo: '看守人寄放在這裡的筆記本：畫著七盞燈，第七盞在水面下。',
            tags: ['有線索'],
          }),
          place({
            id: 'police',
            name: '港口分局',
            at: [980, 380],
            tone: 1,
            text: '值班的警員不太想談這件案子。',
            memo: '拿出委託書才看得到卷宗。卷宗裡少了三頁。',
          }),
          place({
            id: 'client',
            name: '委託人的家',
            at: [980, 140],
            tone: 2,
            text: '看守人的妹妹住在坡上，看得到燈塔的光。',
            memo: '她知道哥哥最近常在退潮時出門。',
            people: [who('n2', '林汐', 'APP 13、HP 11')],
          }),
          place({
            id: 'sewer',
            name: '排水道',
            at: [600, 640],
            shape: 'hexagon',
            tone: 5,
            secret: true,
            text: '牆上的水痕比海面還高。',
            memo: '一路通到潮間洞穴。走進來的人每個時段做一次 SAN 檢定（0／1D3）。',
            tags: ['危險'],
          }),
        ],
        marks: [mark('m1', { symbol: 'compass', x: 1290, y: 760, size: 84, ink: 'soft' })],
      }),
      page('bay', '港邊', {
        w: 1400,
        h: 860,
        text: '退潮的時間寫在漁會門口的黑板上。',
        places: [
          place({
            id: 'guild',
            name: '漁會',
            at: [180, 380],
            shape: 'round',
            tone: 3,
            text: '早上賣魚，下午只剩貓。',
            memo: '理事長把看守人的薪水領走了。',
            people: [who('n3', '理事長 顏', '心理學可以看出他在怕什麼')],
          }),
          place({
            id: 'pier',
            name: '第七碼頭',
            at: [600, 380],
            tone: 0,
            text: '廢棄的碼頭，盡頭有一根沒有燈的燈柱。',
            tags: ['有線索'],
          }),
          place({
            id: 'tower',
            name: '霧港燈塔',
            at: [1000, 200],
            shape: 'octagon',
            tone: 1,
            text: '門沒有鎖。燈還在轉，但是沒有人。',
            memo: '日誌最後一頁：「它今天也亮了。」',
            tags: ['要檢定'],
          }),
          place({
            id: 'cave',
            name: '潮間洞穴',
            at: [1000, 560],
            shape: 'ellipse',
            tone: 5,
            secret: true,
            text: '水面下有光，一明一滅，和燈塔差半拍。',
            memo: '第七盞燈在這裡。看守人還活著，但不想回去。',
            tags: ['危險', '重要'],
            people: [who('n4', '提燈的東西', 'HP 24、護甲 2、爪 45%（1D6）')],
          }),
        ],
        marks: [
          mark('m2', { symbol: 'water', x: 1250, y: 740, size: 90, ink: 'soft' }),
          mark('m3', { symbol: 'water', x: 1140, y: 790, size: 70, ink: 'soft' }),
        ],
      }),
    ],
    routes: [
      route('station', 'paper', { label: '10 分鐘' }),
      route('paper', 'books', { label: '5 分鐘' }),
      route('station', 'police', { label: '10 分鐘' }),
      route('police', 'client', { label: '上坡 15 分鐘' }),
      route('station', 'guild', { kind: 'ride', label: '市電 20 分鐘' }),
      route('station', 'sewer', { kind: 'locked', secret: true, memo: '鑰匙在圓環的花圃裡' }),
      route('sewer', 'cave', { kind: 'secret', way: 'go', memo: '水流太急，游不回來' }),
      route('guild', 'pier', { label: '沿堤防' }),
      route('pier', 'tower', { kind: 'ride', label: '小船' }),
      route('pier', 'cave', {
        kind: 'secret',
        label: '退潮時',
        memo: '要先知道退潮的時間',
      }),
      route('tower', 'cave', { kind: 'stairs', secret: true, label: '往下 112 階' }),
    ],
  };
}

function mansion(): Doc {
  serial = 0;
  return {
    title: '白鷺館',
    playerNo: 'renumber',
    look: defaultLook(),
    pages: [
      page('f1', '1F', {
        w: 1400,
        h: 900,
        text: '大雨把橋沖斷了，今晚只能待在館裡。',
        memo: '每經過一小時，鐘就少敲一下。敲到零的時候，地下室的門會打開。',
        places: [
          place({
            id: 'porch',
            name: '玄關',
            at: [620, 720],
            tone: 0,
            w: 200,
            text: '七雙拖鞋排得整整齊齊，其中一雙是濕的。',
            memo: '濕的那雙是管家的：他出去剪過電話線。',
            tags: ['有線索'],
          }),
          place({
            id: 'hall',
            name: '大廳',
            at: [560, 400],
            w: 320,
            h: 170,
            shape: 'octagon',
            tone: 1,
            text: '挑高兩層的大廳，中央是座鐘。樓梯分成左右兩邊。',
            memo: '座鐘慢了三十七分鐘。鐘擺後面有一把小鑰匙（書房）。',
            tags: ['要檢定'],
            people: [who('n1', '管家 白川', 'HP 13、格鬥 45%')],
          }),
          place({
            id: 'dining',
            name: '餐廳',
            at: [160, 420],
            tone: 2,
            h: 120,
            text: '長桌擺了八人份的餐具，椅子只有七張。',
          }),
          place({
            id: 'kitchen',
            name: '廚房',
            at: [160, 180],
            tone: 2,
            text: '爐火還溫著。刀架上少了一把。',
            memo: '少的那把在溫室的花盆裡。',
            tags: ['有線索'],
          }),
          place({
            id: 'study',
            name: '書房',
            at: [1060, 420],
            tone: 4,
            h: 120,
            text: '三面牆都是書，第四面是畫像。',
            memo: '畫像後面是往地下的樓梯。',
            tags: ['要鑰匙'],
          }),
          place({
            id: 'green',
            name: '溫室',
            at: [1060, 160],
            shape: 'ellipse',
            tone: 3,
            w: 200,
            h: 120,
            text: '玻璃上全是水氣，看不到外面。',
            memo: '花盆裡埋著刀。挖開要一個行動。',
          }),
        ],
        marks: [
          mark('m1', { symbol: 'compass', x: 1290, y: 790, size: 90, ink: 'soft' }),
          mark('m2', { symbol: 'footprints', x: 540, y: 690, size: 62, turn: 14, ink: 'accent' }),
          mark('m3', { symbol: 'eye', x: 1207, y: 446, size: 36, ink: 'accent', secret: true }),
        ],
        doodles: [
          {
            id: 's1',
            pts: [
              930, 720, 938, 704, 954, 700, 962, 712, 956, 726, 940, 730, 930, 716, 942, 692, 966,
              686, 978, 700,
            ],
            width: 4,
            ink: 'accent',
            secret: false,
          },
        ],
      }),
      page('f2', '2F', {
        w: 1400,
        h: 900,
        text: '走廊的燈每隔一盞才亮。',
        places: [
          place({
            id: 'corridor',
            name: '長廊',
            at: [420, 420],
            w: 520,
            h: 90,
            tone: 1,
            text: '地毯很厚，聽不到自己的腳步聲。',
            tags: ['要檢定'],
          }),
          place({
            id: 'guest',
            name: '客房',
            at: [420, 640],
            tone: 0,
            w: 200,
            h: 110,
            text: '給客人住的四個房間。行李都被移動過。',
          }),
          place({
            id: 'master',
            name: '主人的臥室',
            at: [760, 640],
            tone: 3,
            w: 200,
            h: 110,
            text: '床鋪得很平。床頭的照片只剩相框。',
            memo: '照片在密室。',
          }),
          place({
            id: 'nursery',
            name: '沒有門的房間',
            at: [580, 190],
            w: 220,
            h: 110,
            tone: 4,
            secret: true,
            text: '小孩的房間，牆上畫滿白鷺。',
            memo: '從外面數，窗戶比房間多一扇。',
            tags: ['重要'],
          }),
        ],
        marks: [mark('m4', { symbol: 'lamp', x: 1060, y: 465, size: 60, ink: 'soft' })],
      }),
      page('b1', '地下室', {
        w: 1400,
        h: 900,
        text: '',
        places: [
          place({
            id: 'cellar',
            name: '酒窖',
            at: [320, 400],
            w: 220,
            h: 120,
            tone: 5,
            secret: true,
            text: '酒桶後面的牆是新砌的。',
            tags: ['危險'],
          }),
          place({
            id: 'vault',
            name: '密室',
            at: [800, 380],
            w: 260,
            h: 160,
            shape: 'hexagon',
            tone: 3,
            secret: true,
            text: '第八張椅子在這裡。',
            memo: '真相：館主從來沒有離開過。',
            tags: ['重要'],
            people: [who('n2', '第八位客人', 'HP 18、看到要做 SAN 檢定（1／1D6）')],
          }),
        ],
      }),
    ],
    routes: [
      route('porch', 'hall', { kind: 'door' }),
      route('hall', 'dining', { kind: 'door' }),
      route('dining', 'kitchen'),
      route('hall', 'study', { kind: 'locked', memo: '鑰匙在座鐘裡' }),
      route('study', 'green', { kind: 'door', label: '霧面玻璃' }),
      route('hall', 'corridor', { kind: 'stairs' }),
      route('corridor', 'guest', { kind: 'door' }),
      route('corridor', 'master', { kind: 'door' }),
      route('corridor', 'nursery', { kind: 'secret', memo: '第三盞燈後面的壁紙是新的' }),
      route('kitchen', 'cellar', { label: '送菜的升降機', secret: true }),
      route('study', 'vault', { kind: 'secret', way: 'go', memo: '門從裡面打不開' }),
      route('cellar', 'vault', { kind: 'locked', secret: true }),
    ],
  };
}

export const SAMPLES: readonly Sample[] = [
  {
    id: 'mansion',
    name: '大宅探索：白鷺館',
    description: '三層樓、上鎖的書房、祕道；地下室玩家版看不到',
    doc: mansion,
  },
  {
    id: 'city',
    name: '城市調查：第七盞燈',
    description: '市區和港邊兩區，走路與車程的時間、未公開的排水道',
    doc: lighthouse,
  },
];
