import type { Channel, LayerNumber, LinkEvent, Motion, Shape, Surface } from '@/core/spellfx';
import type { Act, Outcome, Style, Voice } from './rules';

export const S = {
  name: '立體技能特效',
  usage: [
    '在「特效」挑一個現成的：精選、招式、組合或單一零件。滑鼠移到小圖上會先播給你看，按一下就換上去。',
    '想自己配時，把「按下去」改成「加進來」，再挑零件或組合，最多疊 24 層；加之前可以先調大小、時間、高度和顏色。',
    '在預覽上拖曳可以轉鏡頭、滾輪放大，特效是立體的，從哪個角度看都可以。「畫面」裡可以讓鏡頭自己繞圈，也可以改尺寸、燈光和亮度。',
    '「圖層」可以改每一層的動作、顏色、大小與時間，也可以讓一層接在另一層後面、沿著路線走，或加上風和地板。',
    '挑了招式以後到「試放」：按住蓄力、拖曳瞄準、放開發射，看命中、被擋下、打在地上各是什麼樣子，再把滿意的那一發存成動畫。',
    '聲音會照每一層的動作自動配好，「聲音」裡可以換風格、換一種配法，或一層一層自己挑。',
    '背景是透明的。放進 CCFOLIA 用 WebP 或 APNG；OBS 用透明 WebM，影片裡會有聲音；做遊戲可以用精靈圖。',
    '全部在你的瀏覽器裡計算，不會上傳；做出來的圖和聲音可以自由使用。',
  ],
} as const;

export const MOTION_LABEL: Record<Motion, string> = {
  vortex: '漩渦',
  orbit: '繞圈',
  burst: '往外炸開',
  fountain: '噴泉',
  rain: '落下',
  drift: '飄浮',
  gather: '聚到中心',
  nova: '球形爆開',
  surge: '三股匯集',
  arc: '拋物線飛過',
  infall: '被吸進去',
  bolt: '閃電',
  beam: '光束',
  blade: '刀光',
  shader: '光紋',
  wave: '衝擊波',
  ground: '地面裂痕',
  horizon: '黑洞',
  fireball: '火球',
  volume: '煙霧與火焰',
  ice: '冰柱',
  rock: '岩石',
  debris: '飛散的碎塊',
};
export const SURFACE_LABEL: Record<Surface, string> = {
  shell: '球面',
  petals: '花瓣面',
  plane: '平面',
};
const PARTICLE: Partial<Record<Shape, string>> = {
  spark: '光點',
  star: '星星',
  mist: '霧',
  shard: '菱形',
};
const UPRIGHT: Partial<Record<Shape, string>> = {
  spark: '直立',
  star: '平躺',
  shard: '側面',
};
/** 同一個「樣子」在不同動作裡是不同的東西；沒列到的動作沒有這個選項 */
const SHAPES: Partial<Record<Motion, Partial<Record<Shape, string>>>> = {
  beam: { spark: '細雷射', star: '纏繞的螺旋', mist: '電漿', shard: '一節一節' },
  blade: { spark: '乾淨的光', star: '交織的線', mist: '霧氣', shard: '跳動的光' },
  volume: {
    spark: '火焰',
    mist: '煙',
    star: '爆炸',
    shard: '往一邊噴',
    dust: '貼著地面的塵土',
  },
  shader: UPRIGHT,
  wave: { spark: '一圈環', mist: '斜斜的光幕' },
  ice: { shard: '立體的柱子', spark: '薄片' },
};
const SHAPELESS: ReadonlySet<Motion> = new Set([
  'ground',
  'horizon',
  'fireball',
  'rock',
  'debris',
  'bolt',
]);
const PETALS: ReadonlySet<Motion> = new Set(['vortex', 'orbit', 'rain', 'drift', 'fountain']);
export function shapeOptions(motion: Motion, surface: Surface): { value: Shape; label: string }[] {
  if (SHAPELESS.has(motion)) return [];
  const list = {
    ...(SHAPES[motion] ?? PARTICLE),
    ...(PETALS.has(motion) ? { petal: '花瓣' } : {}),
    ...(motion === 'shader' && surface === 'plane' ? { mist: '一直面向鏡頭' } : {}),
  };
  return (Object.entries(list) as [Shape, string][]).map(([value, label]) => ({ value, label }));
}
/** 沒有自己取名的圖層：動作加上樣子，好分辨 */
export function layerLabel(
  l: { name: string; motion: Motion; shape: Shape; surface: Surface },
  pattern?: string,
) {
  if (l.name) return l.name;
  const motion = MOTION_LABEL[l.motion];
  if (pattern) return `${motion}：${pattern}`;
  const shape = shapeOptions(l.motion, l.surface).find((o) => o.value === l.shape);
  return shape && l.motion !== 'shader' ? `${motion}（${shape.label}）` : motion;
}
export const shapeTitle = (motion: Motion) =>
  motion === 'shader' ? '朝哪裡' : motion === 'volume' ? '哪一種' : '樣子';

/** 每種動作用得到的數值，照顯示的順序 */
export const FIELDS: Record<Motion, readonly LayerNumber[]> = {
  vortex: ['count', 'size', 'radius', 'height', 'turns', 'spread', 'trail', 'gravity'],
  orbit: ['count', 'size', 'radius', 'height', 'turns', 'spread', 'trail', 'gravity'],
  burst: ['count', 'size', 'radius', 'height', 'turns', 'spread', 'trail', 'gravity'],
  fountain: ['count', 'size', 'radius', 'height', 'turns', 'spread', 'trail', 'gravity'],
  rain: ['count', 'size', 'radius', 'height', 'turns', 'trail', 'gravity'],
  drift: ['count', 'size', 'radius', 'height', 'turns', 'spread', 'trail', 'gravity'],
  gather: ['count', 'size', 'radius', 'height', 'turns', 'spread', 'trail', 'gravity'],
  nova: ['count', 'size', 'radius', 'height', 'turns', 'spread', 'trail', 'gravity'],
  surge: ['count', 'size', 'radius', 'height', 'turns', 'spread', 'trail', 'gravity'],
  arc: ['count', 'size', 'radius', 'height', 'spread', 'trail'],
  infall: ['count', 'size', 'radius', 'height', 'turns', 'spread', 'trail'],
  bolt: ['count', 'size', 'radius', 'height', 'spread'],
  beam: ['size', 'radius', 'height', 'turns', 'spread', 'trail'],
  blade: ['radius', 'height', 'turns', 'size', 'spread', 'trail', 'gravity'],
  shader: ['radius', 'depth', 'turns'],
  wave: ['radius', 'depth'],
  ground: ['radius'],
  horizon: ['radius'],
  fireball: ['count', 'size', 'radius', 'height', 'spread'],
  volume: ['count', 'size', 'spread', 'turns', 'linger', 'radius', 'height', 'gravity'],
  ice: ['count', 'size', 'radius', 'height', 'spread'],
  rock: ['size', 'spread', 'turns', 'radius', 'height', 'gravity'],
  debris: ['count', 'size', 'radius', 'height', 'turns', 'spread', 'gravity'],
};
export const NUMBER_LABEL: Record<LayerNumber, string> = {
  count: '數量',
  size: '每一個的大小',
  glow: '亮度',
  life: '一次幾秒',
  delay: '晚幾秒開始',
  radius: '往外多遠',
  height: '高度',
  offset: '中心的高度',
  turns: '轉幾圈',
  spread: '散開的程度',
  trail: '拖尾',
  gravity: '重力',
  depth: '厚度',
  linger: '停止後再飄多久',
};
/** 換一種說法比較好懂的 */
const OTHER: Partial<Record<Motion, Partial<Record<LayerNumber, string>>>> = {
  beam: {
    size: '粗細',
    radius: '左右多長',
    height: '兩端的高低差',
    turns: '螺旋轉幾圈',
    spread: '光暈和火花',
    trail: '幾秒射到',
  },
  blade: {
    radius: '刀有多長',
    height: '揮的高低',
    turns: '揮多大一圈',
    size: '刀緣的粗細',
    spread: '刀光的寬度',
    trail: '殘影留幾秒',
  },
  shader: { radius: '大小' },
  wave: { radius: '擴散多遠' },
  ground: { radius: '大小' },
  horizon: { radius: '大小' },
  bolt: { count: '分岔的條數', size: '粗細', radius: '歪多遠', height: '多長' },
  fireball: { height: '往上升多高' },
  volume: {
    count: '濃密的程度',
    size: '大小',
    turns: '打轉',
    radius: '從多遠的地方過來',
    height: '從多高的地方過來',
  },
  ice: { size: '每一根的粗細', height: '長多高' },
  rock: {
    size: '大小',
    spread: '粗糙的程度',
    radius: '從多遠的地方過來',
    height: '從多高的地方過來',
  },
  debris: { height: '飛多高', turns: '翻滾' },
  arc: { radius: '從多遠的地方飛來', height: '拋多高' },
  gather: { radius: '從多遠聚過來' },
  infall: { radius: '從多遠吸過來', height: '光線彎曲的程度' },
};
export const numberLabel = (m: Motion, k: LayerNumber) => OTHER[m]?.[k] ?? NUMBER_LABEL[k];
export const NUMBER_UNIT: Partial<Record<LayerNumber, string>> = {
  size: 'cm',
  radius: 'cm',
  height: 'cm',
  offset: 'cm',
  life: '秒',
  delay: '秒',
  trail: '秒',
  linger: '秒',
  turns: '圈',
};
/** 滑桿的範圍：比能用的範圍小，比較好拉；要更大可以打字 */
export const HANDY: Partial<Record<LayerNumber, readonly [number, number]>> = {
  count: [1, 800],
  size: [0.1, 60],
  glow: [0.05, 5],
  life: [0.1, 8],
  delay: [0, 10],
  radius: [0, 300],
  height: [-300, 300],
  offset: [-200, 300],
  turns: [-3, 3],
};
export const EVENT_LABEL: Record<LinkEvent, string> = {
  start: '它開始的時候',
  end: '它結束的時候',
  cue: '它走到一半的時候',
  follow: '跟著它一起走',
};
export const CHANNEL_LABEL: Record<Channel, string> = {
  glow: '亮度',
  scale: '大小',
  color: '顏色',
  progress: '快慢',
  heat: '火的熱度',
};
export const CHANNEL_HINT: Record<Channel, string> = {
  glow: '100% 是原本的亮度。',
  scale: '100% 是原本的大小。',
  color: '0% 是開始的顏色，100% 是結束的顏色。',
  progress: '左邊是真正的時間，右邊是動作走到幾成；兩點之間差越多就越快。',
  heat: '100% 是原本的熱度，越低越像煙。',
};

export const VOICE_LABEL: Record<Voice, string> = {
  impact: '重擊',
  explosion: '爆炸',
  fireball: '火球炸開',
  nova: '能量爆發',
  thunder: '打雷',
  electric: '電流',
  ice: '結冰',
  glass: '玻璃碎裂',
  stone: '石頭',
  steel: '刀劍',
  wood: '木頭',
  water: '水花',
  rain: '下雨',
  flame: '火焰',
  embers: '餘燼劈啪',
  wind: '風',
  leaves: '樹葉',
  rush: '揮過去',
  flight: '飛行',
  charge: '蓄力',
  swirl: '漩渦',
  orbit: '低鳴',
  bloom: '綻放',
  sparkle: '閃亮',
};
export const STYLE_LABEL: Record<Style, string> = {
  cinematic: '電影',
  natural: '自然',
  game: '遊戲',
};
export const STYLE_HINT: Record<Style, string> = {
  cinematic: '低沉，回音比較長。',
  natural: '接近原本的錄音。',
  game: '短而清楚，連續放也不會糊。',
};
export const ACT_LABEL: Record<Act, string> = {
  charge: '蓄力',
  release: '放出去',
  hit: '命中',
  guard: '被擋下',
  ground: '打在地上',
  cancel: '收起來',
};
export const OUTCOME_OPTIONS: readonly { value: Outcome; label: string }[] = [
  { value: 'hit', label: '命中' },
  { value: 'guard', label: '被擋下' },
  { value: 'ground', label: '打在地上' },
];
export const LOST_LABEL = {
  texture: '貼上去的圖',
  mesh: '自訂的模型與煙的材質',
  collider: '會擋住粒子的牆和模型',
  sample: '自己放的錄音',
} as const;
