/** 服裝紙型產生器的文字 */
import type { FabricId } from '@/core/cloth';
import type {
  Chest,
  Collar,
  Cuff,
  Fit,
  Kind,
  Legs,
  Neck,
  NumberKey,
  Open,
  Skirt,
  Sleeve,
  Waist,
} from './design';
import type { Gathered, Need } from './draft';
import type { Print } from './model';
import type { PartId } from './pattern';
import type { MeasureId, Who } from './sizes';

export const TITLE = '服裝紙型產生器';
export const WHO_NAMES: Record<Who, string> = {
  woman: '女性',
  man: '男性',
  child: '兒童',
  doll: '娃娃',
  plush: '布偶',
};
export const MEASURE_NAMES: Record<MeasureId, string> = {
  bust: '胸圍',
  waist: '腰圍',
  hip: '臀圍',
  height: '身高',
  shoulder: '肩寬',
  neck: '頸圍',
  back: '背長',
  armDepth: '肩到腋下',
  arm: '手臂長',
  upper: '上臂圍',
  wrist: '手腕圍',
  hand: '手掌圍',
  hipDrop: '腰到臀',
  rise: '腰到褲襠',
  leg: '腰到地板',
  head: '頭圍',
};
export const MEASURE_HINTS: Partial<Record<MeasureId, string>> = {
  shoulder: '背後，左肩點到右肩點',
  back: '後頸突出的骨頭到腰',
  armDepth: '脖子旁最高的地方，垂直往下到腋下',
  arm: '肩點到手腕',
  hand: '拇指收起來，最寬的地方一圈',
  rise: '坐著，從腰量到椅面',
  leg: '從腰最細的地方量到地板',
  head: '額頭一圈',
};
export const KIND_NAMES: Record<Kind, string> = {
  top: '上衣',
  skirt: '裙子',
  pants: '褲子',
  cape: '披風',
};
export const NECK_NAMES: Record<Neck, string> = { round: '圓領', v: 'V 領', square: '方領' };
export const COLLAR_NAMES: Record<Collar, string> = {
  none: '沒有領子',
  stand: '立領',
  shirt: '襯衫領',
  peter: '小圓領',
  sailor: '水手領',
  ruffle: '荷葉領',
  bow: '蝴蝶結領',
  hood: '帽子',
};
export const OPEN_NAMES: Record<Open, string> = {
  front: '前開釦子',
  zip: '前開拉鍊',
  back: '後開',
  slit: '前開衩',
  pull: '套頭',
};
export const CHEST_NAMES: Record<Chest, string> = {
  plain: '平順',
  gather: '領口抽皺',
  yoke: '肩襠抽皺',
};
export const FIT_NAMES: Record<Fit, string> = { slim: '合身', regular: '一般', loose: '寬鬆' };
export const SKIRT_NAMES: Record<Skirt, string> = {
  none: '不接裙子',
  flare: '圓裙',
  gather: '抽皺裙',
  tier: '蛋糕裙',
  pleat: '百褶裙',
  aline: 'A 字裙',
};
export const SLEEVE_NAMES: Record<Sleeve, string> = {
  none: '無袖',
  plain: '一般袖',
  puff: '泡泡袖',
  bishop: '主教袖',
  lantern: '燈籠袖',
  bell: '喇叭袖',
};
export const CUFF_NAMES: Record<Cuff, string> = {
  hem: '直接摺邊',
  band: '袖口布',
  elastic: '鬆緊帶',
  ruffle: '荷葉邊',
};
export const WAIST_NAMES: Record<Waist, string> = { band: '腰頭', elastic: '鬆緊帶' };
export const LEG_NAMES: Record<Legs, string> = {
  slim: '窄管',
  straight: '直筒',
  wide: '寬管',
  bloomer: '燈籠褲',
};
export const CAPE_NECK_NAMES = { none: '不加領子', stand: '立領', hood: '帽子' } as const;
export const PART_NAMES: Record<PartId, string> = {
  collar: '領子',
  open: '開口',
  chest: '胸口',
  body: '衣身',
  sleeve: '袖子',
  cuff: '袖口',
  skirt: '裙子',
  waist: '腰',
  pants: '褲子',
  cape: '披風',
};
export const NUMBER_NAMES: Record<NumberKey, string> = {
  neckWide: '領口往外開',
  neckDeep: '領口往下開',
  collarSize: '領子大小',
  chestFull: '抽皺的量',
  ease: '鬆份',
  long: '衣長',
  flare: '下襬張開',
  skirtLong: '裙長',
  skirtFull: '裙子多蓬',
  sleeveLong: '袖長',
  capFull: '肩膀的皺褶',
  cuffFull: '袖口的皺褶',
  legLong: '褲長',
  legWide: '褲管寬',
  capeFull: '披風多寬',
  capeLong: '披風長',
};
/** 紙型片的名字 */
export const PIECES = {
  front: '前片',
  back: '後片',
  frontYoke: '前肩襠',
  backYoke: '後肩襠',
  frontFacing: '前領口貼邊',
  backFacing: '後領口貼邊',
  slitFacing: '前開衩貼邊',
  collar: '領子',
  collarStand: '領台',
  collarFall: '領片',
  ruffle: '荷葉領',
  hood: '帽子',
  neckBand: '領圍布',
  bow: '蝴蝶結',
  knot: '蝴蝶結中間',
  tail: '蝴蝶結飄帶',
  sleeve: '袖子',
  cuff: '袖口布',
  cuffFrill: '袖口荷葉邊',
  skirtF: '前裙片',
  skirtB: '後裙片',
  skirtF2: '前裙片第二層',
  skirtB2: '後裙片第二層',
  skirtF3: '前裙片第三層',
  skirtB3: '後裙片第三層',
  band: '腰頭',
  pantsF: '前褲片',
  pantsB: '後褲片',
  cape: '後披風片',
  gore: '披風片',
} as const;

export const GATHER_NAMES: Record<Gathered['id'], string> = {
  chest: '胸口',
  collar: '荷葉領',
  cap: '袖山（一隻）',
  cuff: '袖口（一隻）',
  cuffFrill: '袖口荷葉邊（一隻）',
  skirt: '裙子的腰',
  tier: '下一層',
  waist: '腰',
  leg: '褲腳（一隻）',
};
/** 抽皺的地方是哪個欄位在管 */
export const NEED_NAMES: Record<Need['id'], string> = {
  button: '釦子',
  zip: '拉鍊',
  velcro: '薄的魔鬼氈',
  elastic: '腰的鬆緊帶',
  legElastic: '褲腳的鬆緊帶',
  cuffElastic: '袖口的鬆緊帶',
  bias: '包領口的斜布條',
  armBias: '包袖襱的斜布條',
  hook: '裙鉤',
  ribbon: '綁帶',
  interfacing: '薄布襯',
};
/** 縫在一起的邊 */
export const SEAM_NAMES: Record<string, string> = {
  side: '身側',
  shoulder: '肩線',
  waist: '上衣接裙子',
  skirtSide: '裙子身側',
  skirtSide2: '第二層身側',
  skirtSide3: '第三層身側',
  tierF2: '前裙第一、二層',
  tierB2: '後裙第一、二層',
  tierF3: '前裙第二、三層',
  tierB3: '後裙第二、三層',
  armF: '前袖襱接袖子',
  armB: '後袖襱接袖子',
  under: '袖下',
  cuff: '袖子接袖口',
  cuffSide: '袖口兩端',
  yokeFront: '前片接肩襠',
  yokeBack: '後片接肩襠',
  neck: '領口接領子',
  collarFall: '領台接領片',
  hood: '帽子的後面',
  band: '接腰頭',
  legOut: '褲管外側',
  legIn: '褲管內側',
};
export const PRINT_NAMES: Record<Print, string> = {
  solid: '素色',
  stripe: '直條',
  gingham: '小方格',
  dots: '圓點',
  plaid: '格紋',
};
export const FABRIC_LABELS: Record<FabricId, string> = {
  cotton: '棉布',
  linen: '麻布',
  chiffon: '薄紗',
  silk: '絲綢',
  knit: '針織',
  wool: '毛料',
  denim: '丹寧',
  velvet: '絲絨',
  leather: '皮革',
};
export const SKIRT_FULL: Record<Exclude<Skirt, 'none'>, { label: string; unit: string }> = {
  flare: { label: '圓的多少', unit: '%' },
  gather: { label: '布是腰的幾倍', unit: '%' },
  tier: { label: '每一層是上一層的幾倍', unit: '%' },
  pleat: { label: '下襬多張開', unit: '%' },
  aline: { label: '下襬是臀圍的幾倍', unit: '%' },
};
export const S = {
  usage: [
    '在「開始」挑一個最接近的範本，或直接到「款式」選衣服的種類。',
    '在「身體」選做給誰、選尺寸，再把量到的數字填進去；娃娃和布偶也有。',
    '在「款式」一個部位一個部位改；點立體預覽上的袖子，就會跳到袖子。剛剛改到的紙型會變成淡藍色。',
    '「布料」可以換布的軟硬、花色，看垂下來的樣子；「縫份」改紙型外面多留多少。',
    '「匯出」存成實際大小的 PDF：用家裡的印表機印成很多張拼起來，或存一整張拿去影印店；下面有縫製順序和材料。',
    '紙型是照尺寸算出來的，沒有實際縫過：先用便宜的布試做一件，合身再剪正式的布。',
  ],
  noWebgl: '這個瀏覽器不能顯示 3D，沒辦法看立體的樣子；紙型和匯出照常可以用。',
  failed: '立體預覽算到一半出錯了，改一下設定會重試；紙型不受影響。',
  building: '正在縫第一件…',
  canvas: '衣服的立體預覽',
  trial: '沒有實際縫過，先用便宜的布試做一件。',
} as const;
