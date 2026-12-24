/** 把選好的角色寫成提示詞：中文、英文、標籤、不要的東西（規格 3.4）。純計算。 */
import { angleOf } from '@/core/doll/angles';
import type { DollDoc } from '@/core/doll/doc';
import { castEntry, poseOf, thingsOf } from '@/core/doll/library';
import type { Crop, Look } from '@/core/doll/stage';
import {
  CROP_WORDS,
  heightWords,
  holdWords,
  poseWords,
  sideWords,
  thingWords,
} from '@/core/doll/words';
import {
  AGE,
  AIM_FIXED,
  AIM_POSED,
  type AimId,
  BACKDROP,
  BANG,
  BUILD,
  EYE,
  type LayoutId,
  LIGHT,
  MOOD,
  PATTERN,
  PLAIN_BACKDROPS,
  RACE_SAY,
  RATIO,
  type RatioId,
  SEX,
  STUFF,
  STYLE,
  said,
  type Term,
  TONE,
} from './catalog';
import { EYE_TINTS, HAIR_TINTS, nearest, SKINS, TINTS } from './colors';
import { GARMENT_BY_ID, SLOTS } from './figure/clothes';
import { EXTRA_BY_ID } from './figure/extras';
import { HAIR_BY_ID, RACE_BY_ID } from './figure/head';
import type { Chara, CharaDoc, Extra, Piece, Shot } from './model';
import { coveredBy, type Given, givenOf, type Part, refLines } from './refs';
import { swatchesOf } from './swatches';

export type Lang = 'zh' | 'en' | 'tags';
type Pair = readonly [zh: string, en: string];

const clean = (s: string) => s.trim().replace(/[。．.，,；;\s]+$/u, '');
const capital = (s: string) => (s ? s[0]!.toUpperCase() + s.slice(1) : s);

/* ---------- 英文的冠詞 ---------- */

const MASS = /\b(armor|stubble|hair)$/;
const PLURAL = /[^s]s$|\b(knickerbockers|trousers)$/;
/** 主要的那個名詞：with、over、tied…以前 */
const headNoun = (s: string) =>
  s
    .split(
      / (?:with|over|under|tied|worn (?:on|over)|wrapped|pulled|pushed|hanging|sheathed|strapped|at|on|around|across|in|full|to|and|of)(?= )|[,(]/,
    )[0]!
    .trim();
export function article(s: string): string {
  const n = headNoun(s);
  if (MASS.test(n) || PLURAL.test(n)) return s;
  return /^[aeiou]/i.test(s) && !/^(uni|one)/i.test(s) ? `an ${s}` : `a ${s}`;
}

/* ---------- 一件一件 ---------- */

/** 第二色只是鈕扣、縫線、鞋帶的：使用者改過才寫 */
const QUIET = new Set(
  'shirt rolled-shirt short-shirt band-shirt wing-shirt round-blouse henley tee print-tee long-tee tank camisole crop sweatshirt cable plate leather-armor chainmail tactical jeans denim-shorts flared denim jumpsuit overalls maid pinafore nun nurse patient mamian naval steampunk tuxedo cardigan peasant jogger greaves cargo pleated pleated-knee pleated-long box-pleat flare-skirt circle long-skirt wrap-skirt petal tulle knee-socks thigh-highs oxford sneaker combat work knee-boots armored runner cloud-boots cloth-shoes vest-shirt knit-vest slip mermaid'.split(
    ' ',
  ),
);
/** 中文接在英文字母前面空一格 */
const join = (a: string, b: string) => (a && /^[A-Za-z]/.test(b) ? `${a} ${b}` : a + b);
const trimOf = (c: string, c2: string) => {
  const a = nearest(TINTS, c);
  const b = nearest(TINTS, c2);
  return a.hex === b.hex ? null : b;
};
export function pieceWords(p: Piece): Pair {
  const g = GARMENT_BY_ID.get(p.id)!;
  const main = nearest(TINTS, p.c);
  const second = trimOf(p.c, p.c2);
  const plain = p.pattern === 'plain';
  const pattern = PATTERN[p.pattern];
  const stuff = STUFF[p.stuff];
  /* 花紋的線是第二色；素色的寫成點綴（本來就有兩色的衣服才寫） */
  const trim =
    second && plain && g.c !== g.c2 && (!QUIET.has(g.id) || p.c2 !== g.c2) ? second : null;
  const zh = [
    plain ? main.zh : `${main.zh}${second ? `底、${second.zh}` : ''}${pattern.zh}的`,
    p.stuff === 'none' ? '' : said(stuff),
    g.zh.replace(/（.*?）/gu, ''),
    trim ? `，${trim.zh}點綴` : '',
  ].reduce(join, '');
  const en = [
    main.en,
    plain ? '' : second ? `and ${second.en} ${pattern.en}` : pattern.en,
    stuff.en,
    g.en,
  ]
    .filter(Boolean)
    .join(' ');
  return [zh, `${article(en)}${trim ? `, ${trim.en} accents` : ''}`];
}
/** 顏色沒有意義、或名稱已經說完的配件 */
export const COLORLESS: ReadonlySet<string> = new Set([
  'mole',
  'freckles',
  'scar',
  'bandage',
  'head-bandage',
  'wrist-bandage',
  'medical-patch',
  'stubble',
  'half-glasses',
  'id-badge',
  'stethoscope',
  'talisman',
]);
export function extraWords(e: Extra): Pair {
  const x = EXTRA_BY_ID.get(e.id)!;
  if (COLORLESS.has(e.id)) return [x.zh, article(x.en)];
  /* 鬍子照頭髮的顏色說 */
  const list = /beard|mustache|goatee/.test(e.id) ? HAIR_TINTS : TINTS;
  const main = nearest(list, e.c);
  /* 「臉上的疤」這種寫法，顏色放在名詞前面 */
  const at = x.zh.lastIndexOf('的');
  const zh =
    at > 0 ? `${x.zh.slice(0, at + 1)}${main.zh}${x.zh.slice(at + 1)}` : `${main.zh}${x.zh}`;
  return [zh, article(`${main.en} ${x.en}`)];
}
export function hairWords(c: Chara): Pair {
  const h = HAIR_BY_ID.get(c.hair)!;
  if (h.id === 'bald') return [h.zh, h.en];
  const main = nearest(HAIR_TINTS, c.hairColor);
  const tip = c.hairTip ? nearest(HAIR_TINTS, c.hairTip) : null;
  const bangs = h.bare ? null : BANG[c.bangs];
  const name = h.zh.replace(/（.*?）/gu, '');
  return [
    [
      `${main.zh}${name}`,
      bangs ? said(bangs) : '',
      tip && tip.hex !== main.hex ? `髮尾漸層成${tip.zh}` : '',
    ]
      .filter(Boolean)
      .join('，'),
    [
      `${main.en} ${h.en}`,
      bangs?.en,
      tip && tip.hex !== main.hex ? `fading to ${tip.en} at the tips` : '',
    ]
      .filter(Boolean)
      .join(', '),
  ];
}
export function eyeWords(c: Chara): Pair {
  const a = nearest(EYE_TINTS, c.eye);
  const b = c.eye2 ? nearest(EYE_TINTS, c.eye2) : a;
  const shape = EYE[c.eyeShape];
  if (a.hex === b.hex) return [`${a.zh}${shape.zh}`, `${a.en} ${shape.en}`];
  /* 圖上看過去的左邊是角色的右眼 */
  return [
    `異色瞳的${shape.zh}（右眼${a.zh}、左眼${b.zh}）`,
    `${shape.en}, heterochromia with a ${a.en} right eye and a ${b.en} left eye`,
  ];
}
export function whoWords(c: Chara): Pair {
  const person = SEX[c.sex];
  const race = RACE_BY_ID.get(c.race)!;
  const kid = c.age === 'child' || c.age === 'teen';
  const noun: Pair =
    c.sex === 'n'
      ? [said(person), 'androgynous person']
      : kid
        ? c.sex === 'f'
          ? ['女孩', 'girl']
          : ['男孩', 'boy']
        : [person.zh, person.en];
  const age: Pair =
    c.age === 'child'
      ? ['年紀很小的', 'young']
      : c.age === 'teen'
        ? ['十幾歲的', 'teenage']
        : c.age === 'young' && c.sex === 'n'
          ? ['年輕、', 'young']
          : [
              { young: '年輕', adult: '成年', middle: '中年', old: '年老的' }[c.age],
              c.age === 'young' ? 'young' : AGE[c.age].en,
            ];
  const what = RACE_SAY[c.race];
  return [
    `${age[0]}${noun[0]}${what ? `（${what}）` : ''}`,
    `${article(`${age[1]} ${noun[1]}`)}${c.race === 'human' ? '' : `, ${article(race.en)}`}`,
  ];
}

/* ---------- 姿勢與鏡頭 ---------- */

type Scene = Pick<DollDoc, 'figures' | 'things' | 'props'>;
/** 目前的姿勢（送來的優先）；沒有就是 null */
export function sceneOf(s: Pick<Shot, 'pose' | 'staged'>): Scene | null {
  if (s.staged) return { figures: s.staged.figures, things: s.staged.things, props: true };
  const e = poseOf(s.pose);
  return e ? { figures: castEntry(e), things: thingsOf(e), props: true } : null;
}
export function lookOf(
  s: Pick<Shot, 'pose' | 'staged' | 'angle' | 'flip'>,
): Pick<Look, 'yaw' | 'pitch'> {
  if (s.angle !== 'pose') return angleOf(s.angle, s.flip)!;
  if (s.staged) return { yaw: s.staged.yaw, pitch: s.staged.pitch };
  const e = poseOf(s.pose);
  const yaw = e?.yaw ?? 25;
  return { yaw: s.flip && yaw !== 180 ? -yaw || 0 : yaw, pitch: e?.pitch ?? 6 };
}
export function cropOf(s: Pick<Shot, 'pose' | 'staged' | 'crop' | 'aim'>): Crop {
  if (s.crop !== 'auto') return s.crop;
  if (s.aim === 'icon') return 'bust';
  return s.staged?.crop ?? poseOf(s.pose)?.crop ?? 'full';
}

const OPEN: Record<Exclude<Shot['aim'], 'swap' | 'dress' | 'card'>, Pair> = {
  sprite: [
    '畫一張跑團用的角色立繪：只有一個人，構圖置中，四周留白，不要裁到頭和腳。',
    'A full tabletop RPG character sprite: a single character, centered, with margin on all sides, nothing cropped.',
  ],
  sheet: [
    '畫一張角色三視圖設定圖：同一個角色的正面、側面、背面全身，並排站直，手自然放在兩側，三個角度的臉、髮型、服裝細節要一致。',
    'A character turnaround sheet: full-body front, side and back views of the same character standing upright side by side in a neutral pose, with identical face, hair and outfit details in every view.',
  ],
  items: [
    '畫一張服裝拆解圖：左邊是角色的全身，右邊把每一件衣服、鞋子和配件分開平放，整齊排列，旁邊附上配色的色票。',
    'An outfit breakdown sheet: the full-body character on the left, and every garment, shoe and accessory laid out separately in a tidy grid on the right, with color swatches.',
  ],
  icon: [
    '畫一張角色頭像：只有一個人，臉清楚，構圖置中。',
    'A character portrait icon: a single character, face clearly visible, centered composition.',
  ],
  moods: [
    '畫一張表情差分表：同一個角色的六個半身像，排成兩列三欄，表情分別是平靜、微笑、生氣、難過、驚訝、害羞。臉、髮型、服裝、大小和位置都要一樣，只換表情。',
    'An expression sheet: six bust portraits of the same character in a 3x2 grid showing neutral, smiling, angry, sad, surprised and shy expressions. Keep the face, hair, outfit, scale and position identical; change only the expression.',
  ],
  scene: ['畫一張角色在場景裡的插圖。', 'An illustration of a character in a scene.'],
  cast: [
    '畫一張直式的單人出場圖，像角色登場時的主視覺：主角清楚、有氣勢，佔畫面的大部分。整張圖只有一個人，所有的衣服、鞋子和配件都穿戴在這個人身上。',
    'A vertical single-character key visual, like the moment a character makes their entrance: the character is clear, striking and fills most of the frame. There is exactly one person in the image, wearing all of the clothes, shoes and accessories described.',
  ],
};
/** 角色設定卡，照版型寫 */
const CARD: Record<LayoutId, Pair> = {
  outfit: [
    '畫一張橫式的角色設定卡，全部排在同一張圖上：左半邊是同一個角色的正面、側面、背面全身，站直、手自然垂下，三個人一樣高、腳底對齊；右半邊把身上的每一件衣服平放拆開，每件都畫正面和背面，旁邊加上領口、袖口、下襬、布料的放大圖，鞋子畫側面，配件另外排；最下面是一排配色色票。每一格的臉、髮型、款式和顏色都要一致，排列整齊，留白乾淨，像動畫公司的設定稿。',
    'A landscape character design card with everything on one sheet. Left half: full-body front, side and back views of the same character, standing straight with relaxed arms, equal in height with the feet on one line. Right half: every garment laid flat on its own, each drawn front and back, with close-up insets of the collar, cuffs, hem and fabric, the shoes in profile, and the accessories in their own row. Bottom: one row of color swatches. Keep the face, hair, garment shapes and colors identical across all panels, tidy spacing, like an animation studio model sheet.',
  ],
  classic: [
    '畫一張 4:3 橫式的經典角色設定表，全部排在同一張圖上：左上角是個人資料欄，一列一項、有細線；中間是同一個角色的正面和背面全身，站直、手自然垂下、腳底對齊；右上是頭部的正面、側面、背面，右中是六種表情的小頭像；右下用圓框放大衣服的領口、袖口、下襬和鞋子。每一格的臉、髮型、款式和顏色都要一致，排列整齊，留白乾淨。',
    'A classic 4:3 landscape character setting sheet with everything on one page. Top left: a profile block, one item per ruled line. Center: full-body front and back views of the same character, standing straight with relaxed arms and the feet on one line. Upper right: the head from the front, side and back, with six small expression studies below. Lower right: circular close-ups of the collar, cuffs, hem and shoes. Keep the face, hair, garment shapes and colors identical in every panel, with tidy spacing.',
  ],
  studio: [
    '畫一張 3:2 橫式的四格角色卡，像在攝影棚拍的定裝照：最左邊一格最寬，是頭到胸口的特寫，看得清楚臉和髮型；右邊三格一樣寬，依序是同一個角色的正面、側面、背面全身，站直、一樣高、腳底對齊。淺灰色無縫背景，柔和均勻的棚燈，格子中間只留細白線，不要字。四格的臉、髮型、服裝都要一致。',
    'A 3:2 landscape four-panel character card that looks like a studio fitting shoot. The leftmost and widest panel is a head-to-chest close-up showing the face and hair clearly. The three equal panels on the right are full-body front, side and back views of the same character, standing straight at the same height with the feet on one line. Seamless light gray backdrop, soft even studio lighting, thin white gutters, no lettering. Keep the face, hair and outfit identical in all four panels.',
  ],
  lineup: [
    '畫一張 16:9 橫式的角色並排圖：左邊三分之二是同一個角色的正面、側面、背面全身，站直、手自然垂下、一樣高、腳底對齊；右邊三分之一由上到下是頭部的正面、側面、背面。純白背景，沒有格線、陰影和字。每個角度的臉、髮型、服裝細節和顏色都要一致。',
    'A 16:9 landscape character lineup. The left two thirds show full-body front, side and back views of the same character, standing straight with relaxed arms, equal in height with the feet on one line. The right third stacks the head from the front, the side and the back. Pure white background, no gutters, no shadows, no lettering. Keep the face, hair, outfit details and colors identical from every angle.',
  ],
};
const CARD_TAG: Record<LayoutId, string> = {
  outfit:
    'character design sheet, character turnaround, multiple views, front view, side view, back view, full body, clothing laid out, detail insets, color palette',
  classic:
    'character design sheet, character profile, multiple views, front view, back view, full body, head studies, expression sheet, detail insets',
  studio:
    'multiple views, split panels, close-up, front view, side view, back view, full body, studio lighting, gray background',
  lineup:
    'character turnaround, multiple views, front view, side view, back view, full body, head studies, white background',
};
/** 沒有指定比例時寫的 */
const CARD_RATIO: Record<LayoutId, RatioId> = {
  outfit: '3:2',
  classic: '4:3',
  studio: '3:2',
  lineup: '16:9',
};
const AIM_TAG: Record<Exclude<Shot['aim'], 'card'>, string> = {
  sprite: 'solo, centered',
  sheet:
    'character turnaround, reference sheet, multiple views, front view, side view, back view, full body',
  items: 'character reference sheet, outfit breakdown, clothing laid out, color palette, full body',
  icon: 'solo, portrait, centered',
  moods: 'expression sheet, multiple expressions, same character, upper body, grid',
  scene: 'solo',
  cast: 'solo, key visual, dynamic composition',
  swap: 'solo',
  dress: 'solo',
};

export interface Lines {
  /** [標題, 內容]；標題空的是整句 */
  zh: (readonly [string, string])[];
  en: (readonly [string, string])[];
  tags: string[];
}
const listZh = (v: readonly string[]) => v.join('、');
const term = (t: Term): Pair => [t.en ? said(t) : '', t.en];

/** 角色以外、提示詞也要知道的：設定卡的版型、一起貼的參考圖 */
export interface Along {
  layout?: LayoutId;
  given?: readonly Given[];
  board?: boolean;
}
/** 挑起來的參考圖；「人偶當姿勢」在沒有姿勢時不算 */
export const givenNow = (d: CharaDoc): Given[] =>
  givenOf(d).filter((g) => g.kind !== 'pose' || !!g.ref || !!sceneOf(d.shot));
export const alongOf = (d: CharaDoc): Along => ({
  layout: d.sheet.layout,
  given: givenNow(d),
  board: d.board,
});
/** 這個「要畫什麼」用得到的參考圖 */
export const usedOf = (list: readonly Given[], aim: AimId): Given[] =>
  AIM_FIXED.includes(aim)
    ? []
    : list.filter((g) => (g.kind === 'pose' ? AIM_POSED.includes(aim) : true));

/** 個人資料欄：固定的幾項加上自己寫的 */
export function profileOf(c: Chara): readonly (readonly [string, string])[] {
  const race = RACE_BY_ID.get(c.race)!;
  return [
    ['性別', SEX[c.sex].zh],
    ['年紀', AGE[c.age].zh],
    ['身高', c.height ? `${c.height} 公分` : ''],
    ['體型', BUILD[c.build].zh],
    ['種族', c.race === 'human' ? '' : race.zh],
    ...c.facts.map((f) => [f.k.trim(), f.v.trim()] as const),
  ].filter((v): v is [string, string] => !!v[0] && !!v[1]);
}

export function linesOf(
  c: Chara,
  s: Shot,
  { layout = 'outfit', given = [], board = false }: Along = {},
): Lines {
  const zh: [string, string][] = [];
  const en: [string, string][] = [];
  const tags: string[] = [];
  const put = (labels: Pair, text: Pair, tag = text[1]) => {
    if (text[0]) zh.push([labels[0], text[0]]);
    if (text[1]) en.push([labels[1], text[1]]);
    if (tag) tags.push(tag);
  };
  const who = whoWords(c);
  const extras = c.extras.map(extraWords);
  const more: Pair = [clean(c.moreZh), clean(c.moreEn)];
  const mood = MOOD[c.mood];
  const skin = nearest(SKINS, c.skin);

  /* 第一句 */
  if (s.aim === 'swap')
    put(
      ['', ''],
      [
        '請把第一張圖的角色，照第二張圖的姿勢重新畫一張。第二張圖只用來看姿勢、手腳的位置、頭的方向和鏡頭，不要畫出人偶本身。角色的臉、髮型、服裝、配色和畫風都和第一張圖一樣。',
        'Redraw the character from the first image in the pose shown in the second image. Use the second image only for the pose, the limb positions, the direction of the head and the camera; do not draw the mannequin itself. Keep the face, hairstyle, outfit, colors and art style exactly as in the first image.',
      ],
      AIM_TAG.swap,
    );
  else if (s.aim === 'dress')
    put(
      ['', ''],
      [
        '請把圖上的角色換成下面這套衣服。臉、髮型、體型、姿勢、背景和畫風都維持原樣，只換衣服和配件。',
        'Change the outfit of the character in the image to the one described below. Keep the face, hairstyle, body, pose, background and art style unchanged; replace only the clothes and accessories.',
      ],
      AIM_TAG.dress,
    );
  else if (s.aim === 'card') put(['', ''], CARD[layout], CARD_TAG[layout]);
  else put(['', ''], OPEN[s.aim], AIM_TAG[s.aim]);

  /* 參考圖：圖決定的部分不寫字；標籤沒有地方寫圖，照樣全寫 */
  const used = usedOf(given, s.aim);
  const covered = coveredBy(used);
  const refs = refLines(used, board);
  zh.push(...refs.zh);
  en.push(...refs.en);
  const say = (part: Part, labels: Pair, text: Pair, tag = text[1]) => {
    if (covered.has(part)) {
      if (tag) tags.push(tag);
    } else put(labels, text, tag);
  };

  /* 角色 */
  if (s.aim !== 'dress') {
    const build = BUILD[c.build];
    say(
      'who',
      ['角色', 'Character'],
      [
        `${who[0]}，${said(build)}${c.height ? `，身高約 ${c.height} 公分` : ''}，${skin.zh}`,
        `${who[1]}, ${build.en}${c.height ? `, about ${c.height} cm tall` : ''}, ${skin.en}`,
      ],
    );
    say('hair', ['頭髮', 'Hair'], hairWords(c));
    const eyes = eyeWords(c);
    const showMood = s.aim !== 'moods';
    if (covered.has('face')) {
      if (showMood)
        put(
          ['表情', 'Expression'],
          [said(mood).replace(/^表情/u, ''), mood.en],
          `${eyes[1]}, ${mood.en}`,
        );
      else tags.push(eyes[1]);
    } else
      put(
        ['臉', 'Face'],
        [
          `${eyes[0]}${showMood ? `，${said(mood)}` : ''}`,
          `${eyes[1]}${showMood ? `, ${mood.en}` : ''}`,
        ],
      );
  }
  const wear = SLOTS.flatMap((k) => (c.wear[k] ? [{ k, words: pieceWords(c.wear[k]) }] : []));
  const told = wear.filter((v) => !covered.has(v.k === 'shoes' ? 'shoes' : 'wear'));
  if (wear.length)
    put(
      ['服裝', 'Outfit'],
      [told.map((v) => v.words[0]).join('；'), told.map((v) => v.words[1]).join('; ')],
      wear.map((v) => v.words[1]).join(', '),
    );
  if (extras.length)
    say(
      'extras',
      ['配件', 'Accessories'],
      [listZh(extras.map((v) => v[0])), extras.map((v) => v[1]).join(', ')],
    );
  put(['其他', 'Details'], [more[0], more[1]]);
  if (s.aim === 'card' && layout === 'classic') {
    /* 角色照圖時，性別、體型這些是左邊那個人的，只寫自己填的 */
    const own = covered.has('who');
    const facts = c.facts.filter((f) => f.k.trim() && f.v.trim());
    const name = c.name.trim();
    put(
      ['個人資料欄', 'Profile block'],
      [
        [
          ...(name ? [['姓名', name]] : []),
          ...(own ? facts.map((f) => [f.k.trim(), f.v.trim()]) : profileOf(c)),
        ]
          .map((v) => v.join(' '))
          .join('；'),
        [
          ...(name ? [`name ${name}`] : []),
          ...(own ? [] : [`sex ${SEX[c.sex].en}`]),
          ...(own || !c.height ? [] : [`height ${c.height} cm`]),
          ...facts.map((f) => `${f.k.trim()} ${f.v.trim()}`),
        ].join('; '),
      ],
      '',
    );
  }
  /* 要畫色票的才寫色碼。衣服照圖的時候，色碼是左邊那套的，不寫 */
  if (((s.aim === 'card' && layout === 'outfit') || s.aim === 'items') && !covered.has('wear')) {
    const list = swatchesOf(c);
    put(
      ['配色', 'Palette'],
      [
        listZh(list.map((v) => `${v.name}${v.hex}`)),
        list.map((v) => `${v.en} ${v.hex}`).join(', '),
      ],
      '',
    );
  }

  /* 姿勢與鏡頭 */
  if (AIM_POSED.includes(s.aim)) {
    const scene = sceneOf(s);
    const look = lookOf(s);
    const crop = CROP_WORDS[cropOf(s)];
    if (scene) {
      const pose = poseWords(scene, look.yaw);
      if (pose) say('pose', ['姿勢', 'Pose'], pose);
      const hold = holdWords(scene);
      if (hold) say('pose', ['手上的東西', 'Props'], hold);
      const things = thingWords(scene);
      if (things && s.aim !== 'icon') say('pose', ['旁邊有', 'Set pieces'], things);
    }
    const turn = scene?.figures.length === 1 ? scene.figures[0]!.turn : 0;
    const angle =
      look.pitch > 65
        ? [heightWords(look.pitch)]
        : [sideWords(look.yaw - turn), heightWords(look.pitch)];
    say(
      'pose',
      ['鏡頭', 'Camera'],
      [
        `${angle.map((a) => a.zh).join('，')}，${crop.zh}`,
        `${angle.map((a) => a.en).join(', ')}, ${crop.en}`,
      ],
      [...angle.map((a) => a.tag), crop.tag].filter(Boolean).join(', '),
    );
  }
  if (s.aim !== 'dress') {
    /* 版型自己有背景 */
    if (s.aim !== 'card' || layout === 'outfit' || layout === 'classic')
      say('backdrop', ['背景', 'Background'], term(BACKDROP[s.backdrop]));
    put(['光線', 'Lighting'], term(LIGHT[s.light]));
    put(['氣氛', 'Mood'], term(TONE[s.tone]));
    if (s.aim !== 'swap') say('style', ['畫風', 'Style'], term(STYLE[s.style]));
  }
  const ratio =
    s.ratio !== 'none'
      ? s.ratio
      : s.aim === 'card'
        ? CARD_RATIO[layout]
        : s.aim === 'cast'
          ? '3:4'
          : 'none';
  put(['比例', 'Aspect ratio'], term(RATIO[ratio]), '');
  put(['要求', 'Notes'], [clean(s.keep), clean(s.keep)]);
  return { zh, en, tags };
}

/** 不要的東西 */
export function avoidOf(
  s: Pick<Shot, 'aim' | 'backdrop' | 'style'>,
  layout: LayoutId = 'outfit',
): { zh: string[]; en: string[] } {
  const many = s.aim === 'sheet' || s.aim === 'card' || s.aim === 'items' || s.aim === 'moods';
  const zh = ['文字', '浮水印', '簽名', '多出來的手指', '多出來的手腳', '變形的手', '模糊'];
  const en = [
    'text',
    'watermark',
    'signature',
    'extra fingers',
    'extra limbs',
    'deformed hands',
    'blurry',
    'low quality',
    'nsfw',
  ];
  /* 個人資料欄本來就有字 */
  if (s.aim === 'card' && layout === 'classic') {
    zh.shift();
    en.shift();
  }
  if (!many && s.aim !== 'swap') {
    zh.push('其他人', '同一個人重複出現');
    en.push('extra people', 'duplicate character');
  }
  if (PLAIN_BACKDROPS.includes(s.backdrop) && s.aim !== 'scene' && s.aim !== 'cast') {
    zh.push('背景裡的東西');
    en.push('background objects');
  }
  if (s.aim === 'sprite' || s.aim === 'sheet' || s.aim === 'card') {
    zh.push('裁掉的頭或腳');
    en.push('cropped head', 'cropped feet');
  }
  if (s.style === 'manga' || s.style === 'engraving' || s.style === 'sketch') {
    zh.push('彩色');
    en.push('color');
  }
  return { zh, en };
}

export function promptOf(c: Chara, s: Shot, lang: Lang, along: Along = {}): string {
  const l = linesOf(c, s, along);
  if (lang === 'tags') {
    const all = l.tags
      .flatMap((t) => t.split(/[,;] /))
      .map((t) => t.trim().replace(/^an? /i, ''))
      .filter(Boolean);
    return [...new Set(all)].join(', ');
  }
  const avoid = avoidOf(s, along.layout);
  const zh = lang === 'zh';
  const rows = zh ? l.zh : l.en;
  const out = rows.map(([k, v]) => {
    if (!k) return v;
    return zh ? `${k}：${v}。` : `${k}: ${capital(v)}.`;
  });
  if (s.avoid) out.push(zh ? `不要出現：${listZh(avoid.zh)}。` : `Avoid: ${avoid.en.join(', ')}.`);
  return out.join('\n');
}
/** 給 Stable Diffusion 的負面提示詞那一欄 */
export const negativeOf = (s: Shot, layout?: LayoutId): string => avoidOf(s, layout).en.join(', ');
/** 送去人物姿勢參考的「角色的樣子」 */
export function shortWho(c: Chara): string {
  const wear = SLOTS.flatMap((k) => (c.wear[k] ? [pieceWords(c.wear[k])[0]] : []));
  return Array.from(
    [whoWords(c)[0], hairWords(c)[0], ...wear, ...c.extras.map((e) => extraWords(e)[0])].join('，'),
  )
    .slice(0, 200)
    .join('');
}
