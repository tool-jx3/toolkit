/**
 * 現成的菜單、隨機一杯、照角色的顏色調、和聊天 AI 往返的配方。
 *
 * 都先寫成一張「點單」（Order：只有材料，沒有位置），再由 cook() 擺盤：
 * 冰淇淋先放，然後擠花、後面的薄片、插著的、旁邊的，最後放最上面那一顆。
 */
import { EMBLEM_IDS, type EmblemId, emblemName } from '@/core/vector/emblems';
import { CUPS, type CupId, cupShape } from './cups';
import { type Ball, bedOf, findSpot, settle } from './layout';
import {
  emptyRecipe,
  MAX_LAYERS,
  MAX_TOPS,
  makeLayer,
  makeTop,
  type ParfaitDoc,
  type Recipe,
  RIMS,
  type Rim,
  type Top,
} from './model';
import type { Form } from './mold';
import {
  BIT_KINDS,
  BITS,
  type BitKind,
  creamOf,
  FLAVORS,
  type FlavorId,
  flavorName,
  juiceOf,
  LAYER_KINDS,
  type LayerKind,
  layerName,
  SPRINKLES,
  type SprinkleKind,
  SYRUPS,
  type SyrupKind,
  TOPPING_KINDS,
  type ToppingKind,
  toppingOf,
} from './pantry';
import { CUP_LABEL } from './strings';

export interface OrderLayer {
  kind: LayerKind;
  flavor?: FlavorId;
  thick?: number;
  bit?: BitKind;
  bits?: number;
  color?: string;
  color2?: string;
  bitColor?: string;
  label?: string;
}
export interface OrderTop {
  kind: ToppingKind;
  flavor?: FlavorId;
  color?: string;
  color2?: string;
  emblem?: EmblemId;
  text?: string;
  count?: number;
  size?: number;
  label?: string;
}
export type Scene = Partial<
  Pick<
    ParfaitDoc,
    'lamp' | 'table' | 'back' | 'back1' | 'back2' | 'under' | 'spoon' | 'cardColor' | 'lampTurn'
  >
>;
export interface Order {
  name: string;
  sub?: string;
  note?: string;
  from?: string;
  price?: string;
  cup: CupId;
  tint?: string;
  tinted?: number;
  rim?: Rim;
  fill?: number;
  layers: OrderLayer[];
  tops: OrderTop[];
  syrup?: SyrupKind;
  syrupColor?: string;
  sprinkle?: SprinkleKind;
  sprinkleColor?: string;
  dust?: number;
  dustColor?: string;
  scene?: Scene;
}

/* ---------- 擺盤 ---------- */

/** 放在擠花底下的大東西 */
const BASE: readonly ToppingKind[] = [
  'softServe',
  'shaved',
  'creamStar',
  'creamTall',
  'creamRose',
  'cottonCandy',
  'pudding',
  'pancake',
];
const turnOf = (k: ToppingKind): number => {
  const spot = toppingOf(k).spot;
  if (spot === 'scoop') return 0;
  if (spot === 'top') return BASE.includes(k) ? 1 : 5;
  return { back: 2, stab: 3, side: 4 }[spot];
};
/** 杯口小的時候，大的配料跟著縮小 */
export const fitting = (kind: ToppingKind, size: number, mouth: number): number => {
  const big = toppingOf(kind).spot === 'scoop' || BASE.includes(kind);
  return big ? Math.round(size * Math.min(1.06, Math.max(0.74, mouth / 3.85))) : size;
};
type FormOf = (t: Top) => Pick<Form, 'balls' | 'stick'>;
export function cook(o: Order, formOf: FormOf): Recipe {
  const r: Recipe = {
    ...emptyRecipe(),
    name: o.name,
    sub: o.sub ?? '',
    note: o.note ?? '',
    from: o.from ?? '',
    price: o.price ?? '',
    cup: o.cup,
    layers: o.layers
      .slice(0, MAX_LAYERS)
      .map(({ kind, flavor, ...more }) => makeLayer(kind, flavor ?? 'milk', clean(more))),
  };
  Object.assign(
    r,
    clean({
      tint: o.tint,
      tinted: o.tinted,
      rim: o.rim,
      fill: o.fill,
      syrup: o.syrup,
      syrupColor: o.syrupColor,
      sprinkle: o.sprinkle,
      sprinkleColor: o.sprinkleColor,
      dust: o.dust,
      dustColor: o.dustColor,
    }),
  );
  const cup = cupShape(o.cup);
  const bed = bedOf(r, cup);
  const queue = o.tops
    .slice(0, MAX_TOPS)
    .map((t, i) => ({ t, i }))
    .sort((a, b) => turnOf(a.t.kind) - turnOf(b.t.kind) || a.i - b.i);
  const balls: Ball[] = [];
  queue.forEach(({ t: { kind, ...more } }, i) => {
    const made = makeTop(kind, { ...clean(more), seed: i + 1 });
    if (more.size === undefined) made.size = fitting(kind, made.size, bed.mouth);
    if (made.count > 1) Object.assign(made, { angle: 360 / made.count / 2, reach: 78 });
    else
      Object.assign(
        made,
        findSpot(made, formOf(made), bed, balls, toppingOf(kind).spot, toppingOf(kind).crest),
      );
    r.tops.push(made);
    balls.length = 0;
    for (const p of settle(r.tops, formOf, bed)) balls.push(...p.balls);
  });
  return r;
}
const clean = <T extends object>(o: T): Partial<T> =>
  Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as Partial<T>;

/* ---------- 現成的菜單 ---------- */

/** 一行一層：種類:口味:份量+裡面*幾個 */
const L = (s: string): OrderLayer[] =>
  s.split('|').map((x) => {
    const m = /^(\w+)(?::(\w*))?(?::(\d+))?(?:\+(\w+)(?:\*(\d+))?)?$/.exec(x.trim());
    if (!m) throw new Error(`看不懂這一層：${x}`);
    return clean({
      kind: m[1] as LayerKind,
      flavor: (m[2] || undefined) as FlavorId | undefined,
      thick: m[3] ? Number(m[3]) : undefined,
      bit: m[4] as BitKind | undefined,
      bits: m[5] ? Number(m[5]) : undefined,
    }) as OrderLayer;
  });
/** 用空白隔開：種類:口味@圖案=文字*幾個 */
const P = (s: string): OrderTop[] =>
  s
    .trim()
    .split(/\s+/)
    .map((x) => {
      const m = /^(\w+)(?::(\w+))?(?:@(\w+))?(?:=([^*]+))?(?:\*(\d+))?$/.exec(x);
      if (!m) throw new Error(`看不懂這個配料：${x}`);
      return clean({
        kind: m[1] as ToppingKind,
        flavor: m[2] as FlavorId | undefined,
        emblem: m[3] as EmblemId | undefined,
        text: m[4],
        count: m[5] ? Number(m[5]) : undefined,
      }) as OrderTop;
    });

export interface Sample {
  id: string;
  tag: string;
  order: Order;
}
export const SAMPLE_TAGS = ['冒險', '怪奇', '甜美', '四季', '角色'] as const;
const DAY: Scene = {
  lamp: 'day',
  table: 'plain',
  back: 'colors',
  back1: '#fffdf9',
  back2: '#f3e9e4',
  under: 'none',
};
export const SAMPLES: readonly Sample[] = [
  {
    id: 'depart',
    tag: '冒險',
    order: {
      name: '勇者啟程',
      sub: 'Off We Go',
      note: '出發前先吃飽。\n史萊姆是裝飾，請不要對它攻擊。',
      from: '起始村的旅店',
      cup: 'cone',
      layers: L(
        'jelly:melon:26+grape*6 | whip:milk:14 | flakes::18 | mousse:muscat:30 | cubes:melon:16',
      ),
      tops: P(
        'scoop:vanilla scoopChip:mint slime pick@sword flag=出發！ melonBall melonBall strawberryHalf wafer',
      ),
      scene: {
        lamp: 'day',
        table: 'wood',
        back: 'window',
        back1: '#d8ecf4',
        back2: '#e9dcc6',
        cardColor: '#2e7d5b',
      },
    },
  },
  {
    id: 'dice',
    tag: '冒險',
    order: {
      name: '骰運女神',
      sub: 'Natural Twenty',
      note: '吃之前先擲一顆。\n擲出 20 的人，可以多拿一顆櫻桃。',
      from: 'KP',
      cup: 'goblet',
      rim: 'gold',
      layers: L(
        'galaxy:grape:30+d20*6 | whip:milk:14 | granola::16 | mousse:lavender:28 | whip:milk:10',
      ),
      tops: P(
        'scoop:blueberry scoopRipple:vanilla d20 d12 d8 d6 d10 d4 goldLeaf emblemChoco@star5',
      ),
      sprinkle: 'gold',
      scene: {
        lamp: 'night',
        table: 'glass',
        back: 'bokeh',
        back1: '#5a3f9a',
        back2: '#0c0a1e',
        cardColor: '#7a4fd0',
      },
    },
  },
  {
    id: 'treasure',
    tag: '冒險',
    order: {
      name: '沉船的寶箱',
      sub: 'Captain’s Hoard',
      note: '地圖上的叉叉，就畫在杯底。',
      from: '沒有名字的船長',
      cup: 'chalice',
      layers: L(
        'jelly:sea:34+gem*7 | whip:milk:12 | crumb::20 | mousse:mango:26 | sauce:caramel:8',
      ),
      tops: P(
        'scoop:caramel scoop:chocolate creamStar skull gem goldLeaf pearls emblemCookie@anchor pick@swords',
      ),
      syrup: 'drip',
      syrupColor: '#a8580e',
      sprinkle: 'gold',
      scene: {
        lamp: 'candle',
        table: 'wood',
        back: 'bokeh',
        back1: '#8a4a22',
        back2: '#160a08',
        under: 'wood',
        cardColor: '#9a5a16',
      },
    },
  },
  {
    id: 'alchemy',
    tag: '冒險',
    order: {
      name: '鍊金術師的午休',
      sub: 'Do Not Shake',
      note: '一、不要搖晃。\n二、不要問綠色那一層是什麼。',
      from: '研究室',
      cup: 'beaker',
      layers: L(
        'soda:poison:30+goldLeaf*8 | crushed::16 | jelly:lemon:22 | whip:milk:10 | boba::16',
      ),
      tops: P('scoop:pistachio softServe:milk potion gem mint emblemCookie@gear amber wafer'),
      scene: {
        lamp: 'cafe',
        table: 'wood',
        back: 'colors',
        back1: '#e9dcb8',
        back2: '#8a8a52',
        cardColor: '#5b7a1e',
      },
    },
  },
  {
    id: 'library',
    tag: '冒險',
    order: {
      name: '閉館後的圖書館',
      sub: 'Return by Midnight',
      note: '借閱期限到今天午夜。\n第三層書架的那一本，請不要翻開。',
      from: '夜班管理員',
      cup: 'jar',
      layers: L(
        'jelly:coffee:28 | whip:milk:14 | sponge:milktea:20 | mousse:hojicha:22 | brownie::14',
      ),
      tops: P(
        'scoop:milktea scoop:milk book emblemChoco@key plaque=禁止外借 candle blueberry mint',
      ),
      dust: 20,
      dustColor: '#6b3f22',
      scene: {
        lamp: 'candle',
        table: 'wood',
        back: 'bokeh',
        back1: '#7a4a2a',
        back2: '#140a06',
        under: 'slate',
        cardColor: '#7a4a24',
      },
    },
  },
  {
    id: 'voyage',
    tag: '冒險',
    order: {
      name: '星際航線 404',
      sub: 'No Signal',
      note: '下一站沒有名字。\n請繫好安全帶，並把湯匙收好。',
      from: '艦橋',
      cup: 'tall',
      layers: L(
        'galaxy:butterfly:40 | soda:blue:24+star*9 | whip:milk:12 | crushed::14 | mousse:ube:18',
      ),
      tops: P('scoop:ube scoop:silver planet emblemCookie@comet konpeito pearls konpeito sparkler'),
      sprinkle: 'stars',
      sprinkleColor: '#ffe27a',
      scene: {
        lamp: 'neon',
        table: 'glass',
        back: 'stars',
        back1: '#3a2a80',
        back2: '#070616',
        cardColor: '#4a56d8',
      },
    },
  },
  {
    id: 'deep',
    tag: '怪奇',
    order: {
      name: '深海的邀請函',
      sub: 'It Is Looking Back',
      note: '你看著它的時候，它也看著你。\n請趁融化之前吃完。',
      from: '沒有署名',
      cup: 'coupe',
      layers: L(
        'soda:blue:30+eyeball*7 | jelly:sea:24+jellyfish*5 | whip:milk:12 | mousse:butterfly:20',
      ),
      tops: P('scoop:blue scoop:charcoal tentacle tentacle eyeball jellyfish eyeball pearls'),
      scene: {
        lamp: 'moon',
        table: 'glass',
        back: 'bokeh',
        back1: '#1f5a8a',
        back2: '#04101e',
        cardColor: '#1c5c8a',
      },
    },
  },
  {
    id: 'count',
    tag: '怪奇',
    order: {
      name: '伯爵不在家',
      sub: 'The Count Is Out',
      note: '主人天亮前才會回來。\n杯子裡是血橙，大概。',
      from: '管家',
      cup: 'chalice',
      layers: L(
        'sauce:blood:26 | whip:milk:12 | brownie::18 | mousse:cherry:26+cherry*7 | sauce:blood:10',
      ),
      tops: P('scoop:dark scoop:blood batWings rose coffin cherryPair blackberry pick@crossLatin'),
      syrup: 'drip',
      syrupColor: '#7a0712',
      scene: {
        lamp: 'candle',
        table: 'marble',
        back: 'curtain',
        back1: '#8a1626',
        back2: '#16040a',
        cardColor: '#8a1626',
      },
    },
  },
  {
    id: 'hallow',
    tag: '怪奇',
    order: {
      name: '不給糖就除靈',
      sub: 'Trick, Treat, Exorcise',
      note: '幽靈沒有惡意，他只是餓了。',
      from: '除靈事務所',
      cup: 'mug',
      layers: L(
        'jelly:orange:24+skull*6 | crumb::16 | mousse:ube:22 | whip:milk:10 | mousse:corn:16',
      ),
      tops: P('ghostScoop scoop:ube pumpkin spider skull tomb=R.I.P. bone mushroom'),
      scene: {
        lamp: 'candle',
        table: 'wood',
        back: 'bokeh',
        back1: '#a85416',
        back2: '#1a0a1e',
        cardColor: '#c4621a',
      },
    },
  },
  {
    id: 'lycoris',
    tag: '怪奇',
    order: {
      name: '渡河之前',
      sub: 'The Far Shore',
      note: '喝下第一口就會忘記。\n所以我把你的名字寫在杯底。',
      from: '擺渡人',
      cup: 'bowl',
      layers: L('jelly:cherry:26+goldfish*6 | beans::18 | mousse:sesame:26 | whip:milk:12'),
      tops: P(
        'scoop:sesame scoop:milk spiderLily spiderLily mochi:charcoal candle goldLeaf cherry',
      ),
      scene: {
        lamp: 'moon',
        table: 'glass',
        back: 'colors',
        back1: '#5a1a2a',
        back2: '#0c060c',
        cardColor: '#b0101c',
      },
    },
  },
  {
    id: 'subject',
    tag: '怪奇',
    order: {
      name: '七號實驗體',
      sub: 'Specimen 07',
      note: '樣本會移動屬於正常現象。\n離開前請確認瓶蓋已經關好。',
      from: '地下三樓',
      cup: 'flask',
      layers: L('soda:poison:34+eyeball*6 | marbles::16 | jelly:mint:22 | whip:milk:10'),
      tops: P('scoop:poison scoop:charcoal eyeball mushroom tentacle bone slime').map((t) =>
        t.kind === 'slime' ? { ...t, color: '#8be03a' } : t,
      ),
      syrup: 'drip',
      syrupColor: '#5fae14',
      scene: {
        lamp: 'neon',
        table: 'glass',
        back: 'colors',
        back1: '#1c5a3a',
        back2: '#04140e',
        cardColor: '#3f8a1e',
      },
    },
  },
  {
    id: 'farewell',
    tag: '怪奇',
    order: {
      name: '獻給沒能回來的人',
      sub: 'In Memoriam',
      note: '下一次，換我走在前面。',
      from: '倖存者',
      cup: 'tulip',
      layers: L(
        'jelly:silver:30+sakura*6 | whip:milk:14 | crumb::16 | mousse:sesame:28 | whip:milk:10',
      ),
      tops: P('scoop:sesame scoop:milk tomb=再見 plume candle rosemary blueberry pansy'),
      dust: 26,
      scene: {
        lamp: 'moon',
        table: 'marble',
        back: 'stars',
        back1: '#4a5a86',
        back2: '#0a1020',
        cardColor: '#4a5a86',
      },
    },
  },
  {
    id: 'magical',
    tag: '甜美',
    order: {
      name: '變身倒數三秒',
      sub: 'Henshin!',
      note: '想成為魔法少女的話，\n先把草莓分我一半。',
      from: '會說話的吉祥物',
      cup: 'ruffle',
      layers: L(
        'jelly:strawberry:26+heart*8 | whip:milk:12 | sponge:strawberry:16 | mousse:sakura:26+berrySlice*8 | whip:milk:10',
      ),
      tops: P(
        'scoop:strawberry bunnyScoop creamRose:sakura circleRune strawberry heart ribbon pocky emblemCookie@star5 cherry',
      ),
      sprinkle: 'hearts',
      sprinkleColor: '#ff6f9c',
      scene: { ...DAY, table: 'magic', back1: '#ffe6f0', back2: '#f6bcd4', cardColor: '#e0487a' },
    },
  },
  {
    id: 'confess',
    tag: '甜美',
    order: {
      name: '還沒說出口的事',
      sub: 'Unsent',
      note: '本來想寫在卡片上，\n後來想想，還是當面跟你說。',
      from: '坐在你對面的人',
      cup: 'tulip',
      rim: 'sugar',
      layers: L(
        'jelly:rose:30+sakura*8 | whip:milk:14 | crumb::16 | mousse:peach:30+berrySlice*8 | whip:milk:12',
      ),
      tops: P(
        'scoop:rose scoop:milk rose pearls macaron:rose emblemChoco@heart raspberry mint heart',
      ),
      dust: 14,
      scene: {
        lamp: 'sunset',
        table: 'marble',
        back: 'colors',
        back1: '#ffe0d2',
        back2: '#e79aa8',
        under: 'doily',
        cardColor: '#c44a6c',
      },
    },
  },
  {
    id: 'picnic',
    tag: '甜美',
    order: {
      name: '熊熊的野餐籃',
      sub: 'Honey, I’m Home',
      note: '蜂蜜是借來的。\n沒有說要還。',
      from: '森林裡的住戶',
      cup: 'jar',
      layers: L(
        'cubes:mango:24 | whip:milk:12 | granola::20 | mousse:honey:24+citrus*7 | whip:milk:10',
      ),
      tops: P('bearScoop scoopSmall:honey pancake strawberryHalf waffle popcorn blueberry banana'),
      syrup: 'drip',
      syrupColor: '#d98a16',
      scene: {
        ...DAY,
        table: 'gingham',
        back: 'window',
        back1: '#dff0dc',
        back2: '#efe0c4',
        cardColor: '#b0702a',
      },
    },
  },
  {
    id: 'cats',
    tag: '甜美',
    order: {
      name: '貓咖啡的打烊時間',
      sub: 'Last Order, Meow',
      note: '最後點餐時間已過。\n但店長說，你可以再摸一下。',
      from: '店長（三歲）',
      cup: 'mug',
      layers: L('jelly:coffee:26 | whip:milk:16 | flakes::14 | mousse:caramel:20 | whip:milk:12'),
      tops: P(
        'catScoop scoop:caramel paw emblemCookie@crescent donut:strawberry marshmallow macaron:caramel',
      ),
      dust: 16,
      dustColor: '#6b3f22',
      scene: {
        lamp: 'cafe',
        table: 'wood',
        back: 'window',
        back1: '#f3dcb8',
        back2: '#7a4a2c',
        under: 'saucer',
        spoon: true,
        cardColor: '#8a5a34',
      },
    },
  },
  {
    id: 'tea',
    tag: '甜美',
    order: {
      name: '兔子洞的下午茶',
      sub: 'Always Six O’Clock',
      note: '時鐘停在六點，\n所以下午茶永遠不會結束。',
      from: '遲到的那位',
      cup: 'teacup',
      layers: L('jelly:milktea:20 | whip:milk:14 | sponge:vanilla:16 | mousse:pear:18'),
      tops: P(
        'bunnyScoop scoop:pistachio macaron:sakura macaron:pistachio emblemCookie@hourglass croissant rose creamDot heart',
      ),
      scene: {
        ...DAY,
        table: 'gingham',
        back1: '#f4f8ec',
        back2: '#d6e4c4',
        under: 'saucer',
        spoon: true,
        cardColor: '#5e8a4a',
      },
    },
  },
  {
    id: 'birthday',
    tag: '甜美',
    order: {
      name: '只有今天的你',
      sub: 'Happy Birthday',
      note: '許三個願望。\n第三個不要說出來。',
      from: '全桌的人',
      cup: 'cone',
      layers: L(
        'jelly:ramune:24+star*7 | whip:milk:12 | sponge:vanilla:18 | mousse:lemon:24+citrus*6 | whip:milk:10',
      ),
      tops: P(
        'scoop:strawberry scoop:ramune cakeSlice:strawberry candle candle sparkler plaque=生日快樂 cherry strawberry',
      ),
      sprinkle: 'rods',
      scene: {
        lamp: 'cafe',
        table: 'plain',
        back: 'bokeh',
        back1: '#f0b8c8',
        back2: '#6a3a5a',
        cardColor: '#e0587a',
      },
    },
  },
  {
    id: 'sakura',
    tag: '四季',
    order: {
      name: '花見席',
      sub: 'Under the Blossoms',
      note: '風大的時候，花瓣也算配料。',
      from: '占好位子的人',
      cup: 'goblet',
      layers: L(
        'jelly:sakura:30+sakura*9 | whip:milk:12 | beans::14 | mousse:matcha:26 | whip:milk:10',
      ),
      tops: P(
        'scoop:matcha scoop:sakura dango sakura sakura mochi:sakura emblemCookie@fleur strawberry',
      ),
      scene: { ...DAY, table: 'wood', back1: '#fff2f4', back2: '#f4c8d4', cardColor: '#d0688a' },
    },
  },
  {
    id: 'festival',
    tag: '四季',
    order: {
      name: '夏祭的最後一攤',
      sub: 'Before the Fireworks',
      note: '煙火還有十分鐘。\n金魚就拜託你了。',
      from: '綁著浴衣的你',
      cup: 'soda',
      layers: L('soda:ramune:40+goldfish*6 | crushed::16 | jelly:ramune:16 | marbles::14'),
      tops: P('shaved goldfish parasol dango melonBall pocky cherry').map((t) =>
        t.kind === 'shaved' ? { ...t, color: '#35b6ee' } : t,
      ),
      scene: {
        lamp: 'night',
        table: 'wood',
        back: 'bokeh',
        back1: '#c4463a',
        back2: '#0a1230',
        cardColor: '#1f7ac0',
      },
    },
  },
  {
    id: 'autumn',
    tag: '四季',
    order: {
      name: '落葉信箱',
      sub: 'Letters in October',
      note: '寄給去年秋天的自己：\n栗子還是很好吃。',
      from: '今年的自己',
      cup: 'tulip',
      layers: L('jelly:pear:26 | whip:milk:12 | granola::18 | mousse:chestnut:30 | whip:milk:10'),
      tops: P('scoop:chestnut scoop:hojicha maple maple appleBunny fig truffle pick@wheat'),
      syrup: 'zigzag',
      syrupColor: '#8a4a14',
      dust: 12,
      scene: {
        lamp: 'sunset',
        table: 'wood',
        back: 'colors',
        back1: '#ffdca8',
        back2: '#c0703e',
        cardColor: '#b0561c',
      },
    },
  },
  {
    id: 'snow',
    tag: '四季',
    order: {
      name: '雪夜的門鈴',
      sub: 'Snowed In',
      note: '山莊的門鈴響了。\n可是所有人都在客廳裡。',
      from: '雪山山莊',
      cup: 'tall',
      layers: L(
        'jelly:strawberry:26+berrySlice*8 | whip:milk:16 | brownie::16 | whip:milk:12 | mousse:pistachio:20',
      ),
      tops: P(
        'scoop:milk scoop:pistachio strawberry rosemary emblemCookie@bell cookie marshmallow candle',
      ),
      dust: 62,
      scene: {
        lamp: 'candle',
        table: 'wood',
        back: 'bokeh',
        back1: '#a86a34',
        back2: '#12161e',
        cardColor: '#a03030',
      },
    },
  },
  {
    id: 'detective',
    tag: '角色',
    order: {
      name: '偵探的第三杯',
      sub: 'Case Closed',
      note: '兇手就在點這杯的人裡面。\n順帶一提，我點的是黑咖啡口味。',
      from: '事務所二樓',
      cup: 'tall',
      layers: L('jelly:coffee:32 | whip:milk:12 | brownie::16 | mousse:coffee:26 | sauce:dark:8'),
      tops: P(
        'scoop:coffee scoopSeed:vanilla plaque=結案 bar emblemChoco@eye truffle wafer cherry',
      ),
      syrup: 'zigzag',
      syrupColor: '#2a120a',
      scene: {
        lamp: 'cafe',
        table: 'wood',
        back: 'window',
        back1: '#cfd4d2',
        back2: '#4a3a30',
        cardColor: '#5a3a24',
      },
    },
  },
  {
    id: 'halves',
    tag: '角色',
    order: {
      name: '天使與惡魔各一半',
      sub: 'Truce',
      note: '左邊歸你，右邊歸我。\n中間的櫻桃再商量。',
      from: '住在同一個屋簷下的兩位',
      cup: 'coupe',
      layers: L('sauce:dark:20 | whip:milk:18 | mousse:cherry:18 | whip:milk:14'),
      tops: P(
        'scoop:milk scoop:dark angelWings horns cherry raspberry pearls emblemChoco@crossPattee',
      ),
      scene: {
        lamp: 'stage',
        table: 'magic',
        back: 'colors',
        back1: '#d8b8c4',
        back2: '#2a1420',
        cardColor: '#a03050',
      },
    },
  },
  {
    id: 'mermaid',
    tag: '角色',
    order: {
      name: '用聲音換來的',
      sub: 'Sea Foam',
      note: '沒關係，我用寫的。',
      from: '從海裡來的人',
      cup: 'ruffle',
      rim: 'salt',
      layers: L(
        'soda:sea:28+jellyfish*5 | jelly:mint:22+goldLeaf*7 | whip:milk:12 | mousse:ramune:24',
      ),
      tops: P('scoop:ramune softServe:sea jellyfish pearls pearls konpeito emblemCookie@fish mint'),
      scene: { ...DAY, table: 'glass', back1: '#e2f6f6', back2: '#8fc8d4', cardColor: '#1f8a9a' },
    },
  },
  {
    id: 'idol',
    tag: '角色',
    order: {
      name: '安可之後',
      sub: 'One More Song',
      note: '燈暗了，螢光棒還亮著。\n謝謝你今天也來了。',
      from: '站在台上的人',
      cup: 'goblet',
      layers: L(
        'soda:raspberry:26+star*8 | jelly:lemon:18 | jelly:ramune:18 | whip:milk:12 | marbles::16',
      ),
      tops: P(
        'scoop:strawberry scoop:milk ribbon popsicle donut:strawberry heart konpeito flag=安可！',
      ),
      sprinkle: 'beads',
      sprinkleColor: '#ff7ac0',
      scene: {
        lamp: 'stage',
        table: 'glass',
        back: 'curtain',
        back1: '#b8348a',
        back2: '#1a0626',
        cardColor: '#c43a94',
      },
    },
  },
];

/* ---------- 照角色的顏色調 ---------- */

export const MOODS = ['cute', 'elegant', 'dark', 'mystic', 'lively', 'calm'] as const;
export type Mood = (typeof MOODS)[number];
interface MoodSet {
  cups: readonly CupId[];
  scoops: readonly ToppingKind[];
  crown: readonly ToppingKind[];
  back: readonly ToppingKind[];
  side: readonly ToppingKind[];
  bits: readonly BitKind[];
  grain: readonly LayerKind[];
  emblems: readonly EmblemId[];
  scene: Scene;
  /** 背景往亮（1）或往暗（0）調 */
  light: boolean;
}
const MOOD: Record<Mood, MoodSet> = {
  cute: {
    cups: ['ruffle', 'cone', 'mug', 'jar'],
    scoops: ['scoop', 'bunnyScoop', 'bearScoop', 'catScoop', 'scoopRipple'],
    crown: ['cherry', 'creamRose', 'cottonCandy', 'strawberry'],
    back: ['emblemCookie', 'donut', 'waffle', 'bunnyEars', 'pocky'],
    side: ['strawberry', 'heart', 'ribbon', 'macaron', 'marshmallow', 'konpeito', 'paw'],
    bits: ['heart', 'berrySlice', 'star', 'cherry'],
    grain: ['flakes', 'sponge', 'marbles'],
    emblems: ['heart', 'star5', 'bell', 'crescent'],
    scene: { lamp: 'day', table: 'gingham', back: 'colors', under: 'doily' },
    light: true,
  },
  elegant: {
    cups: ['goblet', 'tulip', 'coupe'],
    scoops: ['scoop', 'quenelle', 'scoopSeed'],
    crown: ['creamStar', 'goldLeaf', 'creamRose'],
    back: ['lace', 'ringChoco', 'emblemChoco', 'plaque'],
    side: ['rose', 'pearls', 'raspberry', 'mint', 'macaron', 'fig'],
    bits: ['sakura', 'goldLeaf', 'berrySlice'],
    grain: ['crumb', 'granola', 'sponge'],
    emblems: ['fleur', 'crown', 'rose', 'chalice'],
    scene: { lamp: 'sunset', table: 'marble', back: 'colors', under: 'none' },
    light: true,
  },
  dark: {
    cups: ['chalice', 'goblet', 'coupe'],
    scoops: ['scoop', 'scoopRipple'],
    crown: ['cherry', 'd20', 'goldLeaf'],
    back: ['batWings', 'coffin', 'horns', 'shard', 'emblemChoco'],
    side: ['rose', 'skull', 'blackberry', 'cherryPair', 'spider', 'truffle'],
    bits: ['skull', 'cherry', 'boba'],
    grain: ['brownie', 'crumb', 'boba'],
    emblems: ['raven', 'crossLatin', 'swords', 'snake'],
    scene: { lamp: 'candle', table: 'marble', back: 'curtain', under: 'none' },
    light: false,
  },
  mystic: {
    cups: ['tulip', 'flask', 'chalice', 'tall'],
    scoops: ['scoop', 'ghostScoop', 'scoopSeed'],
    crown: ['planet', 'jellyfish', 'd20'],
    back: ['circleRune', 'tentacle', 'emblemCookie', 'lace'],
    side: ['gem', 'amber', 'butterfly', 'eyeball', 'potion', 'konpeito'],
    bits: ['gem', 'jellyfish', 'goldLeaf', 'eyeball'],
    grain: ['crushed', 'marbles', 'boba'],
    emblems: ['eye', 'crescent', 'star8', 'moth'],
    scene: { lamp: 'moon', table: 'magic', back: 'stars', under: 'none' },
    light: false,
  },
  lively: {
    cups: ['soda', 'cone', 'mug'],
    scoops: ['scoop', 'scoopChip', 'scoopRipple'],
    crown: ['cherry', 'softServe', 'popsicle'],
    back: ['orange', 'watermelon', 'flag', 'parasol', 'popsicle'],
    side: ['melonBall', 'popcorn', 'strawberryHalf', 'mango', 'cube', 'konpeito'],
    bits: ['citrus', 'kiwi', 'star', 'grape'],
    grain: ['cubes', 'marbles', 'flakes'],
    emblems: ['sun', 'lightning', 'flame', 'comet'],
    scene: { lamp: 'day', table: 'plain', back: 'stripes', under: 'none' },
    light: true,
  },
  calm: {
    cups: ['tall', 'tulip', 'teacup', 'jar'],
    scoops: ['scoop', 'quenelle'],
    crown: ['mint', 'creamStar', 'goldLeaf'],
    back: ['emblemCookie', 'wafer', 'pocky', 'bar'],
    side: ['blueberry', 'mint', 'mochi', 'grape', 'banana', 'berries'],
    bits: ['blueberry', 'grape', 'sakura', 'boba'],
    grain: ['granola', 'crumb', 'sponge'],
    emblems: ['feather', 'book', 'tree', 'drop'],
    scene: { lamp: 'cafe', table: 'wood', back: 'colors', under: 'saucer' },
    light: true,
  },
};
const channels = (hex: string) =>
  [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
export const blend = (a: string, b: string, t: number): string => {
  const [p, q] = [channels(a), channels(b)];
  return `#${p
    .map((v, i) =>
      Math.round(v + ((q[i] as number) - v) * t)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
};
/** 顏色最接近的口味 */
export function nearestFlavor(hex: string): FlavorId {
  const c = channels(hex);
  const far = (h: string) => {
    const d = channels(h);
    return 2 * (c[0] - d[0]) ** 2 + 4 * (c[1] - d[1]) ** 2 + 3 * (c[2] - d[2]) ** 2;
  };
  return FLAVORS.reduce((a, b) =>
    Math.min(far(juiceOf(b)), far(creamOf(b)) * 1.2) <
    Math.min(far(juiceOf(a)), far(creamOf(a)) * 1.2)
      ? b
      : a,
  );
}
export function fromCharacter(
  { name, color, color2, mood }: { name: string; color: string; color2: string; mood: Mood },
  random: () => number = Math.random,
): Order {
  const m = MOOD[mood];
  const pick = <T>(list: readonly T[]): T => list[Math.floor(random() * list.length)] as T;
  const some = <T>(list: readonly T[], n: number): T[] => {
    const rest = [...list];
    return Array.from(
      { length: Math.min(n, rest.length) },
      () => rest.splice(Math.floor(random() * rest.length), 1)[0] as T,
    );
  };
  const [f1, f2] = [nearestFlavor(color), nearestFlavor(color2)];
  const soft = (c: string) => blend(c, '#fffaf2', 0.42);
  const grains = some(m.grain, 2);
  const bits = some(m.bits, 2);
  const layers: OrderLayer[] = [
    {
      kind: mood === 'mystic' ? 'galaxy' : mood === 'lively' ? 'soda' : 'jelly',
      flavor: f1,
      color,
      ...(mood === 'mystic' ? { color2 } : {}),
      thick: 32,
      bit: bits[0],
      bits: 7,
    },
    { kind: 'whip', flavor: 'milk', thick: 13 },
    { kind: grains[0] as LayerKind, flavor: f2, thick: 17 },
    {
      kind: 'mousse',
      flavor: f2,
      color: soft(color2),
      thick: 26,
      ...(random() > 0.45 ? { bit: bits[1], bits: 7 } : {}),
    },
    random() > 0.5
      ? { kind: 'whip', flavor: 'milk', thick: 10 }
      : { kind: 'sauce', flavor: f1, color, thick: 8 },
  ];
  const backs = some(m.back, 2);
  const tops: OrderTop[] = [
    { kind: pick(m.scoops), flavor: f1, color: soft(color) },
    { kind: 'scoop', flavor: f2, color: soft(color2) },
    ...backs.map((kind) => ({
      kind,
      ...(toppingOf(kind).uses?.includes('emblem') ? { emblem: pick(m.emblems) } : {}),
      ...(kind === 'plaque' && name ? { text: name } : {}),
    })),
    ...some(m.side, 4).map((kind) => ({ kind })),
    { kind: pick(m.crown) },
  ];
  return {
    name: name ? `${name}特調` : '今天的心情',
    sub: '',
    note: '',
    cup: pick(m.cups),
    layers,
    tops,
    ...(mood === 'dark'
      ? { syrup: 'drip' as const, syrupColor: blend(color, '#1a0608', 0.45) }
      : {}),
    ...(mood === 'cute' ? { sprinkle: 'hearts' as const, sprinkleColor: color } : {}),
    ...(mood === 'elegant' ? { rim: 'gold' as const } : {}),
    scene: {
      ...m.scene,
      cardColor: color,
      back1: m.light ? blend(color, '#ffffff', 0.86) : blend(color, '#20182a', 0.35),
      back2: m.light ? blend(color2, '#ffffff', 0.58) : blend(color2, '#08060e', 0.86),
    },
  };
}
export function randomOrder(random: () => number = Math.random): Order {
  const pick = <T>(list: readonly T[]): T => list[Math.floor(random() * list.length)] as T;
  const [a, b] = [pick(FLAVORS), pick(FLAVORS)];
  return {
    ...fromCharacter(
      { name: '', color: juiceOf(a), color2: juiceOf(b), mood: pick(MOODS) },
      random,
    ),
    name: a === b ? `${flavorName(a)}芭菲` : `${flavorName(a)}與${flavorName(b)}`,
  };
}

/* ---------- 和聊天 AI 往返 ---------- */

const listOf = (ids: readonly string[], name: (id: never) => string) =>
  ids.map((id) => `${id}（${name(id as never)}）`).join('、');
export function askText(wish: string): string {
  const cups = listOf(CUPS, (id) => CUP_LABEL[id]);
  return `請你當甜點師，設計一杯芭菲，只回覆一段 JSON，不要加說明。

想要的感覺：${wish.trim() || '（請自由發揮）'}

格式：
{
  "name": "這杯的名字（24 字以內，繁體中文）",
  "sub": "英文副標題",
  "note": "附的小紙條（200 字以內，繁體中文，可以換行）",
  "from": "署名",
  "cup": "杯子",
  "layers": [{ "kind": "種類", "flavor": "口味", "thick": 30, "bit": "裡面的東西", "bits": 7 }],
  "tops": [{ "kind": "配料", "flavor": "口味", "emblem": "圖案", "text": "字" }],
  "syrup": "淋醬", "syrupColor": "#4a2214",
  "sprinkle": "灑料", "sprinkleColor": "#ff8fb0",
  "rim": "杯口", "dust": 0
}

規則：
- layers 由下往上，3～6 層；thick 是份量（4～100）。bit、bits 可以不寫。
- tops 6～10 個，冰淇淋類 1～2 個就好。flavor、emblem、text 用得到才寫；想指定顏色可以加 "color": "#rrggbb"。
- 只能用下面的英文代號。

杯子：${cups}
種類：${listOf(LAYER_KINDS, layerName)}
裡面的東西：${listOf(BIT_KINDS, (id) => BITS[id])}
口味：${listOf(FLAVORS, flavorName)}
配料：${listOf(TOPPING_KINDS, (id) => toppingOf(id).name)}
圖案（emblemCookie、emblemChoco、pick 用）：${listOf(EMBLEM_IDS, emblemName)}
淋醬：${listOf(Object.keys(SYRUPS), (id) => SYRUPS[id])}
灑料：${listOf(Object.keys(SPRINKLES), (id) => SPRINKLES[id])}
杯口：none（沒有）、gold（金邊）、silver（銀邊）、sugar（糖）、salt（鹽）、choco（巧克力）`;
}
/** 代號或中文名字都收；看不懂的記下來 */
export function readAnswer(raw: string): { order: Order | null; problems: string[] } {
  const problems: string[] = [];
  const text = raw.replace(/```(?:json)?/gi, '');
  const [a, b] = [text.indexOf('{'), text.lastIndexOf('}')];
  if (a < 0 || b <= a)
    return { order: null, problems: ['找不到 { … } 這一段，請把 AI 的回覆整段貼上來。'] };
  let data: Record<string, unknown>;
  try {
    data = JSON.parse(text.slice(a, b + 1).replace(/,\s*([}\]])/g, '$1')) as Record<
      string,
      unknown
    >;
  } catch {
    return { order: null, problems: ['格式不完整（少了括號或引號），請 AI 再輸出一次。'] };
  }
  const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
  const hex = (v: unknown) =>
    typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v.trim()) ? v.trim().toLowerCase() : undefined;
  const num = (v: unknown, lo: number, hi: number) => {
    const n = Number(v);
    return v === undefined || v === null || v === '' || !Number.isFinite(n)
      ? undefined
      : Math.min(hi, Math.max(lo, n));
  };
  const find = <T extends string>(
    v: unknown,
    ids: readonly T[],
    name: (id: T) => string,
    what: string,
  ): T | undefined => {
    const s = str(v, 60);
    if (!s) return undefined;
    const id =
      ids.find((x) => x.toLowerCase() === s.toLowerCase()) ??
      ids.find((x) => name(x) === s) ??
      ids.find((x) => s.startsWith(`${x}（`));
    if (!id) problems.push(`沒有「${s}」這種${what}，先跳過。`);
    return id;
  };
  const rows = (v: unknown) =>
    (Array.isArray(v) ? v : []).filter(
      (x): x is Record<string, unknown> => !!x && typeof x === 'object',
    );
  const flavor = (v: unknown) => find(v, FLAVORS, flavorName, '口味');
  const layers = rows(data.layers).flatMap((x): OrderLayer[] => {
    const kind = find(x.kind, LAYER_KINDS, layerName, '夾層');
    if (!kind) return [];
    return [
      clean({
        kind,
        flavor: flavor(x.flavor),
        thick: num(x.thick, 4, 100),
        bit: find(x.bit, BIT_KINDS, (id) => BITS[id], '夾層裡的東西'),
        bits: num(x.bits, 1, 24),
        color: hex(x.color),
        color2: hex(x.color2),
        label: str(x.label, 20) || undefined,
      }) as OrderLayer,
    ];
  });
  const tops = rows(data.tops).flatMap((x): OrderTop[] => {
    const kind = find(x.kind, TOPPING_KINDS, (id) => toppingOf(id).name, '配料');
    if (!kind) return [];
    return [
      clean({
        kind,
        flavor: flavor(x.flavor),
        color: hex(x.color),
        color2: hex(x.color2),
        emblem: find(x.emblem, EMBLEM_IDS, emblemName, '圖案'),
        text: str(x.text, 40) || undefined,
        count: num(x.count, 1, 16),
        label: str(x.label, 20) || undefined,
      }) as OrderTop,
    ];
  });
  if (!layers.length && !tops.length)
    return { order: null, problems: [...problems, '裡面沒有夾層也沒有配料。'] };
  if (layers.length > MAX_LAYERS) problems.push(`夾層最多 ${MAX_LAYERS} 層，後面的先不放。`);
  if (tops.length > MAX_TOPS) problems.push(`配料最多 ${MAX_TOPS} 個，後面的先不放。`);
  return {
    order: {
      name: str(data.name, 24) || '聊天室特調',
      sub: str(data.sub, 48),
      note: str(data.note, 200),
      from: str(data.from, 24),
      cup: find(data.cup, CUPS, (id) => CUP_LABEL[id], '杯子') ?? 'tulip',
      layers,
      tops,
      ...clean({
        syrup: find(data.syrup, Object.keys(SYRUPS) as SyrupKind[], (id) => SYRUPS[id], '淋醬'),
        syrupColor: hex(data.syrupColor),
        sprinkle: find(
          data.sprinkle,
          Object.keys(SPRINKLES) as SprinkleKind[],
          (id) => SPRINKLES[id],
          '灑料',
        ),
        sprinkleColor: hex(data.sprinkleColor),
        rim: find(data.rim, RIMS, (id) => id, '杯口'),
        dust: num(data.dust, 0, 100),
        dustColor: hex(data.dustColor),
      }),
    },
    problems,
  };
}
