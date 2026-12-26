/** 選項的名稱與提示詞的寫法（中英文）：身分、五官、布料、花紋、畫面。純資料。 */
import type { Build, PatternId, Sex } from './figure/body';
import type { BangId, EyeId, MoodId } from './figure/head';

export interface Term {
  /** 介面上的名稱，也是中文提示詞的寫法（有 `say` 時用 `say`） */
  zh: string;
  en: string;
  say?: string;
}
const T = (zh: string, en: string, say?: string): Term => ({ zh, en, say });
export const said = (t: Term): string => t.say ?? t.zh;
export const keysOf = <K extends string>(o: Record<K, unknown>): K[] => Object.keys(o) as K[];

/* ---------- 人 ---------- */
export const SEX: Record<Sex, Term> = {
  f: T('女性', 'woman'),
  m: T('男性', 'man'),
  n: T('中性', 'androgynous person', '中性外表的人'),
};
export const AGE = {
  child: T('小孩', 'child'),
  teen: T('青少年', 'teenage'),
  young: T('年輕', 'young adult'),
  adult: T('成年', 'adult'),
  middle: T('中年', 'middle-aged'),
  old: T('老年', 'elderly'),
} satisfies Record<string, Term>;
export type AgeId = keyof typeof AGE;
export const BUILD: Record<Build, Term> = {
  standard: T('標準', 'average build', '身材勻稱'),
  slim: T('纖細', 'slender build', '身材纖細'),
  tall: T('高挑', 'tall slender build', '身材高挑'),
  athletic: T('結實', 'athletic build', '身材結實'),
  strong: T('壯碩', 'heavily muscular broad build', '身材壯碩'),
  round: T('圓潤', 'plump rounded build', '身材圓潤'),
  small: T('嬌小', 'petite build', '身材嬌小'),
};
/** 種族的中文說明（英文寫在圖的資料裡） */
export const RACE_SAY: Record<string, string> = {
  human: '',
  elf: '精靈，耳朵尖而長',
  'dark-elf': '黑暗精靈，耳朵尖而長',
  dwarf: '矮人，個子矮而厚實',
  orc: '半獸人，下排有小獠牙',
  cat: '貓耳族，有貓耳和貓尾巴',
  dog: '犬耳族，有垂下來的狗耳朵和蓬鬆的尾巴',
  fox: '狐族，有狐狸耳朵和蓬鬆的大尾巴',
  wolf: '狼族，有狼耳朵和蓬亂的尾巴',
  rabbit: '兔耳族，有長長的兔耳朵',
  demon: '惡魔，頭上有彎角，尾巴末端像黑桃',
  dragon: '龍裔，有角、臉頰上的鱗片和粗尾巴',
  angel: '天使，背後有白色羽翼，頭上有光環',
  fallen: '墮天使，背後有黑色羽翼，光環有裂痕',
  vampire: '吸血鬼，有小小的尖牙',
  fairy: '妖精，背後有半透明的昆蟲翅膀',
  mermaid: '人魚的後裔，耳朵像魚鰭，皮膚上有淡淡的鱗片',
  robot: '機械人偶，看得到接縫和關節',
  ghost: '幽靈，身體半透明，發著淡淡的光',
  zombie: '不死者，皮膚上有縫線',
};
export const BANG: Record<BangId, Term> = {
  none: T('沒有瀏海', 'no bangs, forehead showing', '露出額頭'),
  full: T('齊瀏海', 'straight blunt bangs'),
  airy: T('空氣瀏海', 'light wispy bangs'),
  side: T('斜瀏海', 'side-swept bangs'),
  curtain: T('八字瀏海', 'curtain bangs'),
  middle: T('中分', 'center-parted hair'),
  choppy: T('碎瀏海', 'choppy bangs'),
  oneeye: T('遮住一隻眼睛', 'long bangs covering one eye', '瀏海遮住一隻眼睛'),
  swept: T('往上撥', 'bangs swept up', '瀏海往上撥'),
  spiky: T('刺刺的瀏海', 'spiky bangs'),
};
export const EYE: Record<EyeId, Term> = {
  round: T('圓眼睛', 'large round eyes'),
  almond: T('杏眼', 'almond-shaped eyes'),
  droopy: T('下垂眼', 'gentle droopy eyes'),
  upturned: T('上揚的眼睛', 'sharp upturned eyes'),
  narrow: T('細長的眼睛', 'narrow eyes'),
};
export const MOOD: Record<MoodId, Term> = {
  calm: T('平靜', 'calm neutral expression', '表情平靜'),
  smile: T('微笑', 'gentle smile', '帶著微笑'),
  grin: T('大笑', 'big cheerful laugh', '開懷大笑'),
  smirk: T('壞笑', 'confident smirk', '嘴角上揚的壞笑'),
  serious: T('嚴肅', 'serious determined look', '表情嚴肅'),
  angry: T('生氣', 'angry glare', '生氣地瞪著'),
  sad: T('難過', 'sad downcast expression', '表情難過'),
  cry: T('流淚', 'crying with tears on the cheeks', '流著眼淚'),
  shy: T('害羞', 'shy blushing expression', '害羞臉紅'),
  surprised: T('驚訝', 'surprised wide-eyed expression', '驚訝地睜大眼睛'),
  tired: T('疲倦', 'tired expression with dark circles', '疲倦，有黑眼圈'),
  scared: T('害怕', 'terrified expression', '害怕得睜大眼睛'),
  closed: T('閉著眼睛', 'eyes gently closed'),
  wink: T('眨眼', 'playful wink', '俏皮地眨一隻眼睛'),
};

/* ---------- 衣服 ---------- */
/** 布料：只寫進提示詞，圖上不會變 */
export const STUFF = {
  none: T('不指定', ''),
  cotton: T('棉', 'cotton', '棉質'),
  linen: T('亞麻', 'linen', '亞麻'),
  wool: T('羊毛', 'wool', '羊毛'),
  tweed: T('粗花呢', 'tweed', '粗花呢'),
  knit: T('針織', 'chunky knit', '針織'),
  denim: T('丹寧', 'denim', '丹寧布'),
  leather: T('皮革', 'leather', '皮革'),
  suede: T('麂皮', 'suede', '麂皮'),
  silk: T('絲綢', 'silk', '絲綢'),
  satin: T('緞面', 'glossy satin', '緞面'),
  velvet: T('絲絨', 'velvet', '絲絨'),
  lace: T('蕾絲', 'lace', '蕾絲'),
  chiffon: T('雪紡', 'sheer chiffon', '雪紡'),
  brocade: T('織錦', 'embroidered brocade', '織錦'),
  canvas: T('帆布', 'canvas', '帆布'),
  fur: T('毛皮', 'faux fur', '毛皮'),
  vinyl: T('漆皮', 'shiny vinyl', '漆皮'),
  tech: T('機能布', 'technical fabric', '機能布'),
  worn: T('破舊', 'worn and patched', '破舊、有補丁的'),
} satisfies Record<string, Term>;
export type StuffId = keyof typeof STUFF;
export const PATTERN: Record<PatternId, Term> = {
  plain: T('素色', ''),
  stripe: T('直條紋', 'vertical striped'),
  pinstripe: T('細條紋', 'pinstriped'),
  hstripe: T('橫條紋', 'horizontal striped'),
  check: T('格紋', 'plaid'),
  gingham: T('小方格', 'gingham'),
  argyle: T('菱格紋', 'argyle'),
  dots: T('圓點', 'polka dot'),
  floral: T('花朵圖案', 'floral print'),
  stars: T('星星圖案', 'star print'),
  camo: T('迷彩', 'camouflage'),
  damask: T('古典花紋', 'damask patterned'),
};

/* ---------- 畫面 ---------- */
/** 要畫的是哪一種圖：第一句與構圖都照這個寫 */
export const AIM = {
  sprite: T('立繪', 'character sprite'),
  sheet: T('三視圖設定圖', 'character turnaround sheet'),
  card: T('角色設定卡', 'character design card'),
  items: T('服裝拆解圖', 'outfit breakdown sheet'),
  icon: T('頭像', 'portrait icon'),
  moods: T('表情差分', 'expression sheet'),
  scene: T('場景插圖', 'scene illustration'),
  cast: T('出場圖', 'character key visual'),
  swap: T('照圖換姿勢', 'pose transfer'),
  dress: T('照圖換衣服', 'outfit swap'),
} satisfies Record<string, Term>;
export type AimId = keyof typeof AIM;
export const AIM_HINT: Record<AimId, string> = {
  sprite: '一個人、全身、素色背景，去背後放進跑團房間。',
  sheet: '正面、側面、背面三個角度排成一張。',
  card: '整張排好的角色卡，四種版型可以選。',
  items: '一個全身，旁邊把每一件衣服、配件分開畫。',
  icon: '胸口以上，背景簡單，適合棋子與頭像。',
  moods: '同一個人的六種表情排成一張。',
  scene: '人在場景裡，背景、光線都會寫進去。',
  cast: '一個人的直式主視覺，適合把好幾張參考圖合成同一個角色。背景在「畫面」挑。',
  swap: '先貼角色的圖，再貼姿勢的圖。角色照第一張，姿勢照第二張。',
  dress: '先貼角色的圖。臉和髮型照原本的，只換成這裡選的衣服。',
};
/** 這幾種用得到姿勢與鏡頭 */
export const AIM_POSED: readonly AimId[] = ['sprite', 'icon', 'scene', 'cast', 'swap'];
/** 參考圖用不到的：自己有固定的貼圖方式 */
export const AIM_FIXED: readonly AimId[] = ['swap', 'dress'];

/** 角色設定卡的版型：設定圖和提示詞共用 */
export const LAYOUT = {
  outfit: T('服裝拆解', 'outfit reference'),
  classic: T('經典設定表', 'classic setting sheet'),
  studio: T('攝影棚四格', 'studio four-panel'),
  lineup: T('白底並排', 'white lineup'),
} satisfies Record<string, Term>;
export type LayoutId = keyof typeof LAYOUT;
export const LAYOUT_HINT: Record<LayoutId, string> = {
  outfit: '三視圖、每一件衣服的正面背面與細節、配色。',
  classic: '4:3。個人資料欄、全身、頭部的角度與表情、衣服細節。',
  studio: '3:2。左邊臉部特寫，右邊正面、側面、背面，灰色攝影棚。',
  lineup: '16:9。三視圖加三個頭部角度，純白背景，沒有字。',
};

export const STYLE = {
  none: T('不指定', ''),
  anime: T(
    '日系動畫',
    'clean modern anime style, cel shading, crisp line art',
    '日系動畫風，賽璐璐上色，線條乾淨',
  ),
  novel: T(
    '輕小說插圖',
    'polished light novel illustration, soft shading, detailed eyes',
    '輕小說插圖風，柔和的陰影，眼睛細緻',
  ),
  thick: T(
    '厚塗',
    'painterly anime style, thick brushwork, rich color',
    '厚塗風，看得到筆觸，顏色飽滿',
  ),
  webtoon: T(
    '韓系條漫',
    'Korean webtoon style, sharp lines, glossy shading',
    '韓系條漫風，線條俐落，光澤感',
  ),
  water: T('水彩', 'soft watercolor painting on textured paper', '透明水彩，有紙的紋理'),
  storybook: T(
    '手繪童話',
    'hand-painted storybook illustration, warm and gentle',
    '手繪童話繪本風，溫暖柔和',
  ),
  manga: T(
    '黑白漫畫',
    'black and white manga ink drawing with screentones',
    '黑白漫畫，墨線加網點',
  ),
  horror: T(
    '怪奇漫畫',
    'horror manga style, dense hatching, unsettling mood',
    '怪奇漫畫風，細密的排線，氣氛不安',
  ),
  engraving: T(
    '銅版畫',
    'antique copperplate engraving, fine cross-hatching',
    '古典銅版畫，細密的交叉排線',
  ),
  sketch: T('鉛筆素描', 'loose pencil sketch', '鉛筆素描'),
  oil: T('油畫', 'classical oil painting, dramatic brushwork', '古典油畫'),
  fantasy: T(
    '奇幻設定集',
    'fantasy tabletop RPG rulebook illustration, detailed and heroic',
    '奇幻規則書插圖風，細節豐富',
  ),
  deco: T(
    '裝飾藝術海報',
    '1920s Art Deco poster, flat shapes, geometric borders',
    '1920 年代裝飾藝術海報，平塗色塊與幾何線條',
  ),
  pulp: T('廉價小說封面', '1930s pulp magazine cover painting', '1930 年代廉價小說雜誌封面'),
  ukiyo: T('浮世繪', 'ukiyo-e woodblock print', '浮世繪木版畫'),
  inkwash: T('水墨', 'East Asian ink wash painting', '水墨畫'),
  flat: T('扁平插畫', 'minimal flat vector illustration', '扁平向量插畫'),
  pixel: T('像素畫', '16-bit pixel art', '16 位元像素畫'),
  render: T('3D 遊戲角色', 'high quality stylized 3D game character render', '3D 遊戲角色算圖'),
  totem: T(
    '幾何圖騰',
    'geometric totem emblem, uniform thick line weight, flat color blocks, thin gaps between shapes, limited three-color palette, modern logo design',
    '幾何圖騰風，線條一樣粗，平塗的色塊之間留細縫，只用三種顏色，像現代的標誌',
  ),
  photo: T(
    '寫實照片',
    'realistic photograph, natural skin texture, 85mm lens',
    '寫實照片，自然的皮膚質感，85mm 鏡頭',
  ),
  film: T(
    '電影劇照',
    'cinematic film still, shallow depth of field, film grain',
    '電影劇照，淺景深，底片顆粒',
  ),
} satisfies Record<string, Term>;
export type StyleId = keyof typeof STYLE;

export const BACKDROP = {
  white: T('純白', 'plain white background', '純白背景'),
  gray: T('淺灰', 'plain light gray studio background', '淺灰色的素色背景'),
  green: T(
    '綠幕（好去背）',
    'solid flat chroma green background, no shadow',
    '純綠色背景，沒有影子，方便去背',
  ),
  mansion: T(
    '洋館走廊',
    'dim hallway of an old Western mansion, dark wood and portraits',
    '老洋館昏暗的走廊，深色木板與肖像畫',
  ),
  library: T('古老的圖書館', 'old library with towering bookshelves', '書架高聳的古老圖書館'),
  office: T(
    '偵探事務所',
    '1920s detective office with blinds and a cluttered desk',
    '1920 年代的偵探事務所，百葉窗與堆滿文件的桌子',
  ),
  street: T(
    '1920 年代街道',
    '1920s city street with vintage cars and street lamps',
    '1920 年代的街道，有老爺車和路燈',
  ),
  alley: T(
    '下雨的巷子',
    'narrow rainy alley at night with wet reflections',
    '下雨的夜晚小巷，地面有反光',
  ),
  bar: T('地下酒吧', 'smoky underground speakeasy bar', '煙霧繚繞的地下酒吧'),
  hospital: T('醫院走廊', 'deserted hospital corridor', '空無一人的醫院走廊'),
  school: T('教室', 'classroom by the windows', '窗邊的教室'),
  cafe: T('咖啡館', 'cozy cafe', '溫馨的咖啡館'),
  room: T('房間', 'lived-in bedroom', '有生活感的房間'),
  station: T('車站月台', 'quiet train platform', '安靜的車站月台'),
  town: T(
    '台灣老街',
    'old street in Taiwan with arcades and vintage shop signs',
    '台灣老街，騎樓與老招牌',
  ),
  temple: T(
    '廟宇',
    'Taiwanese temple with red lanterns and incense smoke',
    '台灣的廟，紅燈籠與香煙',
  ),
  shrine: T('神社', 'Japanese shrine with torii gates', '日本神社，有鳥居'),
  bamboo: T('竹林', 'misty bamboo forest', '霧中的竹林'),
  palace: T('古代宮殿', 'ancient Chinese palace courtyard', '古代中國宮殿的庭院'),
  forest: T('森林', 'deep forest with shafts of light', '有光線穿過的深林'),
  ruins: T('遺跡', 'overgrown ancient ruins', '長滿植物的古代遺跡'),
  tavern: T('奇幻酒館', 'fantasy tavern with wooden beams and candles', '奇幻酒館，木梁與蠟燭'),
  castle: T('城堡大廳', 'grand castle throne room', '城堡的王座大廳'),
  dungeon: T('地下城', 'stone dungeon lit by torches', '火把照亮的石造地下城'),
  altar: T('祭壇', 'ritual altar with candles and strange symbols', '擺滿蠟燭、畫著奇怪符號的祭壇'),
  snow: T('雪原', 'vast snowfield', '遼闊的雪原'),
  sea: T('海邊', 'seaside cliff with waves', '有浪的海邊懸崖'),
  flowers: T('花田', 'field of flowers', '花田'),
  stars: T('星空', 'vast starry sky', '滿天的星空'),
  city: T('霓虹城市', 'neon-lit cyberpunk city at night', '夜晚的霓虹城市'),
  ship: T('太空船', 'spaceship interior', '太空船內部'),
  stage: T('舞台', 'theater stage with red curtains', '有紅色布幕的舞台'),
} satisfies Record<string, Term>;
export type BackdropId = keyof typeof BACKDROP;
/** 沒有場景的背景 */
export const PLAIN_BACKDROPS: readonly BackdropId[] = ['white', 'gray', 'green'];

export const LIGHT = {
  none: T('不指定', ''),
  soft: T('柔和', 'soft even lighting', '柔和均勻的光'),
  studio: T('棚燈', 'studio lighting with a rim light', '攝影棚燈光，有輪廓光'),
  day: T('日光', 'bright natural daylight', '明亮的自然光'),
  golden: T('夕陽', 'warm golden hour light', '溫暖的夕陽光'),
  moon: T('月光', 'cold moonlight', '冷冷的月光'),
  candle: T('燭光', 'flickering candlelight', '搖曳的燭光'),
  lamp: T('手電筒', 'harsh flashlight beam in the dark', '黑暗中手電筒的光'),
  neon: T('霓虹燈', 'colorful neon glow', '彩色的霓虹燈光'),
  back: T('逆光', 'strong backlight with a glowing outline', '逆光，輪廓發亮'),
  under: T('從下往上照', 'eerie underlighting', '從下往上照的詭異光線'),
  noir: T('強烈明暗', 'high contrast chiaroscuro lighting', '明暗對比強烈'),
  window: T('窗光', 'light falling through a window', '從窗戶照進來的光'),
} satisfies Record<string, Term>;
export type LightId = keyof typeof LIGHT;

export const TONE = {
  none: T('不指定', ''),
  calm: T('寧靜', 'quiet and peaceful mood', '寧靜'),
  mystery: T('神祕', 'mysterious mood', '神祕'),
  dread: T('不安', 'creeping dread, cosmic horror mood', '讓人不安、像宇宙恐怖故事'),
  lonely: T('孤寂', 'lonely melancholic mood', '孤寂'),
  heroic: T('英勇', 'heroic and epic mood', '英勇壯闊'),
  tense: T('緊張', 'tense and dangerous mood', '緊張'),
  warm: T('溫馨', 'warm and cozy mood', '溫馨'),
  bright: T('歡樂', 'cheerful lively mood', '歡樂'),
  dreamy: T('夢幻', 'dreamy ethereal mood', '夢幻'),
  solemn: T('莊嚴', 'solemn and sacred mood', '莊嚴'),
} satisfies Record<string, Term>;
export type ToneId = keyof typeof TONE;

export const RATIO = {
  none: T('不寫', ''),
  '2:3': T('2:3 直式', '2:3 vertical', '2:3 直式'),
  '3:4': T('3:4 直式', '3:4 vertical', '3:4 直式'),
  '9:16': T('9:16 直式', '9:16 vertical', '9:16 直式'),
  '1:1': T('1:1 方形', '1:1 square', '1:1 方形'),
  '4:3': T('4:3 橫式', '4:3 horizontal', '4:3 橫式'),
  '3:2': T('3:2 橫式', '3:2 horizontal', '3:2 橫式'),
  '16:9': T('16:9 橫式', '16:9 horizontal', '16:9 橫式'),
} satisfies Record<string, Term>;
export type RatioId = keyof typeof RATIO;
