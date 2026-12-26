/** 旋轉立繪的介面文字 */
import type { Display, Shot } from './display';
import type { Side } from './model';
import type { Shelf } from './shelfDoc';

export const S = {
  name: '旋轉立繪',
  shelf: '展示架',
  usage: [
    '放一張去背的全身立繪，工具會把它鼓成立體，用手指或滑鼠拖就能轉一圈。背後和側面沒有畫的地方是猜的，像一個布偶；再放背面、側面的圖，那幾個角度就和原圖一樣。',
    '一張圖裡有正面、側面、背面的三視圖，用「一張三視圖」放進來，會自動切開。',
    '有角色原地轉一圈的影片，或每個角度各一張圖，就選「轉圈影片或很多張圖」，轉起來最像真的。這種影片可以用外部的影片生成 AI 做，提示詞在「素材」最下面。',
    '「展示」可以把角色裝進壓克力盒、圓筒或玻璃鐘罩，選底座、名牌、背板與佈景；先從「整套換」挑一個最快。只要角色、背景透明，就把罩子選成「只有角色」。',
    '檢視器上可以切換全身、半身、臉部，用兩隻手指或 Ctrl＋滾輪放大，放大後上下拖可以移動。',
    '好幾個角色想放在一起時，做好一個就到「展示架」按「把現在的角色放上去」，換下一個角色再放。架子上的每一個都可以單獨轉，也能一起存成網頁和動圖。',
    '「表情」可以放正面的差分，在檢視器上點一下角色就會換。',
    '匯出的 HTML 是一個檔案，不用連網，傳給玩家用瀏覽器打開就能轉；放進 OBS 的瀏覽器來源時背景透明，只有角色和展示盒。也可以存成 GIF、WebP、APNG、影片，或每個角度的 PNG。',
    '只能左右轉，不能從上面或下面看。圖和影片都只留在這個瀏覽器裡，不會上傳。',
  ],
  solidNote:
    '這是用平面的圖撐起來的立體，不是真的 3D 模型：斜的角度是算出來的，衣服飄動、手擋住身體的地方會不太準。',
  clipNote: '影片要拍到角色在原地轉一圈，鏡頭不動、背景是單一顏色。',
} as const;
export const SIDE_LABEL: Record<Side, string> = { front: '正面', side: '側面', back: '背面' };
/** 給外部 AI 的提示詞：本站自己寫的 */
export const PROMPTS = {
  sheet:
    '照附上的角色立繪，畫一張三視圖：同一個角色由左到右是正面、側面（臉朝畫面左邊）、背面，三個人一樣高、腳底在同一條線上、彼此不重疊。雙手自然垂下，站直。髮型、髮飾、衣服、配色、身材比例都和原圖相同，左右不要畫反（例如單邊的馬尾、斜背的包包）。背景是純白色，不要影子、不要文字、不要其他東西。',
  film: '照附上的三視圖，做一段角色在原地轉一圈的影片。鏡頭固定，不縮放、不移動、不晃。角色站在畫面正中間，從頭到腳都看得到。身體像站在轉盤上一樣，以固定的速度轉整整 360 度：正面、側面、背面、另一個側面，再回到正面，最後一格和第一格相同。不走路、不換姿勢，頭髮和衣服不要大幅飄動，也不要多出或少掉任何飾品。臉、髮型、衣服、身材從頭到尾一致。背景是純白色，沒有影子，沒有聲音。',
} as const;

export const NAMES: {
  cover: Record<Display['cover'], string>;
  base: Record<Display['base'], string>;
  top: Record<Display['top'], string>;
  card: Record<Display['card'], string>;
  scene: Record<Display['scene'], string>;
  bits: Record<Display['bits'], string>;
  ratio: Record<Display['ratio'], string>;
  shot: Record<Shot, string>;
  rack: Record<Shelf['rack'], string>;
} = {
  cover: {
    off: '只有角色',
    none: '轉台',
    box: '壓克力方盒',
    tube: '壓克力圓筒',
    dome: '玻璃鐘罩',
  },
  base: {
    color: '霧面',
    gloss: '亮面',
    wood: '木頭',
    marble: '大理石',
    gold: '金色金屬',
    silver: '銀色金屬',
    clear: '透明壓克力',
    none: '沒有底座',
  },
  top: {
    plain: '素面',
    dial: '刻度',
    magic: '魔法陣',
    grid: '戰棋格子',
    check: '棋盤格',
    stars: '星星',
    petals: '一圈花',
    emblem: '紋樣',
  },
  card: {
    none: '沒有',
    sky: '藍天',
    stars: '星空',
    rays: '放射線',
    dots: '圓點',
    check: '格紋',
    view: '風景',
    own: '自己的圖',
  },
  scene: {
    none: '透明',
    studio: '暖白攝影棚',
    black: '黑色展示台',
    pastel: '粉彩',
    desk: '木桌與窗邊',
    neon: '霓虹燈',
    cabinet: '木頭展示櫃',
    space: '星雲',
    view: '風景',
    own: '自己的圖',
  },
  bits: { none: '沒有', glow: '光點', star: '星星', petal: '花瓣', snow: '雪' },
  ratio: { auto: '自動', '1:1': '1:1', '4:5': '4:5', '9:16': '9:16', '16:9': '16:9' },
  shot: { full: '全身', half: '半身', face: '臉部' },
  rack: { wood: '木頭', white: '白色', black: '黑色', none: '透明' },
};
